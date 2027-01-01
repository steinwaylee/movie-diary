// Browser data files belong to this trusted checkout. External input is JSON only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { average, calendar, duration, eligible } = require("../js/year.js");
const root = path.resolve(__dirname, "..");
const file = (...parts) => path.join(root, ...parts);

function readScript(name, property) {
  const source = file("data", name + ".js");
  const previous = global.window;
  try {
    global.window = {};
    delete require.cache[source];
    require(source);
    return global.window[property];
  } finally {
    if (previous === undefined) delete global.window;
    else global.window = previous;
  }
}

function years() {
  const list = readScript("years", "movieYears");
  assert.ok(
    Array.isArray(list) && list.length && new Set(list).size === list.length,
    "年份为空或重复",
  );
  for (const y of list)
    assert.ok(
      Number.isInteger(y) && y >= 1000 && y <= 9999,
      "年份应为四位数字",
    );
  return list;
}
function load(year) {
  assert.ok(years().includes(year), "未登记年份 " + year);
  return readScript(year, "movieReport");
}
const posterPath = (id) => file("assets", "posters", id + ".jpg");
const fields = ["id", "title", "zh", "date", "douban"];
const watchedFields = [
  ...fields,
  "letterboxd",
  "rating",
  "year",
  "minutes",
  "directors",
  "regions",
  "genres",
];
const text = (s) => typeof s === "string" && !!s.trim();

function validate(
  year,
  report,
  hasPoster = (id) => fs.existsSync(posterPath(id)),
) {
  const {
    films,
    plans = [],
    picks = [],
    cover = [],
    recommended = [],
    screenings,
    winner,
    stories = [],
  } = report;
  assert.ok(Array.isArray(films) && films.length, year + " 至少需要一部电影");
  const watched = new Map(films.map((x) => [x.id, x]));
  const ids = new Set();
  for (const film of [...films, ...plans]) {
    const { id, date, title, zh, douban } = film;
    assert.match(id, /^[1-9]\d*$/, "请填写字符串形式的 TMDB id");
    assert.ok(!ids.has(id), "重复影片 " + id);
    ids.add(id);
    const keys = watched.has(id) ? watchedFields : fields;
    for (const k of Object.keys(film))
      assert.ok(keys.includes(k), id + " 未知字段 " + k);
    assert.ok(text(title) && text(zh), id + " 缺少片名");
    assert.match(date, /^\d{2}\.\d{2}$/);
    const iso = year + "-" + date.replace(".", "-");
    const day = new Date(iso);
    assert.ok(
      !isNaN(day) && day.toISOString().startsWith(iso + "T"),
      title + " 日期有误",
    );
    assert.ok(hasPoster(id), title + " 缺少海报 " + id + ".jpg");
    assert.match(douban, /^https:\/\/movie\.douban\.com\/subject\/\d+\/$/);
    if (!watched.has(id)) continue;
    assert.match(
      film.letterboxd,
      /^https:\/\/letterboxd\.com\/film\/[\w-]+\/$/,
      "仅允许公开影片链接 " + id,
    );
    assert.ok(
      Number.isInteger(film.year) && film.year >= 1888 && film.year <= year,
      title + " 出品年份有误",
    );
    assert.ok(
      Number.isInteger(film.minutes) && film.minutes > 0,
      title + " 片长有误",
    );
    assert.ok(
      typeof film.rating === "number" &&
        Number.isInteger(film.rating * 2) &&
        film.rating > 0 &&
        film.rating <= 5,
      title + " 评分有误",
    );
    for (const key of ["genres", "directors", "regions"])
      assert.ok(
        Array.isArray(film[key]) && film[key].length && film[key].every(text),
        title + " 缺少 " + key,
      );
  }
  if (winner) {
    assert.ok(watched.has(winner), "年度电影不在片单中");
    assert.ok(
      cover.length !== 5 || !cover.includes(winner) || cover[2] === winner,
      "五张封面的中央应为年度电影",
    );
  }
  assert.ok(cover.length <= 5 && picks.length <= 10);
  if (screenings) {
    assert.ok(
      text(screenings.format) && text(screenings.venue),
      "缺少放映格式或影院",
    );
    assert.ok(
      Array.isArray(screenings.ids) && screenings.ids.length,
      "缺少影院片单",
    );
  }
  for (const list of [picks, cover, recommended, screenings?.ids ?? []]) {
    assert.ok(
      Array.isArray(list) && new Set(list).size === list.length,
      "推荐列表有误或重复",
    );
    for (const id of list) assert.ok(watched.has(id), "未知影片 " + id);
  }
  for (const id of [...picks, ...cover])
    assert.ok(
      eligible(year, watched.get(id)),
      "封面与十佳仅限当年及前一年的作品 " + id,
    );
  const { variables } = calendar(year, films);
  for (const slide of stories) {
    assert.ok(ids.has(slide.id), "回顾引用了未知影片 " + slide.id);
    for (const key of ["headline", "title", "text"]) {
      assert.ok(text(slide[key]), "回顾缺少 " + key);
      for (const [, k] of slide[key].matchAll(/\{(\w+)\}/g))
        assert.ok(Object.hasOwn(variables, k), "未知回顾变量 " + k);
    }
  }
}
function summary(year, report) {
  const a = report.films;
  const { hours, minutes } = duration(a);
  return [
    year,
    a.length + " 部已看",
    (report.plans || []).length + " 部待看",
    (report.picks || []).length + " 部精选",
    "均分 " + average(a),
    hours + " 小时 " + minutes + " 分",
  ].join(" · ");
}
module.exports = { file, years, load, validate, summary, posterPath };
