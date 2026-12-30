function setupStats(
  year,
  films,
  { month, genre, score, region, show, filter, q },
) {
  const count = films.length,
    total = films.reduce((s, x) => s + x.minutes, 0);
  const hours = Math.floor(total / 60),
    minutes = total % 60;
  const dates = films.map(
    (x) => new Date(year, x.monthNumber - 1, +x.date.slice(-2)),
  );
  const weekdays = Array.from(
    { length: 7 },
    (_, i) => dates.filter((d) => d.getDay() === i).length,
  );
  const busiest = weekdays.indexOf(Math.max(...weekdays));
  const weekend = weekdays[0] + weekdays[6];
  const months = Array.from({ length: 12 }, (_, i) =>
    films.filter((x) => x.monthNumber === i + 1),
  );
  const peak = Math.max(...months.map((a) => a.length));
  const active = months.flatMap((a, i) => (a.length === peak ? [i + 1] : []));
  const best = months
    .filter((a) => a.length)
    .sort((a, b) => avg(b) - avg(a))[0];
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
  $("#rhythm h2").textContent =
    "星期" + "日一二三四五六"[busiest] + "，最常看电影";
  $("#rhythm .intro").textContent =
    "周六和周日共看了 " +
    weekend +
    " 部，占全年 " +
    Math.round((100 * weekend) / count) +
    "%。" +
    active.join(" 月、") +
    " 月看得最多，" +
    peak +
    " 部。" +
    best[0].monthNumber +
    " 月的平均分最高，达到 " +
    avg(best) +
    " 星。";
  const recent = films.filter((x) => x.year === year),
    older = films.filter((x) => x.year < year);
  const earliest = films.reduce((a, b) => (a.year <= b.year ? a : b));
  $("#taste h2").textContent =
    recent.length > older.length && older.length && +avg(recent) < +avg(older)
      ? "新片看得多，旧片分更高"
      : "这一年的选片与评分";
  $("#taste .intro").textContent =
    (recent.length
      ? year +
        " 年出品的 " +
        recent.length +
        " 部电影，平均 " +
        avg(recent) +
        " 星。"
      : "") +
    (older.length
      ? "往年作品共 " + older.length + " 部，平均 " + avg(older) + " 星。"
      : "") +
    "年代最早的是 " +
    earliest.year +
    " 年的《" +
    earliest.zh +
    "》。";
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
  caption(
    "#ratings",
    "最常给出 " + scores[0][0] + " 星",
    "共 " +
      scores[0][1] +
      " 部，占全年 " +
      Math.round((scores[0][1] * 100) / count) +
      "%。",
  );
  for (const [id, options, el, field] of [
    ["#genres", genres, genre, "genres"],
    ["#regions", regions, region, "regions"],
  ]) {
    graph(id, options, el);
    const key = options[0][0],
      group = films.filter((x) => x[field].includes(key));
    caption(
      id,
      field === "genres"
        ? "最常看" + (cn[key] || key) + "片"
        : options.length + " 个出品国家和地区",
      (cn[key] || key) +
        "共 " +
        group.length +
        " 部，平均 " +
        avg(group) +
        " 星，其中 " +
        group.filter((x) => x.rating === 5).length +
        " 部五星。",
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
    "多次遇见的导演",
    pairs.size ? "右侧为作品平均分。" : "今年每位导演只看了一部作品。",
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
    sundays: weekdays[0],
    novemberMean: avg(months[10]),
  };
}
