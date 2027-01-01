const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { parseArgs } = require("node:util");
const { load, validate, file } = require("../report.cjs");
const { cards } = require("./layout.cjs");
const templates = require("./templates.cjs");

const local = (...parts) => file(".local", ...parts);
function config(name) {
  return fs.existsSync(local(name))
    ? JSON.parse(fs.readFileSync(local(name), "utf8"))
    : {};
}

function annualLink(baseUrl, year) {
  if (!baseUrl) return "";
  const url = new URL(baseUrl);
  assert.ok(
    url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      !/\/\d{4}\/?$/.test(url.pathname),
    "baseUrl 请填写 HTTPS 站点根地址，不含年份、账号凭据或参数",
  );
  url.pathname = url.pathname.replace(/\/?$/, "/") + year + "/";
  return url.href;
}

function getStills(report, images = {}) {
  const stills = {};
  const root = fs.realpathSync(local()) + path.sep;
  for (const [id, { file: name, focus = 50 }] of Object.entries(images)) {
    assert.ok(report.picks?.includes(id), "剧照不在年度精选中 " + id);
    assert.ok(
      Number.isFinite(focus) && focus >= 0 && focus <= 100,
      "剧照焦点应为 0–100",
    );
    const src = fs.realpathSync(local(name));
    assert.ok(
      src.startsWith(root) && /\.(jpe?g|png|webp)$/i.test(src),
      "剧照应为 .local 下的图片",
    );
    stills[id] = { src: pathToFileURL(src).href, focus };
  }
  return stills;
}

async function render(entries, context) {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1000, height: 1000 },
      deviceScaleFactor: 2,
    });
    // A local origin lets Chromium decode local files without a server.
    await page.goto(pathToFileURL(file("index.html")).href);
    const base = pathToFileURL(__dirname + path.sep).href;
    const images = [];
    for (const card of entries) {
      const inner = templates[card.type](card.films, context);
      await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
        <base href="${base}"><link rel="stylesheet" href="cards.css">
        <main class="${card.type}" style="--reel:${card.films.length * 321 + 42}px">${inner}</main></html>`);
      await page.evaluate(async (count) => {
        await Promise.all([...document.images].map((img) => img.decode()));
        await document.fonts.ready;
        if (document.querySelectorAll("img:not(.slate)").length !== count)
          throw Error("图片数量不匹配");
        for (const el of document.querySelectorAll(".fit")) {
          if (el.scrollWidth > el.clientWidth)
            el.style.transform =
              "scaleX(" + el.clientWidth / el.scrollWidth + ")";
        }
        for (const el of document.querySelectorAll(
          "img, header, .fit, article, figcaption, .dates, .wall svg",
        )) {
          const r = el.getBoundingClientRect();
          if (
            !r.width ||
            !r.height ||
            r.top < -1 ||
            r.left < -1 ||
            r.bottom > 1001 ||
            r.right > 1001
          )
            throw Error("版面溢出 " + el.outerHTML.slice(0, 80));
        }
      }, card.films.length);
      images.push(await page.screenshot({ type: "jpeg", quality: 98 }));
    }
    return images;
  } finally {
    await browser.close();
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { write: { type: "boolean" } },
  });
  assert.ok(
    positionals.length === 1 && /^[1-9]\d{3}$/.test(positionals[0]),
    "用法 npm run share -- 年份 [--write]",
  );
  const year = Number(positionals[0]);
  const report = load(year);
  validate(year, report);
  const entries = cards(report);
  const options = config("share-" + year + ".json");
  const link = annualLink(
    options.baseUrl ?? config("share.json").baseUrl,
    year,
  );
  const stills = options.stills ? getStills(report, options.stills) : {};
  const names = entries.map(
    (card, i) => String(i + 1).padStart(2, "0") + "-" + card.name + ".jpg",
  );
  console.log(link || "未配置站点地址，封面不含二维码");
  console.log("剧照", Object.keys(stills).length, "张，未指定的影片使用海报");
  console.log(names.join("\n"));
  if (!values.write) return;
  const qr = link
    ? await require("qrcode").toString(link, {
        type: "svg",
        margin: 4,
        errorCorrectionLevel: "Q",
      })
    : "";
  const images = await render(entries, { year, report, stills, qr });
  fs.mkdirSync(local("share"), { recursive: true });
  const dir = fs.mkdtempSync(local("share", year + "-"));
  images.forEach((image, i) =>
    fs.writeFileSync(path.join(dir, names[i]), image, { flag: "wx" }),
  );
  console.log("已保存", dir);
}

if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { annualLink };
