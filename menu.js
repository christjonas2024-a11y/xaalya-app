/* menu.js : ouverture et fermeture du menu principal sur petit écran. */
(function () {
  "use strict";

  function init() {
    var bouton = document.getElementById("menu-toggle");
    var menu = document.getElementById("main-menu");
    if (!bouton || !menu) return;

    function fermer(rendreFocus) {
      menu.classList.add("hidden");
      bouton.setAttribute("aria-expanded", "false");
      if (rendreFocus) bouton.focus();
    }

    bouton.addEventListener("click", function () {
      var ouvert = bouton.getAttribute("aria-expanded") === "true";
      menu.classList.toggle("hidden", ouvert);
      bouton.setAttribute("aria-expanded", ouvert ? "false" : "true");
    });

    // Échap referme le menu et rend la main au bouton.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bouton.getAttribute("aria-expanded") === "true") fermer(true);
    });

    // Un lien choisi referme le menu (utile pour les ancres de la même page).
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) fermer(false);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
