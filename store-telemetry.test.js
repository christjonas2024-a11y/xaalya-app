const fs = require("fs");
const path = require("path");

// Le worker est un module ESM (format Cloudflare) : on le charge dans Jest sans transpileur.
function loadWorker() {
  const source = fs
    .readFileSync(path.join(__dirname, "workers/store-telemetry.js"), "utf8")
    .replace("export default", "module.exports =");
  const module = { exports: {} };
  new Function("module", "exports", source)(module, module.exports);
  return module.exports;
}

// Imite KV : list() paginé par 1 000 avec curseur, métadonnées renvoyées avec les clés.
function createFakeKv() {
  const store = new Map();
  return {
    store,
    gets: 0,
    async put(key, value, options = {}) {
      store.set(key, { value, metadata: options.metadata ?? null });
    },
    async get(key) {
      this.gets++;
      return store.has(key) ? store.get(key).value : null;
    },
    async list({ prefix = "", cursor } = {}) {
      const names = [...store.keys()].filter((k) => k.startsWith(prefix)).sort();
      const start = cursor ? Number(cursor) : 0;
      const slice = names.slice(start, start + 1000);
      const end = start + slice.length;
      return {
        keys: slice.map((name) => ({ name, metadata: store.get(name).metadata })),
        list_complete: end >= names.length,
        cursor: end >= names.length ? undefined : String(end),
      };
    },
  };
}

const ORIGIN = "https://xaalya.com";
const validSignal = {
  itemId: "besoins-sante-pharmacie",
  partnerId: "kimbocare",
  partnerName: "KimboCare",
  category: "besoins_courants",
  corridor: "eur/xof",
  simulatedAmount: 300,
};

function postSignal(worker, env, body, headers = {}) {
  return worker.fetch(
    new Request("https://worker.test/", {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env
  );
}

function getStats(worker, env, query = "", headers = { authorization: "Bearer s3cret" }) {
  return worker.fetch(new Request(`https://worker.test/stats${query}`, { headers }), env);
}

describe("Worker de télémétrie de la boutique", () => {
  let worker;
  let env;

  beforeEach(() => {
    worker = loadWorker();
    env = { STORE_SIGNALS: createFakeKv(), STATS_TOKEN: "s3cret" };
  });

  test("enregistre un signal valide avec ses métadonnées", async () => {
    const res = await postSignal(worker, env, validSignal);
    expect(res.status).toBe(201);
    expect(res.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    const [[key, entry]] = [...env.STORE_SIGNALS.store.entries()];
    expect(key).toMatch(/^signal:\d{4}-\d{2}-\d{2}:/);
    expect(entry.metadata).toMatchObject({ itemId: "besoins-sante-pharmacie", corridor: "EUR/XOF", simulatedAmount: 300 });
  });

  test("refuse une origine inconnue ou absente", async () => {
    expect((await postSignal(worker, env, validSignal, { origin: "https://evil.example" })).status).toBe(403);
    const noOrigin = await worker.fetch(
      new Request("https://worker.test/", { method: "POST", body: JSON.stringify(validSignal) }),
      env
    );
    expect(noOrigin.status).toBe(403);
    expect(env.STORE_SIGNALS.store.size).toBe(0);
  });

  test("accepte les origines configurées par ALLOWED_ORIGINS", async () => {
    env.ALLOWED_ORIGINS = "http://127.0.0.1:8000";
    expect((await postSignal(worker, env, validSignal, { origin: "http://127.0.0.1:8000" })).status).toBe(201);
    expect((await postSignal(worker, env, validSignal)).status).toBe(403);
  });

  test("refuse un corps trop gros", async () => {
    const res = await postSignal(worker, env, { ...validSignal, padding: "x".repeat(5000) });
    expect(res.status).toBe(413);
    expect(env.STORE_SIGNALS.store.size).toBe(0);
  });

  test("refuse un JSON invalide ou sans itemId", async () => {
    expect((await postSignal(worker, env, "{pas du json")).status).toBe(400);
    expect((await postSignal(worker, env, [1, 2])).status).toBe(400);
    expect((await postSignal(worker, env, { partnerId: "kimbocare" })).status).toBe(400);
  });

  test("ignore les champs inconnus et ne laisse pas le client choisir id, date ou jour", async () => {
    await postSignal(worker, env, {
      ...validSignal,
      id: "forge",
      receivedAt: "1999-01-01T00:00:00Z",
      day: "1999-01-01",
      isAdmin: true,
      corridor: "<script>",
      simulatedAmount: "beaucoup",
    });
    const [[key, entry]] = [...env.STORE_SIGNALS.store.entries()];
    const record = JSON.parse(entry.value);
    expect(key).not.toContain("1999-01-01");
    expect(record.id).not.toBe("forge");
    expect(record.day).not.toBe("1999-01-01");
    expect(record).not.toHaveProperty("isAdmin");
    expect(record.corridor).toBe("ALL");
    expect(record.simulatedAmount).toBeNull();
  });

  test("applique la limite de débit quand elle est configurée", async () => {
    env.SIGNAL_RATE_LIMITER = { limit: async () => ({ success: false }) };
    expect((await postSignal(worker, env, validSignal)).status).toBe(429);
  });

  test("protège /stats : jeton requis, refusé dans l'URL", async () => {
    expect((await getStats(worker, env, "", {})).status).toBe(401);
    expect((await getStats(worker, env, "", { authorization: "Bearer mauvais" })).status).toBe(401);
    expect((await getStats(worker, env, "?token=s3cret", {})).status).toBe(401);
    expect((await getStats(worker, env, "", { "x-stats-token": "s3cret" })).status).toBe(200);
  });

  test("renvoie tous les signaux au-delà de 1 000, sans relire ceux qui ont des métadonnées", async () => {
    for (let i = 0; i < 1500; i++) {
      await env.STORE_SIGNALS.put(`signal:2026-12-01:${String(i).padStart(5, "0")}`, "{}", {
        metadata: { id: String(i), day: "2026-12-01", corridor: i % 2 ? "EUR/XOF" : "USD/NGN" },
      });
    }
    const res = await getStats(worker, env);
    const data = await res.json();
    expect(data.count).toBe(1500);
    expect(env.STORE_SIGNALS.gets).toBe(0);

    const filtered = await (await getStats(worker, env, "?corridor=EUR/XOF")).json();
    expect(filtered.count).toBe(750);
  });

  test("relit les anciens signaux sans métadonnées et filtre par période et partenaire", async () => {
    await env.STORE_SIGNALS.put("signal:2026-11-30:a", JSON.stringify({ day: "2026-11-30", partnerId: "susu" }));
    await env.STORE_SIGNALS.put("signal:2026-12-02:b", JSON.stringify({ day: "2026-12-02", partnerId: "susu" }));
    await env.STORE_SIGNALS.put("signal:2026-12-02:c", JSON.stringify({ day: "2026-12-02", partnerId: "comeso" }));

    const data = await (await getStats(worker, env, "?from=2026-12-01&to=2026-12-31&partnerId=susu")).json();
    expect(data.count).toBe(1);
    expect(data.rows[0].day).toBe("2026-12-02");
    expect(data.filters).toEqual({ from: "2026-12-01", to: "2026-12-31", corridor: "", partnerId: "susu" });
  });

  test("refuse des dates mal formées", async () => {
    expect((await getStats(worker, env, "?from=hier")).status).toBe(400);
  });
});
