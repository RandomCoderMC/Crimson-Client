// Crimson download counter: Cloudflare Worker + KV.
// Counts download-button clicks per file. Stores no personal data:
// only aggregate counters by file and UTC day.
const FILES = ["injector", "jar-26.4", "jar-26.3", "jar-26.2", "source"];

function corsHeaders(env) {
  return {
    "access-control-allow-origin": env.ALLOWED_ORIGIN || "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "no-store"
  };
}

function json(env, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders(env) }
  });
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

async function getNumber(kv, key) {
  const value = await kv.get(key);
  const number = Number.parseInt(value || "0", 10);
  return Number.isFinite(number) ? number : 0;
}

async function increment(kv, key) {
  const next = (await getNumber(kv, key)) + 1;
  await kv.put(key, String(next));
  return next;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (url.pathname === "/download" && request.method === "POST") {
      const file = url.searchParams.get("file");
      if (!FILES.includes(file)) return json(env, { error: "unknown file" }, 400);
      const today = dayKey(new Date());
      const lifetime = await increment(env.COUNTERS, `lifetime:${file}`);
      const todayCount = await increment(env.COUNTERS, `day:${file}:${today}`);
      return json(env, { file, lifetime, today: todayCount });
    }

    if ((url.pathname === "/counts" || url.pathname === "/totals") && request.method === "GET") {
      const files = {};
      const total = { lifetime: 0, last30Days: 0 };
      const now = new Date();
      for (const file of FILES) {
        const lifetime = await getNumber(env.COUNTERS, `lifetime:${file}`);
        let last30Days = 0;
        for (let i = 0; i < 30; i++) {
          const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
          last30Days += await getNumber(env.COUNTERS, `day:${file}:${dayKey(date)}`);
        }
        files[file] = { lifetime, last30Days };
        total.lifetime += lifetime;
        total.last30Days += last30Days;
      }
      if (url.pathname === "/totals") {
        return json(env, { total, generatedAt: new Date().toISOString() });
      }
      return json(env, { total, files, generatedAt: new Date().toISOString() });
    }

    return json(env, { error: "not found" }, 404);
  }
};
