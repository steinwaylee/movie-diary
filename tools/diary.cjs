const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chronological } = require("../js/year.js");
const { pageFor } = require("./pages.cjs");
const {
  file,
  years,
  load,
  validate,
  summary,
  posterPath,
} = require("./report.cjs");

const help = `npm run diary -- <命令> [--write]
  summary [年]                      查看统计、待看、十佳和年度电影
  add 年 电影.json                   添加已看电影或数组，首批会创建年份并登记
  plan 年 计划.json                  添加待看电影
  rate 年 TMDB编号 评分              修改已看电影的评分
  poster TMDB编号 海报.jpg            添加或替换海报
默认只预览。添加已看电影时如有同编号计划，使用实际日期和评分并移除计划。
输入样例和注意事项见 tools/README.md。`;

function apply(report, action, input) {
  const next = structuredClone(report);
  const batch = Array.isArray(input) ? input : [input];
  assert.ok(
    batch.length && (action !== "rate" || batch.length === 1),
    "请提供有效的电影记录",
  );
  for (const entry of batch) {
    update(next, action, entry);
  }
  if (action === "add") next.films = chronological(next.films);
  return next;
}

function update(next, action, input) {
  assert.ok(
    input && typeof input.id === "string",
    "每部电影都需提供 TMDB 编号，请先补齐导出记录",
  );
  const watched = next.films.find((x) => x.id === input.id);
  if (action === "rate") {
    assert.ok(watched, "仅能为已看电影改分");
    watched.rating = input.rating;
  } else {
    assert.ok(!watched, "已收录此电影 " + input.id + "，如需改分请用 rate");
    if (action === "add") {
      const planned = next.plans?.some((x) => x.id === input.id);
      if (planned) {
        next.plans = next.plans.filter((x) => x.id !== input.id);
        // Remove only the obsolete plan slide, not unrelated year-end text.
        if (next.stories)
          next.stories = next.stories.filter((s) => s.id !== input.id);
      }
      next.films.push(input);
    } else if (action === "plan") {
      (next.plans ??= []).push(input);
    } else throw new Error("未知命令 " + action);
  }
}

async function format(report, original = "") {
  const prettier = require("prettier");
  const formatted = await prettier.format(
    "window.movieReport = " + JSON.stringify(report) + ";",
    { parser: "babel" },
  );
  // Retain trailing zeroes from earlier exports, keyed by movie, not array index.
  const decimals = new Set(
    [...original.matchAll(/id: "(\d+)",[^{}]*?rating: \d\.0,/g)].map(
      (m) => m[1],
    ),
  );
  return formatted.replace(
    /(id: "(\d+)",[^{}]*?rating: \d),/g,
    (match, prefix, id) => (decimals.has(id) ? prefix + ".0," : match),
  );
}

function write(path, data) {
  const tmp = path + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, data, { flag: "wx" });
  try {
    fs.renameSync(tmp, path);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

async function run(args) {
  const save = args.includes("--write");
  const [action, ...values] = args.filter((x) => x !== "--write");
  if (!action || action === "--help") return console.log(help);
  const registered = years();
  if (action === "summary") {
    for (const year of values.length ? values.map(Number) : registered) {
      const report = load(year);
      console.log(summary(year, report));
      for (const id of report.picks || []) {
        const x = report.films.find((f) => f.id === id);
        console.log(id, x.zh, x.rating, id === report.winner ? "年度电影" : "");
      }
      for (const x of report.plans || [])
        console.log("待看", x.date, x.id, x.zh);
    }
    return;
  }
  const mode = save ? "写入" : "预览";
  if (action === "poster") {
    assert.equal(values.length, 2, help);
    const [id, src] = values;
    assert.match(id, /^[1-9]\d*$/);
    const jpg = fs.readFileSync(src);
    assert.ok(
      jpg.readUInt16BE(0) === 0xffd8 &&
        jpg.readUInt16BE(jpg.length - 2) === 0xffd9,
      "需要 JPEG 文件",
    );
    const dst = posterPath(id);
    console.log(
      mode,
      fs.existsSync(dst) ? "替换" : "添加",
      id + ".jpg",
      "所有年度共用同一海报",
    );
    if (save) write(dst, jpg);
    return;
  }
  assert.ok(
    ["rate", "add", "plan"].includes(action) &&
      values.length === (action === "rate" ? 3 : 2),
    help,
  );
  const [rawYear, source, rating] = values;
  assert.match(rawYear, /^[1-9]\d{3}$/);
  const year = Number(rawYear);
  const fresh = !registered.includes(year);
  const dst = file("data", rawYear + ".js");
  if (fresh) {
    assert.ok(action === "add", "新年份请先添加第一部已看电影");
    assert.ok(!fs.existsSync(dst), "年度文件已存在，请先核对 data/years.js");
    assert.ok(
      !fs.existsSync(file(rawYear)),
      "年份目录已存在，请先核对 " + rawYear,
    );
    console.log(mode, rawYear + "/index.html");
  }
  const report = fresh ? { films: [] } : load(year);
  const input =
    action === "rate"
      ? { id: source, rating: Number(rating) }
      : JSON.parse(fs.readFileSync(source, "utf8"));
  const next = apply(report, action, input);
  validate(year, next);
  if (!fresh) console.log("原有", summary(year, report));
  console.log(
    mode,
    action,
    Array.isArray(input) ? input.length + " 条" : input.id,
    summary(year, next),
  );
  console.log(
    "复核 stories、starNote 及十佳。待看转已看会移除对应的待看回顾页。",
  );
  if (!save) return;
  const original = fresh ? "" : fs.readFileSync(dst, "utf8");
  const contents = await format(next, original);
  if (!fresh)
    assert.equal(
      await format(report, original),
      original,
      "文件含自定义格式或注释，请手动合并以免丢失内容",
    );
  if (fresh) {
    const registry = file("data", "years.js");
    const old = fs.readFileSync(registry, "utf8");
    const updated = old.replace(
      /window\.movieYears\s*=\s*\[[\d,\s]*\]/,
      "window.movieYears = [" + [...registered, year].sort().join(", ") + "]",
    );
    assert.notEqual(updated, old, "请检查年度清单格式");
    const page = pageFor(year);
    fs.writeFileSync(dst, contents, { flag: "wx" });
    try {
      fs.mkdirSync(file(rawYear));
      try {
        fs.writeFileSync(page.path, page.content, { flag: "wx" });
        write(registry, updated);
      } catch (error) {
        fs.rmSync(page.path, { force: true });
        fs.rmdirSync(file(rawYear));
        throw error;
      }
    } catch (error) {
      fs.unlinkSync(dst);
      throw error;
    }
  } else write(dst, contents);
}
if (require.main === module)
  run(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { apply, format };
