(() => {
  const STORAGE_KEY = "crimson-theme";
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  const meta = document.querySelector('meta[name="theme-color"]');

  const apply = (theme) => {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    if (meta) meta.setAttribute("content", theme === "light" ? "#fff7f0" : "#0b0606");
    if (toggle) {
      const isLight = theme === "light";
      toggle.setAttribute("aria-pressed", String(isLight));
      toggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
      toggle.title = isLight ? "Switch to dark mode" : "Switch to light mode";
      const label = toggle.querySelector(".theme-toggle-label");
      if (label) label.textContent = isLight ? "Dark" : "Light";
    }
  };

  apply(root.dataset.theme === "light" ? "light" : "dark");

  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      apply(next);
      try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    });
  }

  /* Default is always dark when there is no saved choice; the system
     color scheme is intentionally ignored. The toggle saves the
     visitor's light/dark choice for future visits. */
})();
