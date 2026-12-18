// Tests de lang-detect.js : ordre de priorité choix > navigateur > pays > défaut.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SOURCE = fs.readFileSync(path.join(__dirname, "lang-detect.js"), "utf8");

function storage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

function charger({ langues = ["en-US"], choix, pays, reseauEnPanne = false } = {}) {
  const local = storage(choix ? { "xaalya-lang": choix } : {});
  const session = storage();
  const appels = [];
  const window = {
    localStorage: local,
    sessionStorage: session,
    AbortController,
    fetch: (url) => {
      appels.push(url);
      if (reseauEnPanne) return Promise.reject(new Error("hors ligne"));
      if (pays === undefined) return Promise.resolve({ ok: false, text: () => Promise.resolve("") });
      return Promise.resolve({ ok: true, text: () => Promise.resolve(`fl=1\nip=1.2.3.4\nloc=${pays}\ntls=TLSv1.3\n`) });
    },
  };
  const context = { window, navigator: { languages: langues, language: langues[0] }, setTimeout, clearTimeout, Promise, String };
  vm.createContext(context);
  vm.runInContext(SOURCE, context);
  return { XaalyaLang: window.XaalyaLang, appels, session };
}

async function detecter(options) {
  const { XaalyaLang, appels, session } = charger(options);
  const affichees = [];
  XaalyaLang.detecter((l) => affichees.push(l));
  await new Promise((r) => setTimeout(r, 20));
  return { affichees, appels, session };
}

describe("lang-detect", () => {
  test("le choix enregistré l'emporte et ne consulte pas le pays", async () => {
    const r = await detecter({ choix: "bm", langues: ["en-US"], pays: "FR" });
    expect(r.affichees).toEqual(["bm"]);
    expect(r.appels).toEqual([]);
  });

  test("un navigateur réglé en wolof affiche le wolof sans consulter le pays", async () => {
    const r = await detecter({ langues: ["wo-SN", "fr-FR"], pays: "SN" });
    expect(r.affichees).toEqual(["wo"]);
    expect(r.appels).toEqual([]);
  });

  test("navigateur anglais au Sénégal : anglais d'abord, puis français (langue officielle)", async () => {
    const r = await detecter({ langues: ["en-US"], pays: "SN" });
    expect(r.affichees).toEqual(["en", "fr"]);
    expect(r.appels).toEqual(["/cdn-cgi/trace"]);
  });

  test("navigateur anglais en Tanzanie : swahili", async () => {
    const r = await detecter({ langues: ["en-GB"], pays: "TZ" });
    expect(r.affichees).toEqual(["en", "sw"]);
  });

  test("navigateur français au Nigeria : anglais (langue officielle)", async () => {
    const r = await detecter({ langues: ["fr-FR"], pays: "NG" });
    expect(r.affichees).toEqual(["fr", "en"]);
  });

  test("pays non listé : français ou anglais selon le navigateur", async () => {
    expect((await detecter({ langues: ["fr-CA", "en-CA"], pays: "CA" })).affichees).toEqual(["fr"]);
    expect((await detecter({ langues: ["ja-JP"], pays: "JP" })).affichees).toEqual(["en"]);
  });

  test("le français passe avant l'anglais seulement s'il vient en premier", async () => {
    expect((await detecter({ langues: ["en-US", "fr-FR"], pays: "JP" })).affichees).toEqual(["en"]);
  });

  test("réseau en panne ou adresse absente (hors Cloudflare) : on garde la langue immédiate", async () => {
    expect((await detecter({ langues: ["en-US"], reseauEnPanne: true })).affichees).toEqual(["en"]);
    expect((await detecter({ langues: ["fr-FR"] })).affichees).toEqual(["fr"]);
  });

  test("le pays est gardé pour la session", async () => {
    const r = await detecter({ langues: ["en-US"], pays: "ML" });
    expect(r.session.data["xaalya-country"]).toBe("ML");
    expect(r.affichees).toEqual(["en", "fr"]);
  });
});
