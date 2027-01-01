const { duration, stars } = require("../../js/year.js");
const { rows, wall } = require("./layout.cjs");

const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const poster = (film) => "../../assets/posters/" + film.id + ".jpg";
const slate = '<img class="slate" src="../../assets/film-slate.svg">';
const heading = (year) => "<div>" + slate + "<b>" + year + "</b>观影手记</div>";
function runtime(films) {
  const { hours, minutes } = duration(films);
  return hours + " 小时 " + minutes + " 分钟";
}
function overview(films, { year, report, qr }) {
  const { columns, lines, tiles } = wall(films, report);
  const images = tiles.map(
    ({ film, x, y, size, width }) =>
      `<img src="${poster(film)}" style="left:${(100 * x) / columns}%;top:${(100 * y) / lines}%;width:${(100 * width) / columns}%;height:${(100 * size) / lines}%">`,
  );
  return `<header>${heading(year)}<span><strong>${films.length} 部电影</strong>　/　${runtime(films)}</span>${qr}</header>
  <section style="--columns:${columns};--lines:${lines}">${images.join("")}</section>`;
}

function diary(films) {
  const lines = Math.max(1, Math.round(Math.sqrt(films.length * 0.6)));
  const columns = Math.ceil(films.length / lines);
  const width = Math.min(900 / columns - 10, (880 / lines - 77) / 1.5);
  const entries = films.map(
    (f) => `
    <article><img class="art" src="${poster(f)}"><b class="fit">${escape(f.zh)}</b>
    <div>${f.date}<span>${stars(f.rating)}</span></div></article>`,
  );
  return `<header><div>${slate}${films[0].date}<em>—</em>${films.at(-1).date}</div>
    <span>${films.length} 部电影　·　${runtime(films)}</span></header>
    <section style="--columns:${columns};--width:${width}px">${entries.join("")}</section>`;
}

function special(films, { year, report }) {
  const { format, venue } = report.screenings;
  const holes = '<div class="holes">' + "<i></i>".repeat(29) + "</div>";
  const images = films.map((f) => `<img class="art" src="${poster(f)}">`);
  const captions = films.map(
    (f) => `<article><strong>${f.date}</strong>
    <b class="fit">${escape(f.zh)}</b><span class="fit">${escape(f.title)}</span></article>`,
  );
  const label = escape(format).replace(/ (\d+mm)$/, " <strong>$1</strong>");
  return `<header>${heading(year)}</header><h1 class="fit">${label}</h1>
    <p class="fit">${escape(venue)}<small>${films.length} 场　/　${duration(films).total} 分钟</small></p>
    <section><div class="reel">${holes}<div class="frames">${images.join("")}</div>${holes}</div>
    <div class="dates">${captions.join("")}</div></section>`;
}

const sprig =
  '<svg viewBox="0 0 22 32" fill="currentColor"><path d="M20 31Q-2 21 10 5" stroke="currentColor" fill="none" stroke-width="1.1"/><path d="M8 9Q7 3 14 .7Q13 7 8 9M6 15Q1 12 4 6Q8 11 6 15 M6 15Q6 10 13 8Q11 14 6 15M7 21Q1 20 .5 14Q6 16 7 21 M7 21Q6 16 11 14Q11 19 7 21M12 26Q5 27 2 22Q9 22 12 26M12 26Q7 22 13 19Q15 23 12 26 M18 30Q13 33 7 28Q13 27 18 30 M18 30Q13 27 16 23Q20 26 18 30"/></svg>';
function picks(films, { report, stills }) {
  const groups = rows(films, report.winner);
  function scene(f) {
    const hero = f.id === report.winner;
    const { src, focus = 50 } = stills[f.id] || {};
    const mark = hero
      ? "<small>" + sprig + "年度电影" + sprig + "</small>"
      : "";
    return `<figure class="${hero ? "winner" : ""}">
      <img src="${src ? escape(src) : poster(f)}" style="object-position:50% ${focus}%">
      <figcaption>${mark}<b class="fit">${escape(f.zh)}</b><i class="fit" lang="en">${escape(f.title)}</i></figcaption></figure>`;
  }
  return groups
    .map((group) => {
      const weight =
        group[0].id === report.winner ? 1.55 : group.length === 3 ? 0.95 : 1;
      return `<section style="flex:${weight}">${group.map(scene).join("")}</section>`;
    })
    .join("");
}

module.exports = { wall: overview, diary, special, picks };
