// Worker Cloudflare : collecte des clics de la boutique (POST) et export des statistiques (GET /stats).
//
// Liaisons attendues :
//   STORE_SIGNALS         espace KV (obligatoire)
//   STATS_TOKEN           secret pour lire /stats (obligatoire pour GET /stats)
//   ALLOWED_ORIGINS       origines autorisées à envoyer des signaux, séparées par des virgules (facultatif)
//   SIGNAL_RATE_LIMITER   liaison « Rate Limiting » de Workers (facultative, fortement recommandée)

const DEFAULT_ALLOWED_ORIGINS = ["https://xaalya.com", "https://www.xaalya.com", "https://xaalya-app.pages.dev"];
const MAX_BODY_BYTES = 2048;
const MAX_METADATA_BYTES = 1000; // limite KV : 1024 octets de métadonnées par clé
const KV_GET_CONCURRENCY = 20;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const CORRIDOR_RE = /^(ALL|[A-Z]{3}\/[A-Z]{3})$/;
const SLUG_RE = /^[A-Za-z0-9_.:-]+$/;

function allowedOrigins(env) {
  const raw = env && typeof env.ALLOWED_ORIGINS === "string" ? env.ALLOWED_ORIGINS : "";
  const list = raw.split(",").map((o) => o.trim()).filter(Boolean);
  return new Set(list.length ? list : DEFAULT_ALLOWED_ORIGINS);
}

function corsHeaders(request, env) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization, x-stats-token",
    "vary": "Origin",
  };
  const origin = request.headers.get("origin");
  if (origin && allowedOrigins(env).has(origin)) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
}

function jsonResponse(request, env, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(request, env) });
}

// Comparaison en temps constant, pour ne pas laisser deviner le jeton octet par octet.
function safeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(String(a));
  const y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) {
    diff |= x[i] ^ (y[i % (y.length || 1)] || 0);
  }
  return diff === 0;
}

function isAuthorized(request, env) {
  if (!env.STATS_TOKEN) return false;
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const customHeader = (request.headers.get("x-stats-token") || "").trim();
  // Le jeton n'est plus accepté dans l'URL : il finirait dans les journaux et l'historique.
  return [bearer, customHeader].some((candidate) => candidate && safeEqual(candidate, env.STATS_TOKEN));
}

function cleanString(value, maxLength, pattern = null) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, maxLength);
  if (!trimmed) return null;
  if (pattern && !pattern.test(trimmed)) return null;
  return trimmed;
}

// Ne garde que les champs connus, typés et bornés : le client ne peut ni ajouter
// de champs, ni remplacer id, receivedAt ou day.
function buildRecord(payload, now) {
  const receivedAt = now.toISOString();
  const day = receivedAt.slice(0, 10);
  const id = `${now.getTime()}-${crypto.randomUUID().slice(0, 8)}`;
  const amount = Number(payload.simulatedAmount);
  const corridor = cleanString(String(payload.corridor || "").toUpperCase(), 7, CORRIDOR_RE);

  return {
    id,
    receivedAt,
    day,
    itemId: cleanString(payload.itemId, 80, SLUG_RE),
    partnerId: cleanString(payload.partnerId, 80, SLUG_RE),
    partnerName: cleanString(payload.partnerName, 120),
    category: cleanString(payload.category, 60, SLUG_RE),
    subVertical: cleanString(payload.subVertical, 60, SLUG_RE),
    actorType: cleanString(payload.actorType, 160),
    corridor: corridor || "ALL",
    simulatedAmount: Number.isFinite(amount) && amount > 0 && amount <= 1e9 ? amount : null,
  };
}

async function handleSignal(request, env) {
  if (!env.STORE_SIGNALS) {
    return jsonResponse(request, env, { error: "Missing STORE_SIGNALS KV binding" }, 500);
  }

  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins(env).has(origin)) {
    return jsonResponse(request, env, { error: "Forbidden origin" }, 403);
  }

  if (env.SIGNAL_RATE_LIMITER && typeof env.SIGNAL_RATE_LIMITER.limit === "function") {
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const { success } = await env.SIGNAL_RATE_LIMITER.limit({ key: ip });
    if (!success) return jsonResponse(request, env, { error: "Too many requests" }, 429);
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return jsonResponse(request, env, { error: "Payload too large" }, 413);
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {
    return jsonResponse(request, env, { error: "Payload too large" }, 413);
  }

  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return jsonResponse(request, env, { error: "Invalid JSON body" }, 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return jsonResponse(request, env, { error: "Invalid JSON body" }, 400);
  }

  const record = buildRecord(payload, new Date());
  if (!record.itemId) {
    return jsonResponse(request, env, { error: "Missing or invalid itemId" }, 400);
  }

  const serialized = JSON.stringify(record);
  // Le relevé est aussi rangé dans les métadonnées de la clé : /stats le lit alors
  // directement dans list(), sans une lecture KV par signal.
  const options = serialized.length <= MAX_METADATA_BYTES ? { metadata: record } : undefined;
  await env.STORE_SIGNALS.put(`signal:${record.day}:${record.id}`, serialized, options);
  return jsonResponse(request, env, { ok: true, id: record.id, day: record.day }, 201);
}

function dayFromKey(name) {
  const day = String(name).split(":")[1] || "";
  return DAY_RE.test(day) ? day : "";
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function handleStats(request, env, url) {
  if (!isAuthorized(request, env)) {
    return jsonResponse(request, env, { error: "Unauthorized" }, 401);
  }
  if (!env.STORE_SIGNALS) {
    return jsonResponse(request, env, { error: "Missing STORE_SIGNALS KV binding" }, 500);
  }

  const from = (url.searchParams.get("from") || "").trim();
  const to = (url.searchParams.get("to") || "").trim();
  const corridor = (url.searchParams.get("corridor") || "").trim();
  const partnerId = (url.searchParams.get("partnerId") || "").trim();
  if ((from && !DAY_RE.test(from)) || (to && !DAY_RE.test(to))) {
    return jsonResponse(request, env, { error: "from/to must use YYYY-MM-DD" }, 400);
  }

  const prefix = from && from === to ? `signal:${from}:` : "signal:";
  const keyInRange = (name) => {
    const day = dayFromKey(name);
    if (from && day && day < from) return false;
    if (to && day && day > to) return false;
    return true;
  };

  // list() renvoie au plus 1 000 clés par appel : on suit le curseur jusqu'au bout.
  const keys = [];
  let cursor;
  do {
    const page = await env.STORE_SIGNALS.list({ prefix, cursor });
    for (const key of page.keys) {
      if (keyInRange(key.name)) keys.push(key);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  // Les anciens signaux n'ont pas de métadonnées : il faut les relire, par lots.
  const entries = await mapWithConcurrency(keys, KV_GET_CONCURRENCY, async (key) => {
    if (key.metadata && typeof key.metadata === "object") return key.metadata;
    const raw = await env.STORE_SIGNALS.get(key.name);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return { key: key.name, raw };
    }
  });

  const rows = entries.filter((row) => {
    if (!row) return false;
    if (corridor && row.corridor !== corridor) return false;
    if (partnerId && row.partnerId !== partnerId) return false;
    return true;
  });

  return jsonResponse(request, env, {
    ok: true,
    count: rows.length,
    filters: { from, to, corridor, partnerId },
    rows,
    items: rows,
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/stats") {
      return handleStats(request, env, url);
    }

    if (request.method === "POST") {
      return handleSignal(request, env);
    }

    return jsonResponse(request, env, { error: "Not found" }, 404);
  },
};
