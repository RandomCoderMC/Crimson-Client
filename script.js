// Set this to your deployed Cloudflare Worker URL, for example:
// const COUNTER_API_BASE = "https://crimson-download-counter.your-subdomain.workers.dev";
// Leave empty until the counter is deployed. The page then shows — for counts
// and downloads still work normally.
const COUNTER_API_BASE = "";

const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

function formatCount(value) {
  return Number.isFinite(value) ? new Intl.NumberFormat().format(value) : "—";
}

async function loadCounts() {
  if (!COUNTER_API_BASE) return;
  try {
    const response = await fetch(`${COUNTER_API_BASE}/counts`, { headers: { accept: "application/json" } });
    if (!response.ok) return;
    const data = await response.json();
    document.querySelectorAll("[data-download-file]").forEach((link) => {
      const file = link.dataset.downloadFile;
      const article = link.closest(".download");
      if (!article || !data.files || !data.files[file]) return;
      const lifetime = article.querySelector("[data-count-lifetime]");
      const last30 = article.querySelector("[data-count-30d]");
      if (lifetime) lifetime.textContent = formatCount(data.files[file].lifetime);
      if (last30) last30.textContent = formatCount(data.files[file].last30Days);
    });
  } catch {
    // Counts are optional. Leave the — placeholders in place.
  }
}

document.querySelectorAll("[data-download-file]").forEach((link) => {
  link.addEventListener("click", () => {
    if (!COUNTER_API_BASE) return;
    const file = encodeURIComponent(link.dataset.downloadFile);
    try {
      fetch(`${COUNTER_API_BASE}/download?file=${file}`, {
        method: "POST",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: "{}"
      }).catch(() => {});
    } catch {
      // Best effort only. Never block the actual file download.
    }
  });
});

loadCounts();


// Reviews: local-only until a review backend is connected. No fake testimonials.
(() => {
  const form = document.getElementById("reviewForm");
  const list = document.getElementById("reviewsList");
  const empty = document.querySelector(".reviews-empty");
  if (!form || !list) return;
  const key = "crimson-reviews";
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const load = () => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
  const render = () => {
    const reviews = load();
    if (empty) empty.hidden = reviews.length > 0;
    list.innerHTML = reviews.map((r) => `<article class="review-card"><h3>${esc(r.name)}</h3><p>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</p><p>${esc(r.review)}</p></article>`).join("");
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const reviews = load();
    reviews.unshift({ name: String(data.get("name")).trim(), rating: Number(data.get("rating")), review: String(data.get("review")).trim(), date: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(reviews.slice(0, 50)));
    form.reset();
    render();
  });
  render();
})();
