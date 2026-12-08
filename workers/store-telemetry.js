const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-stats-token",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

function isAuthorized(request, env) {
  if (!env.STATS_TOKEN) return false;
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const customHeader = (request.headers.get("x-stats-token") || "").trim();
  const url = new URL(request.url);
  const queryToken = (url.searchParams.get("token") || "").trim();
  return [bearer, customHeader, queryToken].includes(env.STATS_TOKEN);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: JSON_HEADERS });
    }

    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/stats") {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }

      if (!env.STORE_SIGNALS) {
        return jsonResponse({ error: "Missing STORE_SIGNALS KV binding" }, 500);
      }

      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      const corridor = url.searchParams.get("corridor") || "";
        const partnerId = (url.searchParams.get("partnerId") || "").trim();

      const listed = await env.STORE_SIGNALS.list({ prefix: "signal:" });
      const rows = [];

      for (const keyObj of listed.keys) {
        const raw = await env.STORE_SIGNALS.get(keyObj.name);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          const day = String(parsed.day || parsed.date || parsed.timestamp || "").slice(0, 10);
          if (from && day && day < from) continue;
          if (to && day && day > to) continue;
          if (corridor && parsed.corridor !== corridor) continue;
            if (partnerId && parsed.partnerId !== partnerId) continue;
          rows.push(parsed);
        } catch {
          rows.push({ key: keyObj.name, raw });
        }
      }

      return jsonResponse({
        ok: true,
        count: rows.length,
        filters: { from, to, corridor },
        rows,
        items: rows,
      });
    }

    if (request.method === "POST") {
      if (!env.STORE_SIGNALS) {
        return jsonResponse({ error: "Missing STORE_SIGNALS KV binding" }, 500);
      }

      let payload = {};
      try {
        payload = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON body" }, 400);
      }

      const nowIso = new Date().toISOString();
      const day = String(payload.day || nowIso.slice(0, 10)).slice(0, 10);
      const id = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const cleanPartnerId =
          typeof payload.partnerId === "string" && payload.partnerId.trim()
            ? payload.partnerId.trim().slice(0, 80)
            : null;
        const cleanPartnerName =
          typeof payload.partnerName === "string" && payload.partnerName.trim()
            ? payload.partnerName.trim().slice(0, 120)
            : null;

        const record = {
          id,
          receivedAt: nowIso,
          day,
          ...payload,
          partnerId: cleanPartnerId,
          partnerName: cleanPartnerName,
        };

      await env.STORE_SIGNALS.put(`signal:${day}:${id}`, JSON.stringify(record));
      return jsonResponse({ ok: true, id, day }, 201);
    }

    return jsonResponse({ error: "Not found" }, 404);
  },
};
