// Pure helpers shared by the static site and the offline tools.
const movieYear = (() => {
  function chronological(films) {
    return [...films].sort((a, b) => a.date.localeCompare(b.date));
  }

  function average(films) {
    if (!films.length) return "—";
    return (films.reduce((n, x) => n + x.rating, 0) / films.length).toFixed(2);
  }

  function duration(films) {
    const total = films.reduce((n, x) => n + x.minutes, 0);
    return { total, hours: Math.floor(total / 60), minutes: total % 60 };
  }

  function stars(rating) {
    return "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
  }

  function eligible(year, film) {
    return film.year === year || film.year === year - 1;
  }

  function coverIds(year, { films, cover, winner, picks = [] }) {
    if (cover?.length) return cover;
    const recent = chronological(films).filter((x) => eligible(year, x));
    const recentIds = new Set(recent.map((x) => x.id));
    const hero = recentIds.has(winner) ? winner : null;
    const ids = [
      ...new Set([...picks.filter((id) => recentIds.has(id)), ...recentIds]),
    ]
      .filter((id) => id !== hero)
      .slice(0, hero ? 4 : 5);
    if (hero) ids.splice(Math.ceil(ids.length / 2), 0, hero);
    return ids;
  }

  function calendar(year, films) {
    const months = Array.from({ length: 12 }, () => []);
    const days = Array.from({ length: 7 }, () => new Set());
    let weekend = 0;
    for (const film of films) {
      const [month, date] = film.date.split(".").map(Number);
      const weekday = new Date(Date.UTC(year, month - 1, date)).getUTCDay();
      months[month - 1].push(film);
      days[weekday].add(film.date);
      if (weekday === 0 || weekday === 6) weekend++;
    }
    const { hours, minutes } = duration(films);
    const variables = {
      count: films.length,
      hours,
      minutes,
      sundays: days[0].size,
    };
    months.forEach((group, i) => {
      variables["month" + (i + 1) + "Mean"] = average(group);
    });
    variables.novemberMean = variables.month11Mean; // Compatibility with older stories.
    return {
      months,
      weekend,
      daysSeen: days.reduce((n, d) => n + d.size, 0),
      variables,
    };
  }

  return {
    chronological,
    average,
    duration,
    stars,
    eligible,
    coverIds,
    calendar,
  };
})();
if (typeof module !== "undefined") module.exports = movieYear;
