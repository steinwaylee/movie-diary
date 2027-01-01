"use strict";
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const cn = {
  Drama: "剧情",
  Comedy: "喜剧",
  Adventure: "冒险",
  "Science Fiction": "科幻",
  Thriller: "惊悚",
  Action: "动作",
  Crime: "犯罪",
  Fantasy: "奇幻",
  Romance: "爱情",
  Horror: "恐怖",
  Animation: "动画",
  Family: "家庭",
  Mystery: "悬疑",
  History: "历史",
  Music: "音乐",
  War: "战争",
  Western: "西部",
  Documentary: "纪录片",
  USA: "美国",
  "United Arab Emirates": "阿联酋",
  China: "中国大陆",
  UK: "英国",
  France: "法国",
  Germany: "德国",
  Japan: "日本",
  Italy: "意大利",
  "Hong Kong": "中国香港",
  Cyprus: "塞浦路斯",
  Brazil: "巴西",
  "South Korea": "韩国",
  Finland: "芬兰",
  Ireland: "爱尔兰",
  Israel: "以色列",
  Canada: "加拿大",
  Australia: "澳大利亚",
  Romania: "罗马尼亚",
  Norway: "挪威",
  Denmark: "丹麦",
  Sweden: "瑞典",
  Poland: "波兰",
  Spain: "西班牙",
  Qatar: "卡塔尔",
  Latvia: "拉脱维亚",
  Switzerland: "瑞士",
  Turkey: "土耳其",
  Belgium: "比利时",
};
const names = (a) => a.map((v) => cn[v] || v).join(" · "),
  avg = (a) =>
    !a.length
      ? "—"
      : (a.reduce((s, x) => s + x.rating, 0) / a.length).toFixed(2);
const fullName = (x) => x.title + " · " + x.zh;
function paintStars(el, r) {
  el.className = "filmStars";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", r + " 星，满分 5 星");
  el.title = r + " / 5";
  el.textContent = "★".repeat(Math.floor(r)) + (r % 1 ? "½" : "");
}
function addTitle(el, x) {
  el.textContent = x.title;
  const line = document.createElement("span");
  line.className = "zh";
  line.lang = "zh-CN";
  line.textContent = x.zh;
  el.append(line);
  if (el.tagName === "B") {
    const stars = document.createElement("span");
    paintStars(stars, x.rating);
    el.append(stars);
  }
}

// Resolve shared assets from js/app.js for both the homepage and /YYYY/.
const siteRoot = new URL("../", document.currentScript.src);

function loadYear() {
  const years = [...window.movieYears].sort((a, b) => b - a);
  const archive = document.documentElement.dataset.year;
  const requested = Number(
    archive || new URLSearchParams(location.search).get("year"),
  );
  if (archive && !years.includes(requested)) {
    $("#error").hidden = false;
    $("#error").textContent = "找不到这个年份的观影记录。";
    return;
  }
  const year = years.includes(requested) ? requested : years[0];
  const picker = $("#yearPicker");
  years.forEach((y) => picker.add(new Option(y + " 年", y, false, y === year)));
  picker.hidden = years.length === 1;
  picker.onchange = () => {
    const entry = location.protocol === "file:" ? "index.html" : "";
    const target = new URL(picker.value + "/" + entry, siteRoot);
    target.hash = location.hash;
    location.assign(target);
  };
  const script = document.createElement("script");
  script.src = new URL("data/" + year + ".js", siteRoot).href;
  script.onload = () => {
    try {
      start(year, window.movieReport);
    } catch (e) {
      console.error(e);
      fail();
    }
  };
  script.onerror = fail;
  function fail() {
    $("#error").hidden = false;
    $("#error").textContent =
      year + " 年的观影资料暂时无法显示，请检查年度文件。";
  }
  document.head.append(script);
}

