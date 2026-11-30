(function (global) {
  const DEFAULT_ITEMS = [
    {
      id: "pack-diaspora-eu-af",
      title: "Pack Transfert & Sim Diaspora",
      category: "services",
      corridor: "EUR/XOF",
      price: 0,
      currency: "EUR",
      badge: "Partenaire",
      description: "Accès rapide aux comparatifs de couloirs et bons plans opérateurs."
    },
    {
      id: "alerte-taux-pro",
      title: "Alerte Taux Cible",
      category: "outils",
      corridor: "USD/NGN",
      price: 4.99,
      currency: "USD",
      badge: "Outil",
      description: "Simulation de seuil de change et estimation nette par opérateur."
    }
  ];

  const state = {
    items: DEFAULT_ITEMS.slice(),
    category: "all",
    query: "",
    selectedIds: []
  };

  function getFilteredItems() {
    const q = String(state.query || "").trim().toLowerCase();
    return state.items.filter((item) => {
      const matchCat = state.category === "all" || item.category === state.category;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        String(item.corridor || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }

  function setFilter({ category, query } = {}) {
    if (typeof category === "string") state.category = category;
    if (typeof query === "string") state.query = query;
    return getFilteredItems();
  }

  function toggleItem(itemId) {
    const idx = state.selectedIds.indexOf(itemId);
    if (idx === -1) {
      state.selectedIds.push(itemId);
    } else {
      state.selectedIds.splice(idx, 1);
    }
    return getSelectionSummary();
  }

  function getSelectionSummary() {
    const selected = state.items.filter((i) => state.selectedIds.includes(i.id));
    const total = selected.reduce((sum, item) => sum + Number(item.price || 0), 0);
    return {
      count: selected.length,
      total: Number(total.toFixed(2)),
      items: selected
    };
  }

  const XaalyaStore = {
    getItems: () => state.items.slice(),
    getFilteredItems,
    setFilter,
    toggleItem,
    getSelectionSummary
  };

  global.XaalyaStore = XaalyaStore;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = XaalyaStore;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
