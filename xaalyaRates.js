/* xaalyaRates.js — Modèle net journalier (00:00 GMT), taux croisés rates.json & 5 colonnes */
(function () {
  const FIXED_CFA_PER_EUR = 655.957;

  const OPERATOR_PROFILES = [
    { id: "nala", name: "Nala", category: "digital", costOffset: -0.0025, neutralBenchmark: false, url: "https://www.nala.com/" },
    { id: "sendwave", name: "Sendwave", category: "digital", costOffset: -0.0018, neutralBenchmark: false, url: "https://www.sendwave.com/fr" },
    { id: "taptap", name: "Taptap Send", category: "digital", costOffset: -0.0012, neutralBenchmark: false, url: "https://www.taptapsend.com/" },
    { id: "lemfi", name: "Lemfi", category: "digital", costOffset: 0.0000, neutralBenchmark: false, url: "https://lemfi.com/" },
    { id: "paysend", name: "Paysend", category: "digital", costOffset: 0.0012, neutralBenchmark: false, url: "https://paysend.com/" },
    { id: "wise", name: "Wise", category: "digital", costOffset: 0.0020, neutralBenchmark: false, url: "https://wise.com/us/send-money/" },
    { id: "remitly", name: "Remitly", category: "digital", costOffset: 0.0028, neutralBenchmark: false, url: "https://www.remitly.com/us/en/money-transfer" },
    { id: "worldremit", name: "WorldRemit", category: "digital", costOffset: 0.0035, neutralBenchmark: false, url: "https://www.worldremit.com/en-us" },
    { id: "wu", name: "Western Union", category: "traditional", costOffset: -0.0030, neutralBenchmark: false, url: "https://www.westernunion.com/fr/fr/web/send-money.html" },
    { id: "mg", name: "MoneyGram", category: "traditional", costOffset: 0.0000, neutralBenchmark: false, url: "https://www.moneygram.com/us/en" },
    { id: "ria", name: "Ria Money Transfer", category: "traditional", costOffset: 0.0025, neutralBenchmark: false, url: "https://www.riamoneytransfer.com/en-us/" }
  ];

  const OPERATOR_DELIVERY_PROFILES = {"nala":[{"mode":"Mobile Money","delai":"Instantané"},{"mode":"Banque","delai":"Instantané"},{"mode":"Espèces","delai":"Différé"}],"sendwave":[{"mode":"Mobile Money","delai":"Rapide/Différé"},{"mode":"Banque","delai":"Différé"},{"mode":"Espèces","delai":"Rapide/Différé"}],"taptap":[{"mode":"Mobile Money","delai":"Instantané"},{"mode":"Banque","delai":"Différé"},{"mode":"Espèces","delai":"Différé"}],"lemfi":[{"mode":"Mobile Money","delai":"Instantané/rapide"},{"mode":"Banque","delai":"Instantané/rapide"}],"paysend":[{"mode":"Banque","delai":"Différé"},{"mode":"Mobile Money","delai":"Rapide/Différé"}],"wise":[{"mode":"Banque","delai":"Rapide/Différé"}],"remitly":[{"mode":"Banque","delai":"Rapide/Différé"},{"mode":"Mobile Money","delai":"Instantané"},{"mode":"Espèces","delai":"Instantané"}],"worldremit":[{"mode":"Banque","delai":"Rapide/Différé"},{"mode":"Mobile Money","delai":"Instantané"},{"mode":"Espèces","delai":"Rapide"}],"wu":[{"mode":"Banque","delai":"Rapide/Différé"},{"mode":"Mobile Money","delai":"Rapide"},{"mode":"Espèces","delai":"Rapide"}],"mg":[{"mode":"Banque","delai":"Différé"},{"mode":"Mobile Money","delai":"Instantané"},{"mode":"Espèces","delai":"Rapide"}],"ria":[{"mode":"Banque","delai":"Rapide/Différé"},{"mode":"Mobile Money","delai":"Rapide"},{"mode":"Espèces","delai":"Rapide"}]};

    const CORRIDOR_PRIORS = {
    "EUR->XOF": {
      baseCostByCat: { mobile: 0.004, digital: 0.0055, traditional: 0.032, bank_benchmark: 0.055 },
      spreadHalfWidth: { mobile: 0.002, digital: 0.003, traditional: 0.008, bank_benchmark: 0.012 }
    },
    "EUR->XAF": {
      baseCostByCat: { mobile: 0.0045, digital: 0.006, traditional: 0.033, bank_benchmark: 0.056 },
      spreadHalfWidth: { mobile: 0.002, digital: 0.003, traditional: 0.008, bank_benchmark: 0.012 }
    },
    "GBP->XOF": {
      baseCostByCat: { mobile: 0.007, digital: 0.009, traditional: 0.036, bank_benchmark: 0.058 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.004, traditional: 0.009, bank_benchmark: 0.013 }
    },
    "GBP->XAF": {
      baseCostByCat: { mobile: 0.0075, digital: 0.0095, traditional: 0.037, bank_benchmark: 0.059 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.004, traditional: 0.009, bank_benchmark: 0.013 }
    },
    "USD->XOF": {
      baseCostByCat: { mobile: 0.008, digital: 0.010, traditional: 0.038, bank_benchmark: 0.060 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.004, traditional: 0.009, bank_benchmark: 0.013 }
    },
    "USD->XAF": {
      baseCostByCat: { mobile: 0.0085, digital: 0.0105, traditional: 0.039, bank_benchmark: 0.061 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.004, traditional: 0.009, bank_benchmark: 0.013 }
    },
    "CAD->XOF": {
      baseCostByCat: { mobile: 0.009, digital: 0.011, traditional: 0.040, bank_benchmark: 0.062 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.0045, traditional: 0.010, bank_benchmark: 0.014 }
    },
    "EUR->NGN": {
      baseCostByCat: { mobile: 0.009, digital: 0.011, traditional: 0.042, bank_benchmark: 0.068 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.005, traditional: 0.012, bank_benchmark: 0.016 }
    },
    "GBP->NGN": {
      baseCostByCat: { mobile: 0.0085, digital: 0.0105, traditional: 0.041, bank_benchmark: 0.067 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.005, traditional: 0.012, bank_benchmark: 0.016 }
    },
    "USD->NGN": {
      baseCostByCat: { mobile: 0.010, digital: 0.012, traditional: 0.044, bank_benchmark: 0.070 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.006, traditional: 0.013, bank_benchmark: 0.017 }
    },
    "EUR->KES": {
      baseCostByCat: { mobile: 0.008, digital: 0.010, traditional: 0.039, bank_benchmark: 0.063 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.0045, traditional: 0.010, bank_benchmark: 0.014 }
    },
    "GBP->KES": {
      baseCostByCat: { mobile: 0.008, digital: 0.010, traditional: 0.039, bank_benchmark: 0.063 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.0045, traditional: 0.010, bank_benchmark: 0.014 }
    },
    "USD->KES": {
      baseCostByCat: { mobile: 0.0085, digital: 0.0105, traditional: 0.040, bank_benchmark: 0.064 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.005, traditional: 0.011, bank_benchmark: 0.015 }
    },
    "USD->GHS": {
      baseCostByCat: { mobile: 0.010, digital: 0.0125, traditional: 0.043, bank_benchmark: 0.068 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.0055, traditional: 0.012, bank_benchmark: 0.016 }
    },
    "GBP->GHS": {
      baseCostByCat: { mobile: 0.0095, digital: 0.012, traditional: 0.042, bank_benchmark: 0.067 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.0055, traditional: 0.012, bank_benchmark: 0.016 }
    },
    "EUR->GHS": {
      baseCostByCat: { mobile: 0.010, digital: 0.0125, traditional: 0.043, bank_benchmark: 0.068 },
      spreadHalfWidth: { mobile: 0.004, digital: 0.0055, traditional: 0.012, bank_benchmark: 0.016 }
    },
    "EUR->MAD": {
      baseCostByCat: { mobile: 0.007, digital: 0.009, traditional: 0.036, bank_benchmark: 0.058 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.004, traditional: 0.009, bank_benchmark: 0.013 }
    },
    "EUR->TND": {
      baseCostByCat: { mobile: 0.008, digital: 0.010, traditional: 0.038, bank_benchmark: 0.060 },
      spreadHalfWidth: { mobile: 0.003, digital: 0.0045, traditional: 0.010, bank_benchmark: 0.014 }
    }
  };

  function getDailyMidnightGmtStamp(dateObj = new Date()) {
    const y = dateObj.getUTCFullYear();
    const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getUTCDate()).padStart(2, "0");
    return `${d}/${m}/${y} 00:00 GMT`;
  }

  function extractCurrencyCode(rawVal) {
    if (!rawVal) return "";
    const match = String(rawVal).toUpperCase().match(/\b[A-Z]{3}\b/);
    return match ? match[0] : String(rawVal).trim().toUpperCase();
  }

  function computeCompositeRate(source, target, ratesData) {
    if (!source || !target || source === target) return 1;
    if (source === "EUR" && (target === "XOF" || target === "XAF")) {
      return FIXED_CFA_PER_EUR;
    }

    const ratesObj = ratesData && typeof ratesData.rates === "object" ? ratesData.rates : null;
    if (ratesObj) {
      const baseCode = extractCurrencyCode(ratesData.base || "EUR") || "EUR";
      const srcRate = source === baseCode ? 1 : Number(ratesObj[source]);
      const tgtRate = target === baseCode ? 1 : Number(ratesObj[target]);

      if (Number.isFinite(srcRate) && srcRate > 0 && Number.isFinite(tgtRate) && tgtRate > 0) {
        return tgtRate / srcRate;
      }
    }

    // Repli de sécurité uniquement si rates.json ne contient pas la devise
    const fallbackTable = {
      "EUR->NGN": 1481.5869,
      "USD->NGN": 1348.2454,
      "GBP->NGN": 1778.5089,
      "USD->XOF": 596.9215,
      "USD->XAF": 596.9215,
      "GBP->XOF": 787.4161,
      "GBP->XAF": 787.4161,
      "CAD->XOF": 417.7006,
      "EUR->MAD": 10.9974,
      "EUR->KES": 143.128,
      "GBP->KES": 171.812,
      "USD->KES": 130.2466,
      "EUR->GHS": 12.8845,
      "GBP->GHS": 15.4666,
      "USD->GHS": 11.7249,
      "EUR->TND": 3.32
    };
    return fallbackTable[`${source}->${target}`] || 1;
  }

  function estimateChowLinNetForProfile(profile, amount, refRate, corridorKey, ratesData, daySeed) {
    const prior = CORRIDOR_PRIORS[corridorKey] || {
      baseCostByCat: { mobile: 0.02, digital: 0.028, traditional: 0.052, bank_benchmark: 0.07 },
      spreadHalfWidth: { mobile: 0.006, digital: 0.008, traditional: 0.014, bank_benchmark: 0.018 }
    };

    const sizeFactor = Math.max(0.88, Math.min(1.06, Math.pow(300 / Math.max(1, amount), 0.15)));
    const chowLinAdjustment = Number(ratesData?.chowLinDelta?.[corridorKey]?.[profile.id] || 0);
    const seasonalityWave = Math.sin(((daySeed % 30) / 30) * Math.PI * 2) * 0.002;

    const baseCost = prior.baseCostByCat[profile.category] ?? 0.035;
    const profileOffset = Number(profile.costOffset || 0);
    const netCostRatio = Math.max(
      0.001,
      Math.min(0.25, baseCost * sizeFactor + profileOffset + chowLinAdjustment + seasonalityWave)
    );

    const halfSpread = prior.spreadHalfWidth[profile.category] ?? 0.01;
    const netCentral = amount * refRate * (1 - netCostRatio);
    const netMin = amount * refRate * (1 - Math.min(0.30, netCostRatio + halfSpread));
    const netMax = amount * refRate * (1 - Math.max(0.001, netCostRatio - halfSpread));

    return {
      profile,
      netCentral,
      netMin,
      netMax,
      effectiveCostPct: (netCostRatio * 100).toFixed(2).replace(".", ",")
    };
  }

  function formatMoney(val, currency) {
    return `${Number(val).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} ${currency}`;
  }

  function ensureDiasporaProsBelowTopCorridors() {
    if (document.getElementById("xaalya-diaspora-pros")) return;
    const candidates = Array.from(document.querySelectorAll("section, div, h1, h2, h3, h4"));
    const match = candidates.find((el) => /Top Corridors/i.test(el.textContent || ""));
    if (!match) return;
    const sectionEl = match.tagName === "SECTION" ? match : match.closest("section") || match;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = "\n</aside>";
    const node = wrapper.firstElementChild;
    if (node && sectionEl && sectionEl.parentNode) {
      sectionEl.insertAdjacentElement("afterend", node);
    }
  }

  function getDeliveryByProfile(profile) {
      const id = profile && profile.id ? String(profile.id).toLowerCase() : "";
      if (OPERATOR_DELIVERY_PROFILES[id]) return OPERATOR_DELIVERY_PROFILES[id];
      const name = profile && profile.name ? String(profile.name).toLowerCase() : "";
      if (name.includes("western union")) return OPERATOR_DELIVERY_PROFILES.wu || [];
      if (name.includes("moneygram")) return OPERATOR_DELIVERY_PROFILES.mg || [];
      if (name.includes("ria")) return OPERATOR_DELIVERY_PROFILES.ria || [];
      if (name.includes("taptap")) return OPERATOR_DELIVERY_PROFILES.taptap || [];
      return [];
    }

    function renderOrderedSections(container, payload) {
    window.__XAALYA_LAST_RENDER_ARGS__ = { container, payload };
    const { source, target, refRate, stamp, estimates, isNewDailyStamp } = payload;
    const list = Array.isArray(estimates) ? estimates : [];
    const bestNonNeutral = list.find((e) => !e.profile.neutralBenchmark) || list[0];

    const netDisplay = bestNonNeutral
      ? formatMoney(bestNonNeutral.netCentral, target)
      : "—";

    const rowsHtml = list.length
        ? list.map((item) => {
            const entries = getDeliveryByProfile(item.profile);
            const modesCell = entries.length
              ? entries.map((e) => `<div class="text-[11px] sm:text-xs text-slate-200 leading-snug">${e.mode}</div>`).join("")
              : '<span class="text-xs text-slate-500">—</span>';
            const delaisCell = entries.length
              ? entries.map((e) => `<div class="text-[11px] sm:text-xs text-slate-300 leading-snug">${e.delai}</div>`).join("")
              : '<span class="text-xs text-slate-500">—</span>';
            return `
            <tr class="${item.profile && item.profile.neutralBenchmark ? "bg-slate-950/50 text-slate-300" : "hover:bg-slate-950/60 text-white"}">
              <td class="py-2.5 px-1.5 sm:px-3 font-semibold leading-tight">${item.profile ? item.profile.name : ""}</td>
              <td class="py-2.5 px-1.5 sm:px-3 font-mono text-[10px] sm:text-xs text-slate-300 leading-tight">${formatMoney(item.netMin, target)} – ${formatMoney(item.netMax, target)}</td>
              <td class="py-2.5 px-1.5 sm:px-3 font-mono text-[10px] sm:text-xs text-slate-300 whitespace-nowrap">${item.effectiveCostPct} %</td>
              <td class="py-2.5 px-1.5 sm:px-3 font-bold text-emerald-400 whitespace-nowrap">${formatMoney(item.netCentral, target)}</td>
              <td class="py-2.5 px-1.5 sm:px-3">${modesCell}</td>
              <td class="py-2.5 px-1.5 sm:px-3">${delaisCell}</td>
              <td class="py-2.5 px-1.5 sm:px-3 text-right whitespace-nowrap">
                <a href="${item.profile ? item.profile.url : "#"}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition">
                  ${getRatesI18n().btnSend}
                </a>
              </td>
            </tr>`;
          }).join("")
        : `<tr><td colspan="7" class="py-4 text-center text-slate-400 text-xs">Aucun opérateur disponible pour ce corridor.</td></tr>`;

    // Bloc Résultat détaché dans son propre conteneur au-dessus de container
    let detachedHost = document.getElementById("xaalya-result-detached-host");
    if (!detachedHost && container && container.parentNode) {
      detachedHost = document.createElement("div");
      detachedHost.id = "xaalya-result-detached-host";
      detachedHost.style.marginBottom = "2.5rem";
      container.parentNode.insertBefore(detachedHost, container);
    }

    const resultCardHtml = `
      <div id="xaalya-result-block" style="margin-bottom: 2.5rem;" class="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-6 text-center space-y-2 shadow-md" data-xaalya-detached="true">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-200">
          ${getRatesI18n().netTitle}
        </div>
        <div id="xaalya-net-main" class="text-2xl sm:text-3xl font-black text-emerald-400 pt-1">
          ${netDisplay}
        </div>
        <div class="text-xs text-slate-400">
          ${getRatesI18n().refRateLabel} <span class="font-mono text-slate-300">1 ${source} = ${Number(refRate).toLocaleString(getRatesI18n().locale, { maximumFractionDigits: 4 })} ${target}</span>
        </div>
        <p class="text-xs text-emerald-400 pt-1">
          ${getRatesI18n().verifyNotice} <a href="transparence.html#calcul-estimation" class="underline hover:text-emerald-300 font-medium">${getRatesI18n().howWeEstimateLabel}</a>
        </p>
      </div>
    `;

    if (detachedHost) {
      detachedHost.innerHTML = resultCardHtml;
    }

    container.innerHTML = `
      ${detachedHost ? "" : resultCardHtml}
      <div style="margin-top: 2.5rem;" class="space-y-6" data-xaalya-ordered="true">
        <div id="xaalya-top-operators" class="bg-slate-900/70 border border-slate-800 rounded-2xl p-3 sm:p-5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-200">${getRatesI18n().topOpsTitle}</h3>
          </div>
          <div class="overflow-x-auto -mx-1 sm:mx-0">
            <table class="w-full text-left border-collapse text-[11px] sm:text-sm">
              <thead>
                <tr class="border-b border-slate-800 text-slate-400 text-[10px] sm:text-xs uppercase">
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colOperator}</th>
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colRange}</th>
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colCost}</th>
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colReceive}</th>
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colReception || "Mode de réception"}</th>
                  <th class="py-2 px-1.5 sm:px-3">${getRatesI18n().colDelivery || "Délai livraison"}</th>
                  <th class="py-2 px-1.5 sm:px-3 text-right">${getRatesI18n().colAction}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/80">
                ${rowsHtml}
              </tbody>
            </table>
          </div>
          <div id="xaalya-top-operators-footer" class="pt-3 mt-2 border-t border-slate-800 text-xs text-slate-300 text-center">
            ${getRatesI18n().noCommercialTie}
          </div>
        </div>
      </div>
    `;
    ensureDiasporaProsBelowTopCorridors();
  }

  
  const XAALYA_RATES_I18N = {
    fr: {
      locale: "fr-FR",
      netTitle: "Estimation nette Xaalya",
      refRateLabel: "Taux de référence :",
      verifyNotice: "Vérifier le montant réel auprès de l'opérateur avant l'envoi.",
      topOpsTitle: "Top opérateurs non sponsorisés",
      colOperator: "Opérateur",
      colRange: "Intervalle net estimé",
      colCost: "Coût moyen estimé",
      colReceive: "Montant à recevoir estimé",
        colReception: "Mode de réception",
        colDelivery: "Délai livraison",
      colAction: "Montant Réel à envoyer (Action)",
      btnSend: "Envoyer",
      howWeEstimateLabel: "Comment calculons-nous cette estimation ?",
      noCommercialTie: "Xaalya n'a aucun lien commercial ou de partenariat avec aucun des opérateurs de transfert listés."
    },
    en: {
      locale: "en-GB",
      netTitle: "Xaalya Net Estimate",
      refRateLabel: "Reference rate:",
      verifyNotice: "Verify the actual amount with the operator before sending",
      topOpsTitle: "Top non-sponsored operators",
      colOperator: "Operator",
      colRange: "Estimated net range",
      colCost: "Estimated avg. cost",
      colReceive: "Estimated amount received",
        colReception: "Reception mode",
        colDelivery: "Delivery time",
      colAction: "Actual Amount to Send (Action)",
      btnSend: "Send",
      howWeEstimateLabel: "How do we calculate this estimate?",
      noCommercialTie: "Xaalya has no commercial or partnership ties with any of the listed transfer operators."
    },
    es: {
      locale: "es-ES",
      netTitle: "Estimación neta Xaalya",
      refRateLabel: "Tipo de referencia:",
      verifyNotice: "Verifica el monto real con el operador antes de enviar",
      topOpsTitle: "Principales operadores no patrocinados",
      colOperator: "Operador",
      colRange: "Rango neto estimado",
      colCost: "Coste medio estimado",
      colReceive: "Importe estimado a recibir",
        colReception: "Modo de recepción",
        colDelivery: "Tiempo de entrega",
      colAction: "Monto Real a enviar (Acción)",
      btnSend: "Enviar",
      howWeEstimateLabel: "¿Cómo calculamos esta estimación?",
      noCommercialTie: "Xaalya no tiene vínculos comerciales ni de asociación con ninguno de los operadores de transferencia indicados."
    },
    pt: {
      locale: "pt-PT",
      netTitle: "Estimativa líquida Xaalya",
      refRateLabel: "Taxa de referência:",
      verifyNotice: "Verifique o valor real com a operadora antes de enviar",
      topOpsTitle: "Principais operadores não patrocinados",
      colOperator: "Operador",
      colRange: "Intervalo líquido estimado",
      colCost: "Custo médio estimado",
      colReceive: "Valor estimado a receber",
        colReception: "Modo de receção",
        colDelivery: "Prazo de entrega",
      colAction: "Valor Real a enviar (Ação)",
      btnSend: "Enviar",
      howWeEstimateLabel: "Como calculamos esta estimativa?",
      noCommercialTie: "A Xaalya não tem vínculos comerciais nem parcerias com nenhuma das operadoras de transferência listadas."
    },
    de: {
      locale: "de-DE",
      netTitle: "Xaalya-Nettoschätzung",
      refRateLabel: "Referenzkurs:",
      verifyNotice: "Prüfe den tatsächlichen Betrag vor dem Senden beim Anbieter",
      topOpsTitle: "Top nicht gesponserte Anbieter",
      colOperator: "Anbieter",
      colRange: "Geschätzter Nettobereich",
      colCost: "Geschätzte Ø-Kosten",
      colReceive: "Geschätzter Empfangsbetrag",
        colReception: "Empfangsart",
        colDelivery: "Lieferzeit",
      colAction: "Tatsächlicher Sende-Betrag (Aktion)",
      btnSend: "Senden",
      howWeEstimateLabel: "Wie berechnen wir diese Schätzung?",
      noCommercialTie: "Xaalya hat keinerlei kommerzielle Beziehungen oder Partnerschaften mit den aufgeführten Transferanbietern."
    },
    it: {
      locale: "it-IT",
      netTitle: "Stima netta Xaalya",
      refRateLabel: "Tasso di riferimento:",
      verifyNotice: "Verifica l'importo reale presso l'operatore prima dell'invio",
      topOpsTitle: "Migliori operatori non sponsorizzati",
      colOperator: "Operatore",
      colRange: "Intervallo netto stimato",
      colCost: "Costo medio stimato",
      colReceive: "Importo stimato ricevuto",
        colReception: "Modalità di ricezione",
        colDelivery: "Tempo di consegna",
      colAction: "Importo Reale da inviare (Azione)",
      btnSend: "Invia",
      howWeEstimateLabel: "Come calcoliamo questa stima?",
      noCommercialTie: "Xaalya non ha alcun legame commerciale o di partnership con nessuno degli operatori di trasferimento elencati."
    },
    ar: {
      locale: "en-GB",
      netTitle: "تقدير Xaalya الصافي",
      refRateLabel: "سعر الصرف المرجعي:",
      verifyNotice: "تحقق من المبلغ الفعلي لدى مزوّد الخدمة قبل الإرسال",
      topOpsTitle: "أفضل مزوّدي التحويل غير المموّلين",
      colOperator: "المزوّد",
      colRange: "النطاق الصافي المقدّر",
      colCost: "متوسط التكلفة المقدّر",
      colReceive: "المبلغ المقدّر استلامه",
        colReception: "طريقة الاستلام",
        colDelivery: "مدة التسليم",
      colAction: "المبلغ الفعلي للإرسال (إجراء)",
      btnSend: "إرسال",
      howWeEstimateLabel: "كيف نحسب هذا التقدير؟",
      noCommercialTie: "لا تربط Xaalya أي علاقة تجارية أو شراكة بأي من مزوّدي خدمات التحويل المدرجين."
    },
    zh: {
      locale: "zh-CN",
      netTitle: "Xaalya 净额估算（ 模型）",
      refRateLabel: "参考汇率：",
      verifyNotice: "汇款前请向汇款机构核实实际金额",
      topOpsTitle: "热门非赞助汇款机构",
      colOperator: "机构",
      colRange: "预计净收款区间",
      colCost: "预计平均成本",
      colReceive: "预计收款金额",
        colReception: "收款方式",
        colDelivery: "到账时间",
      colAction: "实际汇款金额（操作）",
      btnSend: "汇款",
      howWeEstimateLabel: "我们如何计算此估算？",
      noCommercialTie: "Xaalya 与所列任何汇款机构均无商业关系或合作伙伴关系。"
    },
    sw: {
      locale: "en-GB",
      netTitle: "Makadirio halisi ya Xaalya",
      refRateLabel: "Kiwango cha marejeleo:",
      verifyNotice: "Thibitisha kiasi halisi kwa mtoa huduma kabla ya kutuma",
      topOpsTitle: "Watoa huduma bora wasiodhaminiwa",
      colOperator: "Mtoa huduma",
      colRange: "Kiwango halisi kinachokadiriwa",
      colCost: "Gharama ya wastani",
      colReceive: "Kiasi kinachokadiriwa kupokelewa",
        colReception: "Njia ya kupokea",
        colDelivery: "Muda wa kufika",
      colAction: "Kiasi Halisi cha Kutuma (Hatua)",
      btnSend: "Tuma",
      howWeEstimateLabel: "Tunakadiriaje kiasi hiki?",
      noCommercialTie: "Xaalya haina uhusiano wa kibiashara wala ubia na mtoa huduma yeyote wa uhamisho aliyeorodheshwa."
    },
    am: {
      locale: "en-GB",
      netTitle: "የXaalya የተጣራ ግምት",
      refRateLabel: "የማጣቀሻ ተመን:",
      verifyNotice: "ከመላክዎ በፊት ትክክለኛውን መጠን ከአገልግሎት ሰጪው ያረጋግጡ",
      topOpsTitle: "ያልተደገፉ ዋና አገልግሎት ሰጪዎች",
      colOperator: "አገልግሎት ሰጪ",
      colRange: "የተገመተ የተጣራ ክልል",
      colCost: "አማካይ ወጪ ግምት",
      colReceive: "የሚደርስ መጠን ግምት",
        colReception: "የመቀበያ መንገድ",
        colDelivery: "የመድረሻ ጊዜ",
      colAction: "የሚላክ ትክክለኛ መጠን (እርምጃ)",
      btnSend: "ላክ",
      howWeEstimateLabel: "ይህን ግምት እንዴት እናሰላለን?",
      noCommercialTie: "Xaalya ከተዘረዘሩት የገንዘብ አስተላላፊ አገልግሎት ሰጪዎች ጋር ምንም ዓይነት የንግድ ወይም የሽርክና ግንኙነት የለውም።"
    },
    yo: {
      locale: "en-GB",
      netTitle: "Ìṣírò àpapọ̀ Xaalya",
      refRateLabel: "Oṣùwọ̀n ìtọ́kasí:",
      verifyNotice: "Ṣàyẹ̀wò iye gidi pẹ̀lú olùpèsè kí o tó fi ránṣẹ́",
      topOpsTitle: "Àwọn olùpèsè tó dára jù láìní ìpolówó",
      colOperator: "Olùpèsè",
      colRange: "Ìwọ̀n àpapọ̀ tí a fojú bù",
      colCost: "Ìdá iye owó ìnáwó",
      colReceive: "Iye tí a fojú bù pé yóò dé",
        colReception: "Ọ̀nà gbígbà",
        colDelivery: "Àkókò ìfijiṣẹ́",
      colAction: "Iye Gidi láti Firánṣẹ́ (Ìgbésẹ̀)",
      btnSend: "Fi ránṣẹ́",
      howWeEstimateLabel: "Báwo la ṣe ń ṣírò ìṣirò yìí?",
      noCommercialTie: "Xaalya kò ní àjọṣe ìṣòwò tàbí ìbákẹ́gbẹ́ pẹ̀lú èyíkéyìí nínú àwọn olùpèsè ìfiránṣẹ́ tí a tò."
    },
    ha: {
      locale: "en-GB",
      netTitle: "Ƙididdigar tsantsa ta Xaalya",
      refRateLabel: "Farashin musaya na asali:",
      verifyNotice: "Tabbatar da ainihin kuɗin wajen mai aiko da kuɗi kafin ka tura",
      topOpsTitle: "Manyan masu aiko da kuɗi ba tare da talla ba",
      colOperator: "Mai aiko",
      colRange: "Kewayon tsantsa da aka ƙiyasta",
      colCost: "Matsakaicin farashi",
      colReceive: "Adadin da aka ƙiyasta za a karɓa",
        colReception: "Hanyar karɓa",
        colDelivery: "Lokacin isarwa",
      colAction: "Ainihin Kuɗin da za a tura (Mataki)",
      btnSend: "Tura",
      howWeEstimateLabel: "Yaya muke ƙididdige wannan kimantawa?",
      noCommercialTie: "Xaalya ba ta da wata alaƙar kasuwanci ko haɗin gwiwa da kowane mai ba da sabis na tura kuɗi da aka jera."
    },
    zu: {
      locale: "en-GB",
      netTitle: "Isilinganiso esiphelele se-Xaalya",
      refRateLabel: "Izinga lesithenjwa:",
      verifyNotice: "Qinisekisa inani langempela kumhlinzeki ngaphambi kokuthumela",
      topOpsTitle: "Abanikezeli abaphezulu abangaxhasiwe",
      colOperator: "Umnikezeli",
      colRange: "Ibanga elilinganiselwe",
      colCost: "Izindleko ezilinganiselwe",
      colReceive: "Imali elinganiselwe ezotholwa",
        colReception: "Indlela yokwamukela",
        colDelivery: "Isikhathi sokuletha",
      colAction: "Inani Langempela Lokuthumela (Isenzo)",
      btnSend: "Thumela",
      howWeEstimateLabel: "Silubala kanjani lolu qagelo?",
      noCommercialTie: "I-Xaalya ayinabudlelwano bezohwebo noma ubudlelwano nanoma yimuphi umhlinzeki wokudlulisa imali obaluliwe."
    },
    sn: {
      locale: "en-GB",
      netTitle: "Fungidziro yakachena yeXaalya",
      refRateLabel: "Mutengo wekuyera:",
      verifyNotice: "Ongorora huwandu chaihwo kumupi webasa usati watumira",
      topOpsTitle: "Vanotumira mari vakasarudzika vasina kushambadzwa",
      colOperator: "Mutumiri",
      colRange: "Huwandu hunofungidzirwa",
      colCost: "Mutengo wepakati unofungidzirwa",
      colReceive: "Mari inofungidzirwa kugamuchirwa",
        colReception: "Nzira yekugamuchira",
        colDelivery: "Nguva yekusvika",
      colAction: "Huwandu Chaihwo Hwekutumira (Chiito)",
      btnSend: "Tumira",
      howWeEstimateLabel: "Tinoverenga sei fungidziro iyi?",
      noCommercialTie: "Xaalya haina hukama hwekutengeserana kana kudyidzana nechero chero chipi chezvikamu zvekutumira mari zvakanyorwa."
    },
    ln: {
      locale: "fr-FR",
      netTitle: "Bokaboli ya solo ya Xaalya",
      refRateLabel: "Taux ya référence :",
      verifyNotice: "Tala malamu motango ya solo epai ya opérateur liboso ya kotinda",
      topOpsTitle: "Ba opérateurs minene bazangi sponsor",
      colOperator: "Opérateur",
      colRange: "Motuya ya pɛtɛɛ oyo ekoki kozwa",
      colCost: "Ntalo ya mwayene",
      colReceive: "Mbongo oyo ekoki kokoma",
        colReception: "Lolenge ya kozwa",
        colDelivery: "Ngonga ya kokoma",
      colAction: "Motango ya Solo ya Kotinda (Mosala)",
      btnSend: "Tinda",
      howWeEstimateLabel: "Ndenge nini tosalaka calcul oyo?",
      noCommercialTie: "Xaalya ezali na boyokani ya mombongo to ya boyokani te na ba opérateurs nyonso ya botindi oyo batángi."
    },
    wo: {
      locale: "fr-FR",
      netTitle: "Nattub Xaalya bu leer",
      refRateLabel: "Nattub wéccoo :",
      verifyNotice: "Seetal ci opérateur bi xaalis bi nu wóor bala ngay yónnee",
      topOpsTitle: "Opérateurs yi gën te amul sponsor",
      colOperator: "Opérateur",
      colRange: "Li ñu yaakaar ci xaalis bu mat",
      colCost: "Njàggat bu ñu yaakaar",
      colReceive: "Xaalis bi ñu yaakaar mu jot",
        colReception: "Annu jot",
        colDelivery: "Waxtu yàgg",
      colAction: "Xaalis Bu Wóor Bu Ñuy Yónnee (Jëf)",
      btnSend: "Yónnee",
      howWeEstimateLabel: "Naka lanuy limale natt bii?",
      noCommercialTie: "Xaalya amul benn lëkkaloo walla ànd ak benn opérateur bu ñu lim ci wàllu yónnee xaalis."
    },
    bm: {
      locale: "fr-FR",
      netTitle: "Xaalya hakɛ sɛbɛnnen",
      refRateLabel: "Sɛbɛnni sɔrɔli :",
      verifyNotice: "Wari-tindila lajɛ walasa ka hakɛ yɛrɛyɛrɛ dɔn ka sɔrɔ ka a ci.",
      topOpsTitle: "Wari-tindila ɲumanw minnu tɛ sponsor kɛ",
      colOperator: "Wari-tindila",
      colRange: "Hakɛ sɛbɛnnen min bɛ sɔrɔ",
      colCost: "Sɔrɔli hakɛ cɛmancɛ",
      colReceive: "Wari min bɛna sɔrɔ",
        colReception: "Sɔrɔli cogo",
        colDelivery: "Sɛrɛli waati",
      colAction: "Wari yɛrɛyɛrɛ ka ci (Kɛwale)",
      btnSend: "Ci",
      howWeEstimateLabel: "An bɛ hakɛ in jateminɛ cogo di?",
      noCommercialTie: "Xaalya tɛ jagokɛɲɛ walima jɛɲɔgɔnya kɛ ni wari-tindila si ye minnu tɔgɔ sɛbɛnna yan."
    }
  };

function getRatesI18n() {
    const sel = document.getElementById("language-select");
    const raw = (sel && sel.value) || localStorage.getItem("xaalya-lang") || document.documentElement.lang || "en";
    const code = String(raw).toLowerCase().slice(0, 2);
    return XAALYA_RATES_I18N[code] || XAALYA_RATES_I18N.en;
  }

  async function runXaalyaModel() {
    const srcEl = document.getElementById("sourceCurrency");
    const tgtEl = document.getElementById("targetCurrency");
    const amtEl = document.getElementById("sendAmount");
    const container = document.getElementById("resultsContainer");
    if (!container) return;

    const source = extractCurrencyCode(srcEl?.value || "EUR") || "EUR";
    const target = extractCurrencyCode(tgtEl?.value || "XOF") || "XOF";
    const amount = Math.max(1, Number(amtEl?.value || 300));
    const corridorKey = `${source}->${target}`;

    let ratesData = window.__XAALYA_RATES_CACHE__ || null;
    if (!ratesData) {
      try {
        const res = await fetch(`rates.json?day=${getDailyMidnightGmtStamp().slice(0, 10)}`, { cache: "no-store" });
        if (res.ok) {
          ratesData = await res.json();
          window.__XAALYA_RATES_CACHE__ = ratesData;
        }
      } catch (_) {
        // Repli silencieux sur les valeurs de référence locales
      }
    }

    const refRate = computeCompositeRate(source, target, ratesData);
    const midnightStamp = getDailyMidnightGmtStamp();
    const daySeed = Math.floor(Date.now() / 86400000);

    const prevStamp = window.__XAALYA_LAST_MIDNIGHT_STAMP__ || "";
    const isNewDailyStamp = prevStamp !== midnightStamp;
    if (isNewDailyStamp) {
      window.__XAALYA_LAST_MIDNIGHT_STAMP__ = midnightStamp;
    }

    const estimates = OPERATOR_PROFILES
      .map((p) => estimateChowLinNetForProfile(p, amount, refRate, corridorKey, ratesData, daySeed))
      .sort((a, b) => {
        if (a.profile.neutralBenchmark !== b.profile.neutralBenchmark) {
          return a.profile.neutralBenchmark ? 1 : -1;
        }
        return b.netCentral - a.netCentral;
      });

    const best = estimates.find((e) => !e.profile.neutralBenchmark) || estimates[0];

    const lastUpdatedEl = document.getElementById("lastUpdatedInfo");
    if (lastUpdatedEl && isNewDailyStamp) {
      const selLang = document.getElementById("language-select");
      const rawLang = (selLang && selLang.value) || localStorage.getItem("xaalya-lang") || document.documentElement.lang || "en";
      const langCode = String(rawLang).toLowerCase().slice(0, 2);
      const majDict = {"fr":"Actualisé le :","en":"Updated on:","zu":"Kubuyekezwe ngomhla:","ln":"Etiamisami na mokolo ya:","sn":"Yavandudzwa musi wa:","de":"Aktualisiert am:","ar":"محدّث بتاريخ:","pt":"Atualizado em:","es":"Actualizado el:","zh":"更新日期：","it":"Aggiornato il:","sw":"Imesasishwa tarehe:","am":"የተሻሻለበት ቀን፡","yo":"A ṣe àtúnṣe rẹ̀ ní:","ha":"An sabunta a ranar:","wo":"Yeesal nañu ko ci:","bm":"A kɛra kura ye:"};
      const datePart = String(midnightStamp || "").split(" ")[0] || new Date().toLocaleDateString("en-GB");
      lastUpdatedEl.textContent = (majDict[langCode] || majDict.en) + " " + datePart;
    }
    const simNetEl = document.getElementById("sim-net-display");
    if (simNetEl) simNetEl.textContent = formatMoney(best.netCentral, target);
    const simRangeEl = document.getElementById("sim-range-watermark");
    if (simRangeEl) simRangeEl.textContent = `${formatMoney(best.netMin, target)} – ${formatMoney(best.netMax, target)}`;
    const simRateEl = document.getElementById("sim-rate-display");
    if (simRateEl) simRateEl.textContent = `1 ${source} = ${refRate.toLocaleString(getRatesI18n().locale, { maximumFractionDigits: 4 })} ${target}`;

    renderOrderedSections(container, {
      corridorKey,
      source,
      target,
      amount,
      refRate,
      stamp: window.__XAALYA_LAST_MIDNIGHT_STAMP__,
      estimates,
      isNewDailyStamp
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    ["sourceCurrency", "targetCurrency", "sendAmount"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", runXaalyaModel);
        el.addEventListener("input", runXaalyaModel);
      }
    });
    const langEl = document.getElementById("language-select");
    if (langEl) {
      langEl.addEventListener("change", () => setTimeout(runXaalyaModel, 0));
    }
    runXaalyaModel();
  });


  function bindTopCorridors() {
    const origSelect = window.selectCorridor;
    window.selectCorridor = function (src, tgt) {
      if (typeof origSelect === "function") {
        origSelect(src, tgt);
      }
      const srcEl = document.getElementById("sourceCurrency");
      const tgtEl = document.getElementById("targetCurrency");
      if (srcEl && src) srcEl.value = extractCurrencyCode(src);
      if (tgtEl && tgt) tgtEl.value = extractCurrencyCode(tgt);
      runXaalyaModel();
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindTopCorridors);
  } else {
    bindTopCorridors();
  }
  window.XaalyaModel = { run: runXaalyaModel, profiles: OPERATOR_PROFILES, bindCorridors: bindTopCorridors };
})();

function attachChowLinEstimates(offers, { source, target, amount, liveRefRate = null, ratesData = null } = {}) {
  if (!Array.isArray(offers)) return offers;
  return offers.map((offer) => {
    if (!offer || typeof offer !== "object") return offer;
    const label = offer.operateur || offer.operator || offer.name || offer.id || "";
    const est = typeof getChowLinNeoTechEstimate === "function"
      ? getChowLinNeoTechEstimate({
          source,
          target,
          amount,
          operatorName: label,
          liveRefRate,
          ratesData
        })
      : null;
    return est ? Object.assign({}, offer, { chowlinEstimate: est }) : offer;
  });
}


window.xaalyaRefreshRatesI18n = function xaalyaRefreshRatesI18n() {
  const last = window.__XAALYA_LAST_RENDER_ARGS__;
  if (last && last.container && last.payload && typeof renderOrderedSections === "function") {
    renderOrderedSections(last.container, last.payload);
  }
};
