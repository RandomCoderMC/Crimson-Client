/* Crimson Client — Ask AI.
   A contextual local assistant for this site. It builds its knowledge at
   runtime from the full Crimson corpus: every module in CRIMSON_MODULES
   (name, category, description, tags, controls), the text of the site's
   own sections, and a hand-written fact base (injector, vanilla support,
   launchers, versions, Donut preset, themes, Java). Retrieval scores the
   query against that corpus (TF-IDF style) and answers are composed from
   the best-matching facts and modules, with conversation context so
   follow-ups ("what settings does it have?") resolve to the last subject.
   It runs entirely in the visitor's browser: no model download, no
   external API, no network requests, nothing stored. It is a local
   retrieval assistant, not a cloud LLM. */
(function () {
  "use strict";

  var ALL_MODULES = window.CRIMSON_MODULES || [];
  var MODULES = ALL_MODULES.filter(function (m) { return m.id !== "scripts" && m.cat; });
  var CATEGORIES = window.CRIMSON_CATEGORIES || {};
  var VERSION = "4.8.0", INJECTOR = "2.2.85";
  var DONUT_NINE = ["autobasefinder", "autominer", "donutwheel", "donutmacroes", "rtpheatmap", "rtpzone", "primechunkfinder", "fakescoreboard", "donutregions"];
  var DONUT_PRESET = ["primechunkfinder", "playeresp", "storageesp", "xray", "autotool", "fakescoreboard"];

  /* ------------------------- normalization ------------------------- */
  var STOP = { the: 1, a: 1, an: 1, is: 1, are: 1, do: 1, does: 1, i: 1, me: 1, my: 1, to: 1, of: 1, for: 1, in: 1, on: 1, what: 1, how: 1, can: 1, you: 1, it: 1, and: 1, or: 1, with: 1, this: 1, that: 1, about: 1, tell: 1, explain: 1, please: 1, have: 1, has: 1, its: 1, there: 1, any: 1, much: 1, many: 1, which: 1, who: 1, when: 1, where: 1, why: 1, should: 1, would: 1, could: 1, get: 1, got: 1, use: 1, using: 1, used: 1, work: 1, works: 1, know: 1, need: 1, want: 1, like: 1, just: 1, really: 1, thing: 1, play: 1, run: 1 };
  function norm(s) {
    var out = String(s || "").toLowerCase().replace(/[^a-z0-9&+.\s]/g, " ").replace(/\s+/g, " ").trim();
    out = out.replace(/\bmc\b/g, "minecraft").replace(/\bu\b/g, "you")
      .replace(/\bcant\b/g, "can not").replace(/\bdont\b/g, "do not")
      .replace(/\bwanna\b/g, "want to").replace(/\bgotta\b/g, "have to");
    return out;
  }
  function tokens(s) { return norm(s).split(" ").filter(function (t) { return t && !STOP[t]; }); }
  function tokenHit(needle, qTokens) {
    return qTokens.some(function (t) { return t === needle || t === needle + "s" || needle === t + "s"; });
  }

  /* ------------------------- fact base ------------------------- */
  var FACTS = [
    { id: "about", q: "What is Crimson?", keys: ["what is crimson", "about crimson", "tell me about crimson"],
      text: "Crimson Client " + VERSION + " is a dark-red Fabric utility client for Minecraft 26.2–26.4, built by RandomCoderMC. It has 42 visible modules, 4 themes plus custom accents, a scripting engine, and a universal Windows injector (" + INJECTOR + "). Featured AutoMiner leads the showcase.",
      links: [["#features", "See features"], ["#modules", "Browse modules"]] },
    { id: "vanilla", q: "Does it work on vanilla?", keys: ["vanilla", "no mods", "without fabric", "plain minecraft", "unmodded", "stock minecraft", "no fabric", "without mods", "base game"],
      text: "Yes. The universal injector works on a running vanilla game — Minecraft 26.2, 26.3, 26.4 or 26.4.1 with no mods and no Fabric installed, and the exe needs no Java or JDK either. Start vanilla to the main menu, run the injector, and inject. The standalone Fabric jars are the other route: those do need Fabric Loader installed and run on Java 25.",
      links: [["#injector-guide", "Injector guide"], ["#downloads", "Downloads"]] },
    { id: "launchers", q: "Which launchers are supported?", keys: ["launcher", "launchers", "onec lient", "oneclient", "prism", "lunar", "multimc", "multi mc"],
      text: "The injector detects Fabric profiles, OneClient, Prism and other supported launchers automatically when you click Refresh. Lunar Client is not confirmed — it has not been tested with Crimson, so support there is not promised. Vanilla through the normal launcher works via the injector.",
      links: [["#injector-guide", "Injector guide"]] },
    { id: "download", q: "Which download do I need?", keys: ["download", "get crimson", "where do i get", "which file", "which one should", "which download"],
      text: "Two routes: the universal injector (crimson-injector-" + INJECTOR + ".exe, 7.40 MB, Windows) bundles client " + VERSION + " and covers Minecraft 26.4.1, 26.4, 26.3 and 26.2 with no JDK needed. Or grab the Fabric jar for your exact version: 26.4 (2.52 MB), 26.3 (2.51 MB) or 26.2 (2.50 MB). The source code zip (1.67 MB) is there too. Every download shows its real SHA-256 checksum.",
      links: [["#downloads", "Go to downloads"]] },
    { id: "injector", q: "How do I use the injector?", keys: ["injector", "inject", "hot inject", "hot-inject"],
      text: "Start Minecraft 26.4.1, 26.4, 26.3 or 26.2 and stop at the main menu, then run crimson-injector-" + INJECTOR + ".exe on Windows x64 (no Java or JDK needed). Click Refresh, pick your running game, choose a GUI surface — In-game, External desktop window, or Web at 127.0.0.1 — then click Inject and press \\ in game to open the menu. Keep the injector open while you play, especially for External and Web. The same exe can also install a Fabric jar for you.",
      links: [["#injector-guide", "Injector guide"], ["#downloads", "Download injector"]] },
    { id: "install", q: "How do I install the Fabric jar?", keys: ["install", "fabric jar", "mods folder", "manual install"],
      text: "For a manual Fabric install: add Fabric Loader 0.19 or newer for Minecraft 26.2, 26.3 or 26.4, run the game on Java 25, download the " + VERSION + " jar that matches your version, and drop it in your mods folder (keep only one Crimson jar). Launch with the Fabric profile and press \\ to open the menu.",
      links: [["#install", "Install steps"], ["#downloads", "Download a jar"]] },
    { id: "fabricmod", q: "Is Crimson a Fabric mod?", keys: ["fabric mod", "is it a mod", "mod or client", "what java", "java version", "java 25", "need java", "jdk", "fabric loader"],
      text: "Both forms exist. The standalone jars are Fabric mods: Fabric Loader 0.19 or newer, game on Java 25, jar in the mods folder. The universal injector is a Windows exe that bundles the client and needs no Java or JDK at all — it injects into a game that is already running, vanilla included.",
      links: [["#downloads", "Downloads"], ["#install", "Install steps"]] },
    { id: "menu", q: "How do I open the menu?", keys: ["open the menu", "menu key", "how do i open", "keybind", "backslash", "gui key"],
      text: "Press \\ (backslash) in game to open the Crimson menu. That works for both the injector and the Fabric jar. In the menu you can search modules, flip them on, and slide open each module's drawer for its controls.",
      links: [["#gui", "Try the GUI preview"]] },
    { id: "panic", q: "How do I turn Crimson off?", keys: ["panic", "unload", "turn it off", "stop crimson", "disable everything", "end key"],
      text: "Click Panic in the injector or press END in game to stop/unload. If the injector says the unload may not have landed, restart Minecraft to turn Crimson fully off. Inside the menu, the MASTER switch pauses everything and restores the same loadout when you flip it back.",
      links: [["#injector-guide", "Injector guide"]] },
    { id: "versions", q: "Which Minecraft versions are supported?", keys: ["version", "supported versions", "minecraft version", "26.2", "26.3", "26.4", "1.21"],
      text: "Crimson " + VERSION + " supports Minecraft 26.2, 26.3 and 26.4. The universal injector also covers 26.4.1. There is no 1.21.11 Crimson build — the injector and jars are 26.x only.",
      links: [["#downloads", "Downloads"]] },
    { id: "themes", q: "What themes are there?", keys: ["theme", "themes", "color", "colour", "accent", "pink lavender", "winter", "chicken"],
      text: "Crimson has 4 themes — Crimson, Winter, Chicken and Brown Chicken — plus custom accents, including the pink-lavender colors. You can also save loadouts in four profile slots or load the Donut preset. This website itself has a light/dark toggle in the top bar and defaults to dark.",
      links: [["#gui", "GUI preview"]] },
    { id: "preset", q: "What is in the Donut preset?", keys: ["donut preset", "preset", "preset modules", "what does the preset turn on"],
      text: "The Donut preset (Crimson " + VERSION + ") turns on exactly six modules and everything else off: Prime Chunk Finder, Player ESP + Bypass, StorageESP, Xray set to diamond and emerald ores only (including deepslate variants), AutoTool, and Fake Scoreboard titled Crimson Client showing your real balance. Your keybinds are preserved when you load it. It lives in the profiles screen behind the gear icon and is never loaded automatically.",
      links: [["#gui", "GUI preview"]] },
    { id: "anticheat", q: "Does it bypass the DonutSMP anticheat?", keys: ["bypass", "anticheat", "anti cheat", "donutsmp anticheat", "does it bypass", "detectable", "manual checks"],
      text: "Yes — AutoMiner and Auto Base Finder bypass the DonutSMP anticheat. The trade-off is that they are more detectable by manual checks: staff watching or screensharing can spot them, so that part is on you.",
      links: [["#modules", "Modules"]] },
    { id: "donuttab", q: "What is in the Donut tab?", keys: ["donut tab", "donutsmp", "donut modules"],
      text: "The Donut tab contains only nine modules: Auto Base Finder, AutoMiner, Donut Wheel, Donut Macros, RTP Heatmap, RTP Zone, Prime Chunk Finder, Fake Scoreboard and Donut Regions — nothing else. Crimson is tuned for DonutSMP, and featured AutoMiner is hazard aware, mines in all mining styles, sells junk automatically, and automatically goes to a base.",
      links: [["#features", "Features"], ["#modules", "Modules"]] },
    { id: "counts", q: "How many modules are there?", keys: ["how many modules", "module count", "how many"],
      text: "Crimson " + VERSION + " has 42 visible modules across the Finder, Player and Info categories, plus the Scripting tab. The menu tabs are All, Enabled, Donut, Finder, Player, Scripting and Favorites.",
      links: [["#modules", "Browse all 42"]] },
    { id: "reviews", q: "How do reviews work?", keys: ["review", "reviews", "rate", "feedback"],
      text: "Reviews live at the bottom of this page. Submitting opens a prefilled GitHub issue in RandomCoderMC/Crimson-Client (a GitHub account is required) labeled review-pending. A review appears on the site only after it is approved with the review-approved label, so nothing fake is shown.",
      links: [["#reviews", "Reviews"]] },
    { id: "source", q: "Where is the source code?", keys: ["source", "source code", "github", "open source"],
      text: "The Crimson " + VERSION + " source code is downloadable from this site (crimson-client-" + VERSION + "-source.zip, 1.67 MB) and the project lives on GitHub at RandomCoderMC/Crimson-Client. The zip includes client source for 26.2 and 26.3, the addon API, injector source, build scripts and the build log, credited to RandomCoderMC.",
      links: [["#downloads", "Download source"]] },
    { id: "checksum", q: "How do I verify a download?", keys: ["checksum", "sha", "verify", "hash", "virus", "flagged", "smartscreen", "defender", "safe download"],
      text: "Every download on this page shows its real SHA-256 checksum with a copy button, so you can verify your file after downloading. The injector is an unsigned Windows exe, so Chrome, SmartScreen or Defender may warn about it — that is normal for unsigned injectors. Only download from this site and check the checksum matches.",
      links: [["#downloads", "Downloads + checksums"]] },
    { id: "config", q: "Where are settings saved?", keys: ["config", "settings saved", "where are settings", "profiles"],
      text: "Crimson saves its config to config/crimson-client.json in your game folder. Scripts go in config/scripts/*.js. Profiles and the HUD editor live behind the gear icon in the menu, with four loadout slots plus the Donut preset.",
      links: [["#install", "Install + config"]] },
    { id: "scripting", q: "How does scripting work?", keys: ["script", "scripting", "javascript", "rhino", "addon"],
      text: "Crimson's Scripting tab runs JavaScript files from config/scripts/*.js on a sandboxed Mozilla Rhino engine, with an in-client editor, auto-reload, optional module wrapping and per-script toggles. It is a system tab rather than a normal module card, which is why the catalog counts 42 visible modules.",
      links: [["#features", "Feature showcase"]] },
    { id: "price", q: "Is Crimson free?", keys: ["price", "cost", "free", "pay", "buy", "how much", "paid", "purchase", "charge"],
      text: "The downloads on this page — injector, Fabric jars and source code — are linked directly with their sizes and SHA-256 checksums, and no price is listed here. Grab the file that matches how you play from the downloads section.",
      links: [["#downloads", "Downloads"]] },
    { id: "author", q: "Who made Crimson?", keys: ["who made", "creator", "author", "randomcodermc", "developer"],
      text: "Crimson Client is created by RandomCoderMC. The project and this website live on GitHub under RandomCoderMC/Crimson-Client.",
      links: [["#downloads", "Downloads"]] },
    { id: "safety", q: "Is Crimson allowed on servers?", keys: ["allowed", "banned", "ban", "detectable", "undetectable", "server rules", "safe to use"],
      text: "Crimson is a utility mod, and some servers do not allow mods like this. Check the rules of the server you play on before you queue, and treat highly detectable modules with care. Nothing here is promised undetectable.",
      links: [["#install", "Before you queue"]] },
    { id: "counter", q: "How do download counts work?", keys: ["download count", "how many downloads", "downloads lifetime"],
      text: "Downloads are hosted as GitHub Release assets on the Crimson-Client repo. GitHub tracks a lifetime download count for each release asset (injector, jars and source), visible on the release page itself — the site no longer displays a counter of its own.",
      links: [["#downloads", "Downloads"]] },
    { id: "self", q: "How does Ask AI work?", keys: ["ask ai", "are you ai", "local ai", "how do you work", "chatbot", "thinking", "real ai"],
      text: "I am Crimson's built-in local assistant. I search this site's full module data, section text and a Crimson fact base right in your browser and compose answers from what matches — no model download, no external API, and nothing you type is sent anywhere or stored. I am not a cloud LLM, so I stick to Crimson facts.",
      links: [] },
    { id: "hello", q: "Say hello", keys: ["hello", "hi", "hey", "yo"],
      text: "Hey! Ask me about Crimson modules, the featured AutoMiner, downloads, the injector, install steps, themes, search, reviews or the source code.",
      links: [] },
    { id: "thanks", q: "Say thanks", keys: ["thank", "thanks", "nice", "cool", "great"],
      text: "Anytime. If you want, ask about a specific module by name, or tap one of the suggested questions.",
      links: [] }
  ];

  /* Guard facts: platform/device questions are checked BEFORE any module
     or section retrieval, so a generic verb ("play") can never drag in a
     module like Player ESP for a question about Android. */
  var GUARD_FACTS = [
    { id: "platforms", keys: ["android", "ios", "iphone", "ipad", "phone", "mobile", "bedrock", "pocket edition", "console", "xbox", "playstation", "ps4", "ps5", "nintendo", "switch", "tablet"],
      text: "No — Crimson is for Minecraft Java Edition on a Windows PC. The injector is a Windows .exe, and the standalone jars need Java 25 and Fabric Loader. It doesn't run on Android or iOS, on Bedrock / Pocket Edition, or on consoles like Xbox, PlayStation or Switch.",
      links: [["#downloads", "Downloads"], ["#injector-guide", "Injector guide"]] },
    { id: "maclinux", keys: ["mac", "macos", "linux", "ubuntu", "osx", "os x"],
      text: "Partly. The injector is a Windows-only .exe, so there is no Mac or Linux injector. The standalone Fabric jars are cross-platform though: they run anywhere Minecraft Java Edition runs with Fabric Loader and Java 25, Mac and Linux included — you just drop the jar in the mods folder instead of injecting.",
      links: [["#downloads", "Downloads"], ["#install", "Install steps"]] }
  ];
  function guardAnswer(q, qTokens) {
    for (var i = 0; i < GUARD_FACTS.length; i++) {
      var f = GUARD_FACTS[i], hit = false;
      f.keys.forEach(function (k) {
        if (hit) return;
        if (k === "switch" && /master/.test(q)) return; /* the MASTER switch is not a console */
        if (k.indexOf(" ") !== -1) { if (q.indexOf(k) !== -1) hit = true; }
        else if (tokenHit(k, qTokens)) hit = true;
      });
      if (hit) return f;
    }
    return null;
  }

  var SUGGESTIONS = [
    "What is AutoMiner?",
    "Does it work on vanilla?",
    "How do I use the injector?",
    "Which download do I need?",
    "What themes are there?",
    "How do reviews work?",
    "Where is the source code?"
  ];

  /* ------------------------- corpus + TF-IDF ------------------------- */
  function controlText(m) {
    return (m.controls || []).map(function (c) { return c.label || c.text || ""; }).join(" ");
  }
  function moduleDocText(m) {
    return m.name + " " + m.cat + " " + m.desc + " " + (m.tags || []).join(" ") + " " + controlText(m);
  }
  var DOCS = [];
  FACTS.forEach(function (f) { DOCS.push({ kind: "fact", ref: f, text: f.text + " " + f.keys.join(" ") }); });
  MODULES.forEach(function (m) { DOCS.push({ kind: "module", ref: m, text: moduleDocText(m) }); });
  /* Site sections, read from the live page when available. */
  (function () {
    if (typeof document === "undefined" || !document.querySelectorAll) return;
    try {
      var secs = document.querySelectorAll("section[id], div[id]");
      for (var i = 0; i < secs.length; i++) {
        var id = secs[i].id;
        if (!/feature|injector|install|download|review|gui|module/i.test(id || "")) continue;
        var txt = (secs[i].textContent || "").replace(/\s+/g, " ").trim();
        if (txt.length < 80) continue;
        var chunks = txt.match(/[^.!?]+[.!?]+/g) || [txt];
        var buf = "";
        chunks.forEach(function (c) {
          buf += c;
          if (buf.length > 240) { DOCS.push({ kind: "section", ref: { id: id }, text: buf.trim() }); buf = ""; }
        });
        if (buf.trim().length > 40) DOCS.push({ kind: "section", ref: { id: id }, text: buf.trim() });
      }
    } catch (e) { /* sections are a bonus corpus; never break the assistant */ }
  })();
  var DF = {};
  DOCS.forEach(function (d) {
    d.toks = tokens(d.text);
    var seen = {};
    d.toks.forEach(function (t) { if (!seen[t]) { seen[t] = 1; DF[t] = (DF[t] || 0) + 1; } });
  });
  function idf(t) { return Math.log(1 + DOCS.length / (1 + (DF[t] || 0))); }
  function retrieve(qTokens, kind) {
    var scored = [];
    DOCS.forEach(function (d) {
      if (kind && d.kind !== kind) return;
      var s = 0;
      qTokens.forEach(function (t) {
        var tf = 0;
        d.toks.forEach(function (dt) {
          if (dt === t || dt === t + "s" || t === dt + "s") tf++;
          else if (t.length >= 4 && dt.length >= 4 && (dt.indexOf(t) === 0 || t.indexOf(dt) === 0)) tf += 0.7; /* find ~ finder */
        });
        if (tf) s += idf(t) * (1 + Math.log(tf));
      });
      if (d.kind === "module") {
        var nm = tokens(d.ref.name), tg = tokens((d.ref.tags || []).join(" "));
        qTokens.forEach(function (t) {
          if (nm.some(function (x) { return x === t || x === t + "s" || t === x + "s"; })) s += 6;
          if (tg.some(function (x) { return x === t; })) s += 3;
        });
      }
      if (s > 0) scored.push({ doc: d, score: s });
    });
    return scored.sort(function (a, b) { return b.score - a.score; });
  }
  function factKeyScore(f, q, qTokens) {
    var s = 0;
    f.keys.forEach(function (k) {
      if (q.indexOf(k) !== -1) s += k.indexOf(" ") !== -1 ? 60 : 25;
      var kt = tokens(k), hits = 0;
      kt.forEach(function (t) { if (tokenHit(t, qTokens)) hits++; });
      if (hits >= 2) s += hits * 10 + (hits === kt.length ? 20 : 0);
      else if (hits === 1 && kt.length === 1 && k.length >= 5) s += 15;
    });
    return s;
  }
  function findModule(q, qTokens) {
    var best = null, bestScore = 0;
    MODULES.forEach(function (m) {
      var name = norm(m.name), id = norm(m.id), score = 0;
      if (q.indexOf(name) !== -1 || q.replace(/\s/g, "").indexOf(id.replace(/\s/g, "")) !== -1) score += 100;
      var nt = tokens(m.name), hits = nt.filter(function (t) { return qTokens.indexOf(t) !== -1; }).length;
      if (nt.length && hits === nt.length) score += 30; else if (hits) score += 8;
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return bestScore >= 30 ? best : null;
  }
  function findAllModules(q, qTokens) {
    var found = [];
    MODULES.forEach(function (m) { if (findModule === null) return; });
    MODULES.forEach(function (m) {
      var name = norm(m.name);
      if (q.indexOf(name) !== -1 || q.replace(/\s/g, "").indexOf(norm(m.id).replace(/\s/g, "")) !== -1) found.push(m);
    });
    return found;
  }

  /* ------------------------- answer builders ------------------------- */
  function firstSentence(s) {
    var parts = String(s).match(/[^.!?]+[.!?]+/g) || [String(s)];
    for (var i = 0; i < parts.length; i++) { if (parts[i].trim().length > 25) return parts[i].trim(); }
    return parts[0].trim();
  }
  function controlSummary(m, full) {
    var cs = (m.controls || []).filter(function (c) { return c.type !== "info"; });
    if (!cs.length) return "";
    var parts = cs.map(function (c) {
      var v = "";
      if (c.type === "toggle") v = " (" + (c.value ? "on" : "off") + " by default)";
      else if (c.type === "slider") v = " (" + c.min + "–" + c.max + ", default " + c.value + (c.suffix || "") + ")";
      else if (c.type === "cycle" && c.options) v = " (" + c.options.join(" / ") + ", default " + c.options[c.value || 0] + ")";
      return c.label + (full ? v : "");
    });
    return (full ? "Its controls: " : "Controls include ") + parts.join(", ") + ".";
  }
  function moduleAnswer(m) {
    var text = m.name + " (" + m.cat + "): " + m.desc;
    if (m.tags && m.tags.length) text += " Tags: " + m.tags.join(", ") + ".";
    var cs = controlSummary(m, false);
    if (cs) text += " " + cs;
    if (m.experimental) text += " It is marked experimental.";
    return { text: text, module: m.id, links: [["#modules", "Module catalog"]] };
  }
  function settingsAnswer(m) {
    var full = controlSummary(m, true);
    var infos = (m.controls || []).filter(function (c) { return c.type === "info"; }).map(function (c) { return c.text; });
    var text = m.name + " settings — " + (full || "it has no adjustable controls listed; it is a simple on/off module.");
    if (infos.length) text += " " + infos.join(" ");
    text += " Open the menu with \\, search " + m.name + ", and slide open its drawer to change them.";
    return { text: text, module: m.id, links: [["#modules", "Module catalog"]] };
  }
  function compareAnswer(a, b) {
    var text = a.name + " vs " + b.name + ". " +
      a.name + " (" + a.cat + "): " + firstSentence(a.desc) + " " +
      b.name + " (" + b.cat + "): " + firstSentence(b.desc);
    if (a.tags && a.tags.length) text += " " + a.name + " tags: " + a.tags.join(", ") + ".";
    if (b.tags && b.tags.length) text += " " + b.name + " tags: " + b.tags.join(", ") + ".";
    var ca = controlSummary(a, false), cb = controlSummary(b, false);
    if (ca) text += " " + a.name + ": " + ca;
    if (cb) text += " " + b.name + ": " + cb;
    return { text: text, module: a.id, links: [["#modules", "Module catalog"]] };
  }

  /* ------------------------- conversation context ------------------------- */
  var lastModule = null, lastFact = null;
  function donutTabAnswer(m) {
    var inTab = DONUT_NINE.indexOf(m.id) !== -1;
    return { text: inTab ? "Yes — " + m.name + " is one of the nine Donut tab modules." :
      "No — " + m.name + " is in the " + m.cat + " category, not the Donut tab. The Donut tab holds only Auto Base Finder, AutoMiner, Donut Wheel, Donut Macros, RTP Heatmap, RTP Zone, Prime Chunk Finder, Fake Scoreboard and Donut Regions.",
      module: m.id, links: [["#modules", "Module catalog"]] };
  }
  function followUp(q, qTokens) {
    if (!lastModule) return null;
    var m = lastModule;
    if (/setting|control|option|config|adjust|slider|toggle/.test(q)) return settingsAnswer(m);
    if (/donut tab/.test(q)) return donutTabAnswer(m);
    if (/categor|which tab|where is|where does/.test(q)) return { text: m.name + " is in the " + m.cat + " category" + (DONUT_NINE.indexOf(m.id) !== -1 ? " and also sits in the Donut tab." : ".") , module: m.id, links: [["#modules", "Module catalog"]] };
    if (/open|enable|turn on|activate|use it|start it/.test(q)) return { text: "To turn on " + m.name + ": press \\ in game to open the menu, search \"" + m.name + "\", and flip its switch. Slide open its drawer for its controls.", module: m.id, links: [["#gui", "GUI preview"]] };
    if (/default/.test(q)) return settingsAnswer(m);
    if (/^(what|how|is|does|can|tell)/.test(q) && qTokens.length <= 5) return moduleAnswer(m);
    return null;
  }

  function answer(raw) {
    var q = norm(raw), qTokens = tokens(raw);
    if (!q) return { text: "Ask me something about Crimson — a module name works great.", links: [] };

    /* Platform/device guards outrank everything else. */
    var guard = guardAnswer(q, qTokens);
    if (guard) { lastFact = guard; return { text: guard.text, links: guard.links || [] }; }

    /* Named modules first: comparison when two are named. */
    var named = findAllModules(q, qTokens);
    if (named.length >= 2 && /vs|versus|compare|difference|better|or /.test(q)) {
      lastModule = named[0]; return compareAnswer(named[0], named[1]);
    }
    var mod = named[0] || findModule(q, qTokens);

    /* Settings asked about a named module. */
    if (mod && /setting|control|option|slider|toggle|default/.test(q)) { lastModule = mod; return settingsAnswer(mod); }
    if (mod && /donut tab/.test(q)) { lastModule = mod; return donutTabAnswer(mod); }

    /* Counts. */
    if (/how many|module count|number of modules/.test(q)) {
      var byCat = {};
      MODULES.forEach(function (m) { byCat[m.cat] = (byCat[m.cat] || 0) + 1; });
      var parts = Object.keys(byCat).map(function (c) { return byCat[c] + " in " + c; }).join(", ");
      lastFact = FACTS.filter(function (f) { return f.id === "counts"; })[0];
      return { text: "Crimson " + VERSION + " has " + MODULES.length + " visible modules in the catalog (" + parts + "), plus the Scripting tab. The Donut tab holds nine of them.", links: [["#modules", "Browse modules"]] };
    }

    /* A named module with a what-is style question wins over the
       category listing ("what is Prime Chunk Finder" names the Finder
       category only by coincidence). */
    if (mod && /what is|what does|tell me about|explain/.test(q)) { lastModule = mod; return moduleAnswer(mod); }

    /* Category listing. */
    var catNames = Object.keys(CATEGORIES);
    for (var i = 0; i < catNames.length; i++) {
      if (q.indexOf(norm(catNames[i])) !== -1 && /list|what|which|in the|inside|modules|category/.test(q)) {
        var inCat = MODULES.filter(function (m) { return m.cat === catNames[i]; });
        if (inCat.length) return { text: "The " + catNames[i] + " category has " + inCat.length + " modules: " + inCat.map(function (m) { return m.name; }).join(", ") + ". Click any card in the catalog for details.", links: [["#modules", "Module catalog"]] };
      }
    }
    /* Follow-ups about the last subject ("is it in the donut tab?"). */
    if (!mod) {
      var fu = followUp(q, qTokens);
      if (fu) return fu;
    }
    if (/donut tab/.test(q) && !mod) {
      var f9 = FACTS.filter(function (f) { return f.id === "donuttab"; })[0];
      lastFact = f9; return { text: f9.text, links: f9.links };
    }

    /* Facts by key score. */
    var bestFact = null, bestFactScore = 0;
    FACTS.forEach(function (f) { var s = factKeyScore(f, q, qTokens); f._score = s; if (s > bestFactScore) { bestFactScore = s; bestFact = f; } });

    /* Topical multi-module retrieval: "what helps find bases" etc. */
    if (!mod && bestFactScore < 60 && /^(what|which|anything|something|show|list|recommend|suggest)/.test(q)) {
      var mods = retrieve(qTokens, "module").filter(function (r) { return r.score >= 3; }).slice(0, 4);
      if (mods.length >= 2) {
        lastModule = mods[0].doc.ref;
        var lines = mods.map(function (r) { return r.doc.ref.name + " — " + firstSentence(r.doc.ref.desc); });
        return { text: "From Crimson's modules, these match best: " + lines.join(" "), module: lastModule.id, links: [["#modules", "Module catalog"]] };
      }
    }

    if (mod && (!bestFact || bestFactScore < 60 || /what is|what does|tell me about|explain/.test(q))) {
      if (!(bestFact && bestFact.module === mod.id)) { lastModule = mod; return moduleAnswer(mod); }
    }
    if (bestFact && bestFactScore >= 25) {
      lastFact = bestFact;
      var out = { text: bestFact.text, links: bestFact.links || [], module: bestFact.module || null };
      /* Compose: append the best-matching module when it adds real info. */
      var top = retrieve(qTokens, "module")[0];
      if (top && top.score >= 4 && !(bestFact.module === top.doc.ref.id)) {
        out.text += " Related module: " + top.doc.ref.name + " — " + firstSentence(top.doc.ref.desc);
        out.module = top.doc.ref.id; lastModule = top.doc.ref;
      }
      return out;
    }
    if (mod) { lastModule = mod; return moduleAnswer(mod); }

    /* Corpus fallback: best section passage, if it is a strong match. */
    var sec = retrieve(qTokens, "section")[0];
    if (sec && sec.score >= 6) return { text: sec.doc.text, links: [["#" + sec.doc.ref.id, "Read that section"]] };

    var closest = FACTS.filter(function (f) { return f.q && f._score > 0; })
      .sort(function (a, b) { return b._score - a._score; })
      .slice(0, 3).map(function (f) { return f.q; });
    if (!closest.length) closest = SUGGESTIONS.slice(0, 3);
    return {
      text: "I don't have that one — I only answer from Crimson's site facts, not general knowledge. These are the closest questions I can answer:",
      links: [["#modules", "Browse modules"], ["#downloads", "Downloads"]],
      suggest: closest
    };
  }

  /* ------------------------------------------------------------------ */
  /* UI                                                                  */
  /* ------------------------------------------------------------------ */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var root = el("div", "ask-ai");
  var button = el("button", "ask-ai-button");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "askAiPanel");
  button.setAttribute("aria-label", "Ask AI about Crimson Client");
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.7 4.6L18 9.2l-4.3 1.6L12 15.4l-1.7-4.6L6 9.2l4.3-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg><span>Ask AI</span>';

  var panel = el("section", "ask-ai-panel");
  panel.id = "askAiPanel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Ask AI about Crimson Client");
  panel.hidden = true;

  var head = el("div", "ask-ai-head");
  var headCopy = el("div", "ask-ai-head-copy");
  headCopy.appendChild(el("strong", null, "Ask AI"));
  headCopy.appendChild(el("span", null, "Local answers · runs in your browser, nothing downloaded or sent"));
  var closeBtn = el("button", "ask-ai-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close Ask AI");
  head.appendChild(headCopy);
  head.appendChild(closeBtn);

  var log = el("div", "ask-ai-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  log.setAttribute("aria-label", "Ask AI conversation");

  var chips = el("div", "ask-ai-chips");
  chips.setAttribute("aria-label", "Suggested questions");
  SUGGESTIONS.forEach(function (s) {
    var chip = el("button", "ask-ai-chip", s);
    chip.type = "button";
    chip.addEventListener("click", function () { ask(s); });
    chips.appendChild(chip);
  });

  var form = el("form", "ask-ai-form");
  var input = el("input", "ask-ai-input");
  input.type = "text";
  input.maxLength = 300;
  input.placeholder = "Ask about Crimson…";
  input.setAttribute("aria-label", "Ask a question about Crimson Client");
  input.autocomplete = "off";
  var send = el("button", "ask-ai-send", "Send");
  send.type = "submit";
  form.appendChild(input);
  form.appendChild(send);

  panel.appendChild(head);
  panel.appendChild(log);
  panel.appendChild(chips);
  panel.appendChild(form);
  root.appendChild(panel);
  root.appendChild(button);
  document.body.appendChild(root);

  var greeted = false, busy = false;

  function scrollLog() { log.scrollTop = log.scrollHeight; }

  function addMessage(who, text, result) {
    var msg = el("div", "ask-ai-msg ask-ai-msg-" + who);
    msg.appendChild(el("p", null, text));
    if (result && result.suggest && result.suggest.length) {
      var sug = el("div", "ask-ai-actions");
      result.suggest.forEach(function (sq) {
        var b = el("button", "ask-ai-action", sq);
        b.type = "button";
        b.addEventListener("click", function () { ask(sq); });
        sug.appendChild(b);
      });
      msg.appendChild(sug);
    }
    if (result && (result.module || (result.links && result.links.length))) {
      var actions = el("div", "ask-ai-actions");
      if (result.module) {
        var view = el("button", "ask-ai-action", "View module");
        view.type = "button";
        view.setAttribute("data-module-detail", result.module);
        actions.appendChild(view);
      }
      (result.links || []).forEach(function (l) {
        var a = el("a", "ask-ai-action", l[1]);
        a.href = l[0];
        a.addEventListener("click", function () { setOpen(false); });
        actions.appendChild(a);
      });
      msg.appendChild(actions);
    }
    log.appendChild(msg);
    scrollLog();
    return msg;
  }

  function ask(question) {
    if (busy || !question.trim()) return;
    busy = true;
    addMessage("user", question.trim());
    var typing = el("div", "ask-ai-msg ask-ai-msg-ai ask-ai-typing");
    typing.setAttribute("aria-label", "Ask AI is typing");
    typing.innerHTML = "<span></span><span></span><span></span>";
    log.appendChild(typing);
    scrollLog();
    var result = answer(question);
    var delay = Math.min(900, 320 + result.text.length * 1.2);
    window.setTimeout(function () {
      typing.remove();
      addMessage("ai", result.text, result);
      busy = false;
      input.focus();
    }, delay);
  }

  function setOpen(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    root.classList.toggle("is-open", open);
    if (open) {
      if (!greeted) {
        greeted = true;
        addMessage("ai", "Hi, I am Crimson's local assistant. Ask me about modules, featured AutoMiner, downloads, the injector, install, themes, search, reviews or source code — I answer from this site's data, right in your browser.");
      }
      input.focus();
    } else {
      button.focus();
    }
  }

  button.addEventListener("click", function () { setOpen(panel.hidden); });
  closeBtn.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) setOpen(false);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value;
    input.value = "";
    ask(q);
  });

  /* Exposed for local verification only; no network, no storage. */
  window.CRIMSON_ASK_AI = { answer: answer, reset: function () { lastModule = null; lastFact = null; } };
})();
