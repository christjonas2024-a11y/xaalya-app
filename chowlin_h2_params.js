(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.XaalyaChowLinH2 = api;
    root.CHOWLIN_H2_PARAMS = api.CHOWLIN_H2_PARAMS;
    root.normalizeNetAmount = api.normalizeNetAmount;
    root.estimateNeoTechNet = api.estimateNeoTechNet;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const CHOWLIN_H2_PARAMS = {
    version: "2026-11-29-h2",
    formula: "Y_hat(x) = beta * (x + alpha_src)",
    normalization: {
      corridor_reference_scale: {
        "EUR/SEN": 655.0,
        "EUR/NGN": 1560.0,
        "USD/NGN": 1425.0,
        "GBP/NGN": 1865.0,
        "GBP/KES": 169.5
      },
      scale_bounds_ratio: [0.5, 1.5],
      normalized_cells_count: 33,
      total_cells_count: 150
    },
    defaults_by_operator: {
      lemfi: { alpha_src: 5.0, mode: "affine_bonus_src", generalizable: true },
      nala: { alpha_src: 0.0, mode: "proportional", generalizable: true },
      taptapsend: { alpha_src: 0.0, mode: "proportional", generalizable: true },
      sendwave: { alpha_src: 0.0, mode: "proportional", generalizable: true },
      paysend: { alpha_src: 0.0, mode: "corridor_fixed_fee_if_observed", generalizable: false }
    },
    corridors: {
      "EUR/SEN": {
        ref_rate: 655.0,
        operators: {
          lemfi: { alpha_src: 5.0, alpha_dest: 3279.8, beta: 655.96, spread_vs_ref_pct: 0.1466, mape_pct: 0.0 },
          nala: { alpha_src: 0.0, alpha_dest: 0.0, beta: 653.15, spread_vs_ref_pct: -0.2824, mape_pct: 0.0 },
          taptapsend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 655.957002, spread_vs_ref_pct: 0.1461, mape_pct: 0.000153 },
          sendwave: { alpha_src: 0.0, alpha_dest: 0.0, beta: 655.960008, spread_vs_ref_pct: 0.1466, mape_pct: 0.001398 },
          paysend: { alpha_src: -1.0308, alpha_dest: -664.614272, beta: 644.755793, spread_vs_ref_pct: -1.564, mape_pct: 0.149159 }
        }
      },
      "EUR/NGN": {
        ref_rate: 1560.0,
        operators: {
          lemfi: { alpha_src: 5.0, alpha_dest: 7850.0, "beta": 1570.0, spread_vs_ref_pct: 0.641, mape_pct: 0.0 },
          nala: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1558.480331, spread_vs_ref_pct: -0.0974, mape_pct: 0.000179 },
          taptapsend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1570.0, spread_vs_ref_pct: 0.641, mape_pct: 0.0 },
          sendwave: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1539.387621, spread_vs_ref_pct: -1.3213, mape_pct: 0.042469 },
          paysend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1547.976456, spread_vs_ref_pct: -0.7707, mape_pct: 0.120748 }
        }
      },
      "USD/NGN": {
        ref_rate: 1425.0,
        operators: {
          lemfi: { alpha_src: 5.0, alpha_dest: 7105.0, beta: 1421.0, spread_vs_ref_pct: -0.2807, mape_pct: 0.0 },
          nala: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1427.426002, spread_vs_ref_pct: 0.1702, mape_pct: 0.000093 },
          taptapsend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1427.0, spread_vs_ref_pct: 0.1404, mape_pct: 0.0 },
          sendwave: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1436.055004, spread_vs_ref_pct: 0.7758, mape_pct: 0.072171 },
          paysend: { alpha_src: -1.99, alpha_dest: -2822.067064, beta: 1418.124153, spread_vs_ref_pct: -0.4825, mape_pct: 0.0 }
        }
      },
      "GBP/NGN": {
        ref_rate: 1865.0,
        operators: {
          lemfi: { alpha_src: 5.0, alpha_dest: 9325.0, beta: 1865.0, spread_vs_ref_pct: 0.0, mape_pct: 0.0 },
          nala: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1878.015408, spread_vs_ref_pct: 0.6979, mape_pct: 0.000092 },
          taptapsend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1875.0, spread_vs_ref_pct: 0.5362, mape_pct: 0.0 },
          sendwave: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1844.782721, spread_vs_ref_pct: -1.084, mape_pct: 0.000055 },
          paysend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 1852.804643, spread_vs_ref_pct: -0.6539, mape_pct: 0.066392 }
        }
      },
      "GBP/KES": {
        ref_rate: 169.5,
        operators: {
          lemfi: { alpha_src: 5.0, alpha_dest: 845.0, beta: 169.0, spread_vs_ref_pct: -0.295, "mape_pct": 0.0 },
          nala: { alpha_src: 0.0, alpha_dest: 0.0, beta: 169.956528, spread_vs_ref_pct: 0.2693, mape_pct: 0.000881 },
          taptapsend: { alpha_src: 0.0, alpha_dest: 0.0, beta: 170.0, spread_vs_ref_pct: 0.295, mape_pct: 0.0 },
          sendwave: { alpha_src: 0.0, alpha_dest: 0.0, beta: 169.310079, spread_vs_ref_pct: -0.112, mape_pct: 0.000041 },
          paysend: { alpha_src: -0.7911, alpha_dest: -134.082093, beta: 169.488172, spread_vs_ref_pct: -0.007, mape_pct: 0.076098 }
        }
      }
    }
  };

  function normalizeNetAmount(rawValue, amount, refRate) {
    if (rawValue === null || rawValue === undefined || rawValue === "") return null;
    let val;
    if (typeof rawValue === "number") {
      val = rawValue;
    } else {
      let s = String(rawValue).replace(/[\u202f\u00a0\s]/g, "");
      if (s.includes(",") && s.includes(".")) {
        s = s.replace(/,/g, "");
      } else if (s.includes(",")) {
        const parts = s.split(",");
        s = parts[parts.length - 1].length === 2 ? s.replace(",", ".") : s.replace(/,/g, "");
      }
      val = Number(s);
    }
    if (!Number.isFinite(val) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(refRate) || refRate <= 0) {
      return val;
    }
    let implied = val / amount;
    let factor = 1;
    while (implied < 0.5 * refRate) {
      implied *= 10;
      factor *= 10;
    }
    while (implied > 1.5 * refRate) {
      implied /= 10;
      factor /= 10;
    }
    return val * factor;
  }

  function estimateNeoTechNet(corridor, operator, amount, liveRefRate = null, params = CHOWLIN_H2_PARAMS) {
    const opKey = String(operator || "").toLowerCase();
    const corrCfg = params.corridors && params.corridors[corridor];
    const opCfg = corrCfg && corrCfg.operators && corrCfg.operators[opKey];
    const defaultOp = (params.defaults_by_operator && params.defaults_by_operator[opKey]) || { alpha_src: 0 };
    const alphaSrc = opCfg ? opCfg.alpha_src : defaultOp.alpha_src;
    const baseRef = corrCfg ? corrCfg.ref_rate : null;
    const beta = opCfg
      ? (liveRefRate && baseRef ? opCfg.beta * (liveRefRate / baseRef) : opCfg.beta)
      : (liveRefRate || baseRef || 1);
    const effectiveSourceAmount = Math.max(0, Number(amount) + Number(alphaSrc || 0));
    const safeBeta = Number.isFinite(Number(beta)) && Number(beta) > 0 ? Number(beta) : 0;
    return safeBeta * effectiveSourceAmount;
  }

  return {
    CHOWLIN_H2_PARAMS,
    normalizeNetAmount,
    estimateNeoTechNet
  };
});
