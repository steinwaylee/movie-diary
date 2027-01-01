// Exercise the same UI against the checkout or a deployed Pages URL.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { file, years, load } = require("./report.cjs");
const assert = require("node:assert/strict");
const { coverIds, duration } = require("../js/year.js");

function annualUrl(base, year) {
  const index = base.startsWith("file:") ? "index.html" : "";
  return new URL(year + "/" + index, base).href;
}

async function inspect(page, base, year) {
  const report = load(year);
  const { films, picks = [], plans = [], stories = [] } = report;
  await page.goto(annualUrl(base, year));
  await page.waitForSelector("#films .movie");
  assert.equal(await page.title(), year + " · 观影手记");
  const { hours, minutes } = duration(films);
  assert.equal(
    await page.innerText("#summary"),
    films.length + " 部电影，" + hours + " 小时 " + minutes + " 分钟",
  );
  const covers = coverIds(year, report);
  assert.equal(await page.isVisible(".stage"), covers.length > 0);
  assert.deepEqual(
    await page
      .locator(".stage img")
      .evaluateAll((imgs) => imgs.map((img) => img.src.split("/").at(-1))),
    covers.map((id) => id + ".jpg"),
  );
  assert.equal(await page.isVisible("#play"), stories.length > 0);
  assert.equal(
    await page.locator("#screeningFilms button").count(),
    report.screenings?.ids.length || 0,
  );
  assert.equal(await page.locator("#films .movie").count(), films.length);
  assert.equal(await page.locator("#ranking .movie").count(), picks.length);
  const stars = films.filter((film) => film.rating === 5);
  assert.equal(await page.locator("#starlog").isVisible(), stars.length > 0);
  assert.equal(
    await page.locator("#favs .movie:visible").count(),
    stars.length,
  );
  assert.equal(await page.locator(".plan").count(), plans.length);
  assert.equal(
    await page.locator("#saveTen,#choose,#edit,.move,.pickActions").count(),
    0,
  );
  assert.equal(
    await page.locator("#calendar button.day").count(),
    new Set(films.map((x) => x.date)).size,
  );
  const recent = [...films]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  await page.evaluate(async () => {
    await Promise.all(
      [...document.querySelectorAll("img[src]")].map((im) => {
        im.loading = "eager";
        return im.decode();
      }),
    );
  });
  const first = page.locator("#films button").first();
  assert.ok((await first.innerText()).includes(recent[0].title));
  await first.click();
  assert.equal(await page.getAttribute("#db", "href"), recent[0].douban);
  assert.equal(await page.getAttribute("#lb", "href"), recent[0].letterboxd);
  if (films.length > 1) {
    await page.keyboard.press("ArrowRight");
    assert.ok((await page.innerText("#title")).includes(recent[1].zh));
  }
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [320, 568],
    [700, 340],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate((n) => {
      const positions = new Set();
      for (let i = 0; i < n; i++) {
        const controls = ["#detail", "#prev", "#next", "#counter", "#big"].map(
          (selector) => {
            const { x, y, width, height } = document
              .querySelector(selector)
              .getBoundingClientRect();
            return [x, y, width, height];
          },
        );
        positions.add(JSON.stringify(controls));
        const info = document.querySelector(".film-copy");
        if (info.scrollTop || info.scrollWidth > info.clientWidth)
          throw Error("详情滚动或宽度异常");
        info.scrollTop = 100;
        if (n > 1) document.querySelector("#next").click();
      }
      return [positions.size, document.body.scrollWidth];
    }, films.length);
    assert.deepEqual(result, [1, width], year + " 翻页位置或横向溢出异常");
  }
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.fill("#list input", recent[0].zh);
  assert.ok((await first.innerText()).includes(recent[0].zh));
  await page.click("#rows");
  await page.click("#reset");
  assert.equal(await page.locator("#films.rows button").count(), films.length);
  if (stories.length) {
    await page.click("#play");
    for (const [i, story] of stories.entries()) {
      if (i) await page.click("#forward");
      const poster = [...films, ...plans].find((x) => x.id === story.id);
      assert.ok(
        (await page.getAttribute(".slide img", "alt")).includes(poster.zh),
      );
      await page.locator(".slide img").evaluate((im) => im.decode());
    }
    await page.keyboard.press("Escape");
  }
  console.log(
    year +
      " · " +
      films.length +
      " 部电影，" +
      stories.length +
      " 页回顾，四种窗口尺寸通过",
  );
}

async function checkAppearance(page) {
  const picker = page.locator("#appearance");
  const expectScheme = (scheme) =>
    page.waitForFunction(
      (value) => getComputedStyle(document.body).colorScheme === value,
      scheme,
    );
  await page.emulateMedia({ colorScheme: "dark" });
  assert.equal(await picker.inputValue(), "light");
  await expectScheme("light");
  await picker.selectOption("dark");
  await expectScheme("dark");
  await page.reload();
  assert.equal(await picker.inputValue(), "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expectScheme("dark");
  await picker.selectOption("system");
  await expectScheme("light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expectScheme("dark");
  await picker.selectOption("light");
  await expectScheme("light");
}

async function main() {
  const remote = process.argv[2];
  if (remote) assert.match(remote, /^https?:\/\//);
  const base = remote || pathToFileURL(file("index.html")).href;
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage({
      offline: !remote,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(remote ? 20000 : 5000);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    const registered = years();
    const latest = Math.max(...registered);
    const first = Math.min(...registered);
    for (const y of registered) await inspect(page, base, y);
    await page.goto(base);
    await page.waitForSelector("#films .movie");
    assert.equal(await page.innerText("#year"), String(latest));
    await checkAppearance(page);
    if (registered.length > 1) {
      await page.selectOption("#yearPicker", String(first));
      await page.waitForURL(annualUrl(base, first));
      await page.waitForSelector("#films .movie");
      assert.equal(await page.innerText("#year"), String(first));
    }
    const legacy = new URL(base);
    legacy.searchParams.set("year", first);
    await page.goto(legacy.href);
    await page.waitForSelector("#films .movie");
    assert.equal(await page.innerText("#year"), String(first));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
