function setupStory(slides) {
  if (!slides.length) {
    $("#play").hidden = true;
    return;
  }
  const story = $("#story"),
    slide = $(".slide");
  let cur = 0,
    elapsed = 0,
    start = 0,
    paused = false,
    raf;
  $(".tracks").innerHTML = "<i><u></u></i>".repeat(slides.length);
  const bars = all(".tracks u");
  function tick(t) {
    if (paused || !story.open) return;
    const ratio = Math.min(1, (elapsed + Math.max(t - start, 0)) / 7500);
    bars[cur].style.transform = "scaleX(" + ratio + ")";
    if (ratio >= 1) {
      if (cur === slides.length - 1) {
        paused = true;
        $("#pause").textContent = "重新播放";
        return;
      }
      return frame(cur + 1);
    }
    raf = requestAnimationFrame(tick);
  }
  function frame(n) {
    cancelAnimationFrame(raf);
    if (n >= slides.length) {
      story.close();
      return;
    }
    cur = Math.max(0, n);
    elapsed = 0;
    start = performance.now();
    const { movie, headline: value, title, text: desc } = slides[cur];
    $(".backdrop").src = $(".slide img").src = movie.pic;
    $(".slide img").alt = fullName(movie);
    $(".slide strong").textContent = value;
    $(".slide h3").textContent = title;
    $(".slide p").textContent = desc;
    bars.forEach(
      (b, i) => (b.style.transform = "scaleX(" + (i < cur ? 1 : 0) + ")"),
    );
    slide.classList.remove("go");
    void slide.offsetWidth;
    slide.classList.add("go");
    $("#pause").textContent = paused ? "继续" : "暂停";
    $("#forward").textContent = cur === slides.length - 1 ? "✓" : "→";
    if (!paused) raf = requestAnimationFrame(tick);
  }
  $("#play").onclick = () => {
    story.showModal();
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    frame(0);
  };
  $("#exit").onclick = () => story.close();
  story.onclose = () => cancelAnimationFrame(raf);
  $("#back").onclick = () => frame(cur - 1);
  $("#forward").onclick = () => frame(cur + 1);
  $("#pause").onclick = () => {
    if ($("#pause").textContent === "重新播放") {
      paused = false;
      frame(0);
      return;
    }
    if (!paused) {
      elapsed += performance.now() - start;
      cancelAnimationFrame(raf);
      paused = true;
    } else {
      start = performance.now();
      paused = false;
      raf = requestAnimationFrame(tick);
    }
    $("#pause").textContent = paused ? "继续" : "暂停";
  };
  story.onkeydown = (e) => {
    if (e.key === "ArrowRight") frame(cur + 1);
    if (e.key === "ArrowLeft") frame(cur - 1);
    if (e.key === " ") {
      e.preventDefault();
      $("#pause").click();
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && story.open && !paused) $("#pause").click();
  });
}
