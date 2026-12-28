// Total download counter: GitHub Releases only.
// Downloads are hosted as assets on GitHub Releases (tag v4.7.1), and GitHub
// counts downloads per release asset. This script fetches the public
// Releases API (no key, no backend) and sums every asset's download_count
// across all releases into the lifetime total shown on the page.
// GitHub only provides a lifetime total — there is no past-30-days
// breakdown — so the page makes no 30-day claim.
// (The old Cloudflare counter-worker/ backend is retired and unused.)
// The API response is cached in sessionStorage for 10 minutes to stay
// well under the unauthenticated rate limit; on any failure the counter
// keeps showing — rather than an invented number.
(function () {
  "use strict";
  var API_URL = "https://api.github.com/repos/RandomCoderMC/Crimson-Client/releases";
  var CACHE_KEY = "crimson-release-downloads";
  var CACHE_MS = 10 * 60 * 1000;

  function fmt(n) {
    return Number.isFinite(n) ? n.toLocaleString() : "—";
  }

  function lifetimeFrom(releases) {
    var total = 0;
    (releases || []).forEach(function (release) {
      (release.assets || []).forEach(function (asset) {
        total += Number(asset.download_count) || 0;
      });
    });
    return total;
  }

  function show(lifetime) {
    var el = document.querySelector("[data-total-lifetime]");
    if (el) el.textContent = fmt(lifetime);
  }

  function cachedLifetime() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var entry = JSON.parse(raw);
      if (!entry || typeof entry.at !== "number" || typeof entry.total !== "number") return null;
      if (Date.now() - entry.at > CACHE_MS) return null;
      return entry.total;
    } catch (e) {
      return null;
    }
  }

  async function loadCounts() {
    var cached = cachedLifetime();
    if (cached !== null) {
      show(cached);
      return;
    }
    try {
      var r = await fetch(API_URL, { headers: { accept: "application/vnd.github+json" } });
      if (!r.ok) return;
      var total = lifetimeFrom(await r.json());
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), total: total }));
      } catch (e) { /* cache is best-effort */ }
      show(total);
    } catch (e) { /* count stays — */ }
  }

  loadCounts();
})();
