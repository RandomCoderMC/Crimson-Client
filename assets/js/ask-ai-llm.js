/* Crimson Client — Ask AI on-device model layer (WebLLM).
   ==========================================================================
   MERGE POINT: this file is the ONLY WebLLM integration. It never edits
   ask-ai.js internals — it hooks the DOM ask-ai.js already builds
   (.ask-ai-panel / .ask-ai-form / .ask-ai-log) and loads AFTER ask-ai.js
   (see the script tag in index.html). The platform-topic fix and every
   other ask-ai.js change live entirely in ask-ai.js and survive untouched.

   Behaviour:
   - Nothing is downloaded until the visitor presses the load button.
   - The model is Qwen2.5-1.5B-Instruct (q4f16_1) via WebLLM 0.2.79,
     ~880 MB one-time download. WebLLM's default app config stores model
     weights in the browser's Cache Storage, so the download persists
     across visits: later loads come from cache with NO network download.
   - A "Remove model" control deletes the cached model
     (webllm.deleteModelAllInfoInCache) for visitors who want the space back.
   - When the model is ready, typed questions (and suggestion chips) are
     answered by the model, grounded in retrieved site context. Everything
     else — no WebGPU, load declined, load/generation failure — falls back
     to the existing local retrieval assistant in ask-ai.js, unchanged.
   ========================================================================== */
