// Apply the saved preference before the first paint, independently of year data.
(() => {
  const key = "movie-diary.appearance";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  let preference = "light";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "dark" || saved === "system") preference = saved;
  } catch {
    // Storage may be disabled when opening the site from a local file.
  }

  function apply() {
    const dark =
      preference === "dark" || (preference === "system" && system.matches);
    root.dataset.theme = dark ? "dark" : "light";
    meta.content = dark ? "#101114" : "#ffffff";
  }
  apply();
  system.addEventListener("change", apply);

  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("appearance");
    picker.value = preference;
    picker.addEventListener("change", () => {
      preference = picker.value;
      apply();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // The selection still works for this page.
      }
    });
  });
})();
