const { chronological } = require("../../js/year.js");

// Reserve the first picture for the wall, and optional last pictures for
// special screenings and favourites. Fill up to nine slots in viewing order.
function cards(report) {
  const films = chronological(report.films);
  const picks = films.filter((f) => report.picks?.includes(f.id));
  const screenings = films.filter((f) => report.screenings?.ids.includes(f.id));
  const end = [];
  if (screenings.length)
    end.push({ name: "特别放映", type: "special", films: screenings });
  if (picks.length)
    end.push({
      name: picks.length === 10 ? "年度十佳" : "年度精选",
      type: "picks",
      films: picks,
    });
  const result = [{ name: "年度回顾", type: "wall", films }];
  const slots = 8 - end.length;
  const pages = Math.min(slots, Math.ceil(films.length / 15));
  const size = Math.ceil(films.length / pages);
  for (let i = 0; i < films.length; i += size) {
    const group = films.slice(i, i + size);
    result.push({
      name: group[0].date + "-" + group.at(-1).date,
      type: "diary",
      films: group,
    });
  }
  return result.concat(end);
}

// Keep the winner on a full row without changing the order of the stills.
function rows(films, winner) {
  const i = films.findIndex((f) => f.id === winner);
  if (i >= 0)
    return [
      ...rows(films.slice(0, i)),
      [films[i]],
      ...rows(films.slice(i + 1)),
    ];
  const groups = [];
  for (let j = 0; j < films.length; ) {
    const n = films.length - j === 3 ? 3 : 2;
    groups.push(films.slice(j, j + n));
    j += n;
  }
  return groups;
}

// Place large posters nearest the centre. Reserve the outer rows for
// regular posters, varying their widths to avoid an almost empty last row.
function wall(films, { winner, picks = [] }) {
  const featured = films.filter((f) => f.id === winner || picks.includes(f.id));
  const regular = films.filter((f) => !featured.includes(f));
  const sizeOf = (f) => (f.id === winner ? 5 : 2);
  featured.sort((a, b) => sizeOf(b) - sizeOf(a));
  const area = featured.reduce((a, f) => a + sizeOf(f) ** 2, regular.length);
  const columns = Math.round(Math.sqrt(area * 1.65));
  const target = Math.max(1, Math.round(area / columns));
  const core = Math.max(0, target - 2);
  const tiles = [];
  for (const film of featured) {
    const size = sizeOf(film);
    let best;
    for (let y = 0; !best || y + size <= core; y++) {
      for (let x = 0; x + size <= columns; x++) {
        if (
          tiles.some(
            (t) =>
              x < t.x + t.size &&
              t.x < x + size &&
              y < t.y + t.size &&
              t.y < y + size,
          )
        )
          continue;
        const distance = Math.hypot(
          x + (size - columns) / 2,
          y + (size - core) / 2,
        );
        if (!best || distance < best.distance) best = { x, y, distance };
      }
    }
    tiles.push({ film, x: best.x, y: best.y, size, width: size });
  }
  const height = Math.max(core, ...tiles.map((t) => t.y + t.size));
  const grid = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < columns; x++) {
      if (
        !tiles.some(
          (t) => x >= t.x && x < t.x + t.size && y >= t.y && y < t.y + t.size,
        )
      )
        grid.push({ x, y, size: 1, width: 1 });
    }
  const extra = Math.max(0, regular.length - grid.length);
  const bands = Math.min(2, Math.round(extra / columns)) || Number(extra > 0);
  const offset = bands === 2 ? 1 : 0;
  let i = 0;
  function strip(count, y) {
    for (let j = 0; j < count; j++)
      tiles.push({
        film: regular[i++],
        x: (j * columns) / count,
        y,
        size: 1,
        width: columns / count,
      });
  }
  for (const tile of tiles) tile.y += offset;
  if (offset) strip(Math.floor(extra / 2), 0);
  for (const cell of grid) {
    if (i === regular.length) break;
    tiles.push({ ...cell, y: cell.y + offset, film: regular[i++] });
  }
  strip(regular.length - i, height + offset);
  return { columns, lines: height + bands, tiles };
}

module.exports = { cards, rows, wall };
