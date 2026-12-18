// i18n.js : langue des pages secondaires (notre-modele, partenaires, corridor, corridor-france-senegal).
//
// Ces pages appellent detecterLangueParDefaut() au chargement et setLanguage() depuis le
// sélecteur de langue. Les dictionnaires de traduction ont été retirés du dépôt public le
// 01/11/2026 : s'ils sont de nouveau fournis (constante globale TRANSLATIONS_MODEL, chargée
// avant ce fichier), ils sont appliqués ; sinon la page garde son texte et sa langue d'origine.
(function () {
  const SUPPORTED_LANGS = ["fr", "en", "zu", "ln", "sn", "de", "ar", "pt", "es", "zh", "it", "sw", "am", "yo", "ha", "wo", "bm"];
  const STORAGE_KEY = "xaalya-lang";

  function getDictionary(lang) {
    // eslint-disable-next-line no-undef
    const model = typeof TRANSLATIONS_MODEL !== "undefined" ? TRANSLATIONS_MODEL : null;
    return model && model[lang] ? model[lang] : null;
  }

  function readSavedLang() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      return null;
    }
  }

  function setLanguage(lang, save) {
    if (!SUPPORTED_LANGS.includes(lang)) return;

    const select = document.getElementById("language-select");
    if (select && select.value !== lang) select.value = lang;
    if (save) {
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch (_) {}
    }

    const trad = getDictionary(lang);
    // Sans dictionnaire, on ne change pas lang/dir : le texte affiché n'a pas changé de langue.
    if (!trad) return;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const value = trad[el.getAttribute("data-i18n")];
      if (!value) return;
      if (value.includes("<")) {
        el.innerHTML = value; // dictionnaire interne, jamais une saisie utilisateur
      } else {
        el.textContent = value;
      }
    });
    document.documentElement.setAttribute("lang", lang);
    document.body.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  }

  function detecterLangueParDefaut() {
    const navLangs = navigator.languages || [navigator.language || "en"];
    const browserLang = navLangs.some((l) => String(l || "").toLowerCase().startsWith("fr")) ? "fr" : "en";
    const saved = readSavedLang();
    setLanguage(SUPPORTED_LANGS.includes(saved) ? saved : browserLang, false);
  }

  window.setLanguage = setLanguage;
  window.detecterLangueParDefaut = detecterLangueParDefaut;
})();
