const fs = require("fs");
const path = require("path");
const vm = require("vm");

// xaalyaRates.js est un script de navigateur : on le charge avec un DOM minimal.
function loadModel() {
  const noop = () => {};
  const document = {
    readyState: "complete",
    addEventListener: noop,
    getElementById: () => null,
    documentElement: { lang: "fr" },
  };
  const window = { addEventListener: noop };
  const context = {
    window,
    document,
    localStorage: { getItem: () => null },
    fetch: () => Promise.reject(new Error("pas de réseau dans les tests")),
    console,
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "xaalyaRates.js"), "utf8"), context);
  return window.XaalyaModel;
}

const ratesData = {
  base: "EUR",
  rates: { EUR: 1, USD: 1.1, NGN: 1650, XOF: 655.957, GBP: 0.85 },
};

describe("Modèle de taux de xaalyaRates.js", () => {
  let model;
  beforeAll(() => {
    model = loadModel();
  });

  test("lit un taux direct depuis la devise de base", () => {
    expect(model.computeRate("EUR", "NGN", ratesData)).toBe(1650);
  });

  test("inverse un taux vers la devise de base", () => {
    expect(model.computeRate("USD", "EUR", ratesData)).toBeCloseTo(1 / 1.1, 10);
  });

  test("calcule un taux croisé via la devise de base", () => {
    expect(model.computeRate("USD", "NGN", ratesData)).toBeCloseTo(1650 / 1.1, 8);
  });

  test("renvoie 1 pour une même devise", () => {
    expect(model.computeRate("XOF", "XOF", null)).toBe(1);
  });

  test("garde la parité fixe EUR/XOF même sans données", () => {
    expect(model.computeRate("EUR", "XOF", null)).toBe(655.957);
  });

  test("ne renvoie plus 1 quand un taux manque", () => {
    expect(model.computeRate("EUR", "ZZZ", ratesData)).toBeNull();
    expect(model.computeRate("USD", "NGN", null)).toBeNull();
  });

  test("computeEstimates renvoie null si le taux est introuvable", () => {
    expect(model.computeEstimates({ source: "EUR", target: "ZZZ", amount: 300, ratesData })).toBeNull();
  });

  test("computeEstimates trie les opérateurs par montant net décroissant", () => {
    const result = model.computeEstimates({ source: "EUR", target: "NGN", amount: 300, ratesData });
    expect(result.refRate).toBe(1650);
    expect(result.estimates).toHaveLength(model.profiles.length);
    const nets = result.estimates.map((e) => e.netCentral);
    expect([...nets].sort((a, b) => b - a)).toEqual(nets);
    expect(result.best).toBe(result.estimates[0]);
    result.estimates.forEach((e) => {
      expect(e.netCentral).toBeLessThan(300 * 1650);
      expect(e.netMin).toBeLessThanOrEqual(e.netCentral);
      expect(e.netMax).toBeGreaterThanOrEqual(e.netCentral);
    });
  });
});
