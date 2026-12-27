// Download counters: lifetime + past 30 days via counter-worker (Cloudflare Worker + KV).
// Leave COUNTER_API_BASE empty until deployed; counts then show \u2014, never invented numbers.
const COUNTER_API_BASE = "";
(function () {
  "use strict";
  const fmt = (n) => Number.isFinite(n) ? n.toLocaleString() : "\u2014";
  async function loadCounts() {
    if (!COUNTER_API_BASE) return;
    try {
      const r = await fetch(COUNTER_API_BASE + "/counts", { headers: { accept: "application/json" } });
      if (!r.ok) return;
      const data = await r.json();
      document.querySelectorAll("[data-counter]").forEach((el) => {
        const f = data.files && data.files[el.dataset.counter];
        if (!f) return;
        const l = el.querySelector("[data-count-lifetime]"), d = el.querySelector("[data-count-30d]");
        if (l) l.textContent = fmt(f.lifetime);
        if (d) d.textContent = fmt(f.last30Days);
      });
    } catch (e) { /* counts stay \u2014 */ }
  }
  document.querySelectorAll("[data-counter]").forEach((el) => {
    const card = el.closest("article");
    const link = card && card.querySelector('a[href^="downloads/"]');
    if (!link) return;
    link.addEventListener("click", () => {
      if (!COUNTER_API_BASE) return;
      try { fetch(COUNTER_API_BASE + "/download?file=" + encodeURIComponent(el.dataset.counter), { method: "POST", keepalive: true }); } catch (e) {}
    });
  });
  loadCounts();
})();
