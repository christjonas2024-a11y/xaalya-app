export default {
  async fetch(request, env) {
    const allowedOrigins = ["https://xaalya.com", "https://www.xaalya.com"];
    const origin = request.headers.get("Origin") || "";
    const corsOrigin = allowedOrigins.includes(origin) || origin.endsWith(".pages.dev")
      ? origin
      : "https://xaalya.com";

    const corsHeaders = {
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    try {
      const body = await request.json();
      if (!body || typeof body.itemId !== "string" || !body.category) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid payload" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      const record = {
        itemId: String(body.itemId).slice(0, 80),
        category: String(body.category).slice(0, 60),
        subVertical: body.subVertical ? String(body.subVertical).slice(0, 60) : null,
        actorType: body.actorType ? String(body.actorType).slice(0, 80) : null,
        corridor: String(body.corridor || "ALL").toUpperCase().slice(0, 20),
        simulatedAmount: Number.isFinite(Number(body.simulatedAmount)) ? Number(body.simulatedAmount) : null,
        country: request.cf?.country || "UNKNOWN",
        timestamp: body.timestamp || new Date().toISOString()
      };

      // Stockage KV si le binding STORE_SIGNALS est configuré
      if (env && env.STORE_SIGNALS) {
        const key = `click:${record.timestamp}:${crypto.randomUUID()}`;
        await env.STORE_SIGNALS.put(key, JSON.stringify(record), {
          expirationTtl: 60 * 60 * 24 * 180 // Conservation 180 jours
        });
      } else {
        console.log("XAALYA_STORE_CLICK", JSON.stringify(record));
      }

      return new Response(JSON.stringify({ ok: true }), {
        status: 202,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    } catch (_) {
      return new Response(JSON.stringify({ ok: false, error: "Malformed JSON" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }
};
