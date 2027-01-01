/* Crimson Client website — interactions and GUI preview. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     Data
     ------------------------------------------------------------------------ */
  const MODULES = window.CRIMSON_MODULES || [];
  const CATEGORIES = window.CRIMSON_CATEGORIES || {};
  const ACCENTS = window.CRIMSON_ACCENT_THEMES || [];
  const FULL_THEMES = window.CRIMSON_FULL_THEMES || [];
  const BY_ID = new Map(MODULES.map((m) => [m.id, m]));

  /* Fresh-install state, matching the client: every module starts
     disabled and unfavorited until the user toggles it (states persist
     in the client config from there). */
  const INITIAL_ENABLED = [];
  const INITIAL_FAVS = [];
  /* Donut tab contains only these twelve modules, nothing else. */
  const DONUT_MODULES = ["autobasefinder", "autominer", "donutwheel", "donutmacroes", "rtpheatmap", "primechunkfinder", "fakescoreboard", "donutregions", "seedchunkfinder", "staffdetector", "activitymap", "servermap"];
  const isDonutModule = (m) => DONUT_MODULES.includes(m.id);

  /* ------------------------------------------------------------------------
     DOM references
     ------------------------------------------------------------------------ */
  const el = {
    html: document.documentElement,
    header: $("#siteHeader"),
    nav: $("#primaryNav"),
    navToggle: $("#navToggle"),
    embers: $("#embers"),
    stage: $("#guiStage"),
    window: $("#cgWindow"),
    search: $("#cgSearch"),
    master: $("#cgMaster"),
    masterState: $("#cgMasterState"),
    masterSwitch: $("#cgMasterSwitch"),
    gear: $("#cgGear"),
    tabs: $("#cgTabs"),
    tabTitle: $("#cgTabTitle"),
    tabMeta: $("#cgTabMeta"),
    scripting: $("#cgScripting"),
    grid: $("#cgGrid"),
    empty: $("#cgEmpty"),
    scrim: $("#cgScrim"),
    drawer: $("#cgDrawer"),
    drawerContent: $("#cgDrawerContent"),
    footerStatus: $("#cgFooterStatus"),
    footerKey: $(".cg-foot-key kbd"),
    popover: $("#cgMenuPopover"),
    modal: $("#cgModal"),
    modalCard: $("#cgModalCard"),
    toast: $("#cgToast"),
    mascot: $("#cgMascot"),
    reset: $("#cgReset"),
    catalogSearch: $("#moduleSearch"),
    catalogClear: $("#moduleSearchClear"),
    catalogFilter: $("#moduleFilter"),
    catalogCount: $("#moduleCount"),
    catalogReset: $("#moduleReset"),
    catalogGrid: $("#moduleGrid"),
    catalogEmpty: $("#moduleEmpty"),
    catalogEmptyReset: $("#moduleEmptyReset"),
    siteSearch: $("#siteSearch"),
    siteSearchInput: $("#siteSearchInput"),
    siteSearchClear: $("#siteSearchClear"),
    siteSearchResults: $("#siteSearchResults"),
    siteSearchStatus: $("#siteSearchStatus"),
    moduleDetail: $("#moduleDetail"),
    moduleDetailContent: $("#moduleDetailContent"),
    autobuilderDownload: $("#autobuilderDownload")
  };

  /* ------------------------------------------------------------------------
     Palette builders for the 23 accent themes
     ------------------------------------------------------------------------ */
  function hexToRgb(hex) {
    let h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }
  function rgba(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  function buildAccentPalette(theme) {
    const a = theme.accent;
    return {
      accent: a,
      bright: theme.bright,
      win: mix("#0e0708", a, 0.10),
      panel: mix("#11090a", a, 0.14),
      sideTop: mix("#120a0b", a, 0.17),
      sideBottom: mix("#0c0708", a, 0.09),
      card: mix("#140b0c", a, 0.18),
      cardHi: mix("#1a0e10", a, 0.27),
      border: mix("#4a3438", a, 0.32),
      text: "#f2eef0",
      dim: mix("#c4b0b3", a, 0.10),
      off: mix("#463a3e", a, 0.12),
      searchBg: mix("#0f0809", a, 0.07),
      chipBg: rgba(a, 0.27),
      chipText: theme.bright,
      sideText: mix("#d8c5c7", a, 0.10),
      sideActive: "#f7f3f5",
      sideActiveBg: rgba(a, 0.24),
      sideHover: rgba(a, 0.14),
      radius: "8px"
    };
  }

  const THEMES = [
    ...ACCENTS.map((t) => ({
      id: t.id, name: t.name, note: "Accent", type: "accent",
      accent: t.accent, bright: t.bright, palette: buildAccentPalette(t)
    })),
    ...FULL_THEMES.map((t) => ({
      id: t.id, name: t.name, note: t.note || "Full theme", type: "full",
      accent: t.palette.accent, bright: t.palette.accentBright || t.palette.bright, palette: t.palette
    }))
  ];
  const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));
  /* Distinct themes in the client (CrimsonTheme.values() = 26): the
     "Normal" full-theme card is the accent-theme state itself, not an
     additional theme, so it is not counted twice. */
  const THEME_TOTAL = ACCENTS.length + FULL_THEMES.length - 1;

  const CSS_VAR_ALIASES = { accent: "--cg-accent", bright: "--cg-accent-bright" };
  function cssVarName(key) {
    if (CSS_VAR_ALIASES[key]) return CSS_VAR_ALIASES[key];
    return "--cg-" + key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
  }

  /* Winter snowman mascot, redrawn as inline SVG from the client's
     ThemeDecor snowman: three stacked snowballs, brown stick arms,
     ice-blue cap (#38BDF8) with a darker brim (#0284C7) and white
     pompom, dark eyes and buttons (#16324A), orange carrot nose,
     pink cheeks, blue scarf. In the client it floats over the menu
     panel's bottom-right corner (50x60 box, gentle bob, click pops
     a snowball); the mock mirrors that, and the Winter full-theme
     card carries a miniature of the same art. */
  function snowmanSvg(cls) {
    return `<svg class="${cls}" viewBox="0 0 50 60" aria-hidden="true" focusable="false">`
      + `<g stroke="#7A4A21" stroke-linecap="round"><path d="M15 33 L3 25" stroke-width="2.6"/><path d="M8.5 27.5 L3.5 20.5" stroke-width="1.8"/><path d="M35 33 L47 24" stroke-width="2.6"/><path d="M41.5 26.5 L46.5 19.5" stroke-width="1.8"/></g>`
      + `<ellipse cx="25" cy="49" rx="16" ry="10.5" fill="#FFFFFF"/>`
      + `<circle cx="25" cy="34" r="12" fill="#FFFFFF"/>`
      + `<circle cx="25" cy="16" r="10" fill="#FFFFFF"/>`
      + `<ellipse cx="25" cy="9" rx="9.5" ry="4.6" fill="#38BDF8"/>`
      + `<rect x="13.5" y="10.5" width="23" height="3.6" rx="1.8" fill="#0284C7"/>`
      + `<circle cx="25" cy="3.4" r="3.4" fill="#FFFFFF"/>`
      + `<circle cx="21.3" cy="15" r="1.6" fill="#16324A"/><circle cx="28.7" cy="15" r="1.6" fill="#16324A"/>`
      + `<path d="M25 16 L34 17.8 L25 19.6 Z" fill="#F97316"/>`
      + `<circle cx="16.8" cy="19.5" r="2.7" fill="#FDA4AF" opacity="0.8"/><circle cx="33.2" cy="19.5" r="2.7" fill="#FDA4AF" opacity="0.8"/>`
      + `<rect x="14.5" y="23.5" width="21" height="5.4" rx="2.7" fill="#0284C7"/>`
      + `<rect x="28.5" y="27.5" width="6.4" height="9.5" rx="2" fill="#0369A1"/>`
      + `<path d="M28.9 34.3 L34.5 34.3" stroke="#7DD3FC" stroke-width="1.2"/>`
      + `<circle cx="25" cy="33" r="1.7" fill="#16324A"/><circle cx="25" cy="40.5" r="1.7" fill="#16324A"/>`
      + `<circle cx="25" cy="45.5" r="1.7" fill="#16324A"/><circle cx="25" cy="53" r="1.7" fill="#16324A"/>`
      + `</svg>`;
  }

  /* Chicken / Brown Chicken mascots, redrawn as inline SVG from
     the client's ThemeDecor chicken (same 50x60 box): tail feathers
     behind a round body, a wing ellipse, head with a three-lobe red
     comb, an orange beak triangle (#F4B942), a red wattle, orange
     legs and feet, a dark eye (#2B1A0E) and a pink cheek. Chicken
     stays white/cream — body #FFFFFF, wing #FDF3D8, tail #F1E3C2,
     comb #E63946, legs #F59E0B. Brown Chicken is the reddish-brown
     hen — body #B45A32, wing #6E3418, tail #7A3B1E, comb #D92B2B,
     legs #F08A24, plus an orange eye ring (#F08A24) the white
     chicken does not have. Behaviour matches the snowman's (same
     corner, bob and hover lift) except the click pop: chicken
     themes pop an egg instead of a snowball and count the clicks
     ("eggs: N" left of the mascot), as the client does. */
  function chickenSvg(brown, cls) {
    const body = brown ? "#B45A32" : "#FFFFFF";
    const wing = brown ? "#6E3418" : "#FDF3D8";
    const tail = brown ? "#7A3B1E" : "#F1E3C2";
    const comb = brown ? "#D92B2B" : "#E63946";
    const legs = brown ? "#F08A24" : "#F59E0B";
    return `<svg class="${cls}" viewBox="0 0 50 60" aria-hidden="true" focusable="false">`
      + `<ellipse cx="8" cy="20" rx="7" ry="12" fill="${tail}"/>`
      + `<ellipse cx="12" cy="15" rx="6" ry="10" fill="${tail}"/>`
      + `<g stroke="${legs}" stroke-linecap="round"><path d="M14 50 L12 56" stroke-width="3"/><path d="M30 50 L32 56" stroke-width="3"/><path d="M6 57 L18 57" stroke-width="2"/><path d="M26 57 L38 57" stroke-width="2"/></g>`
      + `<ellipse cx="22" cy="37" rx="16" ry="15" fill="${body}"/>`
      + `<ellipse cx="18" cy="37" rx="10" ry="10" fill="${wing}"/>`
      + `<circle cx="34" cy="20" r="10" fill="${body}"/>`
      + `<circle cx="29" cy="9" r="5" fill="${comb}"/><circle cx="34" cy="6" r="6" fill="${comb}"/><circle cx="39" cy="9" r="5" fill="${comb}"/>`
      + `<path d="M42 18 L50 21 L42 24 Z" fill="#F4B942"/>`
      + `<ellipse cx="39" cy="30" rx="3" ry="5" fill="${comb}"/>`
      + (brown ? `<circle cx="36" cy="18" r="3" fill="#F08A24"/>` : "")
      + `<circle cx="36" cy="18" r="2" fill="#2B1A0E"/>`
      + `<circle cx="31" cy="23" r="3" fill="#FDA4AF" opacity="0.75"/>`
      + `</svg>`;
  }

  /* Mascot per full theme, mirroring ThemeDecor: Winter gets the
     snowman, Chicken and Brown Chicken get their hen, and every
     other theme gets none. applyTheme() below is the single choke
     point that swaps and shows/hides the art. */
  const MASCOT_THEMES = {
    winter: { title: "Snowman", pop: "snowball", art: (cls) => snowmanSvg(cls) },
    chicken: { title: "Chicken", pop: "egg", art: (cls) => chickenSvg(false, cls) },
    brown_chicken: { title: "Brown Chicken", pop: "egg", art: (cls) => chickenSvg(true, cls) }
  };
  let mascotEggs = 0;

  function syncMascotEggs() {
    if (!el.mascot) return;
    const label = $(".cg-mascot-eggs", el.mascot);
    if (!label) return;
    const mascot = MASCOT_THEMES[state.theme];
    const show = mascotEggs > 0 && !!mascot && mascot.pop === "egg";
    label.hidden = !show;
    if (show) label.textContent = "eggs: " + mascotEggs;
  }

  function applyTheme(id) {
    const theme = THEME_BY_ID.get(id);
    if (!theme) return;
    state.theme = id;
    Object.entries(theme.palette).forEach(([key, value]) => {
      el.window.style.setProperty(cssVarName(key), value);
    });
    el.stage.dataset.theme = id;
    /* The client's full themes float a mascot in the menu's
       bottom-right corner (snowman under Winter, a hen under the
       chicken themes); swap the mock's art to match the applied
       theme and hide it for every other theme. */
    if (el.mascot) {
      const mascot = MASCOT_THEMES[id] || null;
      el.mascot.hidden = !mascot;
      if (mascot && el.mascot.dataset.theme !== id) {
        el.mascot.dataset.theme = id;
        el.mascot.dataset.mascotPop = mascot.pop;
        el.mascot.title = mascot.title;
        el.mascot.innerHTML = mascot.art("cg-mascot-art")
          + `<span class="cg-mascot-pop" aria-hidden="true"></span>`
          + `<span class="cg-mascot-eggs" aria-hidden="true" hidden></span>`;
      }
      syncMascotEggs();
    }
    if (el.modalCard) {
      $$("[data-theme-id]", el.modalCard).forEach((btn) => {
        const active = btn.dataset.themeId === id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      const nameEl = $("[data-modal-theme-name]", el.modalCard);
      if (nameEl) nameEl.textContent = "Theme: " + theme.name;
    }
  }

  /* ------------------------------------------------------------------------
     Preview state
     ------------------------------------------------------------------------ */
  function defaultControls() {
    const map = {};
    MODULES.forEach((m) => { map[m.id] = clone(m.controls || []); });
    return map;
  }
  function defaultKeybinds() {
    const map = {};
    MODULES.forEach((m) => { map[m.id] = "None"; });
    return map;
  }
  function initialProfiles() {
    /* Fresh install: all four profile slots start empty, as in the client. */
    return [
      { name: "", enabled: null },
      { name: "", enabled: null },
      { name: "", enabled: null },
      { name: "", enabled: null }
    ];
  }
  function createInitialState() {
    return {
      master: true,
      pausedEnabled: null,
      enabled: new Set(INITIAL_ENABLED),
      favorites: new Set(INITIAL_FAVS),
      activeTab: "all",
      search: "",
      selected: null,
      drawerOpen: false,
      binding: null,
      picker: null,
      controls: defaultControls(),
      keybinds: defaultKeybinds(),
      theme: "crimson",
      size: "compact",
      modal: null,
      modalTab: "appearance",
      profiles: initialProfiles(),
      loadedProfile: "p0",
      masterKey: "\\",
      capturingMasterKey: false
    };
  }
  let state = createInitialState();

  function setsEqual(a, b) {
    if (a.size !== b.size) return false;
    for (const v of a) if (!b.has(v)) return false;
    return true;
  }

  /* ------------------------------------------------------------------------
     Tabs and filtering
     ------------------------------------------------------------------------ */
  const TABS = [
    { id: "all", label: "All", icon: "grid", list: () => MODULES.filter((m) => m.id !== "scripts") },
    { id: "enabled", label: "Enabled", icon: "power", list: () => MODULES.filter((m) => m.id !== "scripts" && state.enabled.has(m.id)) },
    { id: "donut", label: "Donut", icon: "donut", list: () => MODULES.filter(isDonutModule) },
    { id: "finder", label: "Finder", icon: "eye", list: () => MODULES.filter((m) => m.cat === "Finder") },
    { id: "player", label: "Player", icon: "user", list: () => MODULES.filter((m) => m.cat === "Player" || m.id === "reach") },
    { id: "scripting", label: "Scripting", icon: "code", list: () => [] },
    { id: "favorites", label: "Favorites", icon: "star", list: () => MODULES.filter((m) => m.id !== "scripts" && state.favorites.has(m.id)) }
  ];
  const TAB_BY_ID = new Map(TABS.map((t) => [t.id, t]));
  const activeTab = () => TAB_BY_ID.get(state.activeTab) || TABS[0];

  function matchesQuery(m, query) {
    const haystack = `${m.name} ${m.desc} ${m.cat} ${(m.tags || []).join(" ")} ${m.id}`.toLowerCase();
    return query.split(/\s+/).every((token) => haystack.includes(token));
  }
  function visibleModules() {
    const tab = activeTab();
    if (tab.id === "scripting") return [];
    const list = tab.list();
    const q = state.search.trim().toLowerCase();
    return q ? list.filter((m) => matchesQuery(m, q)) : list;
  }
  function tabCount(tab) {
    return tab.id === "scripting" ? 0 : tab.list().length;
  }

  /* ------------------------------------------------------------------------
     Sidebar, header, footer
     ------------------------------------------------------------------------ */
  function selFor(target) {
    if (!target || !target.dataset) return null;
    if (target.classList.contains("cg-drawer-close")) return ".cg-drawer-close";
    if (target.dataset.modalClose !== undefined) return "[data-modal-close]";
    if (target.dataset.modalTab) return `[data-modal-tab="${target.dataset.modalTab}"]`;
    if (target.dataset.profileSave !== undefined) return `[data-profile-save="${target.dataset.profileSave}"]`;
    if (target.dataset.profileLoad !== undefined) return `[data-profile-load="${target.dataset.profileLoad}"]`;
    if (target.dataset.themeId) return `[data-theme-id="${target.dataset.themeId}"]`;
    if (target.dataset.drawerAction) return `[data-drawer-action="${target.dataset.drawerAction}"]`;
    if (target.dataset.controlToggle !== undefined) return `[data-control-toggle="${target.dataset.controlToggle}"]`;
    if (target.dataset.controlCycle !== undefined) return `[data-control-cycle="${target.dataset.controlCycle}"]`;
    if (target.dataset.controlAction !== undefined) return `[data-control-action="${target.dataset.controlAction}"]`;
    if (target.dataset.controlPicker !== undefined) return `[data-control-picker="${target.dataset.controlPicker}"]`;
    if (target.dataset.pickerBack !== undefined) return "[data-picker-back]";
    if (target.dataset.oreToggle !== undefined) return `[data-ore-toggle="${target.dataset.oreToggle}"]`;
    if (target.dataset.rangeSlider !== undefined) return `[data-range-slider="${target.dataset.rangeSlider}"][data-range-end="${target.dataset.rangeEnd}"]`;
    if (target.dataset.pop) return `[data-pop="${target.dataset.pop}"]`;
    if (target.classList.contains("cg-keybind")) return ".cg-keybind";
    if (target.classList.contains("cg-tab") && target.dataset.tab) return `.cg-tab[data-tab="${target.dataset.tab}"]`;
    return null;
  }

  function renderSidebar(opts = {}) {
    const active = document.activeElement;
    const restore = opts.focusTab
      ? `.cg-tab[data-tab="${opts.focusTab}"]`
      : (active && el.tabs.contains(active) ? selFor(active) : null);
    el.tabs.innerHTML = TABS.map((t) => {
      const isActive = t.id === state.activeTab;
      const count = t.id === "scripting" ? "JS" : String(tabCount(t));
      return `<button class="cg-tab${isActive ? " is-active" : ""}" type="button" data-tab="${t.id}" aria-current="${isActive ? "page" : "false"}">${icon(t.icon)}<span class="cg-tab-label">${t.label}</span><span class="cg-tab-count">${count}</span></button>`;
    }).join("") + `<div class="cg-sidebar-foot">v5.1.2 · ${THEME_TOTAL} themes</div>`;
    if (restore) {
      const btn = el.tabs.querySelector(restore);
      if (btn) btn.focus({ preventScroll: true });
    }
  }

  function updateMasterUI() {
    el.master.setAttribute("aria-pressed", String(state.master));
    el.masterState.textContent = state.master ? "ON" : "OFF";
    el.masterSwitch.classList.toggle("is-on", state.master);
  }

  function updateFooter() {
    if (!state.master) {
      el.footerStatus.textContent = "Master off · loadout paused";
    } else if (state.enabled.size === 0) {
      el.footerStatus.textContent = "No modules active";
    } else {
      el.footerStatus.textContent = `${state.enabled.size} module${state.enabled.size === 1 ? "" : "s"} active`;
    }
    if (el.footerKey) el.footerKey.textContent = state.masterKey;
  }

  function updateMainHead() {
    const tab = activeTab();
    const q = state.search.trim();
    el.tabTitle.textContent = tab.label;
    if (tab.id === "scripting") {
      el.tabMeta.textContent = "Sandboxed JavaScript · Rhino engine";
      return;
    }
    const base = tab.list();
    const enabledCount = base.filter((m) => state.enabled.has(m.id)).length;
    const noun = tab.id === "favorites"
      ? (base.length === 1 ? "favorite" : "favorites")
      : (base.length === 1 ? "module" : "modules");
    let meta = `${base.length} ${noun} · ${enabledCount} enabled`;
    if (q) meta += ` · ${visibleModules().length} shown`;
    el.tabMeta.textContent = meta;
  }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */
  let toastTimer = 0;
  function toast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.toast.classList.remove("is-visible"), 2400);
  }

  /* ------------------------------------------------------------------------
     Module grid
     ------------------------------------------------------------------------ */
  function cardHtml(m) {
    const on = state.enabled.has(m.id);
    const fav = state.favorites.has(m.id);
    const exp = !!m.experimental;
    const chip = exp
      ? '<span class="cg-chip cg-chip-warn">Experimental</span>'
      : `<span class="cg-chip">${esc(m.cat)}</span>`;
    return `<article class="cg-card${on ? " is-on" : ""}" data-id="${esc(m.id)}" tabindex="0" aria-haspopup="dialog" aria-label="View ${esc(m.name)} details">
  <div class="cg-card-head">
    <div class="cg-card-title">${icon(m.icon)}<span>${esc(m.name)}</span></div>
  </div>
  <p class="cg-card-desc">${esc(m.desc)}</p>
  <div class="cg-card-foot">
    ${chip}
    <div class="cg-card-tools">
      <button class="cg-iconbtn cg-card-fav${fav ? " is-fav" : ""}" type="button" data-action="fav" aria-label="${fav ? "Remove" : "Add"} ${esc(m.name)} ${fav ? "from" : "to"} favorites" aria-pressed="${fav}" title="${fav ? "Remove favorite" : "Add to favorites"}">${icon("star")}</button>
      <button class="cg-iconbtn cg-card-sliders" type="button" data-action="sliders" aria-label="Open ${esc(m.name)} settings" title="Open settings">${icon("sliders")}</button>
      <button class="cg-switch cg-card-switch${on ? " is-on" : ""}" type="button" data-action="toggle" role="switch" aria-checked="${on}" aria-label="Toggle ${esc(m.name)}" title="${on ? "Disable" : "Enable"} ${esc(m.name)}"></button>
    </div>
  </div>
</article>`;
  }

  function renderScriptingPanel() {
    el.scripting.innerHTML = `<div class="cg-scripting-head">
  <div>
    <div class="cg-scripting-title">Scripting · Rhino sandbox</div>
    <div class="cg-scripting-sub">config/scripts/*.js · hot-reload</div>
  </div>
  <span class="cg-chip">JavaScript</span>
</div>
<div class="cg-script-btns">
  <button class="cg-script-btn" type="button" data-script-action="New script">New script</button>
  <button class="cg-script-btn" type="button" data-script-action="Scripting instructions">Instructions</button>
  <button class="cg-script-btn" type="button" data-script-action="Open scripts folder">Open scripts folder</button>
</div>`;
  }

  function renderGrid(opts = {}) {
    const tab = activeTab();
    const active = document.activeElement;

    if (tab.id === "scripting") {
      let refocusId = null;
      if (active && el.grid.contains(active)) {
        const c = active.closest(".cg-card");
        if (c) refocusId = c.dataset.id;
      }
      el.scripting.hidden = false;
      if (!el.scripting.firstElementChild) renderScriptingPanel();
      el.grid.hidden = true;
      el.grid.innerHTML = "";
      el.empty.hidden = false;
      el.empty.innerHTML = `<span class="cg-empty-ico">${icon("code")}</span><strong>No scripts loaded in this preview</strong><span>In game, drop .js files into config/scripts and Crimson hot-loads them on the Rhino engine. Use New script to open the editor.</span>`;
      void refocusId;
      return;
    }

    el.scripting.hidden = true;
    const q = state.search.trim();
    const list = visibleModules();

    if (!list.length) {
      let ico = "grid", title = "Nothing in this tab", text = "Try another tab or clear the search.";
      if (q) {
        ico = "search";
        title = "No modules match that search";
        text = `Nothing in ${tab.label} matches “${q}”. Try another word or switch tabs.`;
      } else if (tab.id === "enabled") {
        ico = "power";
        title = "Nothing enabled yet";
        text = "Turn a module on from the All tab and it will show up here.";
      } else if (tab.id === "favorites") {
        ico = "star";
        title = "No favorites yet";
        text = "Click the star on any module card to keep it handy in this tab.";
      } else if (tab.id === "donut") {
        ico = "donut";
        title = "No Donut modules switched on";
        text = "The Donut tab holds only Auto Base Finder, AutoMiner, Donut Wheel, Donut Macros, RTP Heatmap, RTP Zone, Prime Chunk Finder, Fake Scoreboard, Donut Regions, Seed Chunk Finder and Staff Detector.";
      }
      el.grid.hidden = true;
      el.grid.innerHTML = "";
      el.empty.hidden = false;
      el.empty.innerHTML = `<span class="cg-empty-ico">${icon(ico)}</span><strong>${esc(title)}</strong><span>${esc(text)}</span>`;
      return;
    }

    let refocusId = null, refocusAction = null;
    if (active && el.grid.contains(active)) {
      const card = active.closest(".cg-card");
      if (card) {
        refocusId = card.dataset.id;
        refocusAction = active.dataset && active.dataset.action ? active.dataset.action : null;
      }
    }
    const prevScroll = el.grid.scrollTop;

    el.empty.hidden = true;
    el.grid.hidden = false;
    el.grid.innerHTML = list.map(cardHtml).join("");
    el.grid.scrollTop = opts.resetScroll ? 0 : prevScroll;

    if (refocusId) {
      const card = el.grid.querySelector(`.cg-card[data-id="${refocusId}"]`);
      if (card) {
        let target = card;
        if (refocusAction) {
          const b = card.querySelector(`[data-action="${refocusAction}"]`);
          if (b) target = b;
        }
        target.focus({ preventScroll: true });
      }
    }
  }

  function renderMenu(opts = {}) {
    updateMasterUI();
    renderSidebar();
    updateMainHead();
    renderGrid(opts.grid || {});
    updateFooter();
    if (state.drawerOpen && state.selected) renderDrawer({ keepScroll: true });
    if (state.modal) renderModal({ keepScroll: true });
  }

  /* ------------------------------------------------------------------------
     Module actions
     ------------------------------------------------------------------------ */
  function toggleModule(id) {
    const mod = BY_ID.get(id);
    if (!mod) return;
    if (!state.master) {
      toast("Master switch is off. Turn it on to change modules.");
      return;
    }
    let nowOn;
    if (state.enabled.has(id)) {
      state.enabled.delete(id);
      nowOn = false;
    } else {
      state.enabled.add(id);
      nowOn = true;
    }
    renderMenu();
    toast(`${mod.name} ${nowOn ? "enabled" : "disabled"}`);
  }

  function toggleFav(id) {
    if (!BY_ID.has(id)) return;
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    renderMenu();
  }

  function toggleMaster() {
    if (state.master) {
      state.pausedEnabled = new Set(state.enabled);
      state.enabled.clear();
      state.master = false;
      renderMenu();
      toast("Master switch off · loadout paused");
    } else {
      state.master = true;
      state.enabled = new Set(state.pausedEnabled || []);
      state.pausedEnabled = null;
      renderMenu();
      const n = state.enabled.size;
      toast(n ? `Master switch on · ${n} module${n === 1 ? "" : "s"} restored` : "Master switch on · no modules were active");
    }
  }

  /* ------------------------------------------------------------------------
     Settings drawer
     ------------------------------------------------------------------------ */
  function stepDecimals(step) {
    const s = String(step);
    const dot = s.indexOf(".");
    return dot === -1 ? 0 : s.length - dot - 1;
  }
  function formatControlValue(ctrl) {
    return Number(ctrl.value).toFixed(stepDecimals(ctrl.step)) + (ctrl.suffix || "");
  }
  function sliderPercent(ctrl) {
    const min = Number(ctrl.min), max = Number(ctrl.max);
    if (!(max > min)) return 0;
    return Math.max(0, Math.min(100, ((Number(ctrl.value) - min) / (max - min)) * 100));
  }
  /* Dual-thumb range controls (the client's Speed / Random Delay
     drawers): one track, a min and a max value, labelled the way the
     client labels them — "30-30ms". */
  function formatRangeValue(ctrl) {
    return `${Number(ctrl.valueMin)}-${Number(ctrl.valueMax)}${ctrl.suffix || ""}`;
  }
  function rangePercent(ctrl, value) {
    const min = Number(ctrl.min), max = Number(ctrl.max);
    if (!(max > min)) return 0;
    return Math.max(0, Math.min(100, ((Number(value) - min) / (max - min)) * 100));
  }

  function controlHtml(ctrl, ci) {
    const label = esc(ctrl.label || "");
    if (ctrl.type === "info") return `<p class="cg-info">${esc(ctrl.text || "")}</p>`;
    if (ctrl.type === "toggle") {
      const on = !!ctrl.value;
      return `<div class="cg-row"><span class="cg-row-label">${label}</span><button class="cg-switch${on ? " is-on" : ""}" type="button" role="switch" aria-checked="${on}" data-control-toggle="${ci}" aria-label="Toggle ${label}"></button></div>`;
    }
    if (ctrl.type === "cycle") {
      const options = ctrl.options || [];
      const current = options[Number(ctrl.value) || 0] || options[0] || "";
      return `<div class="cg-row"><span class="cg-row-label">${label}</span><button class="cg-cycle" type="button" data-control-cycle="${ci}" aria-label="${label}: click to change" title="Click to cycle"><span data-cycle-value>${esc(current)}</span>${icon("chevron-right")}</button></div>`;
    }
    if (ctrl.type === "slider") {
      return `<div class="cg-field"><div class="cg-field-top"><span class="cg-row-label">${label}</span><span class="cg-row-value" data-control-value="${ci}">${esc(formatControlValue(ctrl))}</span></div><input class="cg-slider" type="range" data-control-slider="${ci}" min="${esc(ctrl.min)}" max="${esc(ctrl.max)}" step="${esc(ctrl.step)}" value="${esc(ctrl.value)}" style="--p:${sliderPercent(ctrl).toFixed(1)}%" aria-label="${label}"></div>`;
    }
    if (ctrl.type === "action") {
      return `<button class="cg-action" type="button" data-control-action="${ci}">${label}${icon("arrow-right")}</button>`;
    }
    if (ctrl.type === "range") {
      return `<div class="cg-field"><div class="cg-field-top"><span class="cg-row-label">${label}</span><span class="cg-row-value" data-range-value="${ci}">${esc(formatRangeValue(ctrl))}</span></div><div class="cg-range-row"><span class="cg-range-cap">Min</span><input class="cg-slider" type="range" data-range-slider="${ci}" data-range-end="min" min="${esc(ctrl.min)}" max="${esc(ctrl.max)}" step="${esc(ctrl.step)}" value="${esc(ctrl.valueMin)}" style="--p:${rangePercent(ctrl, ctrl.valueMin).toFixed(1)}%" aria-label="${label} minimum"></div><div class="cg-range-row"><span class="cg-range-cap">Max</span><input class="cg-slider" type="range" data-range-slider="${ci}" data-range-end="max" min="${esc(ctrl.min)}" max="${esc(ctrl.max)}" step="${esc(ctrl.step)}" value="${esc(ctrl.valueMax)}" style="--p:${rangePercent(ctrl, ctrl.valueMax).toFixed(1)}%" aria-label="${label} maximum"></div></div>`;
    }
    if (ctrl.type === "orepicker") {
      const ores = Array.isArray(ctrl.ores) ? ctrl.ores : [];
      const onCount = ores.filter((o) => o.on).length;
      return `<button class="cg-action" type="button" data-control-picker="${ci}"><span>${label}</span><span class="cg-action-meta"><span data-picker-summary="${ci}">${onCount} / ${ores.length} on</span>${icon("arrow-right")}</span></button>`;
    }
    return "";
  }

  function renderDrawer(opts = {}) {
    const mod = BY_ID.get(state.selected);
    if (!mod) return;
    const active = document.activeElement;
    const restore = active && el.drawerContent.contains(active) ? selFor(active) : null;
    const scroll = el.drawerContent.scrollTop;
    const on = state.enabled.has(mod.id);
    const fav = state.favorites.has(mod.id);
    const binding = state.binding === mod.id;
    const keybind = state.keybinds[mod.id] || "None";
    const controls = state.controls[mod.id] || [];
    const chips = `<span class="cg-chip">${esc(mod.cat)}</span>` + (mod.experimental ? '<span class="cg-chip cg-chip-warn">Experimental</span>' : "");

    /* Picker sub-view: a control like Xray's "Pick ores" opens its
       own panel inside the drawer, the way the client's picker is
       its own screen over the menu (ESC / Back returns). */
    const pickerCtrl = state.picker != null ? controls[state.picker] : null;
    if (pickerCtrl && pickerCtrl.type === "orepicker") {
      const ores = Array.isArray(pickerCtrl.ores) ? pickerCtrl.ores : [];
      const onCount = ores.filter((o) => o.on).length;
      el.drawerContent.innerHTML = `
      <div class="cg-drawer-head">
        <button class="cg-backbtn" type="button" data-picker-back>${icon("chevron-left")}<span>Back</span></button>
        <button class="cg-drawer-close" type="button" data-drawer="close" aria-label="Close settings">${icon("close")}</button>
      </div>
      <div class="cg-picker-title"><h4>${esc(pickerCtrl.title || (mod.name + " Picker"))}</h4><span class="cg-row-value" data-picker-count>${onCount} / ${ores.length} on</span></div>
      <hr class="cg-divider">
      ${ores.map((o, oi) => `<div class="cg-row"><span class="cg-ore-name"><span class="cg-ore-swatch" style="background:${esc(o.color)}"></span>${esc(o.label)}</span><button class="cg-switch${o.on ? " is-on" : ""}" type="button" role="switch" aria-checked="${!!o.on}" data-ore-toggle="${oi}" aria-label="Toggle ${esc(o.label)}"></button></div>`).join("")}
      <p class="cg-info">Outline only — normal blocks stay opaque.</p>`;
      el.drawerContent.scrollTop = opts.resetScroll ? 0 : scroll;
      if (opts.restoreFocus !== false && restore) {
        const target = el.drawerContent.querySelector(restore);
        if (target) target.focus({ preventScroll: true });
      }
      return;
    }

    el.drawerContent.innerHTML = `
      <div class="cg-drawer-head">
        <h4>${esc(mod.name)}</h4>
        <button class="cg-drawer-close" type="button" data-drawer="close" aria-label="Close settings">${icon("close")}</button>
      </div>
      <div class="cg-drawer-tags">${chips}</div>
      <p class="cg-drawer-desc">${esc(mod.desc)}</p>
      <hr class="cg-divider">
      <div class="cg-row"><span class="cg-row-label">Enabled</span><button class="cg-switch${on ? " is-on" : ""}" type="button" role="switch" aria-checked="${on}" data-drawer-action="toggle-enabled" aria-label="Enable or disable ${esc(mod.name)}"></button></div>
      <div class="cg-row"><span class="cg-row-label">Favorites</span><button class="cg-iconbtn${fav ? " is-fav" : ""}" type="button" data-drawer-action="toggle-fav" aria-pressed="${fav}" aria-label="Toggle favorite" title="Toggle favorite">${icon("star")}</button></div>
      <div class="cg-row"><span class="cg-row-label">Keybind</span><button class="cg-keybind${binding ? " is-binding" : ""}" type="button" data-drawer-action="keybind" title="Click, then press a key. Esc clears.">${binding ? "Press a key…" : esc(keybind)}</button></div>
      ${binding ? '<p class="cg-hintline">Press any key to bind it. Esc clears the bind.</p>' : ""}
      ${controls.length ? '<hr class="cg-divider">' + controls.map((c, i) => controlHtml(c, i)).join("") : ""}
    `;
    el.drawerContent.scrollTop = opts.resetScroll ? 0 : scroll;
    if (opts.restoreFocus !== false && restore) {
      const target = el.drawerContent.querySelector(restore);
      if (target) target.focus({ preventScroll: true });
    }
  }

  let drawerClearTimer = 0;
  function openDrawer(id, opts = {}) {
    const mod = BY_ID.get(id);
    if (!mod) return;
    closePopover();
    state.selected = id;
    state.drawerOpen = true;
    state.binding = null;
    state.picker = null;
    window.clearTimeout(drawerClearTimer);
    renderDrawer({ resetScroll: true, restoreFocus: false });
    el.scrim.hidden = false;
    el.drawer.classList.add("is-open");
    el.drawer.setAttribute("aria-hidden", "false");
    if (opts.focus) {
      requestAnimationFrame(() => {
        if (!state.drawerOpen || state.selected !== id) return;
        const closeBtn = el.drawerContent.querySelector(".cg-drawer-close");
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      });
    }
  }

  function closeDrawer(opts = {}) {
    const id = state.selected;
    const wasOpen = state.drawerOpen;
    state.drawerOpen = false;
    state.selected = null;
    state.binding = null;
    state.picker = null;
    el.drawer.classList.remove("is-open");
    el.drawer.setAttribute("aria-hidden", "true");
    el.scrim.hidden = true;
    window.clearTimeout(drawerClearTimer);
    if (opts.immediate) {
      el.drawerContent.innerHTML = "";
      el.drawerContent.scrollTop = 0;
    } else {
      drawerClearTimer = window.setTimeout(() => {
        if (!state.drawerOpen) {
          el.drawerContent.innerHTML = "";
          el.drawerContent.scrollTop = 0;
        }
      }, 320);
    }
    if (wasOpen && opts.restoreFocus && id) {
      const card = el.grid.querySelector(`.cg-card[data-id="${id}"]`);
      if (card) card.focus({ preventScroll: true });
    }
  }

  function controlFor(target, datasetKey) {
    const ci = Number(target.dataset[datasetKey]);
    const mod = BY_ID.get(state.selected);
    const list = mod ? state.controls[mod.id] : null;
    if (!list || !list[ci]) return null;
    return { ctrl: list[ci], ci: ci };
  }

  function focusDrawerKeybind() {
    if (!state.drawerOpen) return;
    const kb = el.drawerContent.querySelector(".cg-keybind");
    if (kb) kb.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Gear popover
     ------------------------------------------------------------------------ */
  function popoverHtml() {
    const theme = THEME_BY_ID.get(state.theme) || THEMES[0];
    let profileVal = "4 slots";
    if (state.loadedProfile && /^p\d$/.test(state.loadedProfile)) {
      const slot = state.profiles[Number(state.loadedProfile.slice(1))];
      if (slot) profileVal = slot.name || `Profile ${Number(state.loadedProfile.slice(1)) + 1}`;
    }
    return `<button class="cg-pop-row" type="button" data-pop="size"><span>Window size</span><span class="cg-pop-val">${state.size === "compact" ? "Compact" : "Large"}</span></button>
      <button class="cg-pop-row" type="button" data-pop="themes"><span>Themes</span><span class="cg-pop-val"><i class="cg-pop-dot"></i>${esc(theme.name)}</span></button>
      <button class="cg-pop-row" type="button" data-pop="profiles"><span>Profiles</span><span class="cg-pop-val">${esc(profileVal)}</span></button>
      <button class="cg-pop-row" type="button" data-pop="hud"><span>HUD layout</span><span class="cg-pop-val">Open</span></button>
      <button class="cg-pop-row" type="button" data-pop="masterkey"><span>Master key</span><span class="cg-pop-val">${esc(state.masterKey)}</span></button>`;
  }

  function renderPopover(focusKey) {
    el.popover.innerHTML = popoverHtml();
    if (focusKey) {
      const row = el.popover.querySelector(`[data-pop="${focusKey}"]`);
      if (row) row.focus({ preventScroll: true });
    }
  }

  function openPopover() {
    closeDrawer({ immediate: true });
    renderPopover();
    el.popover.hidden = false;
    el.gear.setAttribute("aria-expanded", "true");
  }

  function closePopover(opts = {}) {
    if (el.popover.hidden) return;
    el.popover.hidden = true;
    el.gear.setAttribute("aria-expanded", "false");
    if (opts.focus) el.gear.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Settings modal: Appearance and Profiles
     ------------------------------------------------------------------------ */
  function swatchHtml(theme, extraClass, label, pressed, title) {
    const active = state.theme === theme.id;
    return `<button class="${extraClass}${active ? " is-active" : ""}" type="button" data-theme-id="${esc(theme.id)}" aria-label="${esc(label)}" aria-pressed="${pressed}" title="${esc(title)}" style="background:linear-gradient(135deg, ${esc(theme.accent)}, ${esc(theme.bright)})"></button>`;
  }

  function renderModal(opts = {}) {
    const card = el.modalCard;
    const active = document.activeElement;
    const restore = active && card.contains(active) ? selFor(active) : null;
    const prevScroll = card.scrollTop;
    const tab = state.modalTab === "profiles" ? "profiles" : "appearance";
    const theme = THEME_BY_ID.get(state.theme) || THEMES[0];
    const title = tab === "appearance" ? "Appearance" : "Profiles";
    const sub = tab === "appearance"
      ? "Recolor the menu. Changes apply live to the preview."
      : "Save and load enabled-module loadouts.";
    let body = "";

    if (tab === "appearance") {
      const accentHtml = THEMES.filter((t) => t.type === "accent").map((t) => swatchHtml(t, "cg-theme-swatch", `${t.name} accent theme`, state.theme === t.id, t.name)).join("");
      const fullHtml = THEMES.filter((t) => t.type === "full").map((t) => {
        const activeTheme = state.theme === t.id;
        const cardMascot = MASCOT_THEMES[t.id];
        const mascotHtml = cardMascot ? `<span class="cg-full-theme-mascot">${cardMascot.art("cg-mini-mascot")}</span>` : "";
        return `<button class="cg-full-theme${activeTheme ? " is-active" : ""}" type="button" data-theme-id="${esc(t.id)}" aria-pressed="${activeTheme}" title="${esc(t.name)} — ${esc(t.note)}"><span class="cg-full-theme-swatch" style="background:linear-gradient(135deg, ${esc(t.accent)}, ${esc(t.bright)})"></span><span><strong>${esc(t.name)}</strong><span>${esc(t.note)}</span></span>${mascotHtml}</button>`;
      }).join("");
      body = `<p class="cg-section-label">Accent themes · ${ACCENTS.length}</p>
        <div class="cg-theme-grid">${accentHtml}</div>
        <p class="cg-section-label">Full themes · ${FULL_THEMES.length}</p>
        <div class="cg-full-themes">${fullHtml}</div>
        <div class="cg-modal-foot"><small data-modal-theme-name>Theme: ${esc(theme.name)}</small><small>Applies live to the preview</small></div>`;
    } else {
      const rows = state.profiles.map((slot, i) => {
        const key = "p" + i;
        const has = Array.isArray(slot.enabled);
        const loaded = state.loadedProfile === key;
        let status;
        if (!has) status = "Empty slot · click Save to store your loadout";
        else if (loaded) status = `${slot.enabled.length} module${slot.enabled.length === 1 ? "" : "s"} · ${setsEqual(new Set(slot.enabled), state.enabled) ? "loaded" : "loaded, modified"}`;
        else status = `${slot.enabled.length} module${slot.enabled.length === 1 ? "" : "s"} · saved`;
        return `<div class="cg-profile-row">
          <span class="cg-profile-slot">P${i + 1}</span>
          <div class="cg-profile-copy"><strong>${esc(slot.name || "Empty slot")}</strong><span>${esc(status)}</span></div>
          <button class="cg-mini-btn" type="button" data-profile-save="${i}" title="Save current loadout to Profile ${i + 1}">Save</button>
          <button class="cg-mini-btn" type="button" data-profile-load="${i}" title="Load Profile ${i + 1}">Load</button>
        </div>`;
      }).join("");
      body = `<p class="cg-section-label">Loadout profiles · 4 slots</p>
        ${rows}
        <div class="cg-modal-foot"><small>Profiles store enabled modules for this preview</small></div>`;
    }

    card.innerHTML = `<div class="cg-modal-head">
        <div><h4 id="cgModalTitle">${title}</h4><p>${sub}</p></div>
        <button class="cg-modal-close" type="button" data-modal-close aria-label="Close settings">${icon("close")}</button>
      </div>
      <div class="cg-modal-tabs" role="tablist" aria-label="Settings sections">
        <button class="cg-modal-tab${tab === "appearance" ? " is-active" : ""}" type="button" role="tab" aria-selected="${tab === "appearance"}" data-modal-tab="appearance">Appearance</button>
        <button class="cg-modal-tab${tab === "profiles" ? " is-active" : ""}" type="button" role="tab" aria-selected="${tab === "profiles"}" data-modal-tab="profiles">Profiles</button>
      </div>
      ${body}`;
    card.scrollTop = opts.resetScroll ? 0 : prevScroll;
    if (opts.restoreFocus !== false && restore) {
      const target = card.querySelector(restore);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function openModal(tab) {
    state.modal = "settings";
    state.modalTab = tab === "profiles" ? "profiles" : "appearance";
    closePopover();
    renderModal({ resetScroll: true, restoreFocus: false });
    el.modal.hidden = false;
    requestAnimationFrame(() => {
      if (!state.modal) return;
      const closeBtn = el.modalCard.querySelector("[data-modal-close]");
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    if (!state.modal) return;
    el.modal.hidden = true;
    state.modal = null;
    el.gear.focus({ preventScroll: true });
  }

  function applyLoadout(ids, key) {
    const valid = ids.filter((id) => BY_ID.has(id) && id !== "scripts");
    state.master = true;
    state.pausedEnabled = null;
    state.enabled = new Set(valid);
    state.loadedProfile = key;
    closeDrawer({ immediate: true });
    renderMenu();
  }

  function saveProfile(index) {
    const slot = state.profiles[index];
    if (!slot) return;
    if (!state.enabled.size) {
      toast("Nothing enabled to save. Turn a module on first.");
      return;
    }
    slot.enabled = Array.from(state.enabled);
    slot.name = slot.name || `Profile ${index + 1}`;
    state.loadedProfile = "p" + index;
    renderModal({ keepScroll: true });
    toast(`Saved ${slot.enabled.length} module${slot.enabled.length === 1 ? "" : "s"} to ${slot.name}`);
  }

  function loadProfile(index) {
    const slot = state.profiles[index];
    if (!slot) return;
    if (!slot.enabled) {
      toast(`Profile ${index + 1} is empty. Save a loadout to it first.`);
      return;
    }
    applyLoadout(slot.enabled, "p" + index);
    toast(`${slot.name || "Profile " + (index + 1)} loaded · ${state.enabled.size} module${state.enabled.size === 1 ? "" : "s"}`);
  }

  /* ------------------------------------------------------------------------
     Reset and key capture
     ------------------------------------------------------------------------ */
  function resetPreview(silent) {
    state = createInitialState();
    el.search.value = "";
    closeDrawer({ immediate: true });
    closePopover();
    el.modal.hidden = true;
    el.stage.dataset.size = "compact";
    el.scripting.innerHTML = "";
    mascotEggs = 0;
    applyTheme("crimson");
    renderMenu({ grid: { resetScroll: true } });
    el.grid.scrollTop = 0;
    if (!silent) toast("Preview reset to defaults");
  }

  function keyLabel(e) {
    const k = e.key;
    if (e.code === "Space" || k === " ") return "Space";
    if (k === "Escape") return "Esc";
    if (k === "\\") return "\\";
    if (e.code && /^Key[A-Z]$/.test(e.code)) return e.code.slice(3);
    if (e.code && /^Digit[0-9]$/.test(e.code)) return e.code.slice(5);
    if (k && k.length === 1) return k.toUpperCase();
    return k ? k.replace(/^Arrow/, "") : "Key";
  }

  function handleKeyCapture(e) {
    const modifiersOnly = ["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab"];
    if (state.binding) {
      if (modifiersOnly.includes(e.key)) return false;
      const id = state.binding;
      const mod = BY_ID.get(id);
      if (!mod) { state.binding = null; return false; }
      e.preventDefault();
      e.stopPropagation();
      state.binding = null;
      if (e.key === "Escape") {
        state.keybinds[id] = "None";
        renderDrawer({ restoreFocus: false });
        focusDrawerKeybind();
        toast(`${mod.name} keybind cleared`);
      } else {
        const label = keyLabel(e);
        state.keybinds[id] = label;
        renderDrawer({ restoreFocus: false });
        focusDrawerKeybind();
        toast(`${mod.name} bound to ${label}`);
      }
      return true;
    }
    if (state.capturingMasterKey) {
      if (modifiersOnly.includes(e.key)) return false;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        state.capturingMasterKey = false;
        toast("Menu key unchanged");
        return true;
      }
      state.capturingMasterKey = false;
      state.masterKey = keyLabel(e);
      updateFooter();
      toast(`Menu key set to ${state.masterKey}`);
      return true;
    }
    return false;
  }

  function onGlobalKeydown(e) {
    if (handleKeyCapture(e)) return;
    if (e.key !== "Escape") return;
    if (state.modal) {
      e.preventDefault();
      closeModal();
      return;
    }
    if (!el.popover.hidden) {
      e.preventDefault();
      closePopover({ focus: true });
      return;
    }
    if (state.drawerOpen) {
      e.preventDefault();
      if (state.picker != null) {
        /* ESC backs out of a picker sub-view first, like the client. */
        state.picker = null;
        renderDrawer({ resetScroll: true, restoreFocus: false });
        const btn = el.drawerContent.querySelector("[data-control-picker]");
        if (btn) btn.focus({ preventScroll: true });
        return;
      }
      closeDrawer({ restoreFocus: true });
      return;
    }
    if (el.nav && el.nav.classList.contains("is-open")) closeMobileNav();
  }

  function initPreview() {
    if (!el.window || !el.grid) return;

    el.search.addEventListener("input", () => {
      state.search = el.search.value;
      if (state.drawerOpen) closeDrawer({ immediate: true });
      updateMainHead();
      renderGrid({ resetScroll: true });
    });
    el.search.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.search.value) {
        e.stopPropagation();
        el.search.value = "";
        state.search = "";
        updateMainHead();
        renderGrid({ resetScroll: true });
      }
    });

    el.master.addEventListener("click", toggleMaster);

    el.gear.addEventListener("click", (e) => {
      e.stopPropagation();
      if (el.popover.hidden) openPopover();
      else closePopover({ focus: true });
    });

    el.tabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".cg-tab[data-tab]");
      if (!btn) return;
      const id = btn.dataset.tab;
      if (!TAB_BY_ID.has(id) || id === state.activeTab) return;
      const hadFocus = el.tabs.contains(document.activeElement);
      closeDrawer({ immediate: true });
      state.activeTab = id;
      state.search = "";
      el.search.value = "";
      renderSidebar({ focusTab: hadFocus ? id : null });
      updateMainHead();
      renderGrid({ resetScroll: true });
      updateFooter();
    });

    el.grid.addEventListener("click", (e) => {
      const card = e.target.closest(".cg-card");
      if (!card) return;
      const id = card.dataset.id;
      const actionBtn = e.target.closest("[data-action]");
      if (actionBtn) {
        const act = actionBtn.dataset.action;
        if (act === "fav") {
          toggleFav(id);
          return;
        }
        if (act === "sliders") {
          openDrawer(id, { focus: true });
          return;
        }
        if (act === "toggle") {
          toggleModule(id);
          return;
        }
      }
      openModuleDetail(id, card);
    });

    el.grid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest("button")) return;
      const card = e.target.closest(".cg-card");
      if (!card) return;
      e.preventDefault();
      openModuleDetail(card.dataset.id, card);
    });

    el.grid.addEventListener("contextmenu", (e) => {
      const card = e.target.closest(".cg-card");
      if (!card) return;
      e.preventDefault();
      openDrawer(card.dataset.id);
    });

    el.scripting.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-script-action]");
      if (!btn) return;
      const act = btn.dataset.scriptAction;
      const map = {
        "New script": "The script editor opens in-game.",
        "Scripting instructions": "Scripting instructions open in-game.",
        "Open scripts folder": "Opens config/scripts in-game."
      };
      toast(map[act] || act);
    });

    el.scrim.addEventListener("click", () => closeDrawer());

    el.drawerContent.addEventListener("click", (e) => {
      const closeBtn = e.target.closest('[data-drawer="close"]');
      if (closeBtn) {
        closeDrawer({ restoreFocus: true });
        return;
      }
      const pickerBtn = e.target.closest("[data-control-picker]");
      if (pickerBtn) {
        const t = controlFor(pickerBtn, "controlPicker");
        if (!t) return;
        state.picker = t.ci;
        renderDrawer({ resetScroll: true, restoreFocus: false });
        const back = el.drawerContent.querySelector("[data-picker-back]");
        if (back) back.focus({ preventScroll: true });
        return;
      }
      const backBtn = e.target.closest("[data-picker-back]");
      if (backBtn) {
        state.picker = null;
        renderDrawer({ resetScroll: true, restoreFocus: false });
        const btn = el.drawerContent.querySelector("[data-control-picker]");
        if (btn) btn.focus({ preventScroll: true });
        return;
      }
      const oreBtn = e.target.closest("[data-ore-toggle]");
      if (oreBtn) {
        const mod = BY_ID.get(state.selected);
        const list = mod ? state.controls[mod.id] : null;
        const ctrl = list && state.picker != null ? list[state.picker] : null;
        if (!ctrl || !Array.isArray(ctrl.ores)) return;
        const ore = ctrl.ores[Number(oreBtn.dataset.oreToggle)];
        if (!ore) return;
        ore.on = !ore.on;
        oreBtn.classList.toggle("is-on", !!ore.on);
        oreBtn.setAttribute("aria-checked", String(!!ore.on));
        const countEl = el.drawerContent.querySelector("[data-picker-count]");
        if (countEl) countEl.textContent = `${ctrl.ores.filter((o) => o.on).length} / ${ctrl.ores.length} on`;
        return;
      }
      const actionBtn = e.target.closest("[data-drawer-action]");
      if (actionBtn) {
        const act = actionBtn.dataset.drawerAction;
        const id = state.selected;
        if (!id) return;
        if (act === "toggle-enabled") {
          toggleModule(id);
          return;
        }
        if (act === "toggle-fav") {
          toggleFav(id);
          return;
        }
        if (act === "keybind") {
          state.binding = state.binding === id ? null : id;
          renderDrawer({ keepScroll: true, restoreFocus: false });
          focusDrawerKeybind();
          return;
        }
      }
      const toggleBtn = e.target.closest("[data-control-toggle]");
      if (toggleBtn) {
        const t = controlFor(toggleBtn, "controlToggle");
        if (!t) return;
        t.ctrl.value = !t.ctrl.value;
        toggleBtn.classList.toggle("is-on", !!t.ctrl.value);
        toggleBtn.setAttribute("aria-checked", String(!!t.ctrl.value));
        return;
      }
      const cycleBtn = e.target.closest("[data-control-cycle]");
      if (cycleBtn) {
        const t = controlFor(cycleBtn, "controlCycle");
        if (!t || !Array.isArray(t.ctrl.options) || !t.ctrl.options.length) return;
        t.ctrl.value = (Number(t.ctrl.value) + 1) % t.ctrl.options.length;
        const valueEl = cycleBtn.querySelector("[data-cycle-value]");
        if (valueEl) valueEl.textContent = t.ctrl.options[t.ctrl.value];
        return;
      }
      const actionControl = e.target.closest("[data-control-action]");
      if (actionControl) {
        const t = controlFor(actionControl, "controlAction");
        if (!t) return;
        toast(t.ctrl.toast || `${t.ctrl.label} opens in-game.`);
      }
    });

    el.drawerContent.addEventListener("input", (e) => {
      const rangeSlider = e.target.closest("[data-range-slider]");
      if (rangeSlider) {
        const t = controlFor(rangeSlider, "rangeSlider");
        if (!t) return;
        let v = Number(rangeSlider.value);
        if (rangeSlider.dataset.rangeEnd === "min") {
          t.ctrl.valueMin = Math.min(v, Number(t.ctrl.valueMax));
          v = t.ctrl.valueMin;
        } else {
          t.ctrl.valueMax = Math.max(v, Number(t.ctrl.valueMin));
          v = t.ctrl.valueMax;
        }
        rangeSlider.value = v;
        rangeSlider.style.setProperty("--p", rangePercent(t.ctrl, v).toFixed(1) + "%");
        const valueEl = el.drawerContent.querySelector(`[data-range-value="${t.ci}"]`);
        if (valueEl) valueEl.textContent = formatRangeValue(t.ctrl);
        return;
      }
      const slider = e.target.closest("[data-control-slider]");
      if (!slider) return;
      const t = controlFor(slider, "controlSlider");
      if (!t) return;
      t.ctrl.value = Number(slider.value);
      slider.style.setProperty("--p", sliderPercent(t.ctrl).toFixed(1) + "%");
      const valueEl = el.drawerContent.querySelector(`[data-control-value="${t.ci}"]`);
      if (valueEl) valueEl.textContent = formatControlValue(t.ctrl);
    });

    el.popover.addEventListener("click", (e) => {
      e.stopPropagation();
      const row = e.target.closest("[data-pop]");
      if (!row) return;
      const act = row.dataset.pop;
      if (act === "size") {
        state.size = state.size === "compact" ? "large" : "compact";
        el.stage.dataset.size = state.size;
        renderPopover("size");
        toast(`Window size: ${state.size === "compact" ? "Compact" : "Large"}`);
        return;
      }
      if (act === "themes") {
        closePopover();
        openModal("appearance");
        return;
      }
      if (act === "profiles") {
        closePopover();
        openModal("profiles");
        return;
      }
      if (act === "hud") {
        closePopover({ focus: true });
        toast("HUD layout editor opens in-game. Drag panels to place them.");
        return;
      }
      if (act === "masterkey") {
        closePopover({ focus: true });
        state.capturingMasterKey = true;
        toast("Press a key for the menu key. Esc cancels.");
      }
    });

    el.modal.addEventListener("click", (e) => {
      if (e.target === el.modal) {
        closeModal();
        return;
      }
      const closeBtn = e.target.closest("[data-modal-close]");
      if (closeBtn) {
        closeModal();
        return;
      }
      const tabBtn = e.target.closest("[data-modal-tab]");
      if (tabBtn) {
        const tab = tabBtn.dataset.modalTab === "profiles" ? "profiles" : "appearance";
        if (tab !== state.modalTab) {
          state.modalTab = tab;
          renderModal({ resetScroll: true });
        }
        return;
      }
      const themeBtn = e.target.closest("[data-theme-id]");
      if (themeBtn) {
        applyTheme(themeBtn.dataset.themeId);
        return;
      }
      const saveBtn = e.target.closest("[data-profile-save]");
      if (saveBtn) {
        saveProfile(Number(saveBtn.dataset.profileSave));
        return;
      }
      const loadBtn = e.target.closest("[data-profile-load]");
      if (loadBtn) {
        loadProfile(Number(loadBtn.dataset.profileLoad));
        return;
      }
    });

    el.reset.addEventListener("click", () => resetPreview(false));

    if (el.mascot) {
      /* The mascot's art, title and visibility are owned by
         applyTheme(); these listeners sit on the container itself,
         so they survive the art swaps. Client behaviour: clicking
         the mascot pops a snowball (Winter) or an egg (chicken
         themes) that rises and fades above it, and chicken clicks
         count up the egg tally shown beside the mascot. */
      el.mascot.addEventListener("click", (e) => {
        e.stopPropagation();
        if (prefersReducedMotion()) return;
        el.mascot.classList.remove("is-popping");
        void el.mascot.offsetWidth;
        el.mascot.classList.add("is-popping");
        const mascot = MASCOT_THEMES[state.theme];
        if (mascot && mascot.pop === "egg") {
          mascotEggs += 1;
          syncMascotEggs();
        }
      });
      el.mascot.addEventListener("animationend", (e) => {
        if (e.animationName === "cgMascotPop") el.mascot.classList.remove("is-popping");
      });
    }

    document.addEventListener("click", (e) => {
      if (el.popover.hidden) return;
      if (el.popover.contains(e.target) || el.gear.contains(e.target)) return;
      closePopover();
    });

    window.addEventListener("keydown", onGlobalKeydown, true);

    el.stage.dataset.size = state.size;
    applyTheme(state.theme);
    renderMenu({ grid: { resetScroll: true } });
  }


  /* ------------------------------------------------------------------------
     Clickable module detail modal (catalog, GUI preview, showcase, hero)
     ------------------------------------------------------------------------ */
  let moduleDetailReturnFocus = null;
  function settingSummary(ctrl) {
    if (ctrl.type === "toggle") return ctrl.value ? "On by default" : "Off by default";
    if (ctrl.type === "slider") return `${formatControlValue(ctrl)} · ${ctrl.min}–${ctrl.max}`;
    if (ctrl.type === "range") return `${formatRangeValue(ctrl)} · ${ctrl.min}–${ctrl.max}`;
    if (ctrl.type === "cycle") return (ctrl.options || []).join(" / ");
    if (ctrl.type === "action") return "In-game action";
    if (ctrl.type === "orepicker") {
      const ores = Array.isArray(ctrl.ores) ? ctrl.ores : [];
      return `${ores.filter((o) => o.on).length} of ${ores.length} ores on`;
    }
    if (ctrl.type === "info") return ctrl.text || "";
    return "";
  }
  function openModuleDetail(id, trigger) {
    const mod = BY_ID.get(id);
    if (!mod || !el.moduleDetail || !el.moduleDetailContent) return;
    closeAutobuilderDownload();
    moduleDetailReturnFocus = trigger || document.activeElement;
    const controls = state.controls[id] || mod.controls || [];
    const settings = controls.length ? controls.map((ctrl) => {
      const label = ctrl.type === "info" ? "Note" : (ctrl.label || "Setting");
      return `<li><strong>${esc(label)}</strong><span>${esc(settingSummary(ctrl))}</span></li>`;
    }).join("") : '<li><strong>Settings</strong><span>Managed in the GUI drawer</span></li>';
    const tags = (mod.tags || []).map((tag) => `<span>${esc(tag)}</span>`).join("");
    el.moduleDetailContent.innerHTML = `
      <div class="module-detail-head">
        <span class="module-detail-icon">${icon(mod.icon)}</span>
        <div><p class="module-detail-cat">${esc(mod.cat)}${mod.experimental ? " · Experimental" : ""}</p>
        <h2 id="moduleDetailTitle">${esc(mod.name)}</h2></div>
      </div>
      <p class="module-detail-desc" id="moduleDetailDesc">${esc(mod.desc)}</p>
      ${tags ? `<div class="module-detail-tags">${tags}</div>` : ""}
      <h3>Settings</h3>
      <ul class="module-setting-list">${settings}</ul>
      <div class="module-detail-actions">
        <button class="btn btn-primary" type="button" data-module-detail-preview="${esc(mod.id)}">Open in GUI preview ${icon("arrow-right")}</button>
        <button class="btn btn-secondary" type="button" data-module-detail-close>Close</button>
      </div>`;
    el.moduleDetail.hidden = false;
    document.body.classList.add("module-detail-open");
    const closeBtn = el.moduleDetail.querySelector(".module-detail-close");
    if (closeBtn) closeBtn.focus();
  }
  function closeModuleDetail() {
    if (!el.moduleDetail || el.moduleDetail.hidden) return;
    el.moduleDetail.hidden = true;
    document.body.classList.remove("module-detail-open");
    if (moduleDetailReturnFocus && document.contains(moduleDetailReturnFocus) && moduleDetailReturnFocus.offsetParent !== null) {
      moduleDetailReturnFocus.focus({ preventScroll: true });
    } else if (el.navToggle && el.navToggle.offsetParent !== null) {
      el.navToggle.focus({ preventScroll: true });
    }
    moduleDetailReturnFocus = null;
  }
  function initModuleDetails() {
    if (!el.moduleDetail) return;
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-module-detail]");
      if (trigger) { openModuleDetail(trigger.dataset.moduleDetail, trigger); return; }
      if (e.target.closest("[data-module-detail-close]")) { closeModuleDetail(); return; }
      const preview = e.target.closest("[data-module-detail-preview]");
      if (preview) {
        const id = preview.dataset.moduleDetailPreview;
        closeModuleDetail();
        openInPreview(id);
        return;
      }
      if (e.target === el.moduleDetail) closeModuleDetail();
    });
    document.addEventListener("keydown", (e) => {
      const trigger = e.target.closest && e.target.closest("[data-module-detail][role='button']");
      if (trigger && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openModuleDetail(trigger.dataset.moduleDetail, trigger);
        return;
      }
      if (el.moduleDetail.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeModuleDetail(); return; }
      if (e.key !== "Tab") return;
      const focusables = $$("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])", el.moduleDetail)
        .filter((node) => !node.disabled && node.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }, true);
  }

  /* ------------------------------------------------------------------------
     AutoBuilder standalone download menu (overlay opened from the
     Downloads grid card; same dialog pattern as the module detail modal)
     ------------------------------------------------------------------------ */
  let autobuilderDownloadReturnFocus = null;
  function openAutobuilderDownload(trigger) {
    if (!el.autobuilderDownload) return;
    closeModuleDetail();
    autobuilderDownloadReturnFocus = trigger || document.activeElement;
    el.autobuilderDownload.hidden = false;
    document.body.classList.add("module-detail-open");
    const closeBtn = el.autobuilderDownload.querySelector(".module-detail-close");
    if (closeBtn) closeBtn.focus();
  }
  function closeAutobuilderDownload() {
    if (!el.autobuilderDownload || el.autobuilderDownload.hidden) return;
    el.autobuilderDownload.hidden = true;
    document.body.classList.remove("module-detail-open");
    if (autobuilderDownloadReturnFocus && document.contains(autobuilderDownloadReturnFocus) && autobuilderDownloadReturnFocus.offsetParent !== null) {
      autobuilderDownloadReturnFocus.focus({ preventScroll: true });
    }
    autobuilderDownloadReturnFocus = null;
  }
  function initAutobuilderDownload() {
    if (!el.autobuilderDownload) return;
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-autobuilder-download]");
      if (trigger) { openAutobuilderDownload(trigger); return; }
      if (e.target.closest("[data-autobuilder-download-close]")) { closeAutobuilderDownload(); return; }
      if (e.target === el.autobuilderDownload) closeAutobuilderDownload();
    });
    document.addEventListener("keydown", (e) => {
      if (el.autobuilderDownload.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeAutobuilderDownload(); return; }
      if (e.key !== "Tab") return;
      const focusables = $$("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])", el.autobuilderDownload)
        .filter((node) => !node.disabled && node.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }, true);
  }

  /* ------------------------------------------------------------------------
     Module catalog
     ------------------------------------------------------------------------ */
  const CATALOG_FILTERS = [
    { id: "all", label: "All", test: () => true },
    { id: "donut", label: "Donut", test: (m) => isDonutModule(m) },
    ...Object.keys(CATEGORIES).map((key) => ({
      id: key,
      label: CATEGORIES[key].label || key,
      test: (m) => m.cat === key
    })),
    { id: "pvp", label: "PvP", test: (m) => /^Auto/.test(m.name) || m.id === "reach" }
  ];
  const catalog = { filter: "all", query: "" };

  function catalogVisible() {
    const q = catalog.query.trim().toLowerCase();
    const f = CATALOG_FILTERS.find((item) => item.id === catalog.filter) || CATALOG_FILTERS[0];
    return MODULES.filter((m) => m.id !== "scripts" && f.test(m) && (!q || matchesQuery(m, q)));
  }

  function renderCatalogFilters() {
    el.catalogFilter.innerHTML = CATALOG_FILTERS.map((f) => {
      const count = MODULES.filter((m) => m.id !== "scripts" && f.test(m)).length;
      const on = f.id === catalog.filter;
      return `<button class="filter-pill${on ? " is-active" : ""}" type="button" data-filter="${f.id}" aria-pressed="${on}">${esc(f.label)} <span class="filter-pill-count">${count}</span></button>`;
    }).join("");
  }

  function moduleCardHtml(m, delay) {
    const color = (CATEGORIES[m.cat] && CATEGORIES[m.cat].color) || "#ff9a45";
    const exp = !!m.experimental;
    const controlCount = (m.controls || []).length;
    const note = m.id === "scripts" ? "Scripting tab" : `${controlCount} control${controlCount === 1 ? "" : "s"}`;
    const tags = (m.tags || []).map((t) => `<span class="mod-tag">${esc(t)}</span>`).join("");
    return `<article class="mod-card${exp ? " is-exp" : ""}" data-module-card="${esc(m.id)}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="View ${esc(m.name)} details" style="--cat:${esc(color)};animation-delay:${delay}ms">
      <div class="mod-top">
        <span class="mod-icon">${icon(m.icon)}</span>
        <div class="mod-badges">${exp ? '<span class="mod-exp">Experimental</span>' : ""}<span class="mod-cat">${esc(m.cat)}</span></div>
      </div>
      <h3>${esc(m.name)}</h3>
      <p class="mod-desc">${esc(m.desc)}</p>
      <div class="mod-tags">${tags}</div>
      <div class="mod-foot">
        <button class="mod-try" type="button" data-open-preview="${esc(m.id)}">Open in GUI preview${icon("arrow-right")}</button>
        <span class="mod-cat-note">${esc(note)}</span>
      </div>
    </article>`;
  }

  function renderModules() {
    const q = catalog.query.trim();
    const list = catalogVisible();
    const filtering = catalog.filter !== "all" || q.length > 0;
    const total = MODULES.filter((m) => m.id !== "scripts").length;

    el.catalogEmpty.hidden = list.length > 0;
    el.catalogGrid.hidden = list.length === 0;
    el.catalogGrid.classList.remove("is-filtering");
    void el.catalogGrid.offsetWidth;
    el.catalogGrid.innerHTML = list.map((m, i) => moduleCardHtml(m, Math.min(i * 22, 260))).join("");
    if (list.length) el.catalogGrid.classList.add("is-filtering");

    el.catalogClear.hidden = !q;
    el.catalogReset.hidden = !filtering;
    el.catalogCount.textContent = filtering
      ? `Showing ${list.length} of ${total} modules`
      : `Showing all ${total} modules`;

    $$(".filter-pill", el.catalogFilter).forEach((pill) => {
      const on = pill.dataset.filter === catalog.filter;
      pill.classList.toggle("is-active", on);
      pill.setAttribute("aria-pressed", String(on));
    });
  }

  function resetCatalog() {
    catalog.filter = "all";
    catalog.query = "";
    el.catalogSearch.value = "";
    syncSiteSearchQuery("");
    renderModules();
  }

  function openInPreview(id) {
    const mod = BY_ID.get(id);
    if (!mod) return;
    closeMobileNav();
    closePopover();
    closeDrawer({ immediate: true });
    el.modal.hidden = true;
    state.modal = null;
    state.search = "";
    el.search.value = "";

    if (id === "scripts") {
      state.activeTab = "scripting";
      renderMenu({ grid: { resetScroll: true } });
      toast("Scripting tab opened. Use New script in-game.");
    } else {
      const current = activeTab();
      const inTab = current.id !== "scripting" && current.list().some((m) => m.id === id);
      state.activeTab = inTab ? current.id : "all";
      renderMenu({ grid: { resetScroll: true } });
      openDrawer(id, { focus: true });
    }
    const gui = document.getElementById("gui");
    const stage = document.getElementById("guiStage") || gui;
    if (stage) {
      const top = Math.max(0, stage.getBoundingClientRect().top + window.scrollY - 22);
      try { window.history.replaceState(null, "", "#gui"); } catch (err) { /* file:// may block this */ }
      window.scrollTo({ top: top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }

  function initCatalog() {
    if (!el.catalogGrid) return;
    el.catalogSearch.addEventListener("input", () => {
      catalog.query = el.catalogSearch.value;
      syncSiteSearchQuery(catalog.query);
      renderModules();
    });
    el.catalogSearch.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.catalogSearch.value) {
        e.stopPropagation();
        el.catalogSearch.value = "";
        catalog.query = "";
        syncSiteSearchQuery("");
        renderModules();
      }
    });
    el.catalogClear.addEventListener("click", () => {
      el.catalogSearch.value = "";
      catalog.query = "";
      syncSiteSearchQuery("");
      renderModules();
      el.catalogSearch.focus();
    });
    el.catalogFilter.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-filter]");
      if (!pill) return;
      catalog.filter = pill.dataset.filter;
      renderModules();
    });
    el.catalogReset.addEventListener("click", resetCatalog);
    el.catalogEmptyReset.addEventListener("click", () => {
      resetCatalog();
      el.catalogSearch.focus();
    });
    el.catalogGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-preview]");
      if (btn) { openInPreview(btn.dataset.openPreview); return; }
      const card = e.target.closest("[data-module-card]");
      if (card) openModuleDetail(card.dataset.moduleCard, card);
    });
    el.catalogGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest("button")) return;
      const card = e.target.closest("[data-module-card]");
      if (!card) return;
      e.preventDefault();
      openModuleDetail(card.dataset.moduleCard, card);
    });
    renderCatalogFilters();
    renderModules();
  }

  /* ------------------------------------------------------------------------
     Global site search (modules, features, and page sections)
     ------------------------------------------------------------------------ */
  function syncSiteSearchQuery(value) {
    if (!el.siteSearchInput) return;
    if (el.siteSearchInput.value !== value) el.siteSearchInput.value = value;
    if (el.siteSearch) el.siteSearch.classList.toggle("has-query", !!value);
    if (el.siteSearchClear) el.siteSearchClear.hidden = !value;
  }

  function initSiteSearch() {
    if (!el.siteSearch || !el.siteSearchInput || !el.siteSearchResults) return;

    const sectionEntries = [
      { type: "Feature", title: "Feature showcase", desc: "AutoBuilder, AutoMiner, Scripting, and themes", href: "#features", icon: "sparkles", keywords: "features showcase autobuilder autominer scripting themes liquid glass" },
      { type: "Page", title: "Scripting guide", desc: "The full Crimson scripting guide: write your own modules in JavaScript with the crimson API", href: "scripting.html", icon: "code", keywords: "scripting guide scripts javascript rhino api crimson.registerModule modules docs documentation" },
      { type: "Section", title: "GUI preview", desc: "Try the Crimson menu, themes, settings, and module cards", href: "#gui", icon: "panel", keywords: "gui menu preview themes appearance settings liquid glass" },
      { type: "Section", title: "All modules", desc: "Browse and filter all 42 visible Crimson modules", href: "#modules", icon: "grid", keywords: "modules catalog list categories search" },
      { type: "Section", title: "Downloads", desc: "Injector, Fabric jars, source code, sizes, and SHA-256 checksums", href: "#downloads", icon: "download", keywords: "download injector jar fabric source code sha256 checksum version" },
      { type: "Section", title: "Injector guide", desc: "How to run the universal Crimson injector", href: "#injector-guide", icon: "zap", keywords: "injector inject universal windows guide" },
      { type: "Section", title: "Install", desc: "Install Crimson with the injector or Fabric jars", href: "#install", icon: "package", keywords: "install setup fabric injector minecraft 26.2 26.3 26.4" },
      { type: "Section", title: "Reviews", desc: "Read approved player reviews or submit your own", href: "#reviews", icon: "star", keywords: "reviews ratings players feedback submit" }
    ];
    const moduleEntries = MODULES.map((mod) => ({
      type: "Module",
      title: mod.id === "scripts" ? "Scripting" : mod.name,
      desc: mod.desc,
      moduleId: mod.id,
      icon: mod.icon || "grid",
      keywords: `${mod.name} ${mod.id} ${mod.cat} ${isDonutModule(mod) ? "donut donutsmp" : ""} ${(mod.tags || []).join(" ")} ${(mod.controls || []).map((ctrl) => ctrl.label || "").join(" ")}`
    }));
    const entries = [...moduleEntries, ...sectionEntries];
    const suggestions = ["primechunkfinder", "autominer", "storageesp", "freecam", "xray"]
      .map((id) => entries.find((entry) => entry.moduleId === id))
      .filter(Boolean)
      .concat(sectionEntries.filter((entry) => ["Downloads", "Reviews"].includes(entry.title)));

    let results = [];
    let activeIndex = -1;

    const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    function scoreEntry(entry, query, tokens) {
      const title = normalize(entry.title);
      const keywords = normalize(entry.keywords);
      const desc = normalize(entry.desc);
      const haystack = `${title} ${keywords} ${desc}`;
      if (!tokens.every((token) => haystack.includes(token))) return -1;
      let score = entry.type === "Module" ? 20 : 8;
      if (title === query) score += 120;
      else if (title.startsWith(query)) score += 80;
      else if (title.includes(query)) score += 55;
      tokens.forEach((token) => {
        if (title.split(" ").some((word) => word.startsWith(token))) score += 18;
        else if (title.includes(token)) score += 12;
        if (keywords.includes(token)) score += 5;
        if (desc.includes(token)) score += 2;
      });
      return score;
    }

    function closeResults() {
      el.siteSearchResults.hidden = true;
      el.siteSearchInput.setAttribute("aria-expanded", "false");
      el.siteSearchInput.removeAttribute("aria-activedescendant");
      activeIndex = -1;
    }

    function setActive(index) {
      const options = $$(".site-search-option", el.siteSearchResults);
      if (!options.length) { activeIndex = -1; return; }
      activeIndex = (index + options.length) % options.length;
      options.forEach((option, i) => {
        const active = i === activeIndex;
        option.classList.toggle("is-active", active);
        option.setAttribute("aria-selected", String(active));
        if (active) {
          el.siteSearchInput.setAttribute("aria-activedescendant", option.id);
          option.scrollIntoView({ block: "nearest" });
        }
      });
    }

    function renderResults() {
      const rawQuery = el.siteSearchInput.value.trim();
      const query = normalize(rawQuery);
      const tokens = query ? query.split(/\s+/) : [];
      results = query
        ? entries.map((entry) => ({ entry, score: scoreEntry(entry, query, tokens) }))
          .filter((item) => item.score >= 0)
          .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
          .slice(0, 9)
          .map((item) => item.entry)
        : suggestions;

      const heading = query ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Popular searches";
      el.siteSearchResults.innerHTML = results.length ? `
        <p class="site-search-heading">${esc(heading)}</p>
        ${results.map((entry, i) => `
          <div class="site-search-option" id="siteSearchOption${i}" role="option" aria-selected="false" data-site-search-index="${i}">
            <span class="site-search-option-icon">${icon(entry.icon)}</span>
            <span class="site-search-option-copy"><strong>${esc(entry.title)}</strong><span>${esc(entry.desc)}</span></span>
            <span class="site-search-option-type">${esc(entry.type)}</span>
          </div>`).join("")}
        <p class="site-search-footer">Arrow keys to choose · Enter to open · Esc to close</p>`
        : `<div class="site-search-empty"><strong>No matches for “${esc(rawQuery)}”.</strong>Try a module name, category, download, install, or reviews.</div>`;

      el.siteSearchResults.hidden = false;
      el.siteSearchInput.setAttribute("aria-expanded", "true");
      if (el.siteSearchStatus) {
        el.siteSearchStatus.textContent = query
          ? `${results.length} search result${results.length === 1 ? "" : "s"} available.`
          : "Popular Crimson searches available.";
      }
      setActive(results.length ? 0 : -1);
    }

    function selectResult(entry) {
      if (!entry) return;
      closeResults();
      closeMobileNav();
      if (entry.moduleId) {
        openModuleDetail(entry.moduleId, el.siteSearchInput);
        return;
      }
      const target = document.querySelector(entry.href);
      if (!target) return;
      try { window.history.pushState(null, "", entry.href); } catch (err) { /* file:// may block this */ }
      target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    }

    function clearSearch(focusInput) {
      el.siteSearchInput.value = "";
      syncSiteSearchQuery("");
      catalog.query = "";
      if (el.catalogSearch) el.catalogSearch.value = "";
      renderModules();
      renderResults();
      if (focusInput) el.siteSearchInput.focus();
    }

    el.siteSearchInput.addEventListener("focus", renderResults);
    el.siteSearchInput.addEventListener("input", () => {
      const value = el.siteSearchInput.value;
      syncSiteSearchQuery(value);
      catalog.query = value;
      if (el.catalogSearch) el.catalogSearch.value = value;
      renderModules();
      renderResults();
    });
    el.siteSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (el.siteSearchResults.hidden) renderResults();
        else setActive(activeIndex + (e.key === "ArrowDown" ? 1 : -1));
      } else if (e.key === "Home" && !el.siteSearchResults.hidden) {
        e.preventDefault(); setActive(0);
      } else if (e.key === "End" && !el.siteSearchResults.hidden) {
        e.preventDefault(); setActive(results.length - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (el.siteSearchResults.hidden) renderResults();
        selectResult(results[activeIndex] || results[0]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (!el.siteSearchResults.hidden) closeResults();
        else if (el.siteSearchInput.value) clearSearch(true);
        else el.siteSearchInput.blur();
      } else if (e.key === "Tab") {
        closeResults();
      }
    });
    el.siteSearchResults.addEventListener("mousemove", (e) => {
      const option = e.target.closest("[data-site-search-index]");
      if (option) setActive(Number(option.dataset.siteSearchIndex));
    });
    el.siteSearchResults.addEventListener("click", (e) => {
      const option = e.target.closest("[data-site-search-index]");
      if (option) selectResult(results[Number(option.dataset.siteSearchIndex)]);
    });
    if (el.siteSearchClear) {
      el.siteSearchClear.addEventListener("click", () => clearSearch(true));
    }
    document.addEventListener("click", (e) => {
      if (!el.siteSearch.contains(e.target)) closeResults();
    });
    document.addEventListener("keydown", (e) => {
      const target = e.target;
      const typing = target && (target.matches("input, textarea, select") || target.isContentEditable);
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey;
      const commandK = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey);
      if ((!slash && !commandK) || (typing && !commandK)) return;
      if (el.moduleDetail && !el.moduleDetail.hidden) return;
      if (el.autobuilderDownload && !el.autobuilderDownload.hidden) return;
      e.preventDefault();
      if (window.innerWidth <= 880 && el.nav && !el.nav.classList.contains("is-open")) {
        el.nav.classList.add("is-open");
        el.navToggle.setAttribute("aria-expanded", "true");
        el.navToggle.setAttribute("aria-label", "Close navigation");
      }
      el.siteSearchInput.focus();
      el.siteSearchInput.select();
      renderResults();
    });
  }

  /* ------------------------------------------------------------------------
     Site: header, embers, reveal, copy buttons
     ------------------------------------------------------------------------ */
  function closeMobileNav() {
    if (!el.nav || !el.nav.classList.contains("is-open")) return;
    el.nav.classList.remove("is-open");
    el.navToggle.setAttribute("aria-expanded", "false");
    el.navToggle.setAttribute("aria-label", "Open navigation");
  }

  function initHeader() {
    if (!el.header) return;
    const setScrolled = () => el.header.classList.toggle("is-scrolled", window.scrollY > 14);
    setScrolled();
    window.addEventListener("scroll", setScrolled, { passive: true });
    if (el.navToggle && el.nav) {
      el.navToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.drawerOpen) closeDrawer({ immediate: true });
        closePopover();
        const open = !el.nav.classList.contains("is-open");
        el.nav.classList.toggle("is-open", open);
        el.navToggle.setAttribute("aria-expanded", String(open));
        el.navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      });
      el.nav.addEventListener("click", (e) => {
        if (e.target.closest("a")) closeMobileNav();
      });
      document.addEventListener("click", (e) => {
        if (!el.nav.classList.contains("is-open")) return;
        if (el.nav.contains(e.target) || el.navToggle.contains(e.target)) return;
        closeMobileNav();
      });
      window.addEventListener("resize", () => {
        if (window.innerWidth > 880) closeMobileNav();
      }, { passive: true });
    }
  }

  function initEmbers() {
    const canvas = el.embers;
    if (!canvas || prefersReducedMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, particles = [];

    function spawn(initial) {
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 12 + Math.random() * 30,
        r: 0.6 + Math.random() * 2.1,
        vy: -(0.16 + Math.random() * 0.52),
        vx: (Math.random() - 0.5) * 0.24,
        a: 0.16 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        pulse: 0.006 + Math.random() * 0.012,
        drift: Math.random() * Math.PI * 2,
        tone: Math.random()
      };
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(22, Math.min(64, Math.round(w / 25)));
      particles = Array.from({ length: count }, () => spawn(true));
    }
    function tick(now) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.vy;
        p.x += p.vx + Math.sin(now * 0.0004 + p.drift) * 0.16;
        p.phase += p.pulse;
        if (p.y < -24 || p.x < -32 || p.x > w + 32) {
          particles[i] = spawn(false);
          continue;
        }
        const alpha = p.a * (0.55 + 0.45 * Math.sin(p.phase));
        if (alpha <= 0.01) continue;
        ctx.fillStyle = p.tone < 0.62
          ? `rgba(255,${110 + Math.floor(p.tone * 150)},45,${alpha})`
          : `rgba(255,${170 + Math.floor((p.tone - 0.62) * 210)},90,${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.r > 1.75) {
          ctx.fillStyle = `rgba(255,120,40,${alpha * 0.16})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      window.requestAnimationFrame(tick);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.requestAnimationFrame(tick);
  }

  function initReveal() {
    const items = $$("[data-reveal]");
    if (!items.length) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    el.html.classList.add("reveal-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    items.forEach((node) => observer.observe(node));
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall back below */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function initCopyHashes() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest(".copy-hash");
      if (!btn) return;
      const text = btn.dataset.copy || "";
      const label = btn.querySelector("span");
      const use = btn.querySelector("use");
      const ok = await copyText(text);
      window.clearTimeout(btn._copyTimer);
      btn.classList.toggle("is-copied", ok);
      if (label) label.textContent = ok ? "Copied" : "Copy failed";
      if (use) use.setAttribute("href", ok ? "#i-check" : "#i-copy");
      btn._copyTimer = window.setTimeout(() => {
        btn.classList.remove("is-copied");
        if (label) label.textContent = "Copy";
        if (use) use.setAttribute("href", "#i-copy");
      }, 1800);
    });
  }

  function initModuleCounts() {
    $$("[data-module-count]").forEach((node) => {
      node.textContent = String(MODULES.filter((m) => m.id !== "scripts").length);
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  initModuleCounts();
  initHeader();
  initEmbers();
  initReveal();
  initCopyHashes();
  initCatalog();
  initSiteSearch();
  initPreview();
  initModuleDetails();
  initAutobuilderDownload();
})();