function start(year, report) {
  const poster = (x) =>
    new URL("assets/posters/" + x.id + ".jpg", siteRoot).href;
  const films = report.films
    .map((x) => ({
      ...x,
      monthNumber: Number(x.date.slice(0, 2)),
      pic: poster(x),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const plans = (report.plans || []).map((x) => ({ ...x, pic: poster(x) }));
  const byId = new Map([...films, ...plans].map((x) => [x.id, x]));
  const items = (ids) => (ids || []).map((id) => byId.get(id));
  const diary = setupDiary({ year, films, report });
  const stats = setupStats(year, films, diary);
  document.title = year + " · 观影手记";
  all(".yearLabel,#year").forEach((el) => (el.textContent = year));
  $("#list h2").textContent = films.length + " 部电影";
  const featured = items(
    report.cover?.length ? report.cover : films.slice(0, 5).map((x) => x.id),
  );
  $(".stage").classList.toggle("compact", featured.length !== 5);
  featured.forEach((x, i) => {
    const button = document.createElement("button"),
      im = new Image();
    im.src = x.pic;
    im.alt = button.title = fullName(x);
    button.append(im);
    button.onclick = () => diary.show(featured, i);
    $(".stage").append(button);
  });
  const winner = byId.get(report.winner);
  if (winner) {
    const button = $("#winner");
    button.hidden = false;
    button.innerHTML = '<span>年度电影</span><span class="zh"></span>';
    button.firstChild.after(winner.title);
    button.querySelector(".zh").textContent = winner.zh;
    button.onclick = () =>
      featured.includes(winner)
        ? diary.show(featured, featured.indexOf(winner))
        : diary.show([winner], 0);
  }
  const picks = items(report.picks);
  const special = items(report.recommended);
  const screenings = items(report.screenings?.ids);
  const stars = films.filter((x) => x.rating === 5);
  $("#ten").hidden =
    !picks.length && !stars.length && !special.length && !screenings.length;
  $('a[href="#ten"]').hidden = $("#ten").hidden;
  $("#range").textContent = year - 1 + " – " + year;
  $("#picksTitle").textContent = $('a[href="#ten"]').textContent =
    picks.length === 10 ? "年度十佳" : "年度精选";
  $("#ranking").hidden = !picks.length;
  diary.draw($("#ranking"), picks, false, true);
  $(".also").hidden = !special.length;
  if (special.length) $(".also").innerHTML = "<b>特别推荐</b>";
  special.forEach((x, i) => {
    const b = document.createElement("button");
    addTitle(b, x);
    b.onclick = () => diary.show(special, i);
    $(".also").append(b);
  });
  if (screenings.length) {
    $("#format").textContent = report.screenings.format;
    $("#venue").textContent = report.screenings.venue;
    screenings.sort((a, b) => a.date.localeCompare(b.date));
    screenings.forEach((film, i) => {
      const button = document.createElement("button");
      button.className = "movie";
      button.innerHTML =
        '<span class="cover"><img loading="lazy"></span><span class="date"></span><span></span>';
      const poster = button.querySelector("img");
      poster.src = film.pic;
      poster.alt = fullName(film);
      button.querySelector(".date").textContent = film.date;
      paintStars(button.lastElementChild, film.rating);
      button.onclick = () => diary.show(screenings, i);
      $("#screeningFilms").append(button);
    });
    $("#screenings").hidden = false;
  }
  $("#starlog").hidden = !stars.length;
  $("#starlog h3").textContent = stars.length + " 部五星电影";
  $("#starlog .intro").textContent = report.starNote || "";
  diary.draw($("#favs"), stars, true);
  plans.forEach(renderPlan);
  const fill = (text) => text.replace(/\{(\w+)\}/g, (_, k) => stats[k] ?? "");
  setupStory(
    (report.stories || []).map((s) => ({
      movie: byId.get(s.id),
      headline: fill(s.headline),
      title: fill(s.title),
      text: fill(s.text),
    })),
  );
  diary.render();
  if (location.hash)
    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ behavior: "instant" });
}

function renderPlan(x) {
  const card = document.createElement("aside");
  card.className = "plan";
  card.innerHTML =
    '<img alt=""><div><b></b><h3><span></span></h3><p>待观影后评分，暂未计入年度统计。</p></div><div class="sources"></div>';
  card.querySelector("img").src = x.pic;
  card.querySelector("b").textContent = x.date + " · 计划观看";
  card.querySelector("h3").prepend(x.zh + " ");
  card.querySelector("span").textContent = x.title;
  for (const [name, url] of [
    ["TMDB", "https://www.themoviedb.org/movie/" + x.id],
    ["豆瓣", x.douban],
  ]) {
    if (!url) continue;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = name + " ↗";
    card.querySelector(".sources").append(a);
  }
  $("#plans").append(card);
}
loadYear();
