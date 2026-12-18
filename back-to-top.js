/* back-to-top.js : bouton « Revenir en haut », commun à toutes les pages. */
(function () {
  "use strict";

  var SEUIL = 400; // px défilés avant d'afficher le bouton

  function libelle() {
    var lang = (document.documentElement.getAttribute("lang") || "fr").toLowerCase();
    return lang.indexOf("fr") === 0 ? "Revenir en haut de la page" : "Back to top";
  }

  function init() {
    if (document.getElementById("back-to-top")) return;

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.id = "back-to-top";
    bouton.className =
      "fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-50 w-12 h-12 rounded-full " +
      "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-black/30 " +
      "flex items-center justify-center transition-opacity duration-200 " +
      "focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 " +
      "opacity-0 pointer-events-none";
    bouton.setAttribute("aria-hidden", "true");
    bouton.tabIndex = -1;
    bouton.innerHTML =
      '<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';

    var visible = false;
    function majVisibilite() {
      var doitAfficher = window.scrollY > SEUIL;
      if (doitAfficher === visible) return;
      visible = doitAfficher;
      bouton.classList.toggle("opacity-0", !visible);
      bouton.classList.toggle("pointer-events-none", !visible);
      bouton.setAttribute("aria-hidden", visible ? "false" : "true");
      bouton.tabIndex = visible ? 0 : -1;
      if (visible) {
        var texte = libelle();
        bouton.setAttribute("aria-label", texte);
        bouton.title = texte;
      }
    }

    bouton.addEventListener("click", function () {
      var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduit ? "instant" : "smooth" });
      // Ramène aussi le focus clavier en haut de page.
      var cible = document.querySelector("header a, header button, main");
      if (cible && typeof cible.focus === "function") cible.focus({ preventScroll: true });
    });

    document.body.appendChild(bouton);
    window.addEventListener("scroll", majVisibilite, { passive: true });
    majVisibilite();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
