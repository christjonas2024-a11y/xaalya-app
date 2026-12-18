// Tests de functions/api/contact.js (Cloudflare Pages Function), avec Turnstile et KV simulés.
const fs = require("fs");
const path = require("path");

function chargerFonction(fetchSimule) {
  const source = fs
    .readFileSync(path.join(__dirname, "functions/api/contact.js"), "utf8")
    .replace("export async function onRequest", "async function onRequest");
  // eslint-disable-next-line no-new-func
  return new Function("fetch", "crypto", `${source}\nreturn { onRequest };`)(fetchSimule, require("crypto").webcrypto);
}

const CORPS_VALIDE = {
  nom: "Awa Diop",
  email: "awa@exemple.com",
  sujet: "erreur",
  message: "Le taux EUR vers XOF me semble faux ce matin.",
  consentement: true,
  site: "",
  "cf-turnstile-response": "jeton-test",
};

function requete(corps, { origin = "https://xaalya.com", method = "POST" } = {}) {
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7" };
  if (origin) headers.origin = origin;
  return new Request("https://xaalya.com/api/contact", {
    method,
    headers,
    body: method === "POST" ? (typeof corps === "string" ? corps : JSON.stringify(corps)) : undefined,
  });
}

function kvSimule() {
  const store = new Map();
  return { store, put: async (cle, valeur, options) => { store.set(cle, { valeur: JSON.parse(valeur), options }); } };
}

function preparer({ turnstileOk = true, formsubmitOk = true } = {}) {
  const appels = [];
  const fetchSimule = async (url, init) => {
    appels.push({ url: String(url), init });
    if (String(url).includes("siteverify")) return new Response(JSON.stringify({ success: turnstileOk }));
    if (String(url).includes("formsubmit.co")) return new Response("{}", { status: formsubmitOk ? 200 : 500 });
    throw new Error("URL inattendue " + url);
  };
  return { appels, fn: chargerFonction(fetchSimule) };
}

const ENV = () => ({ TURNSTILE_SECRET_KEY: "secret", CONTACT_MESSAGES: kvSimule(), CONTACT_FORWARD_EMAIL: "contact@xaalya.com" });

async function lire(reponse) {
  return { status: reponse.status, corps: await reponse.json() };
}

