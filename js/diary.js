function setupDiary({ year, films, report }) {
  const detail = $("#detail");
  let group = [],
    index = 0;
  function show(items, n) {
    group = items;
    index = (n + items.length) % items.length;
    const x = items[index];
    $("#big").src = x.pic;
    $("#big").alt = fullName(x);
    addTitle($("#title"), x);
    $("#date").textContent =
      (x.id === report.winner ? "年度电影 · " : "") +
      year +
      "." +
      x.date +
      " 观看";
    paintStars($("#rating"), x.rating);
    $("#meta").textContent =
      x.year + " 年 · " + x.minutes + " 分钟 · " + names(x.genres);
    $("#director").textContent = "导演　" + x.directors.join(" / ");
    $("#where").textContent = "出品　" + names(x.regions);
    $("#db").href = x.douban;
    $("#db").textContent = x.douban.includes("/subject/")
      ? "豆瓣 ↗"
      : "豆瓣搜索 ↗";
    $("#lb").href = x.letterboxd;
    $("#tmdb").href =
      "https://www.themoviedb.org/movie/" + x.id + "?language=en-US";
    $("#counter").textContent = index + 1 + " / " + items.length;
    $(".steps").style.display = items.length > 1 ? "flex" : "none";
    if (!detail.open) detail.showModal();
    $(".film-copy").scrollTop = 0;
  }
  $("#prev").onclick = () => show(group, index - 1);
  $("#next").onclick = () => show(group, index + 1);
  $(".close").onclick = () => detail.close();
  detail.onclick = (e) => {
    if (e.target === detail) detail.close();
  };
  detail.onkeydown = (e) => {
    if (e.key === "ArrowRight") show(group, index + 1);
    if (e.key === "ArrowLeft") show(group, index - 1);
  };
  $("#random").onclick = () =>
    show(films, Math.floor(Math.random() * films.length));
  function draw(node, items, rows = false, highlight = false) {
    node.replaceChildren();
    node.className = rows ? "rows" : "posters";
    items.forEach((x, i) => {
      const b = document.createElement("button");
      b.className = "movie";
      b.onclick = () => show(items, i);
      b.innerHTML =
        (rows ? '<img alt="">' : '<span class="cover"><img alt=""></span>') +
        '<b></b><span class="date">' +
        x.date +
        " 观看 · " +
        x.year +
        "</span>";
      b.querySelector("img").loading = "lazy";
      b.querySelector("img").src = x.pic;
      addTitle(b.querySelector("b"), x);
      if (highlight && report.winner === x.id) {
        const badge = document.createElement("span");
        badge.className = "rank";
        badge.textContent = "年度电影";
        b.querySelector(".cover").append(badge);
      }
      node.append(b);
    });
  }
  const q = $("#list input"),
    month = $("#month"),
    score = $("#score"),
    genre = $("#genre"),
    region = $("#region"),
    sort = $("#sort");
  let rows = false;
  function render() {
    const a = films.filter(
      (x) =>
        (!month.value || x.monthNumber == month.value) &&
        (!score.value ||
          (score.value === "4+" ? x.rating >= 4 : x.rating == score.value)) &&
        (!genre.value || x.genres.includes(genre.value)) &&
        (!region.value || x.regions.includes(region.value)) &&
        [
          x.title,
          x.zh,
          x.year,
          ...x.directors,
          ...x.genres.map((v) => cn[v] || v),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.value.trim().toLowerCase()),
    );
    if (sort.selectedIndex === 0) a.reverse();
    if (sort.selectedIndex === 2) a.sort((a, b) => b.rating - a.rating);
    if (sort.selectedIndex === 3) a.sort((a, b) => b.minutes - a.minutes);
    if (sort.selectedIndex === 4) a.sort((a, b) => a.year - b.year);
    all(".tools select").forEach((s) =>
      s.classList.toggle("active", !!s.selectedIndex),
    );
    $("#count").textContent =
      a.length +
      " / " +
      films.length +
      " 部" +
      (a.length ? "　均分 " + avg(a) : "");
    draw($("#films"), a, rows);
    if (!a.length)
      $("#films").innerHTML =
        '<p style="grid-column:1/-1">没有匹配的电影，请重置筛选。</p>';
    $("#rows").classList.toggle("on", rows);
    $("#wall").classList.toggle("on", !rows);
  }
  function clearAll() {
    q.value = "";
    all(".tools select").forEach((s) => (s.selectedIndex = 0));
  }
  function filter(el, v) {
    clearAll();
    el.value = v;
    render();
    $("#list").scrollIntoView();
  }
  $("#reset").onclick = () => {
    clearAll();
    render();
  };
  $("#rows").onclick = () => {
    rows = true;
    render();
  };
  $("#wall").onclick = () => {
    rows = false;
    render();
  };
  all(".tools input,.tools select").forEach((el) => (el.oninput = render));

  return { show, draw, filter, render, q, score, genre, region, month };
}
