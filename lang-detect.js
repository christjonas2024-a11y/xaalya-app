/* lang-detect.js : choix de la langue d'affichage au premier chargement.
 *
 * Ordre de priorité :
 *   1. la langue déjà choisie par le visiteur (menu des langues, gardée dans localStorage) ;
 *   2. la langue de son navigateur, si c'est une langue du site autre que le français ou
 *      l'anglais (ex. un navigateur réglé en wolof ou en bambara) ;
 *   3. la langue officielle du pays où il se trouve (tableau LANGUE_PAR_PAYS) ;
 *   4. sinon le français si le navigateur est en français, l'anglais dans tous les autres cas.
 *
 * Le pays est lu sur /cdn-cgi/trace, une adresse que Cloudflare sert sur le domaine du site
 * lui-même : pas de service tiers, pas de cookie, rien d'enregistré côté serveur. Hors
 * Cloudflare (en local par exemple), cette adresse n'existe pas et l'étape 3 est sautée.
 */
(function () {
  "use strict";

  var LANGUES = ["fr", "en", "zu", "ln", "sn", "de", "ar", "pt", "es", "zh", "it", "sw", "am", "yo", "ha", "wo", "bm"];
  var CLE_CHOIX = "xaalya-lang";
  var CLE_PAYS = "xaalya-country";

  // Langue officielle par pays (décision du 18/12/2026 : langue officielle plutôt que langue
  // nationale ; le wolof, le bambara, le lingala, le yoruba et le haoussa viennent du réglage
  // du navigateur ou du menu). Les pays absents suivent l'étape 4.
  var GROUPES = {
    fr: "FR BE LU MC SN ML CI BF NE GN TG BJ CM GA CG CD TD CF MG DJ KM BI HT",
    en: "GB IE US AU NZ NG GH KE ZA ZW UG ZM MW BW NA SL LR GM SS RW SZ LS MU SG IN",
    ar: "MA DZ TN LY EG MR SD SA AE QA KW BH OM YE JO LB SY IQ",
    pt: "PT BR AO MZ CV GW ST",
    es: "ES MX AR CO PE CL VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ",
    de: "DE AT LI",
    it: "IT SM VA",
    zh: "CN TW HK MO",
    sw: "TZ",
    am: "ET"
  };
  var LANGUE_PAR_PAYS = {};
  Object.keys(GROUPES).forEach(function (langue) {
    GROUPES[langue].split(" ").forEach(function (pays) { LANGUE_PAR_PAYS[pays] = langue; });
  });

  function lire(stockage, cle) {
    try { return window[stockage].getItem(cle); } catch (_) { return null; }
  }
  function ecrire(stockage, cle, valeur) {
    try { window[stockage].setItem(cle, valeur); } catch (_) {}
  }

  function languesNavigateur() {
    var liste = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    return liste.map(function (l) { return String(l || "").toLowerCase().slice(0, 2); });
  }

  // Étapes 1, 2 et 4 : réponse immédiate, sans réseau.
  function langueImmediate() {
    var choix = lire("localStorage", CLE_CHOIX);
    if (LANGUES.indexOf(choix) !== -1) return { langue: choix, definitive: true };

    var nav = languesNavigateur();
    var premiere = nav[0];
    if (LANGUES.indexOf(premiere) !== -1 && premiere !== "fr" && premiere !== "en") {
      return { langue: premiere, definitive: true };
    }
    var iFr = nav.indexOf("fr");
    var iEn = nav.indexOf("en");
    return { langue: iFr !== -1 && (iEn === -1 || iFr < iEn) ? "fr" : "en", definitive: false };
  }

  // Étape 3 : pays du visiteur, mis en cache pour la session.
  function paysDuVisiteur() {
    var enCache = lire("sessionStorage", CLE_PAYS);
    if (enCache !== null) return Promise.resolve(enCache || null);
    if (!window.fetch) return Promise.resolve(null);
    var controle = window.AbortController ? new window.AbortController() : null;
    var minuteur = setTimeout(function () { if (controle) controle.abort(); }, 1500);
    return window.fetch("/cdn-cgi/trace", { cache: "no-store", signal: controle ? controle.signal : undefined })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (texte) {
        var m = /^loc=([A-Z]{2})$/m.exec(texte || "");
        var pays = m ? m[1] : "";
        ecrire("sessionStorage", CLE_PAYS, pays);
        return pays || null;
      })
      .catch(function () { return null; })
      .then(function (pays) { clearTimeout(minuteur); return pays; });
  }

  /**
   * Applique la langue tout de suite, puis l'ajuste au pays si rien de plus fort ne l'a fixée.
   * @param {(langue: string) => void} appliquer  fonction de la page qui affiche une langue
   */
  function detecter(appliquer) {
    var immediate = langueImmediate();
    appliquer(immediate.langue);
    if (immediate.definitive) return;
    paysDuVisiteur().then(function (pays) {
      var langue = pays && LANGUE_PAR_PAYS[pays];
      // Le visiteur a pu choisir une langue pendant l'attente : son choix l'emporte.
      if (langue && langue !== immediate.langue && !lire("localStorage", CLE_CHOIX)) appliquer(langue);
    });
  }

  window.XaalyaLang = { detecter: detecter, langues: LANGUES, langueParPays: LANGUE_PAR_PAYS };
})();