describe("POST /api/contact", () => {
  test("message valide : vérifié par Turnstile, stocké et transmis", async () => {
    const { appels, fn } = preparer();
    const env = ENV();
    const r = await lire(await fn.onRequest({ request: requete(CORPS_VALIDE), env }));
    expect(r).toEqual({ status: 200, corps: { ok: true } });
    const verif = appels.find((a) => a.url.includes("siteverify"));
    expect(verif.init.body.get("secret")).toBe("secret");
    expect(verif.init.body.get("response")).toBe("jeton-test");
    expect(verif.init.body.get("remoteip")).toBe("203.0.113.7");
    const [stocke] = [...env.CONTACT_MESSAGES.store.values()];
    expect(stocke.valeur).toMatchObject({ nom: "Awa Diop", email: "awa@exemple.com", sujet: "erreur" });
    expect(stocke.valeur).not.toHaveProperty("cf-turnstile-response");
    expect(stocke.options.expirationTtl).toBe(180 * 24 * 3600);
    expect(appels.some((a) => a.url === "https://formsubmit.co/ajax/contact%40xaalya.com")).toBe(true);
  });

  test("sans consentement : refus, et Turnstile n'est même pas appelé", async () => {
    const { appels, fn } = preparer();
    const r = await lire(await fn.onRequest({ request: requete({ ...CORPS_VALIDE, consentement: false }), env: ENV() }));
    expect(r).toEqual({ status: 400, corps: { ok: false, erreur: "consentement" } });
    expect(appels).toEqual([]);
  });

  test("le consentement doit être le booléen true, pas une chaîne", async () => {
    const { fn } = preparer();
    const r = await lire(await fn.onRequest({ request: requete({ ...CORPS_VALIDE, consentement: "on" }), env: ENV() }));
    expect(r.corps.erreur).toBe("consentement");
  });

  test("jeton Turnstile refusé : rien n'est stocké ni transmis", async () => {
    const { appels, fn } = preparer({ turnstileOk: false });
    const env = ENV();
    const r = await lire(await fn.onRequest({ request: requete(CORPS_VALIDE), env }));
    expect(r).toEqual({ status: 400, corps: { ok: false, erreur: "verification" } });
    expect(env.CONTACT_MESSAGES.store.size).toBe(0);
    expect(appels.some((a) => a.url.includes("formsubmit"))).toBe(false);
  });

  test("jeton absent : refus avant tout appel réseau", async () => {
    const { appels, fn } = preparer();
    const r = await lire(await fn.onRequest({ request: requete({ ...CORPS_VALIDE, "cf-turnstile-response": "" }), env: ENV() }));
    expect(r.corps.erreur).toBe("verification");
    expect(appels).toEqual([]);
  });

  test("piège à robots rempli : réponse normale, mais rien n'est fait", async () => {
    const { appels, fn } = preparer();
    const env = ENV();
    const r = await lire(await fn.onRequest({ request: requete({ ...CORPS_VALIDE, site: "http://spam" }), env }));
    expect(r).toEqual({ status: 200, corps: { ok: true } });
    expect(appels).toEqual([]);
    expect(env.CONTACT_MESSAGES.store.size).toBe(0);
  });

  test.each([
    ["nom", { nom: "" }],
    ["email", { email: "pas-une-adresse" }],
    ["sujet", { sujet: "piratage" }],
    ["message", { message: "court" }],
    ["message", { message: "x".repeat(3001) }],
  ])("champ invalide (%s) : refus 400", async (erreur, modif) => {
    const { fn } = preparer();
    const r = await lire(await fn.onRequest({ request: requete({ ...CORPS_VALIDE, ...modif }), env: ENV() }));
    expect(r).toEqual({ status: 400, corps: { ok: false, erreur } });
  });

  test("origine étrangère ou absente : 403", async () => {
    const { fn } = preparer();
    expect((await fn.onRequest({ request: requete(CORPS_VALIDE, { origin: "https://evil.example" }), env: ENV() })).status).toBe(403);
    expect((await fn.onRequest({ request: requete(CORPS_VALIDE, { origin: null }), env: ENV() })).status).toBe(403);
  });

  test("aperçu de branche Cloudflare Pages accepté", async () => {
    const { fn } = preparer();
    const r = await fn.onRequest({ request: requete(CORPS_VALIDE, { origin: "https://corrections.xaalya-app.pages.dev" }), env: ENV() });
    expect(r.status).toBe(200);
  });

  test("corps trop gros : 413 ; JSON cassé : 400", async () => {
    const { fn } = preparer();
    expect((await fn.onRequest({ request: requete({ ...CORPS_VALIDE, bourrage: "x".repeat(9000) }), env: ENV() })).status).toBe(413);
    expect((await lire(await fn.onRequest({ request: requete("{pas du json"), env: ENV() }))).corps.erreur).toBe("format");
  });

  test("clé secrète absente : 503 plutôt qu'un formulaire non protégé", async () => {
    const { fn } = preparer();
    const r = await fn.onRequest({ request: requete(CORPS_VALIDE), env: { CONTACT_FORWARD_EMAIL: "contact@xaalya.com" } });
    expect(r.status).toBe(503);
  });

  test("aucune destination ne fonctionne : 502, le visiteur est prévenu", async () => {
    const { fn } = preparer({ formsubmitOk: false });
    const r = await lire(await fn.onRequest({ request: requete(CORPS_VALIDE), env: { TURNSTILE_SECRET_KEY: "s", CONTACT_FORWARD_EMAIL: "contact@xaalya.com" } }));
    expect(r).toEqual({ status: 502, corps: { ok: false, erreur: "envoi" } });
  });

  test("FormSubmit en panne mais copie KV : le message n'est pas perdu", async () => {
    const { fn } = preparer({ formsubmitOk: false });
    const env = ENV();
    const r = await fn.onRequest({ request: requete(CORPS_VALIDE), env });
    expect(r.status).toBe(200);
    expect(env.CONTACT_MESSAGES.store.size).toBe(1);
  });

  test("autre méthode que POST : 405", async () => {
    const { fn } = preparer();
    expect((await fn.onRequest({ request: requete(null, { method: "GET" }), env: ENV() })).status).toBe(405);
  });
});
