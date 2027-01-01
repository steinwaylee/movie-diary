// Rehearse rollover in an isolated copy. Never copy private drafts or .git.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { load, years, file } = require("./report.cjs");

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "movie-test-"));
  const local = (...parts) => path.join(dir, ...parts);
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  try {
    for (const name of [
      "index.html",
      "tools",
      "data",
      "assets",
      "js",
      "css",
      ...years().map(String),
    ])
      fs.cpSync(file(name), local(name), { recursive: true });
  } catch (e) {
    cleanup();
    throw e;
  }
  const run = (script, ...args) =>
    execFileSync(process.execPath, ["tools/" + script + ".cjs", ...args], {
      cwd: dir,
      env: { ...process.env, NODE_PATH: file("node_modules") },
      stdio: "pipe",
    });
  return { local, run, cleanup };
}

if (require.main === module) {
  const { local, run, cleanup } = sandbox();
  try {
    const latest = Math.max(...years());
    const next = String(latest + 1);
    // Start with a revival. The homepage should have no cover or story yet.
    const draft = local("draft.json");
    const film = {
      ...load(latest).films[0],
      date: "01.01",
      year: latest - 1,
      rating: 3,
    };
    fs.writeFileSync(draft, JSON.stringify([film]));
    run("diary", "add", next, draft, "--write");
    console.log(run("check").toString().trim());
    console.log(run("smoke").toString().trim());
    run("share/index", next, "--write");
    const [output] = fs.readdirSync(local(".local", "share"));
    const images = fs.readdirSync(local(".local", "share", output));
    require("node:assert/strict").equal(images.length, 2);
    console.log(next + " · 临时年报和日记配图通过");
  } finally {
    cleanup();
  }
}
module.exports = { sandbox };
