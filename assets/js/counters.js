// Total download counters: lifetime + past 30 days.
// Per-file clicks are still recorded by counter-worker; the page displays only totals.
// Leave COUNTER_API_BASE empty until the Worker is deployed; counts then
// show —, never invented numbers. GitHub cannot supply these counts for
// the current repo-file downloads: only Release assets get a (lifetime
// only) download_count, with no past-30-days breakdown. See README.md.
const COUNTER_API_BASE = "";
(function () {
  "use strict";
  const fmt = (n) => Number.isFinite(n) ? n.toLocaleString() : "—";
  const fileKeys = {
    "crimson-injector-2.2.82.exe": "injector",
    "crimson-client-4.6.3+26.4.jar": "jar-26.4",
    "crimson-client-4.6.3+26.3.jar": "jar-26.3",
    "crimson-client-4.6.3+26.2.jar": "jar-26.2",
    "crimson-client-4.6.3-source.zip": "source"
  };

  function totalsFrom(data) {
    if (data && data.total) return data.total;
    const total = { lifetime: 0, last30Days: 0 };
    Object.values((data && data.files) || {}).forEach((file) => {
      total.lifetime += Number(file.lifetime) || 0;
      total.last30Days += Number(file.last30Days) || 0;
    });
    return total;
  }

  async function loadCounts() {
    if (!COUNTER_API_BASE) return;
    try {
      const r = await fetch(COUNTER_API_BASE + "/counts", { headers: { accept: "application/json" } });
      if (!r.ok) return;
      const total = totalsFrom(await r.json());
      const lifetime = document.querySelector("[data-total-lifetime]");
      const last30Days = document.querySelector("[data-total-30d]");
      if (lifetime) lifetime.textContent = fmt(total.lifetime);
      if (last30Days) last30Days.textContent = fmt(total.last30Days);
    } catch (e) { /* counts stay — */ }
  }

  document.querySelectorAll('a[href^="downloads/"]').forEach((link) => {
    const filename = decodeURIComponent(link.getAttribute("href").split("/").pop() || "");
    const file = fileKeys[filename];
    if (!file) return;
    link.addEventListener("click", () => {
      if (!COUNTER_API_BASE) return;
      try {
        fetch(COUNTER_API_BASE + "/download?file=" + encodeURIComponent(file), {
          method: "POST",
          keepalive: true
        });
      } catch (e) {}
    });
  });

  loadCounts();
})();
