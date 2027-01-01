/* Crimson Client 5.1.2 — module catalog data, taken from the client jar. */
(function () {
  "use strict";

  window.CRIMSON_CATEGORIES = {
    Finder: { label: "Finder", color: "#ff9a45", blurb: "See what the world hides, reshape what you see, and move your point of view." },
    Player: { label: "Player", color: "#ffd166", blurb: "Automate the busywork." },
    Info: { label: "Info", color: "#5ee0c0", blurb: "Read the server around you." }
  };

  window.CRIMSON_MODULES = [
    {
      "id": "storageesp",
      "name": "StorageESP",
      "cat": "Finder",
      "icon": "chest",
      "desc": "See every container before you open it. StorageESP draws clean boxes and labels through walls for chests, barrels, shulkers, spawners, hoppers, furnaces, vaults and more — each type with its own color and toggle.",
      "tags": ["Chests to vaults", "Per-type colors", "Through walls"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "info", "text": "Click a category to pick its color. The switch turns the category on or off." }
      ]
    },
    {
      "id": "customesp",
      "name": "CustomESP",
      "cat": "Finder",
      "icon": "cube",
      "desc": "Your own x-ray, on your terms. Pick any blocks and entities in the searchable picker, and CustomESP outlines them through terrain in colors you choose.",
      "tags": ["Any block", "Any entity", "Searchable picker"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "action", "label": "Pick blocks & entities", "toast": "The CustomESP picker opens in-game." },
        { "type": "info", "text": "Search and toggle any block or entity to outline through walls." }
      ]
    },
    {
      "id": "freecam",
      "name": "Freecam",
      "cat": "Player",
      "icon": "camera",
      "desc": "Step outside your body and scout the area. Freecam detaches the camera so you can fly anywhere to survey terrain, with adjustable speed and optional interaction from afar.",
      "tags": ["Detached camera", "Adjustable speed", "Interact toggle"],
      "controls": [
        { "type": "toggle", "label": "Interact", "value": true },
        { "type": "slider", "label": "Speed", "min": 0.5, "max": 40, "step": 0.5, "value": 11, "suffix": "" }
      ]
    },
    {
      "id": "amethystradar",
      "name": "AmethystRadar",
      "cat": "Finder",
      "icon": "gem",
      "desc": "Turn geodes into a science. AmethystRadar grades geode maturity as it scans and flags player-placed amethyst in red, so natural finds stand out from farms.",
      "tags": ["Geode maturity", "Player-placed alerts", "Color palette"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "info", "text": "Geode maturity radar. Player-placed amethyst is flagged in red." }
      ]
    },
    {
      "id": "primechunkfinder",
      "name": "Prime Chunk Finder",
      "cat": "Donut",
      "icon": "radar",
      "desc": "Quiet bases leave a trace. This finder flags chunks where block-light or redstone activity changes below Y=0, with in-world markers, chat alerts, popups and sound.",
      "tags": ["Below Y=0", "Chat + sound alerts", "Marker memory"],
      "controls": [
        { "type": "slider", "label": "Radius", "min": 2, "max": 16, "step": 1, "value": 6, "suffix": "" },
        { "type": "slider", "label": "Budget", "min": 1, "max": 16, "step": 1, "value": 6, "suffix": "" },
        { "type": "toggle", "label": "Chat Alerts", "value": true },
        { "type": "toggle", "label": "Popup", "value": true },
        { "type": "toggle", "label": "Sound", "value": true },
        { "type": "toggle", "label": "Detection Logs", "value": false },
        { "type": "toggle", "label": "Show Why", "value": true },
        { "type": "info", "text": "Own and visited chunks are ignored. Amethyst and redstone-ore light are filtered out. Show Why labels each flagged chunk with the signs that flagged it." }
      ]
    },
    {
      "id": "basefinder",
      "name": "Base Finder",
      "cat": "Finder",
      "icon": "search",
      "desc": "Bases confess. Base Finder scores chunks by the signs players leave behind — cut stone, dug tunnels, farms, storage, signs someone stayed a while — and every flagged chunk is labelled with the reasons why, so you can judge the hit before you dig. Each sign has its own weighting slider.",
      "tags": ["Say-why labels", "Per-sign weights", "Base signs"],
      "controls": [
        { "type": "toggle", "label": "Show Why", "value": true },
        { "type": "info", "text": "Cut stone, dug tunnels, farms, storage and signs of staying each carry a weighting slider. Flagged chunks are labelled with the signs that fired." }
      ]
    },
    {
      "id": "workbenchesp",
      "name": "WorkbenchESP",
      "cat": "Finder",
      "icon": "hammer",
      "desc": "Never walk past a crafting table again. WorkbenchESP lights up crafting tables and enchanting tables through walls in their own colors.",
      "tags": ["Crafting tables", "Enchanting tables", "Through walls"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "info", "text": "Crafting tables and enchanting tables, highlighted through walls." }
      ]
    },
    {
      "id": "respawnanchoresp",
      "name": "RespawnAnchorESP",
      "cat": "Finder",
      "icon": "anchor",
      "desc": "Know where every respawn anchor is hiding. RespawnAnchorESP draws a clear box around respawn anchors through walls, ready for your next trip to the Overworld.",
      "tags": ["Respawn anchors", "Through walls", "Box styles"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "info", "text": "Highlights respawn anchors through walls." }
      ]
    },
    {
      "id": "rtpheatmap",
      "name": "RtpHeatmap",
      "cat": "Donut",
      "icon": "heatmap",
      "desc": "Plan your next /rtp like a local. RtpHeatmap charts RTP activity with base-suitability scoring, from Risky to Excellent, and opens a full heatmap with its own gradient colors. It also watches where you walk: enter a low-density quiet zone and it alerts you in chat and on the HUD — the old RtpZone, built in.",
      "tags": ["Base-suitability score", "Full heatmap screen", "Quiet-zone alerts"],
      "controls": [
        { "type": "action", "label": "Open heatmap", "toast": "The RTP heatmap screen opens in-game." },
        { "type": "toggle", "label": "Quiet-zone alerts", "value": true },
        { "type": "info", "text": "Turn off Donut Regions first to enable RtpHeatmap. Quiet-zone alerts fire when local RTP density drops under the threshold." }
      ]
    },
    {
      "id": "donutregions",
      "name": "Donut Regions",
      "cat": "Donut",
      "icon": "map",
      "desc": "A live map of the DonutSMP world. Donut Regions lays out the 9×9 region grid, shows which region you are in and reports your ping. Region colors are best-effort.",
      "tags": ["DonutSMP", "9×9 region grid", "Your region + ping"],
      "controls": [
        { "type": "action", "label": "Open region map", "toast": "The Donut Regions map opens in-game." },
        { "type": "info", "text": "Turn off RtpHeatmap first to enable Donut Regions. Only some region colors are confirmed, so colors are best-effort." }
      ]
    },
    {
      "id": "timechanger",
      "name": "TimeChanger",
      "cat": "Finder",
      "icon": "clock",
      "desc": "Bend the sky to your schedule. TimeChanger cycles a client-side time of day for the sky only, so you can mine in golden light and raid under midnight.",
      "tags": ["Client-side", "Sky only", "Day to night"],
      "controls": [
        { "type": "cycle", "label": "Time of day", "options": ["Day", "Noon", "Sunset", "Night"], "value": 0 },
        { "type": "info", "text": "Client-side time of day. Changes the sky only." }
      ]
    },
    {
      "id": "nickchanger",
      "name": "NickChanger",
      "cat": "Finder",
      "icon": "tag",
      "desc": "Make the tab list yours. Rename yourself and other players locally with a nickname and a simple rename list — the changes stay on your screen only.",
      "tags": ["Local only", "Your nick", "Rename players"],
      "controls": [
        { "type": "action", "label": "Edit nicknames", "toast": "Nickname fields open in the module drawer in-game." },
        { "type": "info", "text": "Local only. Rename pairs are written as real=fake and separated with commas." }
      ]
    },
    {
      "id": "fakescoreboard",
      "name": "FakeScoreboard",
      "cat": "Donut",
      "icon": "panel",
      "desc": "Control the story your sidebar tells. FakeScoreboard creates a local scoreboard with a nickname of your choice and an optional real money row, rendered just for you.",
      "tags": ["Local overlay", "Custom nickname", "Real money row"],
      "controls": [
        { "type": "toggle", "label": "Money row", "value": true },
        { "type": "info", "text": "Local only. Nothing is sent to the server." }
      ]
    },
    {
      "id": "trajectory",
      "name": "Trajectory",
      "cat": "Finder",
      "icon": "trajectory",
      "desc": "Stop guessing where that arrow will land. Trajectory previews the flight path of the projectile in your hand, with arcs for each projectile type and their own toggles and colors.",
      "tags": ["Projectile arcs", "Per-type toggles", "In-world preview"],
      "controls": [
        { "type": "toggle", "label": "Show trajectory", "value": true },
        { "type": "info", "text": "Each projectile type has its own toggle and colour in-game." }
      ]
    },
    {
      "id": "nametags",
      "name": "NameTags",
      "cat": "Finder",
      "icon": "idcard",
      "desc": "Read the fight before it starts. NameTags replaces vanilla nameplates with clean plates showing name, health, armor and distance for players, villagers and mobs — visible through walls. A heart row under the plate colours each heart on a red-to-green health scale, with a numeric readout and absorption shown as a suffix.",
      "tags": ["Name, health, armor", "Heart row", "Through walls"],
      "controls": [
        { "type": "cycle", "label": "Scale", "options": ["Small", "Medium", "Large"], "value": 1 },
        { "type": "toggle", "label": "Health", "value": true },
        { "type": "toggle", "label": "Armor", "value": true },
        { "type": "toggle", "label": "Players only", "value": false },
        { "type": "info", "text": "The heart row colours hearts red-to-green by health, with the number beside it and absorption added as a + suffix." }
      ]
    },
    {
      "id": "zoom",
      "name": "Zoom",
      "cat": "Finder",
      "icon": "zoom",
      "desc": "A closer look, one key away. Zoom narrows your field of view to 30° for a quick spyglass-style check, then snaps back when you are done.",
      "tags": ["30° FOV", "Toggle key", "Zero clutter"],
      "controls": [
        { "type": "info", "text": "Zoom in (FOV 30). Toggle on and off with your keybind." }
      ]
    },
    {
      "id": "autoeat",
      "name": "AutoEat",
      "cat": "Player",
      "icon": "apple",
      "desc": "Never fumble for food mid-fight. AutoEat automatically eats when your hunger drops low, choosing hotbar food first and saving enchanted apples for last.",
      "tags": ["Hunger guard", "Hotbar food first", "Gapples last"],
      "controls": [
        { "type": "info", "text": "Eats when hunger drops low. Hotbar food first, enchanted apples last." }
      ]
    },
    {
      "id": "autototem",
      "name": "AutoTotem",
      "cat": "Player",
      "icon": "totem",
      "desc": "A second chance, always in your offhand. AutoTotem refills your offhand with a totem from your inventory, with dual-thumb speed and random-delay ranges plus optional cursor movement.",
      "tags": ["Offhand refill", "Speed + delay ranges", "Cursor control"],
      "controls": [
        { "type": "range", "label": "Speed", "min": 0, "max": 500, "step": 1, "valueMin": 30, "valueMax": 30, "suffix": "ms" },
        { "type": "range", "label": "Random Delay", "min": 0, "max": 1000, "step": 1, "valueMin": 0, "valueMax": 0, "suffix": "ms" },
        { "type": "toggle", "label": "Silent Offhand", "value": true },
        { "type": "toggle", "label": "Move Cursor", "value": true },
        { "type": "slider", "label": "Cursor Speed", "min": 1, "max": 100, "step": 1, "value": 35, "suffix": "" },
        { "type": "info", "text": "Reaction delay per refill: Speed range + Random Delay range." }
      ]
    },
    {
      "id": "swingspeed",
      "name": "SwingSpeed",
      "cat": "Finder",
      "icon": "zap",
      "desc": "Set the rhythm of your swings. SwingSpeed speeds up or slows down your hand swing from 0.25× to 1× for a snappier or smoother feel.",
      "tags": ["0.25× to 1×", "Client-side", "Hand animation"],
      "controls": [
        { "type": "slider", "label": "Swing speed", "min": 0.25, "max": 1, "step": 0.05, "value": 0.75, "suffix": "×" }
      ]
    },
    {
      "id": "reach",
      "name": "Reach",
      "cat": "Warped",
      "icon": "reach",
      "desc": "A little extra arm's length. Reach extends attack and block range up to 10 blocks; past 6 blocks, attacks teleport you into range and back.",
      "tags": ["Up to 10 blocks", "Attack + block reach", "Highly detectable"],
      "controls": [
        { "type": "slider", "label": "Reach", "min": 3, "max": 10, "step": 0.1, "value": 4.5, "suffix": " blocks" },
        { "type": "info", "text": "Past 6 blocks, attacks teleport into range and back. Crimson asks for confirmation before enabling this module." }
      ]
    },
    {
      "id": "arraylist",
      "name": "ArrayList",
      "cat": "Finder",
      "icon": "list",
      "desc": "Your active loadout, always in sight. ArrayList lists every enabled module in a sleek top-left HUD that you can drag anywhere and resize to suit your screen.",
      "tags": ["Draggable HUD", "Resizable", "Enabled modules"],
      "controls": [
        { "type": "cycle", "label": "List size", "options": ["Small", "Medium", "Large"], "value": 1 },
        { "type": "info", "text": "Lists enabled modules top-left. Drag to move." }
      ]
    },
    {
      "id": "xray",
      "name": "Xray",
      "cat": "Finder",
      "icon": "xray",
      "desc": "Cut straight to the ore. Pick exactly which ores to keep in view from 18 ore types, and Xray outlines selected ores while every other block stays opaque. Fresh installs start with just four on: diamond and emerald, normal and deepslate.",
      "tags": ["18 ore types", "Outline only", "Four-ore default"],
      "controls": [
        { "type": "orepicker", "label": "Pick ores", "title": "Xray Picker", "ores": [
          { "label": "Coal Ore", "color": "#6B6B6B", "on": false },
          { "label": "Deepslate Coal Ore", "color": "#454545", "on": false },
          { "label": "Iron Ore", "color": "#C9A189", "on": false },
          { "label": "Deepslate Iron Ore", "color": "#A67C5B", "on": false },
          { "label": "Gold Ore", "color": "#E3C341", "on": false },
          { "label": "Deepslate Gold Ore", "color": "#C9A227", "on": false },
          { "label": "Diamond Ore", "color": "#2E9BFF", "on": true },
          { "label": "Deepslate Diamond Ore", "color": "#1F6FD6", "on": true },
          { "label": "Emerald Ore", "color": "#27C46B", "on": true },
          { "label": "Deepslate Emerald Ore", "color": "#1E9E57", "on": true },
          { "label": "Lapis Ore", "color": "#2B4BD8", "on": false },
          { "label": "Deepslate Lapis Ore", "color": "#223FA8", "on": false },
          { "label": "Redstone Ore", "color": "#D92B2B", "on": false },
          { "label": "Deepslate Redstone Ore", "color": "#B01E1E", "on": false },
          { "label": "Copper Ore", "color": "#C97A4A", "on": false },
          { "label": "Deepslate Copper Ore", "color": "#9E5A33", "on": false },
          { "label": "Nether Gold Ore", "color": "#E8B93E", "on": false },
          { "label": "Nether Quartz Ore", "color": "#E8E4DA", "on": false }
        ] },
        { "type": "info", "text": "Outline only — normal blocks stay opaque. Pick from 18 ore types in the Xray picker; four are on by default." }
      ]
    },
    {
      "id": "blockbruteforcer",
      "name": "Block Bruteforcer",
      "cat": "Finder",
      "icon": "zap",
      "desc": "Ask every block what it really is. Block Bruteforcer probes the solid blocks around you and listens for the server correcting them — a block the server swaps was faked by ore obfuscation, so hidden ores, chests and the other ESP blocks show themselves.",
      "tags": ["Anti-obfuscation", "All ESP blocks", "Highly unsafe"],
      "controls": [
        { "type": "info", "text": "Highly unsafe: this module sends dig packets at blocks you are not looking at. That is not a pattern a real player makes — enable it only where you accept that risk." },
        { "type": "slider", "label": "Radius", "min": 1, "max": 8, "step": 1, "value": 5, "suffix": " blocks" },
        { "type": "slider", "label": "Up", "min": 0, "max": 64, "step": 1, "value": 3, "suffix": " blocks" },
        { "type": "slider", "label": "Down", "min": 0, "max": 64, "step": 1, "value": 3, "suffix": " blocks" },
        { "type": "slider", "label": "Blocks Per Tick", "min": 1, "max": 5, "step": 1, "value": 4, "suffix": "" },
        { "type": "slider", "label": "Delay", "min": 0, "max": 10, "step": 1, "value": 0, "suffix": " ticks" },
        { "type": "cycle", "label": "Mode", "options": ["Abort", "Start"], "value": 0 },
        { "type": "toggle", "label": "Freeze Movement", "value": true }
      ]
    },
    {
      "id": "redstoneesp",
      "name": "RedstoneESP",
      "cat": "Finder",
      "icon": "circuit",
      "desc": "See the whole circuit at a glance. RedstoneESP highlights all redstone components through walls — from pistons and observers to dispensers, hoppers and tripwire hooks.",
      "tags": ["All components", "Pistons included", "Through walls"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "info", "text": "Highlights all redstone components through walls." }
      ]
    },
    {
      "id": "donutmacroes",
      "name": "DonutMacroes",
      "cat": "Donut",
      "icon": "command",
      "desc": "Your DonutSMP commands, one click away. DonutMacroes gives you ready-made command macros and lets you add your own, then run them from the picker or bind them to keys.",
      "tags": ["DonutSMP commands", "Custom macros", "Keybinds"],
      "controls": [
        { "type": "action", "label": "Open macro list", "toast": "The DonutMacroes picker opens in-game." },
        { "type": "info", "text": "Built-in and custom DonutSMP macros, runnable with a click or a keybind." }
      ]
    },
    {
      "id": "entityesp",
      "name": "Entity ESP",
      "cat": "Finder",
      "icon": "users",
      "desc": "Know what is nearby without turning around. Entity ESP boxes entities by category — armor stands, dropped items, villagers, hostile mobs and more — with labels, range control and box styles.",
      "tags": ["Armor stands", "Items, villagers, mobs", "Category toggles"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "toggle", "label": "Armor stands", "value": true },
        { "type": "toggle", "label": "Items", "value": true },
        { "type": "toggle", "label": "Villagers", "value": true },
        { "type": "toggle", "label": "Mobs", "value": true },
        { "type": "slider", "label": "Range", "min": 16, "max": 256, "step": 8, "value": 96, "suffix": "m" }
      ]
    },
    {
      "id": "playeresp",
      "name": "Player ESP",
      "cat": "Finder",
      "icon": "user-scan",
      "desc": "Eyes on every player — even the ones hiding. Player ESP adds boxes, tracers, labels and waypoints, while the hidden-player finder cross-checks light, pickup and simulation clues in each chunk and only calls out a lurker when several kinds of activity line up.",
      "tags": ["Boxes + tracers", "Hidden-player finder", "Skeleton xray"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "toggle", "label": "Tracers", "value": true },
        { "type": "toggle", "label": "Labels", "value": true },
        { "type": "toggle", "label": "Hidden-player finder", "value": true },
        { "type": "toggle", "label": "Player Xray Skeleton", "value": false },
        { "type": "toggle", "label": "Waypoints", "value": true },
        { "type": "slider", "label": "ESP range", "min": 32, "max": 256, "step": 16, "value": 128, "suffix": "m" }
      ]
    },
    {
      "id": "autominer",
      "name": "AutoMiner",
      "cat": "Donut",
      "icon": "pickaxe",
      "desc": "Hazard aware, all mining styles, sells junk automatically, and automatically goes to a base. AutoMiner mines the tunnel for you, sells what it collects, and heads to a base on its own. With Mine Ore Veins on, it also mines ore veins it runs into — only ores selected in Xray, within 5 blocks — mines and sells the entire vein, then returns to its previous track.",
      "tags": ["Hazard aware", "All mining styles", "Sells junk automatically", "Xray ore veins", "Bypasses DonutSMP anticheat", "More detectable by manual checks"],
      "controls": [
        { "type": "toggle", "label": "Smart Mine", "value": true },
        { "type": "toggle", "label": "Mine Ore Veins", "value": false },
        { "type": "toggle", "label": "Mend when low", "value": true },
        { "type": "toggle", "label": "Auto-logoff at low durability", "value": true },
        { "type": "toggle", "label": "1x1 Crawl", "value": false },
        { "type": "toggle", "label": "Drill 3x3", "value": false },
        { "type": "slider", "label": "Durability floor", "min": 5, "max": 500, "step": 5, "value": 80, "suffix": "" },
        { "type": "info", "text": "Face the way you want to tunnel, keep a pickaxe in the hotbar, then enable." }
      ]
    },
    {
      "id": "autobuilder",
      "name": "AutoBuilder",
      "cat": "Player",
      "icon": "hammer",
      "desc": "Experimental: builds a loaded schematic (.litematic / .schem) block by block, Corz-style. It walks into real range on its own A* pathing and only places when a strict line-of-sight raytrace hits the exact support face — no reach extension, no packet tricks. Blocks go in with the right state and orientation, in dependency order, so a hopper waits for the chest it points into. Turns are GCD-quantised, placements pace at 90 ms, it scaffolds with dirt and mines the scaffolding back afterwards, and a wrong block becomes a repair target once its neighbourhood settles. It keeps building while the window is unfocused, and settings can make it buy missing materials from the auction house and restock as it goes. Also available as a standalone mod.",
      "tags": ["Experimental", ".litematic + .schem", "A* walking", "Correct block states", "Works alt-tabbed"],
      "controls": [
        { "type": "toggle", "label": "Auto Move", "value": true },
        { "type": "toggle", "label": "Strict Raytrace", "value": true },
        { "type": "toggle", "label": "Temp Blocks", "value": true },
        { "type": "toggle", "label": "Remove Temp After", "value": true },
        { "type": "toggle", "label": "Auto Inventory Swap", "value": true },
        { "type": "toggle", "label": "Pause If No Path", "value": true },
        { "type": "toggle", "label": "Buy Missing Materials", "value": false },
        { "type": "toggle", "label": "Auto Restock", "value": false },
        { "type": "slider", "label": "Placement Delay", "min": 0, "max": 1000, "step": 10, "value": 90, "suffix": " ms" },
        { "type": "slider", "label": "Reach", "min": 1, "max": 6, "step": 0.5, "value": 3, "suffix": "" },
        { "type": "info", "text": "Drop .litematic or .schem files into the crimson/schematics folder, choose the schematic in the module, then enable. Turning it on asks for the usual more-detectable confirmation. Buy Missing Materials buys from the auction house when a build runs out of a block; it is off by default." }
      ]
    },
    {
      "id": "streamermode",
      "name": "Streamer Mode",
      "cat": "Finder",
      "icon": "broadcast",
      "desc": "Keep your inventory private on stream. Streamer Mode hides your hotbar and main hand from capture, turns your hand into a fist, and can draw a replica hotbar that only you can see.",
      "tags": ["Hotbar privacy", "Replica for you", "OBS + Discord"],
      "controls": [
        { "type": "toggle", "label": "Hide Hotbar", "value": true },
        { "type": "toggle", "label": "Hide XP Bar", "value": true },
        { "type": "toggle", "label": "Main Hand Fist", "value": true },
        { "type": "toggle", "label": "Replica Hotbar (you only)", "value": true },
        { "type": "info", "text": "OBS + Discord, Windows 10 2004+ with borderless mode. GUIs stay visible to capture unless Hide GUIs Blind is on." }
      ]
    },
    {
      "id": "norender",
      "name": "NoRender",
      "cat": "Finder",
      "icon": "eye-off",
      "desc": "Clear the screen, keep the game. NoRender removes the fire overlay, hurt camera, background tint, explosion particles, totem pop animation and world, water and lava fog — each on its own toggle.",
      "tags": ["Clean vision", "Fire + fog off", "Per-effect toggles"],
      "controls": [
        { "type": "toggle", "label": "Fire Overlay", "value": true },
        { "type": "toggle", "label": "Hurt Cam", "value": true },
        { "type": "toggle", "label": "Background Tint", "value": true },
        { "type": "toggle", "label": "No Explosion Particles", "value": true },
        { "type": "toggle", "label": "Hide Totem Animation", "value": false },
        { "type": "toggle", "label": "AntiFog", "value": true },
        { "type": "info", "text": "AntiFog removes world, water and lava fog. Hide Totem Animation is off by default. Explosion smoke still shows." }
      ]
    },
    {
      "id": "explosiongif",
      "name": "Explosion Gif",
      "cat": "Finder",
      "icon": "meteor",
      "experimental": true,
      "desc": "Every explosion deserves a replay. Explosion Gif pops an animated bomb at the exact spot a TNT blast goes off — whenever and wherever one happens, yours or anyone else's.",
      "tags": ["Experimental", "TNT explosions", "Animated bomb"],
      "controls": [
        { "type": "info", "text": "Experimental. A bomb animation plays once at each TNT explosion position, then fades." }
      ]
    },
    {
      "id": "creamykeys",
      "name": "Creamy Keys",
      "cat": "Player",
      "icon": "keyboard",
      "desc": "Every keystroke, oddly satisfying. Creamy Keys plays a creamy click on key presses with optional release sounds, volume and pitch variation controls, plus a deeper sound for big keys. Menu key sounds are separate now — they are the GUI Sounds toggle in Settings.",
      "tags": ["Key press sounds", "Volume + pitch", "Release sounds"],
      "controls": [
        { "type": "toggle", "label": "Release sounds", "value": true },
        { "type": "slider", "label": "Volume", "min": 0, "max": 100, "step": 1, "value": 70, "suffix": "%" },
        { "type": "slider", "label": "Pitch variation", "min": 0, "max": 20, "step": 1, "value": 6, "suffix": "" }
      ]
    },
    {
      "id": "logoutspots",
      "name": "Logout Spots",
      "cat": "Finder",
      "icon": "logout",
      "desc": "Never lose track of a combat log. Logout Spots marks the exact place nearby players disappear when they leave the server, with labels, expiry and custom colors.",
      "tags": ["Combat log tracking", "Labels", "Expiry timer"],
      "controls": [
        { "type": "toggle", "label": "Labels", "value": true },
        { "type": "slider", "label": "Expiry", "min": 1, "max": 180, "step": 1, "value": 30, "suffix": " min" },
        { "type": "action", "label": "Clear spots", "toast": "All preview logout spots cleared." },
        { "type": "info", "text": "Marks where a nearby player logged out. Clears on rejoin and world change." }
      ]
    },
    {
      "id": "spectresky",
      "name": "Spectre Sky",
      "cat": "Finder",
      "icon": "moon",
      "desc": "A completely new sky above the Nether. Spectre Sky replaces the vanilla sky with a full custom scene of nebula, aurora, ghost moon and shooting stars — with palette options and layer toggles.",
      "tags": ["Nebula + aurora", "Ghost moon", "Shooting stars"],
      "controls": [
        { "type": "toggle", "label": "Ghost moon", "value": true },
        { "type": "toggle", "label": "Shooting stars", "value": true },
        { "type": "info", "text": "Full custom sky replacing the vanilla sky. Default palette: Crimson." }
      ]
    },
    {
      "id": "netheritefinder",
      "name": "Netherite Finder",
      "cat": "Finder",
      "icon": "flame",
      "desc": "Built for the real Nether grind. Netherite Finder highlights ancient debris and netherite blocks through walls, with their own enable categories and palette colors. The old Ancient Debris module lives here now: confirmed exposed debris, likely buried hits and palette leaks, plus its solid-outline Xray mode.",
      "tags": ["Ancient debris", "Netherite blocks", "Custom palettes"],
      "controls": [
        { "type": "cycle", "label": "Box Style", "options": ["Outline", "Filled"], "value": 0 },
        { "type": "toggle", "label": "Ancient Debris", "value": true },
        { "type": "toggle", "label": "Netherite Block", "value": true },
        { "type": "toggle", "label": "Ancient Debris Xray", "value": true },
        { "type": "info", "text": "Each kind has its own enable switch and palette colour. Debris Xray shows a solid outline for every exact hit, buried included." }
      ]
    },
    {
      "id": "inventorymove",
      "name": "InventoryMove",
      "cat": "Player",
      "icon": "move",
      "desc": "Keep moving while you sort your loot. InventoryMove lets you walk with WASD while your inventory or a container is open.",
      "tags": ["WASD in GUIs", "Container friendly", "No more standing still"],
      "controls": [
        { "type": "info", "text": "Move with WASD while your inventory or a container is open. Warning: InventoryMove does not work together with AutoMiner, Auto Base Finder or AutoBuilder — the client warns you when that combination is switched on." }
      ]
    },
    {
      "id": "autotool",
      "name": "AutoTool",
      "cat": "Player",
      "icon": "wrench",
      "desc": "The right tool, every time. AutoTool switches to the fastest tool in your hotbar for the block you are looking at, using your normal hotbar keybinds — on look or on attack.",
      "tags": ["Fastest hotbar tool", "Hotbar keybinds", "Look or attack"],
      "controls": [
        { "type": "toggle", "label": "Only while attacking", "value": false },
        { "type": "toggle", "label": "Switch back after", "value": true },
        { "type": "info", "text": "Switches with your hotbar keybinds for the block you are looking at." }
      ]
    },
    {
      "id": "autobasefinder",
      "name": "Auto Base Finder",
      "cat": "Donut",
      "icon": "home-search",
      "experimental": true,
      "desc": "Auto Base Finder digs straight down from where you stand: it mines the block under you, drops into the 1x1 hole and keeps digging to Y=-50. There it picks one direction itself and search-mines that way on AutoMiner logic until it finds a base, never turning back unless a base is confirmed.",
      "tags": ["Experimental", "Prime-chunk assisted", "One-direction search", "Bypasses DonutSMP anticheat", "More detectable by manual checks"],
      "controls": [
        { "type": "info", "text": "Flow: dig down from where you stand to Y=-50, pick one direction, and search-mine on AutoMiner logic until it finds a base." }
      ]
    },
    {
      "id": "donutwheel",
      "name": "Donut Wheel",
      "cat": "Donut",
      "icon": "donut",
      "desc": "Radial wheel for DonutSMP commands: press the wheel key (default V), click a slice. Liquid-glass plate and hub with smooth annulus wedges, hover lift and a gloss rim. Segments are the 7 core Donut commands plus your custom Donut Macros, capped at 16.",
      "tags": ["Liquid glass", "Wheel key V", "Donut Macros"],
      "controls": [
        { "type": "action", "label": "Open wheel", "toast": "The Donut Wheel opens in-game." },
        { "type": "info", "text": "Toggle arms the wheel. Press V in game, click a slice or hold-release to run it. Esc or click outside to dismiss." }
      ]
    },
    {
      "id": "seedchunkfinder",
      "name": "Seed Chunk Finder",
      "cat": "Donut",
      "icon": "layers",
      "desc": "Rebuilds the ground from the seed and spots where reality disagrees. Seed Chunk Finder regenerates the terrain the world seed predicts around you and marks where the real blocks differ — dug ground, filled patches and covered shafts included. Ore changes are ignored, so mined veins never flag. The seed defaults to DonutSMP's and can be changed or reset in the settings.",
      "tags": ["Seed-predicted terrain", "Covered shafts", "Ore changes ignored"],
      "controls": [
        { "type": "action", "label": "Reset seed to DonutSMP", "toast": "The seed resets to the DonutSMP seed in-game." },
        { "type": "info", "text": "Compares the chunks around you against seed-predicted terrain. Change the seed in the module settings; ore differences never count." }
      ]
    },
    {
      "id": "staffdetector",
      "name": "Staff Detector",
      "cat": "Donut",
      "icon": "shield",
      "desc": "Know when staff are on. Staff Detector watches the tab list for DonutSMP staff names, rank words and the star markers staff carry, and alerts you when one shows up. Matches are estimates — a fixed roster can go stale as staff change.",
      "tags": ["DonutSMP roster", "Rank + marker clues", "Matches are estimates"],
      "controls": [
        { "type": "info", "text": "Watches the tab list for staff names, rank words and markers. Matches are estimates." }
      ]
    },
    {
      "id": "activitymap",
      "name": "Activity Map",
      "cat": "Donut",
      "icon": "radar",
      "desc": "See where the world has been touched. Activity Map turns the chunk-activity signals Crimson already watches — light changes, pickups and simulation signs — into a map view, so worked chunks stand out from untouched ground.",
      "tags": ["Chunk activity", "Map view", "Simulation signals"],
      "controls": [
        { "type": "info", "text": "Built from the same multi-signal chunk activity the hidden-player finder scores. Busy chunks light up on the map." }
      ]
    },
    {
      "id": "servermap",
      "name": "Server Map",
      "cat": "Donut",
      "icon": "map",
      "desc": "The whole server on one screen. Server Map draws DonutSMP's 9×9 shard grid as a HUD map and marks where you stand in it, with a size slider to fit your screen.",
      "tags": ["DonutSMP", "9×9 shard grid", "Size slider"],
      "controls": [
        { "type": "cycle", "label": "Map size", "options": ["Tiny", "Small", "Medium", "Large", "Huge"], "value": 2 },
        { "type": "info", "text": "A HUD map of the 9×9 shard grid, with your current shard marked." }
      ]
    },
    {
      "id": "scripts",
      "name": "Scripts",
      "cat": "Info",
      "icon": "code",
      "desc": "Extend Crimson without touching Java. Scripts runs JavaScript files from config/scripts/*.js on a sandboxed Mozilla Rhino engine, with an in-client editor, auto-reload, optional module wrapping and per-script toggles.",
      "tags": ["JavaScript + Rhino", "In-client editor", "Sandboxed"],
      "controls": [
        { "type": "action", "label": "New script", "toast": "The script editor opens in-game." },
        { "type": "action", "label": "Scripting instructions", "toast": "Scripting instructions open in-game." },
        { "type": "action", "label": "Open scripts folder", "toast": "Opens config/scripts in-game." },
        { "type": "toggle", "label": "Allow Commands", "value": false },
        { "type": "toggle", "label": "Auto-Reload", "value": true },
        { "type": "info", "text": "JavaScript runs in a sandbox with no Java, file or network access. A step limit stops infinite loops." }
      ]
    }
  ];

  window.CRIMSON_ACCENT_THEMES = [
    { "id": "crimson", "name": "Crimson", "accent": "#AA1A1A", "bright": "#FF2A2A" },
    { "id": "warped", "name": "Warped", "accent": "#1A7A2A", "bright": "#33DD44" },
    { "id": "ocean", "name": "Ocean", "accent": "#1A6AAA", "bright": "#33AAFF" },
    { "id": "royal", "name": "Royal", "accent": "#7A2AD1", "bright": "#AA66FF" },
    { "id": "sunset", "name": "Sunset", "accent": "#E06A1A", "bright": "#FF9944" },
    { "id": "cyan", "name": "Cyan", "accent": "#1A9AAA", "bright": "#33DDFF" },
    { "id": "pink", "name": "Pink", "accent": "#D12A7A", "bright": "#FF66AA" },
    { "id": "gold", "name": "Gold", "accent": "#C49A1A", "bright": "#FFCC33" },
    { "id": "lime", "name": "Lime", "accent": "#7AAA1A", "bright": "#AAEE33" },
    { "id": "violet", "name": "Violet", "accent": "#4A3AD1", "bright": "#7766FF" },
    { "id": "forest", "name": "Forest", "accent": "#1A5A3A", "bright": "#33AA66" },
    { "id": "mono", "name": "Mono", "accent": "#E8E8E8", "bright": "#FFFFFF" },
    { "id": "midnight", "name": "Midnight", "accent": "#0A1A3A", "bright": "#2A55AA" },
    { "id": "frost", "name": "Frost", "accent": "#7AB8D4", "bright": "#BFE8F5" },
    { "id": "ember", "name": "Ember", "accent": "#C22A0A", "bright": "#FF5522" },
    { "id": "mint", "name": "Mint", "accent": "#3AA87A", "bright": "#7AE8B8" },
    { "id": "lavender", "name": "Lavender", "accent": "#8A6AD4", "bright": "#BFA8F0" },
    { "id": "blood", "name": "Blood", "accent": "#6A0A0A", "bright": "#CC1111" },
    { "id": "void", "name": "Void", "accent": "#0A0A0A", "bright": "#8A3AD4" },
    { "id": "emerald", "name": "Emerald", "accent": "#0A6A3A", "bright": "#22CC66" },
    { "id": "rose", "name": "Rose", "accent": "#B86A7A", "bright": "#E8A8B8" },
    { "id": "slime", "name": "Slime", "accent": "#44CC00", "bright": "#88FF22" },
    { "id": "sakura", "name": "Sakura", "accent": "#FF9CC6", "bright": "#FF7FB6" }
  ];

  window.CRIMSON_FULL_THEMES = [
    {
      "id": "normal",
      "name": "Normal",
      "note": "Current Crimson",
      "accent": "#AA1A1A",
      "bright": "#FF2A2A",
      "palette": {
        "accent": "#AA1A1A", "bright": "#FF2A2A", "win": "#1e090a", "panel": "#260b0c",
        "sideTop": "#2c0d0e", "sideBottom": "#1a090a", "card": "#2f0e0f", "cardHi": "#411113",
        "border": "#692c2e", "text": "#f2eef0", "dim": "#c1a1a4", "off": "#52363a",
        "searchBg": "#1a090a", "chipBg": "rgba(170,26,26,0.27)", "chipText": "#FF2A2A",
        "sideText": "#d3b4b6", "sideActive": "#f7f3f5", "sideActiveBg": "rgba(170,26,26,0.24)",
        "sideHover": "rgba(170,26,26,0.14)", "radius": "8px"
      }
    },
    {
      "id": "winter",
      "name": "Winter",
      "note": "Ice blue, snowman",
      "accent": "#38BDF8",
      "bright": "#BAE6FD",
      "palette": {
        "accent": "#38BDF8", "bright": "#BAE6FD", "win": "#0A182E", "panel": "#0E2A4A",
        "sideTop": "#0E2A4A", "sideBottom": "#07162A", "card": "#123253", "cardHi": "#1B446A",
        "border": "#6AA9D6", "text": "#F0F9FF", "dim": "#8FB7D9", "off": "#2A4D6E",
        "searchBg": "#061224", "chipBg": "rgba(56,189,248,.22)", "chipText": "#BAE6FD",
        "sideText": "#C7E4FF", "sideActive": "#FFFFFF", "sideActiveBg": "rgba(255,255,255,.2)",
        "sideHover": "rgba(255,255,255,.1)", "radius": "14px"
      }
    },
    {
      "id": "chicken",
      "name": "Chicken",
      "note": "Egg white, chicken",
      "accent": "#E63946",
      "bright": "#F4B942",
      "palette": {
        "accent": "#E63946", "bright": "#B8860B", "win": "#FFFCF2", "panel": "#FFF8E7",
        "sideTop": "#C1272D", "sideBottom": "#9D1B23", "card": "#FFF8E7", "cardHi": "#FFF1CF",
        "border": "#C99758", "text": "#3B2314", "dim": "#8A6D4B", "off": "#E8DCC3",
        "searchBg": "#FFF8E7", "chipBg": "rgba(244,185,66,.32)", "chipText": "#7C4A03",
        "sideText": "#FFF7E6", "sideActive": "#9D1B23", "sideActiveBg": "#FFF7E6",
        "sideHover": "rgba(255,255,255,.14)", "radius": "15px"
      }
    },
    {
      "id": "brown_chicken",
      "name": "Brown Chicken",
      "note": "Brown hen",
      "accent": "#B33A2B",
      "bright": "#C46A12",
      "palette": {
        "accent": "#B33A2B", "bright": "#C46A12", "win": "#FFF6EA", "panel": "#FFF1DE",
        "sideTop": "#7A2E1D", "sideBottom": "#5C1F12", "card": "#FFF1DE", "cardHi": "#FFE3C2",
        "border": "#D3A06F", "text": "#3A2010", "dim": "#7A5230", "off": "#E8D3B8",
        "searchBg": "#FFF1DE", "chipBg": "rgba(240,138,36,.3)", "chipText": "#7C3A03",
        "sideText": "#FFF6EA", "sideActive": "#5C1F12", "sideActiveBg": "#FFF6EA",
        "sideHover": "rgba(255,255,255,.14)", "radius": "15px"
      }

    }
  ];
})();
