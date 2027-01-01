function setupStats(
  year,
  films,
  { month, genre, score, region, show, filter, q },
) {
  const count = films.length,
    total = films.reduce((s, x) => s + x.minutes, 0);
  const hours = Math.floor(total / 60),
    minutes = total % 60;
  const weekday = (film) =>
    new Date(year, film.monthNumber - 1, +film.date.slice(-2)).getDay();
  const weekend = films.filter((film) => [0, 6].includes(weekday(film))).length;
  const daysSeen = (group) => new Set(group.map((film) => film.date)).size;
  const months = Array.from({ length: 12 }, (_, i) =>
    films.filter((x) => x.monthNumber === i + 1),
  );
  const peak = Math.max(...months.map((a) => a.length));
  const active = months.flatMap((a, i) => (a.length === peak ? [i + 1] : []));
  const monthMeans = months.map((a) =>
    a.length ? a.reduce((sum, film) => sum + film.rating, 0) / a.length : 0,
  );
  const bestMean = Math.max(...monthMeans);
  const bestMonths = monthMeans.flatMap((mean, i) =>
    mean === bestMean ? [i + 1] : [],
  );
  $("#summary").textContent =
    count + " 部电影，" + hours + " 小时 " + minutes + " 分钟";
  for (const [value, unit, label] of [
    [count, "部", "全年观影"],
    [hours, "小时 " + minutes + " 分", "累计片长"],
    [avg(films), "/ 5", "平均评分"],
    [films.filter((x) => x.rating >= 4).length, "部", "四星及以上"],
  ]) {
    const div = document.createElement("div");
    div.className = "metric";
    div.innerHTML =
      "<b>" + value + "</b><span>" + unit + "</span><p>" + label + "</p>";
    $(".metrics").append(div);
  }
  // Keep each comparison together when the summary wraps on a small screen.
  function facts(selector, parts) {
    const node = $(selector);
    for (const fact of parts.filter(Boolean)) {
      const span = document.createElement("span");
      span.textContent = fact;
      node.append(span);
    }
  }
  $("#rhythm h2").textContent = daysSeen(films) + " 个观影日";
  facts("#rhythm .intro", [
    "周末 " + weekend + " 部，占 " + Math.round((100 * weekend) / count) + "%",
    "单月最多 " + peak + " 部（" + active.join("、") + " 月）",
    "最高月均分 " +
      bestMean.toFixed(2) +
      " 星（" +
      bestMonths.join("、") +
      " 月）",
  ]);

  const recent = films.filter((x) => x.year === year),
    older = films.filter((x) => x.year < year);
  const earliest = films.reduce((a, b) => (a.year <= b.year ? a : b));
  facts("#taste .intro", [
    recent.length &&
      year + " 年新片 " + recent.length + " 部，均分 " + avg(recent) + " 星",
    older.length &&
      "往年作品 " + older.length + " 部，均分 " + avg(older) + " 星",
    older.length &&
      "最早的一部是《" + earliest.zh + "》（" + earliest.year + "）",
  ]);
  const axis = document.createElement("div");
  axis.className = "month axis";
  axis.innerHTML =
    "<span>月</span>" +
    Array.from(
      { length: 31 },
      (_, i) =>
        "<span>" +
        ([0, 4, 9, 14, 19, 24, 30].includes(i) ? i + 1 : "") +
        "</span>",
    ).join("") +
    "<span>部</span>";
  $("#calendar").before(axis);
  for (let m = 1; m <= 12; m++) {
    month.add(new Option(m + " 月", m));
    const a = months[m - 1],
      row = document.createElement("div");
    row.className = "month";
    row.innerHTML = "<button>" + m + "月</button>";
    row.firstChild.onclick = () => filter(month, m);
    row.firstChild.title = a.length + " 部 · 均分 " + avg(a);
    for (let i = 1; i <= 31; i++) {
      const same = a.filter((x) => +x.date.slice(-2) === i);
      const x = same[0];
      const el = document.createElement(x ? "button" : "span");
      el.className =
        "day " +
        (x
          ? x.rating == 5
            ? "high"
            : x.rating > 3
              ? "mid"
              : "low"
          : i > new Date(year, m, 0).getDate()
            ? "off"
            : "");
      if (x) {
        el.title = same
          .map((f) => f.date + " · " + fullName(f) + " · " + f.rating + " 星")
          .join(" / ");
        el.setAttribute("aria-label", el.title);
        el.onclick = () =>
          same.length > 1 ? show(same, 0) : show(films, films.indexOf(x));
      }
      row.append(el);
    }
    row.insertAdjacentHTML("beforeend", "<span>" + a.length + "</span>");
    $("#calendar").append(row);
  }
  function counts(k) {
    const v = new Map();
    for (const x of films)
      for (const i of [].concat(x[k])) v.set(i, (v.get(i) || 0) + 1);
    return [...v].sort((a, b) => b[1] - a[1]);
  }
  function graph(id, options, el) {
    const max = Math.max(...options.map((x) => x[1]));
    options.forEach(([k, n], i) => {
      const name = typeof k === "number" ? k + " 星" : cn[k] || k;
      el.add(new Option(name, k));
      if (i >= 7 && el !== score) return;
      const b = document.createElement("button");
      b.className = "bar";
      b.innerHTML =
        '<span></span><i><u style="width:' +
        (n / max) * 100 +
        '%"></u></i><b>' +
        n +
        "</b>";
      b.firstChild.textContent = name;
      b.onclick = () => filter(el, k);
      $(id).append(b);
    });
  }
  const scores = counts("rating"),
    genres = counts("genres"),
    regions = counts("regions");
  function caption(id, title, note) {
    const panel = $(id).parentElement;
    panel.querySelector("h3").textContent = title;
    panel.querySelector("p").textContent = note;
  }
  graph(
    "#ratings",
    [...scores].sort((a, b) => b[0] - a[0]),
    score,
  );
  const [rating, frequency] = scores[0];
  caption(
    "#ratings",
    "评分分布",
    rating +
      " 星 · " +
      frequency +
      " 部（" +
      Math.round((frequency * 100) / count) +
      "%）",
  );
  for (const [id, options, el, field] of [
    ["#genres", genres, genre, "genres"],
    ["#regions", regions, region, "regions"],
  ]) {
    graph(id, options, el);
    const key = options[0][0],
      group = films.filter((x) => x[field].includes(key));
    const label = field === "genres" ? "影片类型" : "出品地";
    const unit = field === "genres" ? " 类" : " 个国家和地区";
    caption(
      id,
      label,
      options.length +
        unit +
        " · " +
        (cn[key] || key) +
        " " +
        group.length +
        " 部 · 均分 " +
        avg(group) +
        " 星",
    );
  }
  const pairs = new Map();
  for (const [name, n] of counts("directors").filter((x) => x[1] > 1)) {
    const a = films.filter((x) => x.directors.includes(name)),
      key = a.map((x) => x.id).join(",");
    if (!pairs.has(key)) pairs.set(key, { a, names: [] });
    pairs.get(key).names.push(name);
  }
  caption(
    "#directors",
    "导演",
    pairs.size ? "每位至少 2 部 · 右侧为均分" : "每位导演各 1 部",
  );
  for (const { a, names } of pairs.values()) {
    const b = document.createElement("button");
    b.innerHTML =
      '<img alt=""><img alt=""><b></b><span>★ ' + avg(a) + "</span>";
    b.querySelector("b").textContent = names.join(" / ");
    b.querySelectorAll("img").forEach((im, i) => (im.src = a[i].pic));
    b.title = a.map(fullName).join(" / ");
    b.onclick = () => filter(q, names[0]);
    $(".directors").append(b);
  }
  return {
    count,
    hours,
    minutes,
    sundays: daysSeen(films.filter((film) => weekday(film) === 0)),
    novemberMean: avg(months[10]),
  };
}
