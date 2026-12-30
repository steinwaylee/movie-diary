const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { load, years, file } = require("./report.cjs");
const { format } = require("./diary.cjs");

test("已发布的年度数据可无损读写", async () => {
  for (const year of years()) {
    const s = fs.readFileSync(file("data", year + ".js"), "utf8");
    assert.equal(await format(load(year), s), s);
  }
});
test("在临时副本验证跨年、待看、改分和拒绝无效输入", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "movie-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const local = (...parts) => path.join(dir, ...parts);
  fs.copyFileSync(file("index.html"), local("index.html"));
  for (const folder of ["tools", "data", "assets"])
    fs.cpSync(file(folder), local(folder), { recursive: true });
  const call = (...args) =>
    execFileSync(process.execPath, ["tools/diary.cjs", ...args], {
      cwd: dir,
      env: { ...process.env, NODE_PATH: file("node_modules") },
      stdio: "pipe",
    });
  const y = String(Math.max(...years()) + 1),
    target = local("data", y + ".js");
  const record = load(years()[0]).films[0];
  const draft = local("draft.json");
  const prepare = (obj) => fs.writeFileSync(draft, JSON.stringify(obj));
  const film = { ...record, date: "01.01", rating: 3 };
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
});
