const test = require("node:test");
const assert = require("node:assert/strict");
const { cards, rows, wall } = require("./share/layout.cjs");
const { annualLink } = require("./share/index.cjs");
const { chronological } = require("../js/year.js");

function sample(n) {
  const films = Array.from({ length: n }, (_, i) => ({
    id: String(i + 1),
    date: "01." + String((i % 31) + 1).padStart(2, "0"),
  })).reverse();
  return { films };
}

test("封面二维码始终指向指定年份，站点前缀保留", () => {
  assert.equal(
    annualLink("https://example.org/films", 2027),
    "https://example.org/films/2027/",
  );
  assert.equal(
    annualLink("https://example.org/films/", 2026),
    "https://example.org/films/2026/",
  );
  assert.equal(annualLink(undefined, 2027), "");
  for (const url of [
    "https://example.org/films/2026/",
    "https://example.org/?year=2026",
    "file:///tmp/",
  ])
    assert.throws(() => annualLink(url, 2027));
});

test("不同片量的日记与精选按时间排列，同一天保留录入顺序", () => {
  for (const n of [1, 10, 15, 16, 64, 87, 95, 142, 220]) {
    const report = sample(n);
    const ordered = chronological(report.films);
    if (n >= 10) {
      report.picks = report.films.slice(0, 10).map((f) => f.id);
      report.screenings = { ids: report.picks.slice(0, 3) };
    }
    const entries = cards(report);
    assert.ok(entries.length <= 9);
    assert.deepEqual(entries[0].films, ordered);
    assert.deepEqual(
      entries.filter((c) => c.type === "diary").flatMap((c) => c.films),
      ordered,
    );
    if (n === 87)
      assert.deepEqual(
        entries.map((c) => c.films.length),
        [87, 15, 15, 15, 15, 15, 12, 3, 10],
      );
    if (report.picks) {
      const picks = entries.at(-1).films;
      assert.deepEqual(
        picks,
        ordered.filter((f) => report.picks.includes(f.id)),
      );
      for (const winner of report.picks) {
        const groups = rows(picks, winner);
        assert.deepEqual(groups.flat(), picks);
        assert.ok(groups.some((a) => a.length === 1 && a[0].id === winner));
      }
    }
  }
});

test("海报墙完整、不重叠，年度电影占最大面积", () => {
  for (const n of [1, 3, 9, 10, 35, 64, 75, 87, 88, 95, 142, 200]) {
    const { films } = sample(n);
    for (const picks of [[], films.slice(0, 10).map((f) => f.id)]) {
      const winner = picks.at(-1);
      const { columns, lines, tiles } = wall(films, { winner, picks });
      assert.equal(tiles.length, n);
      assert.deepEqual(new Set(tiles.map((t) => t.film)), new Set(films));
      if (winner) assert.equal(tiles[0].film.id, winner);
      for (const [i, t] of tiles.entries()) {
        assert.ok(
          t.x >= 0 &&
            t.y >= 0 &&
            t.x + t.width <= columns + 1e-6 &&
            t.y + t.size <= lines,
        );
        for (const s of tiles.slice(i + 1)) {
          assert.ok(
            t.x + t.width <= s.x + 1e-6 ||
              s.x + s.width <= t.x + 1e-6 ||
              t.y + t.size <= s.y ||
              s.y + s.size <= t.y,
          );
        }
      }
    }
  }
});
