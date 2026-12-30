// Run without installing dependencies: node tools/check.cjs
const { years, load, validate, summary, file } = require("./report.cjs");
const { pageFor } = require("./pages.cjs");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const registered = years();
for (const name of fs.readdirSync(file("data"))) {
  if (/^\d{4}\.js$/.test(name))
    assert.ok(
      registered.includes(parseInt(name, 10)),
      "未登记年度文件 " + name,
    );
}
for (const year of registered) {
  const { path, content } = pageFor(year);
  assert.ok(
    fs.existsSync(path) && fs.readFileSync(path, "utf8") === content,
    year + "/index.html 需要同步，请运行 node tools/pages.cjs --write",
  );
  const report = load(year);
  validate(year, report);
  console.log(summary(year, report));
}
