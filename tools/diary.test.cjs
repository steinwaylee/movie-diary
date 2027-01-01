const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { sandbox } = require("./next-year.cjs");
const { load, years, file } = require("./report.cjs");
const { format } = require("./diary.cjs");

test("已发布的年度数据可无损读写", async () => {
  for (const year of years()) {
    const s = fs.readFileSync(file("data", year + ".js"), "utf8");
    assert.equal(await format(load(year), s), s);
  }
});
test("在临时副本验证跨年、待看、改分和拒绝无效输入", (t) => {
  const { local, run, cleanup } = sandbox();
  t.after(cleanup);
  const call = (...args) => run("diary", ...args);
  const y = String(Math.max(...years()) + 1),
    target = local("data", y + ".js");
  const record = load(years()[0]).films[0];
  const draft = local("draft.json");
  const prepare = (obj) => fs.writeFileSync(draft, JSON.stringify(obj));
  const film = { ...record, date: "01.01", rating: 3 };
  prepare([film, film]);
  assert.throws(() => call("add", y, draft, "--write"), /已收录/);
  assert.ok(!fs.existsSync(target));
  prepare(film);
  call("add", y, draft);
  assert.ok(!fs.existsSync(target));
  assert.ok(!fs.existsSync(local(y)));
  call("add", y, draft, "--write");
  const page = fs.readFileSync(local(y, "index.html"), "utf8");
  assert.ok(page.includes('data-year="' + y + '"'));
  assert.ok(page.includes('src="../js/app.js"'));
  assert.ok(page.includes('href="#ten"'));
  assert.match(
    fs.readFileSync(local("data", "years.js"), "utf8"),
    new RegExp(y),
  );
  assert.throws(() => call("add", y, draft, "--write"), /重复|已收录/);
  const id = "999999999";
  const plan = {
    id,
    title: "Sample",
    zh: "测试",
    date: "05.01",
    douban: film.douban,
  };
  prepare(plan);
  assert.throws(() => call("plan", y, draft, "--write"), /缺少海报/);
  call("poster", id, local("assets/posters", film.id + ".jpg"), "--write");
  call("plan", y, draft, "--write");
  const before = fs.readFileSync(target, "utf8");
  for (const [patch, re] of [
    [{ rating: 4.1 }, /评分/],
    [{ date: "02.30" }, /日期/],
    [{ letterboxd: "https:\/\/example.org\/diary\/" }, /公开影片/],
    [{ email: "private" }, /未知字段/],
  ]) {
    prepare({ ...film, ...plan, ...patch });
    assert.throws(() => call("add", y, draft, "--write"), re);
    assert.equal(fs.readFileSync(target, "utf8"), before);
  }
  prepare({ ...film, ...plan, date: "05.02" });
  call("add", y, draft, "--write");
  call("rate", y, id, "4.5", "--write");
  const output = call("summary", y).toString();
  assert.match(output, /2 部已看 · 0 部待看.*均分 3.75/);
  assert.match(fs.readFileSync(target, "utf8"), /05\.02/);
  const previous = fs.readFileSync(target, "utf8");
  const batch = ["888888888", "777777777"].map((id, i) => ({
    ...film,
    id,
    date: i ? "02.01" : "03.01",
  }));
  for (const f of batch)
    call("poster", f.id, local("assets/posters", film.id + ".jpg"), "--write");
  prepare([batch[0], { ...batch[1], rating: 0 }]);
  assert.throws(() => call("add", y, draft, "--write"), /评分/);
  assert.equal(fs.readFileSync(target, "utf8"), previous);
  prepare(batch);
  call("add", y, draft, "--write");
  assert.match(call("summary", y).toString(), /4 部已看/);
  const after = fs.readFileSync(target, "utf8");
  assert.ok(after.indexOf("02.01") < after.indexOf("03.01"));
});

test("跨年封面排除旧片，优先精选，年度电影居中", () => {
  const { coverIds } = require("../js/year.js");
  const films = Array.from({ length: 7 }, (_, i) => ({
    id: String(i),
    year: 2025 + Math.min(i, 2),
    date: "01.0" + (i + 1),
  }));
  assert.deepEqual(coverIds(2027, { films: films.slice(0, 1) }), []);
  assert.deepEqual(coverIds(2027, { films }), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(coverIds(2027, { films, winner: "6", picks: ["6", "5"] }), [
    "5",
    "1",
    "6",
    "2",
    "3",
  ]);
});

test("同一天多场电影只算一个观影日，按月份提供回顾变量", () => {
  const { calendar, stars } = require("../js/year.js");
  const films = ["01.03", "01.03", "11.01"].map((date, i) => ({
    date,
    rating: 3 + i,
    minutes: 81,
  }));
  const { weekend, daysSeen, variables: v } = calendar(2027, films);
  assert.equal(weekend, 2);
  assert.equal(daysSeen, 2);
  assert.equal(v.sundays, 1);
  assert.equal(v.month1Mean, "3.50");
  assert.equal(v.month11Mean, v.novemberMean);
  assert.equal(v.month12Mean, "—");
  assert.deepEqual([v.count, v.hours, v.minutes], [3, 4, 3]);
  assert.equal(stars(3.5), "★★★½");
});

test("年度数据和回顾引用由同一套规则校验", () => {
  const { validate } = require("./report.cjs");
  const movie = load(years()[0]).films[0];
  const year = 2027;
  const film = { ...movie, date: "01.01", year };
  const other = { ...film, id: film.id + "1" };
  const report = { films: [film, other], winner: film.id };
  const check = (patch) => validate(year, { ...report, ...patch }, () => true);
  check({ picks: [other.id] });
  assert.throws(
    () => check({ films: [{ ...film, year: year - 2 }], picks: [film.id] }),
    /当年/,
  );
  const slide = {
    id: film.id,
    title: "标题",
    headline: "{month12Mean}",
    text: "{count}",
  };
  check({ stories: [slide] });
  assert.throws(
    () => check({ stories: [{ ...slide, text: "{month13Mean}" }] }),
    /未知回顾变量/,
  );
});
