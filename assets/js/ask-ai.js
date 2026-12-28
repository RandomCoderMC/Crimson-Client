/* Crimson Client — Ask AI.
   A small built-in assistant that answers from this site's own module data
   and a hand-written Crimson knowledge base. It runs entirely in the
   visitor's browser memory: no model download, no external API, no
   network requests, and nothing is stored. It is a local rule-based
   assistant, not a cloud LLM. */
(function () {
  "use strict";

  var MODULES = (window.CRIMSON_MODULES || []).filter(function (m) { return m.id !== "scripts"; });
  var CATEGORIES = window.CRIMSON_CATEGORIES || {};

  /* ------------------------------------------------------------------ */
  /* Knowledge base: topics matched by keywords, answered from site facts */
  /* ------------------------------------------------------------------ */
  var TOPICS = [
    {
      keys: ["what is crimson", "about crimson", "what does crimson do", "tell me about"],
      text: "Crimson Client 4.7.0 is a dark-red Fabric utility client for Minecraft 26.2–26.4, built by RandomCoderMC. It has 42 visible modules, 4 themes plus custom accents, a scripting engine, and a universal Windows injector (2.2.83). Featured AutoMiner leads the showcase.",
      links: [["#features", "See features"], ["#modules", "Browse modules"]]
    },
    {
      keys: ["download", "get crimson", "where do i get", "which file", "which one should"],
      text: "Two routes: the universal injector (crimson-injector-2.2.83.exe, 7.40 MB, Windows) bundles client 4.7.0 and covers Minecraft 26.4.1, 26.4, 26.3 and 26.2 with no JDK needed. Or grab the Fabric jar for your exact version: 26.4 (2.53 MB), 26.3 (2.50 MB) or 26.2 (2.50 MB). The source code zip (1.66 MB) is there too. Every download shows its real SHA-256 checksum.",
      links: [["#downloads", "Go to downloads"]]
    },
    {
      keys: ["injector", "inject", "hot inject", "hot-inject"],
      text: "Start Minecraft 26.4.1, 26.4, 26.3 or 26.2 and stop at the main menu, then run crimson-injector-2.2.83.exe on Windows x64 (no Java or JDK needed). Click Refresh, pick your running game, choose a GUI surface — In-game, External desktop window, or Web at 127.0.0.1 — then click Inject and press \\ in game to open the menu. Keep the injector open while you play, especially for External and Web. The same exe can also install a Fabric jar for you.",
      links: [["#injector-guide", "Injector guide"], ["#downloads", "Download injector"]]
    },
    {
      keys: ["install", "fabric jar", "mods folder", "manual"],
      text: "For a manual Fabric install: add Fabric Loader 0.19 or newer for Minecraft 26.2, 26.3 or 26.4, run the game on Java 25, download the 4.7.0 jar that matches your version, and drop it in your mods folder (keep only one Crimson jar). Launch with the Fabric profile and press \\ to open the menu.",
      links: [["#install", "Install steps"], ["#downloads", "Download a jar"]]
    },
    {
      keys: ["open the menu", "menu key", "how do i open", "keybind", "backslash", "gui key"],
      text: "Press \\ (backslash) in game to open the Crimson menu. That works for both the injector and the Fabric jar. In the menu you can search modules, flip them on, and slide open each module's drawer for its controls.",
      links: [["#gui", "Try the GUI preview"]]
    },
    {
      keys: ["panic", "unload", "turn it off", "stop crimson", "disable everything", "end key"],
      text: "Click Panic in the injector or press END in game to stop/unload. If the injector says the unload may not have landed, restart Minecraft to turn Crimson fully off. Inside the menu, the MASTER switch pauses everything and restores the same loadout when you flip it back.",
      links: [["#injector-guide", "Injector guide"]]
    },
    {
      keys: ["version", "supported", "minecraft version", "26.2", "26.3", "26.4", "1.21"],
      text: "Crimson 4.7.0 supports Minecraft 26.2, 26.3 and 26.4. The universal injector also covers 26.4.1. There is no 1.21.11 Crimson build — the injector and jars are 26.x only.",
      links: [["#downloads", "Downloads"]]
    },
    {
      keys: ["theme", "themes", "color", "colour", "accent", "pink lavender", "winter", "chicken"],
      text: "Crimson has 4 themes — Crimson, Winter, Chicken and Brown Chicken — plus custom accents, including the pink-lavender colors. You can also save loadouts in four profile slots or load the Donut preset. Separately, this website itself has a light/dark toggle in the top bar and defaults to dark.",
      links: [["#gui", "GUI preview"]]
    },
    {
      keys: ["light mode", "dark mode", "website theme", "site theme"],
      text: "This website defaults to dark. Use the Light/Dark toggle in the top navigation to switch; your choice is remembered in your browser. That is separate from Crimson's in-game themes (Crimson, Winter, Chicken, Brown Chicken, plus custom accents).",
      links: []
    },
    {
      keys: ["search", "find a module", "look up"],
      text: "Use the search bar in the top navigation — it searches all modules and site sections, filters the module catalog live, and clicking a module result opens its detail panel. You can also press / or Ctrl/Cmd+K to jump to it. Inside the client, the menu header search filters all 42 visible modules.",
      links: [["#modules", "Module catalog"]]
    },
    {
      keys: ["review", "reviews", "rate", "feedback"],
      text: "Reviews live at the bottom of this page. Submitting opens a prefilled GitHub issue in RandomCoderMC/Crimson-Client (a GitHub account is required) labeled review-pending. A review appears on the site only after it is approved with the review-approved label, so nothing fake is shown.",
      links: [["#reviews", "Reviews"]]
    },
    {
      keys: ["source", "source code", "github", "open source", "code"],
      text: "The Crimson 4.7.0 source code is downloadable from this site (crimson-client-4.7.0-source.zip, 1.66 MB) and the project lives on GitHub at RandomCoderMC/Crimson-Client. The zip includes client source for 26.2 and 26.3, the addon API, injector source, build scripts and the build log, credited to RandomCoderMC.",
      links: [["#downloads", "Download source"]]
    },
    {
      keys: ["checksum", "sha", "verify", "hash", "safe download", "virus", "flagged", "smartscreen", "defender"],
      text: "Every download on this page shows its real SHA-256 checksum with a copy button, so you can verify your file after downloading. The injector is an unsigned Windows exe, so Chrome, SmartScreen or Defender may warn about it — that is normal for unsigned injectors. Only download from this site and check the checksum matches.",
      links: [["#downloads", "Downloads + checksums"]]
    },
    {
      keys: ["config", "settings saved", "where are settings", "profiles"],
      text: "Crimson saves its config to config/crimson-client.json in your game folder. Scripts go in config/scripts/*.js. Profiles and the HUD editor live behind the gear icon in the menu, with four loadout slots plus a Donut preset.",
      links: [["#install", "Install + config"]]
    },
    {
      keys: ["script", "scripting", "javascript", "rhino", "addon"],
      text: "Crimson's Scripting tab runs JavaScript files from config/scripts/*.js on a sandboxed Mozilla Rhino engine, with an in-client editor, auto-reload, optional module wrapping and per-script toggles. It is a system tab rather than a normal module card, which is why the catalog counts 42 visible modules.",
      links: [["#features", "Feature showcase"]]
    },
    {
      keys: ["autominer", "auto miner", "mine for me", "tunnel"],
      text: "AutoMiner is Crimson's featured module. It holds W and mines a straight tunnel for you, with smart mining, 1×1 crawl, 3×3 drill, hazard avoidance, mending, auto-sell and low-durability logoff. It is in the Player category — open its card for every control and default.",
      links: [["#features", "Featured AutoMiner"]],
      module: "autominer"
    },
    {
      keys: ["donut tab", "donutsmp", "donut modules", "donut"],
      text: "Crimson is tuned for DonutSMP. The Donut tab contains only nine modules: Auto Base Finder, AutoMiner, Donut Wheel, Donut Macros, RTP Heatmap, RTP Zone, Prime Chunk Finder, Fake Scoreboard and Donut Regions — nothing else. Featured AutoMiner handles the tunneling, mending and auto-sell grind.",
      links: [["#features", "Features"], ["#modules", "Modules"]]
    },
    {
      keys: ["how many modules", "module count", "list modules", "all modules", "categories", "tabs"],
      text: "Crimson 4.7.0 has 42 visible modules. The menu tabs are All, Enabled, Donut, Finder, Player, Scripting and Favorites — the old Camera and Render categories are merged into Finder. The Donut tab holds only its nine Donut modules. Every module card on this site is clickable for its description, tags and controls.",
      links: [["#modules", "Browse all 42"]]
    },
    {
      keys: ["camera and render", "camera & render", "camera category", "render category", "finder category"],
      text: "The old Camera and Render categories are merged and renamed Finder on this site, in both the GUI preview tab and the module catalog filter. Finder holds the finder, view and visual modules together — StorageESP, Prime Chunk Finder, Zoom, Xray, NameTags, Trails, Spectre Sky and more. Freecam sits in the Player category. The Donut tab is separate and holds only its nine Donut modules.",
      links: [["#gui", "GUI preview"], ["#modules", "Catalog"]]
    },
    {
      keys: ["price", "cost", "free", "pay", "buy"],
      text: "The downloads on this page — injector, Fabric jars and source code — are linked directly with their sizes and SHA-256 checksums, and no price is listed here. Grab the file that matches how you play from the downloads section.",
      links: [["#downloads", "Downloads"]]
    },
    {
      keys: ["who made", "creator", "author", "randomcodermc", "developer"],
      text: "Crimson Client is created by RandomCoderMC. The project and this website live on GitHub under RandomCoderMC/Crimson-Client.",
      links: [["#downloads", "Downloads"]]
    },
    {
      keys: ["allowed", "banned", "ban", "detectable", "undetectable", "server rules", "safe to use"],
      text: "Crimson is a utility mod, and some servers do not allow mods like this. Check the rules of the server you play on before you queue, and treat highly detectable modules with care. Nothing here is promised undetectable.",
      links: [["#install", "Before you queue"]]
    },
    {
      keys: ["download count", "how many downloads", "downloads lifetime", "past 30"],
      text: "The download counter strip sits under the modules, near the downloads section, and shows lifetime downloads plus downloads in the past 30 days across the injector, jars and source. Until the counter backend is connected it shows — instead of made-up numbers.",
      links: [["#downloads", "Downloads"]]
    },
    {
      keys: ["ask ai", "are you ai", "local ai", "how do you work", "chatbot"],
      text: "I am Crimson's built-in local assistant. I answer from this site's module data and a small Crimson knowledge base, entirely in your browser's memory — no model download, no external API, and nothing you type is sent anywhere or stored.",
      links: []
    },
    {
      keys: ["hello", "hi", "hey", "yo"],
      text: "Hey! Ask me about Crimson modules, the featured AutoMiner, downloads, the injector, install steps, themes, search, reviews or the source code.",
      links: []
    },
    {
      keys: ["thank", "thanks", "nice", "cool", "great"],
      text: "Anytime. If you want, ask about a specific module by name, or tap one of the suggested questions.",
      links: []
    }
  ];

  var SUGGESTIONS = [
    "What is AutoMiner?",
    "How do I use the injector?",
    "Which download do I need?",
    "What themes are there?",
    "How do reviews work?",
    "Where is the source code?"
  ];

  /* ------------------------------------------------------------------ */
  /* Matching                                                            */
  /* ------------------------------------------------------------------ */
  var STOP = { the: 1, a: 1, an: 1, is: 1, are: 1, do: 1, does: 1, i: 1, me: 1, my: 1, to: 1, of: 1, for: 1, in: 1, on: 1, what: 1, how: 1, can: 1, you: 1, it: 1, and: 1, or: 1, with: 1, this: 1, that: 1, about: 1, tell: 1, explain: 1, please: 1 };

  function norm(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9&+.\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function tokens(s) {
    return norm(s).split(" ").filter(function (t) { return t && !STOP[t]; });
  }

  function moduleAnswer(m) {
    var controls = (m.controls || []).filter(function (c) { return c.type !== "info"; })
      .map(function (c) { return c.label; }).filter(Boolean);
    var text = m.name + " (" + m.cat + "): " + m.desc;
    if (m.tags && m.tags.length) text += " Tags: " + m.tags.join(", ") + ".";
    if (controls.length) text += " Controls include " + controls.slice(0, 6).join(", ") + (controls.length > 6 ? ", and more" : "") + ".";
    if (m.experimental) text += " It is marked experimental.";
    return { text: text, module: m.id, links: [["#modules", "Module catalog"]] };
  }

  function findModule(q, qTokens) {
    var best = null, bestScore = 0;
    MODULES.forEach(function (m) {
      var name = norm(m.name), id = norm(m.id);
      var score = 0;
      if (q.indexOf(name) !== -1 || q.replace(/\s/g, "").indexOf(id.replace(/\s/g, "")) !== -1) score += 100;
      var nameTokens = tokens(m.name);
      var nameHits = nameTokens.filter(function (t) { return qTokens.indexOf(t) !== -1; }).length;
      if (nameTokens.length && nameHits === nameTokens.length) score += 30;
      else if (nameHits) score += 8;
      var hay = tokens(m.desc + " " + (m.tags || []).join(" ") + " " + m.cat);
      qTokens.forEach(function (t) { if (t.length > 3 && hay.indexOf(t) !== -1) score += 4; });
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return bestScore >= 30 ? best : null;
  }

  function answer(raw) {
    var q = norm(raw), qTokens = tokens(raw);
    if (!q) return { text: "Ask me something about Crimson — a module name works great.", links: [] };

    var bestTopic = null, bestScore = 0;
    TOPICS.forEach(function (t) {
      var score = 0;
      t.keys.forEach(function (k) {
        if (q.indexOf(k) !== -1) score += k.indexOf(" ") !== -1 ? 60 : 25;
      });
      if (score > bestScore) { bestScore = score; bestTopic = t; }
    });

    var mod = findModule(q, qTokens);
    /* A named module wins unless the question is clearly about a topic
       (download/install/review...) that merely mentions the module. */
    if (mod && (!bestTopic || bestScore < 60 || /what is|what does|tell me about|explain/.test(q))) {
      if (!(bestTopic && bestTopic.module === mod.id && bestScore >= 60)) return moduleAnswer(mod);
    }
    if (bestTopic && bestScore >= 25) {
      return { text: bestTopic.text, links: bestTopic.links || [], module: bestTopic.module || null };
    }
    if (mod) return moduleAnswer(mod);

    /* Category question, e.g. "what is in Player" */
    var catNames = Object.keys(CATEGORIES);
    for (var i = 0; i < catNames.length; i++) {
      if (q.indexOf(norm(catNames[i])) !== -1) {
        var inCat = MODULES.filter(function (m) { return m.cat === catNames[i]; });
        return {
          text: "The " + catNames[i] + " category has " + inCat.length + " modules: " +
            inCat.map(function (m) { return m.name; }).join(", ") + ". Click any card in the catalog for details.",
          links: [["#modules", "Module catalog"]]
        };
      }
    }

    return {
      text: "I answer from Crimson's own site data, so I am best on modules, downloads, the injector, install, themes, search, reviews and source code. Try naming a module — like AutoMiner, Prime Chunk Finder or StorageESP — or tap a suggested question.",
      links: [["#modules", "Browse modules"], ["#downloads", "Downloads"]]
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
  window.CRIMSON_ASK_AI = { answer: answer };
})();