(function () {
  "use strict";

  var WEBLLM_URL = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm";
  var MODEL = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
  var MODEL_LABEL = "Qwen2.5 1.5B";
  var MODEL_SIZE = "~880 MB";

  if (typeof document === "undefined" || !document.querySelector) return;
  var panel = document.querySelector(".ask-ai-panel");
  var log = document.querySelector(".ask-ai-log");
  var form = document.querySelector(".ask-ai-form");
  var input = document.querySelector(".ask-ai-input");
  var headSpan = document.querySelector(".ask-ai-head-copy span");
  if (!panel || !log || !form || !input) return;
  var HEAD_LOCAL = headSpan ? headSpan.textContent : "";

  /* ------------------------- styles (self-contained) ------------------------- */
  var style = document.createElement("style");
  style.textContent =
    ".ask-ai-llm{padding:10px 18px 2px;border-top:1px solid var(--line);display:grid;gap:8px}" +
    ".ask-ai-llm-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}" +
    ".ask-ai-llm-status{color:var(--muted);font-size:.76rem;line-height:1.45;flex:1;min-width:180px}" +
    ".ask-ai-llm-status strong{color:var(--text)}" +
    ".ask-ai-llm-btn{padding:7px 13px;border:1px solid var(--line-strong);border-radius:999px;background:linear-gradient(145deg,#ff7a1f,#c81e1e);color:#fff7ed;font:inherit;font-size:.78rem;font-weight:800;cursor:pointer}" +
    ".ask-ai-llm-btn:hover{filter:brightness(1.08)}" +
    ".ask-ai-llm-btn[disabled]{opacity:.55;cursor:default;filter:none}" +
    ".ask-ai-llm-remove{padding:6px 11px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:.74rem;font-weight:700;cursor:pointer}" +
    ".ask-ai-llm-remove:hover{color:var(--text);border-color:var(--line-strong)}" +
    ".ask-ai-llm-bar{height:6px;border-radius:99px;background:rgba(255,140,90,.15);overflow:hidden;display:none}" +
    ".ask-ai-llm-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff7a1f,#c81e1e);transition:width .25s}";
  document.head.appendChild(style);

  /* ------------------------- control bar UI ------------------------- */
  var bar = document.createElement("div");
  bar.className = "ask-ai-llm";
  var row = document.createElement("div");
  row.className = "ask-ai-llm-row";
  var status = document.createElement("span");
  status.className = "ask-ai-llm-status";
  var loadBtn = document.createElement("button");
  loadBtn.type = "button";
  loadBtn.className = "ask-ai-llm-btn";
  loadBtn.textContent = "Load AI model";
  var removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "ask-ai-llm-remove";
  removeBtn.textContent = "Remove model";
  removeBtn.hidden = true;
  var track = document.createElement("div");
  track.className = "ask-ai-llm-bar";
  var fill = document.createElement("i");
  track.appendChild(fill);
  row.appendChild(status);
  row.appendChild(loadBtn);
  row.appendChild(removeBtn);
  bar.appendChild(row);
  bar.appendChild(track);
  form.parentNode.insertBefore(bar, form);

  /* ------------------------- grounding corpus ------------------------- */
  var FACTS = [
    "Crimson Client 4.8.0 is a dark-red Fabric utility client for Minecraft Java Edition 26.2-26.4, built by RandomCoderMC. It has 42 visible modules plus a Scripting tab, 4 themes plus custom accents, and a universal Windows injector (2.2.85).",
    "Vanilla: yes, the universal injector works on a running vanilla game (26.2, 26.3, 26.4, 26.4.1) with no mods, no Fabric and no Java/JDK needed. Start vanilla to the main menu, run the injector, inject, press backslash in game for the menu.",
    "Platforms: Crimson is for Minecraft Java Edition on a Windows PC. The injector is a Windows .exe. It does NOT run on Android, iOS, Bedrock/Pocket Edition, or consoles (Xbox, PlayStation, Switch). The standalone Fabric jars run anywhere Fabric Loader 0.19+ and Java 25 run.",
    "Versions: Minecraft 26.2, 26.3, 26.4 (injector also 26.4.1). There is no 1.21.11 Crimson build.",
    "Downloads: universal injector exe (7.40 MB, Windows, no JDK), or the Fabric jar for your exact version (26.4 / 26.3 / 26.2, ~2.5 MB each, needs Fabric Loader + Java 25), plus the source zip. Files are GitHub Release assets on RandomCoderMC/Crimson-Client; GitHub shows lifetime download counts on the release page. Every file shows a real SHA-256 checksum; the unsigned exe may trigger SmartScreen/Defender warnings, which is normal.",
    "Menu key: press backslash (\\) in game to open the Crimson menu. Panic button in the injector or END key unloads.",
    "Donut preset: turns on exactly Prime Chunk Finder, Player ESP + Bypass, StorageESP, Xray (diamond and emerald ores incl. deepslate only), AutoTool, and Fake Scoreboard titled 'Crimson Client' with real balance. Everything else off; keybinds preserved.",
    "Donut tab: Auto Base Finder, AutoMiner, Donut Wheel, Donut Macros, RTP Heatmap, RTP Zone, Prime Chunk Finder, Fake Scoreboard, Donut Regions.",
    "AutoMiner: hazard aware (detects lava and reroutes), all mining styles, sells junk automatically, automatically goes to a base, optional Mine Ore Veins for Xray-selected ores within 5 blocks (sells the whole vein, returns to track).",
    "DonutSMP anticheat: AutoMiner and Auto Base Finder DO bypass the DonutSMP anticheat. They are more detectable by manual checks (staff watching gameplay or screensharing). Never say Crimson does not bypass DonutSMP, and never say it runs on a different or separate modded world — Crimson is tuned for DonutSMP itself.",
    "Themes: Crimson, Winter, Chicken, Brown Chicken, plus custom accents. The website defaults to dark with a light toggle.",
    "Reviews: visitors can sign in with GitHub on the site and submit a review; reviews are stored as pending and appear only after approval. There is also a submit-via-GitHub-issue option.",
    "Scripting: the Scripting tab runs JavaScript files from config/scripts/*.js on a sandboxed Rhino engine with an in-client editor. Config saves to config/crimson-client.json.",
    "Launchers: the injector detects Fabric profiles, OneClient, Prism and similar automatically. Lunar Client is NOT confirmed or tested — do not promise Lunar support.",
    "Safety: Crimson is a utility client; some servers disallow such mods. Nothing is promised undetectable. Price: no price is listed on the site; downloads are linked directly."
  ];
  var MODULES = (window.CRIMSON_MODULES || []).filter(function (m) { return m.id !== "scripts" && m.cat; });

  var STOP = { the: 1, a: 1, an: 1, is: 1, are: 1, do: 1, does: 1, i: 1, me: 1, my: 1, to: 1, of: 1, for: 1, in: 1, on: 1, what: 1, how: 1, can: 1, you: 1, it: 1, and: 1, or: 1, with: 1, this: 1, that: 1, about: 1, tell: 1, please: 1, have: 1, has: 1, its: 1, there: 1, any: 1, much: 1, many: 1, which: 1, who: 1, when: 1, where: 1, why: 1, should: 1, would: 1, could: 1, get: 1, use: 1, using: 1, work: 1, works: 1, know: 1, need: 1, want: 1, like: 1, just: 1, really: 1 };
  function toks(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(function (t) { return t && !STOP[t]; });
  }
  function controlText(m) {
    return (m.controls || []).map(function (c) {
      if (c.type === "info") return c.text || "";
      var v = "";
      if (c.type === "toggle") v = " (" + (c.value ? "on" : "off") + " by default)";
      else if (c.type === "slider") v = " (" + c.min + "-" + c.max + ", default " + c.value + ")";
      else if (c.type === "cycle" && c.options) v = " (" + c.options.join(" / ") + ")";
      return (c.label || "") + v;
    }).join("; ");
  }
  function buildContext(q) {
    var qt = toks(q);
    function score(text, name) {
      var s = 0, tt = toks(text);
      qt.forEach(function (t) {
        tt.forEach(function (x) { if (x === t || x === t + "s" || t === x + "s") s += 1; });
        if (name && toks(name).indexOf(t) !== -1) s += 6;
      });
      return s;
    }
    var facts = FACTS.map(function (f) { return { f: f, s: score(f) }; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 4).map(function (r) { return r.f; });
    var mods = MODULES.map(function (m) {
      return { m: m, s: score(m.name + " " + m.cat + " " + m.desc + " " + (m.tags || []).join(" "), m.name) };
    }).sort(function (a, b) { return b.s - a.s; }).filter(function (r) { return r.s > 0; }).slice(0, 4);
    var out = "SITE FACTS:\n- " + facts.join("\n- ");
    if (mods.length) {
      out += "\n\nMODULES:\n" + mods.map(function (r) {
        var m = r.m, line = "- " + m.name + " (" + m.cat + "): " + m.desc;
        var cs = controlText(m);
        if (cs) line += " Settings: " + cs + ".";
        return line;
      }).join("\n");
    }
    return out.slice(0, 6000);
  }

  var SYSTEM =
    "You are the Ask AI assistant on the Crimson Client website. Answer questions about Crimson Client ONLY, " +
    "using the CONTEXT below, which comes from this site's module catalog and fact base. Rules: " +
    "answer in 1-4 short plain sentences; do not paste long raw catalog text; if the context does not cover the question, " +
    "say you don't know and suggest asking about modules, downloads, the injector, install, themes or reviews; " +
    "never invent versions, prices, features or support (Lunar is unconfirmed; Android/Bedrock/consoles are NOT supported); " +
    "the menu key is backslash.";

  /* ------------------------- engine state ------------------------- */
  var webllm = null, engine = null, state = "idle"; /* idle|loading|ready|error|unsupported */
  var history = []; /* {role, content} — last ~6 turns */
  var generating = false;

  function setStatus(html) { status.innerHTML = html; }
  function hasWebGPU() { return typeof navigator !== "undefined" && !!navigator.gpu; }

  function refreshRemoveVisibility(cached) {
    removeBtn.hidden = !(cached || state === "ready");
  }

  function checkCache() {
    if (!hasWebGPU()) return;
    import(WEBLLM_URL).then(function (mod) {
      webllm = mod;
      return mod.hasModelInCache(MODEL);
    }).then(function (cached) {
      if (state !== "idle") return;
      if (cached) {
        setStatus("<strong>AI model saved in your browser.</strong> Load it instantly — no download needed.");
        loadBtn.textContent = "Load AI model (saved)";
        refreshRemoveVisibility(true);
      }
    }).catch(function () { /* cache probe is a bonus; load button still works */ });
  }

  function setReadyUI() {
    loadBtn.hidden = true;
    track.style.display = "none";
    setStatus("<strong>On-device AI model on.</strong> Answers are generated on your device by " + MODEL_LABEL + ". The model stays saved in your browser and loads instantly next time.");
    if (headSpan) headSpan.textContent = "On-device AI model · generated in your browser, nothing sent to a server";
    refreshRemoveVisibility(true);
  }

  function setIdleUI(cached) {
    loadBtn.hidden = false;
    loadBtn.disabled = false;
    track.style.display = "none";
    fill.style.width = "0";
    if (cached) {
      setStatus("<strong>AI model saved in your browser.</strong> Load it instantly — no download needed.");
      loadBtn.textContent = "Load AI model (saved)";
    } else {
      setStatus("Optional: load an on-device AI model (" + MODEL_SIZE + ", one time) for smarter answers. <strong>It is saved in your browser</strong> and loads instantly next time — no re-download.");
      loadBtn.textContent = "Load AI model (" + MODEL_SIZE + ")";
    }
    if (headSpan) headSpan.textContent = HEAD_LOCAL;
    refreshRemoveVisibility(!!cached);
  }

  function loadModel() {
    if (state === "loading" || state === "ready") return;
    if (!hasWebGPU()) { state = "unsupported"; return; }
    state = "loading";
    loadBtn.disabled = true;
    loadBtn.textContent = "Loading…";
    track.style.display = "block";
    setStatus("Loading the AI model… first time downloads " + MODEL_SIZE + ", later visits load it from your browser's cache.");
    var importPromise = webllm ? Promise.resolve(webllm) : import(WEBLLM_URL);
    importPromise.then(function (mod) {
      webllm = mod;
      return mod.CreateMLCEngine(MODEL, {
        initProgressCallback: function (report) {
          if (report && typeof report.progress === "number") fill.style.width = Math.round(report.progress * 100) + "%";
          if (report && report.text) setStatus(report.text);
        }
      });
    }).then(function (eng) {
      engine = eng;
      state = "ready";
      setReadyUI();
    }).catch(function (err) {
      state = "error";
      engine = null;
      setIdleUI(false);
      setStatus("The AI model could not load (" + (err && err.message ? err.message : "error") + "). The local answers above still work — ask away.");
      state = "idle";
    });
  }

  function removeModel() {
    if (generating) return;
    var wasReady = state === "ready";
    removeBtn.disabled = true;
    setStatus("Removing the saved model…");
    var done = function () {
      engine = null; state = "idle"; history = [];
      removeBtn.disabled = false;
      setIdleUI(false);
      setStatus("Model removed from your browser. Local answers still work; you can load the model again any time.");
    };
    var proceed = function (mod) {
      var unload = (wasReady && engine && engine.unload) ? engine.unload() : Promise.resolve();
      Promise.resolve(unload).catch(function () {}).then(function () {
        return mod.deleteModelAllInfoInCache(MODEL);
      }).then(done).catch(done);
    };
    if (webllm) proceed(webllm);
    else import(WEBLLM_URL).then(proceed).catch(done);
  }

  loadBtn.addEventListener("click", loadModel);
  removeBtn.addEventListener("click", removeModel);

  /* ------------------------- message rendering (mirrors ask-ai.js) ------------------------- */
  function addMsg(who, text) {
    var msg = document.createElement("div");
    msg.className = "ask-ai-msg ask-ai-msg-" + who;
    var p = document.createElement("p");
    p.textContent = text;
    msg.appendChild(p);
    log.appendChild(msg);
    log.scrollTop = log.scrollHeight;
    return p;
  }

  function localFallback(q, p) {
    try {
      var r = window.CRIMSON_ASK_AI && window.CRIMSON_ASK_AI.answer(q);
      p.textContent = r && r.text ? r.text : "I don't have that one — I only answer from Crimson's site facts.";
    } catch (e) {
      p.textContent = "I don't have that one — I only answer from Crimson's site facts.";
    }
    log.scrollTop = log.scrollHeight;
  }

  function llmAsk(q) {
    q = (q || "").trim();
    if (!q || generating || state !== "ready" || !engine) return false;
    generating = true;
    addMsg("user", q);
    var p = addMsg("ai", "Thinking…");
    var context = buildContext(q);
    var messages = [{ role: "system", content: SYSTEM + "\n\nCONTEXT:\n" + context }]
      .concat(history.slice(-12))
      .concat([{ role: "user", content: q }]);
    var acc = "";
    engine.chat.completions.create({
      messages: messages, temperature: 0.3, max_tokens: 350, stream: true
    }).then(function (stream) {
      var it = stream[Symbol.asyncIterator]();
      (function next() {
        it.next().then(function (step) {
          if (step.done) {
            generating = false;
            if (!acc.trim()) { localFallback(q, p); return; }
            history.push({ role: "user", content: q }, { role: "assistant", content: acc.trim() });
            if (history.length > 12) history = history.slice(-12);
            log.scrollTop = log.scrollHeight;
            return;
          }
          var chunk = step.value;
          var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
          if (delta && delta.content) {
            acc += delta.content;
            p.textContent = acc;
            log.scrollTop = log.scrollHeight;
          }
          next();
        }).catch(function () {
          generating = false;
          if (!acc.trim()) localFallback(q, p);
        });
      })();
    }).catch(function () {
      generating = false;
      localFallback(q, p);
    });
    return true;
  }

  /* Intercept submits + chips only while the model is ready; otherwise the
     event flows to ask-ai.js untouched (local retrieval assistant). Capture
     phase on the panel runs before ask-ai.js's own form/chip listeners. */
  panel.addEventListener("submit", function (e) {
    if (state !== "ready") return;
    var q = input.value;
    if (llmAsk(q)) {
      e.preventDefault();
      e.stopPropagation();
      input.value = "";
    }
  }, true);
  panel.addEventListener("click", function (e) {
    if (state !== "ready") return;
    var chip = e.target && e.target.closest ? e.target.closest(".ask-ai-chip") : null;
    if (chip && llmAsk(chip.textContent)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  /* ------------------------- init ------------------------- */
  if (!hasWebGPU()) {
    state = "unsupported";
    loadBtn.hidden = true;
    setStatus("On-device AI needs a WebGPU browser (recent Chrome or Edge). Local answers keep working here.");
  } else {
    setIdleUI(false);
    checkCache();
  }

  window.CRIMSON_ASK_AI_LLM = {
    model: MODEL,
    load: loadModel,
    remove: removeModel,
    state: function () { return state; }
  };
})();
