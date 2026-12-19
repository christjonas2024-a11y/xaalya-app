/* select-popup.js : liste ouverte des menus déroulants aux couleurs du site.
 *
 * Chrome, Edge et Opera récents colorent eux-mêmes la liste ouverte (appearance: base-select,
 * voir src/input.css). Firefox et Safari, eux, l'affichent avec la couleur de surlignage du
 * système, que la page ne peut pas changer. Dans ces navigateurs, et seulement avec une souris
 * ou un pavé tactile, ce script ouvre à la place une liste dessinée par la page.
 *
 * La liste fermée reste le vrai <select> : valeur, formulaire, validation, traductions et
 * scripts qui changent la valeur continuent de fonctionner. Un choix dans la liste met à jour
 * le <select> et déclenche ses événements « input » et « change », comme un choix natif.
 * Sur écran tactile, le sélecteur natif du téléphone est gardé.
 */
(function () {
  "use strict";

  var natifColore = window.CSS && CSS.supports && CSS.supports("appearance", "base-select");
  var pointeurFin = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (natifColore || !pointeurFin) return;

  var liste = null; // la liste ouverte (élément role="listbox")
  var select = null; // le <select> correspondant
  var actif = -1; // index de l'option en surbrillance
  var recherche = "";
  var minuterieRecherche = 0;
  var compteur = 0;

  function eligible(el) {
    return el && el.tagName === "SELECT" && !el.multiple && !el.disabled && el.size <= 1;
  }

  function options() {
    return Array.prototype.slice.call(liste.querySelectorAll('[role="option"]'));
  }

  function marquerActif(index, defiler) {
    var items = options();
    if (!items.length) return;
    actif = Math.max(0, Math.min(items.length - 1, index));
    items.forEach(function (item, i) { item.classList.toggle("is-active", i === actif); });
    liste.setAttribute("aria-activedescendant", items[actif].id);
    if (defiler) items[actif].scrollIntoView({ block: "nearest" });
  }

  // Option suivante ou précédente qui n'est pas désactivée.
  function voisin(depart, pas) {
    var items = options();
    for (var i = depart + pas; i >= 0 && i < items.length; i += pas) {
      if (items[i].getAttribute("aria-disabled") !== "true") return i;
    }
    return depart;
  }

  function placer() {
    var r = select.getBoundingClientRect();
    var marge = 6;
    var dessous = window.innerHeight - r.bottom - marge;
    var dessus = r.top - marge;
    liste.style.minWidth = Math.round(r.width) + "px";
    liste.style.left = Math.round(Math.min(r.left, window.innerWidth - liste.offsetWidth - 8)) + "px";
    var hauteur = Math.min(liste.scrollHeight, 352);
    if (dessous < Math.min(hauteur, 200) && dessus > dessous) {
      liste.style.maxHeight = Math.min(352, dessus) + "px";
      liste.style.top = Math.round(r.top - Math.min(hauteur, dessus) - 4) + "px";
    } else {
      liste.style.maxHeight = Math.min(352, Math.max(dessous, 120)) + "px";
      liste.style.top = Math.round(r.bottom + 4) + "px";
    }
  }

  function fermer(rendreFocus) {
    if (!liste) return;
    var cible = select;
    liste.remove();
    liste = null;
    select = null;
    actif = -1;
    cible.setAttribute("aria-expanded", "false");
    if (rendreFocus) cible.focus();
  }

  function choisir(index) {
    var cible = select;
    var item = options()[index];
    if (!item || item.getAttribute("aria-disabled") === "true") return;
    var indexNatif = Number(item.getAttribute("data-index"));
    fermer(true);
    if (cible.selectedIndex !== indexNatif) {
      cible.selectedIndex = indexNatif;
      cible.dispatchEvent(new Event("input", { bubbles: true }));
      cible.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function ouvrir(el) {
    if (liste) fermer(false);
    select = el;
    compteur += 1;
    liste = document.createElement("div");
    liste.className = "xaalya-picker";
    liste.id = "xaalya-picker-" + compteur;
    liste.setAttribute("role", "listbox");
    liste.setAttribute("tabindex", "-1");
    var etiquette = el.labels && el.labels[0] ? el.labels[0].textContent.trim() : el.getAttribute("aria-label");
    if (etiquette) liste.setAttribute("aria-label", etiquette);
    liste.dir = getComputedStyle(el).direction;

    Array.prototype.forEach.call(el.options, function (opt, i) {
      if (opt.hidden) return;
      var item = document.createElement("div");
      item.className = "xaalya-picker-option";
      item.id = liste.id + "-" + i;
      item.setAttribute("role", "option");
      item.setAttribute("data-index", String(i));
      item.setAttribute("aria-selected", i === el.selectedIndex ? "true" : "false");
      if (opt.disabled) item.setAttribute("aria-disabled", "true");
      item.textContent = opt.textContent;
      liste.appendChild(item);
    });

    liste.addEventListener("mousedown", function (e) { e.preventDefault(); });
    liste.addEventListener("click", function (e) {
      var item = e.target.closest('[role="option"]');
      if (item) choisir(options().indexOf(item));
    });
    liste.addEventListener("mousemove", function (e) {
      var item = e.target.closest('[role="option"]');
      if (item && item.getAttribute("aria-disabled") !== "true") marquerActif(options().indexOf(item), false);
    });
    liste.addEventListener("keydown", clavierListe);
    liste.addEventListener("focusout", function (e) {
      if (liste && !liste.contains(e.relatedTarget)) fermer(false);
    });

    document.body.appendChild(liste);
    el.setAttribute("aria-expanded", "true");
    placer();
    var choisi = options().findIndex(function (item) { return item.getAttribute("aria-selected") === "true"; });
    marquerActif(choisi >= 0 ? choisi : voisin(-1, 1), true);
    liste.focus({ preventScroll: true });
  }

  function clavierListe(e) {
    var items = options();
    switch (e.key) {
      case "ArrowDown": marquerActif(voisin(actif, 1), true); break;
      case "ArrowUp": marquerActif(voisin(actif, -1), true); break;
      case "Home": marquerActif(voisin(-1, 1), true); break;
      case "End": marquerActif(voisin(items.length, -1), true); break;
      case "PageDown": marquerActif(Math.min(items.length - 1, actif + 8), true); break;
      case "PageUp": marquerActif(Math.max(0, actif - 8), true); break;
      case "Enter":
      case " ":
        if (e.key === " " && recherche) { taper(e.key); break; }
        choisir(actif);
        break;
      case "Escape": fermer(true); break;
      case "Tab": fermer(true); return; // laisse la tabulation se faire normalement
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { taper(e.key); break; }
        return;
    }
    e.preventDefault();
  }

  // Recherche par les premières lettres, comme une liste native.
  function taper(caractere) {
    clearTimeout(minuterieRecherche);
    recherche += caractere.toLowerCase();
    minuterieRecherche = setTimeout(function () { recherche = ""; }, 700);
    var items = options();
    var debut = recherche.length === 1 ? actif + 1 : actif;
    for (var n = 0; n < items.length; n += 1) {
      var i = (debut + n) % items.length;
      var texte = items[i].textContent.replace(/^[^\p{L}\p{N}]+/u, "").toLowerCase();
      if (items[i].getAttribute("aria-disabled") !== "true" && texte.indexOf(recherche) === 0) {
        marquerActif(i, true);
        return;
      }
    }
  }

  document.addEventListener("mousedown", function (e) {
    if (liste && liste.contains(e.target)) return;
    var el = e.target.closest ? e.target.closest("select") : null;
    if (e.button !== 0 || !eligible(el)) {
      if (liste) fermer(false);
      return;
    }
    e.preventDefault(); // empêche la liste native de s'ouvrir
    if (liste && select === el) { fermer(true); return; }
    el.focus({ preventScroll: true });
    ouvrir(el);
  }, true);

  document.addEventListener("keydown", function (e) {
    var el = e.target;
    if (!eligible(el) || liste) return;
    var ouvre = e.key === " " || e.key === "F4" || (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp"));
    if (!ouvre) return;
    e.preventDefault();
    ouvrir(el);
  }, true);

  // Défilement de la page ou changement de taille : la liste ne suivrait plus son <select>.
  window.addEventListener("scroll", function (e) {
    if (liste && !liste.contains(e.target)) fermer(false);
  }, true);
  window.addEventListener("resize", function () { if (liste) fermer(false); });
})();
