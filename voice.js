function listenResultNow() {
  if (!('speechSynthesis' in window)) return;

  const source = document.getElementById('sourceCurrency')?.value;
  const target = document.getElementById('targetCurrency')?.value;
  const amount = parseFloat(document.getElementById('sendAmount')?.value) || 0;
  const tbody = document.getElementById('operatorsList');
  if (!source || !target || amount <= 0 || !tbody) return;

  const offres = Array.from(tbody.querySelectorAll('tr'))
    .map(row => {
      const cells = row.querySelectorAll('td');
      if (cells.length < 5) return null;
      return {
        nom: cells[1].innerText.split('\n')[0].trim(),
        recuTexte: cells[4].innerText.replace(/[^\d.,]/g, '').trim()
      };
    })
    .filter(item => item && item.nom && item.recuTexte);

  if (offres.length === 0) return;

  window.speechSynthesis.cancel();

  const best = offres[0];
  const second = offres[1];
  const lang = (document.getElementById('language-select')?.value || 'fr').toLowerCase();

  const spokenSource = typeof getSpokenCurrency === 'function' ? getSpokenCurrency(source, lang) : source;
  const spokenTarget = typeof getSpokenCurrency === 'function' ? getSpokenCurrency(target, lang) : target;

  let message = '';
  if (lang === 'fr') {
    message = `Pour ${amount} ${spokenSource}, le moins cher est ${best.nom}. Vous recevez environ ${best.recuTexte} ${spokenTarget}.` +
              (second ? ` Le deuxième est ${second.nom}, avec ${second.recuTexte} ${spokenTarget}.` : '');
  } else if (lang === 'en') {
    message = `For ${amount} ${spokenSource}, the cheapest is ${best.nom}. You receive about ${best.recuTexte} ${spokenTarget}.` +
              (second ? ` The second is ${second.nom}, with ${second.recuTexte} ${spokenTarget}.` : '');
  } else {
    const cfg = (typeof VOICE_CONFIG_16 !== 'undefined' && VOICE_CONFIG_16[lang]) || { bestLabel: 'Best rate' };
    message = `${cfg.bestLabel}: ${best.nom}, ${best.recuTexte} ${spokenTarget}.`;
  }

  const utterance = new SpeechSynthesisUtterance(message);
  const langCodeMap = {
    fr: 'fr-FR', en: 'en-US', zu: 'en-ZA', ln: 'fr-FR', sn: 'en-GB',
    de: 'de-DE', ar: 'ar-SA', pt: 'pt-PT', es: 'es-ES', zh: 'zh-CN',
    it: 'it-IT', sw: 'sw-KE', am: 'en-US', yo: 'en-NG', ha: 'en-NG', wo: 'fr-FR'
  };
  utterance.lang = langCodeMap[lang] || 'en-US';
  utterance.rate = 0.95;

  const btnLabel = document.getElementById('listenResultLabel');
  const originalText = btnLabel ? btnLabel.textContent : '';
  if (btnLabel) btnLabel.textContent = 'Lecture en cours...';
  utterance.onend = () => { if (btnLabel) btnLabel.textContent = originalText; };
  utterance.onerror = () => { if (btnLabel) btnLabel.textContent = originalText; };

  window.speechSynthesis.speak(utterance);
}

function listenEstimateNow() {
  if (!('speechSynthesis' in window)) {
    console.warn("speechSynthesis non supporté sur ce navigateur.");
    return;
  }

  const netMainEl = document.getElementById('xaalya-net-main');
  const fallbackEl = document.getElementById('sim-net-display');
  const rawAmountText = ((netMainEl && netMainEl.textContent) || (fallbackEl && fallbackEl.textContent) || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!rawAmountText || rawAmountText === '-') return;

  const lang = (document.getElementById('language-select')?.value || localStorage.getItem('xaalya-lang') || document.documentElement.lang || 'fr')
    .toLowerCase()
    .slice(0, 2);

  const langCodeMap = {
    fr: 'fr-FR', en: 'en-US', es: 'es-ES', pt: 'pt-PT', de: 'de-DE',
    it: 'it-IT', ar: 'ar-SA', zh: 'zh-CN', sw: 'sw-KE', am: 'am-ET',
    yo: 'yo-NG', ha: 'ha-NG', zu: 'zu-ZA', sn: 'sn-ZW', ln: 'ln-CD',
    wo: 'wo-SN', bm: 'bm-ML'
  };
  const speechLocale = langCodeMap[lang] || 'fr-FR';

  const parsedParts = rawAmountText.match(/([\d\s.,\u00A0\u202F]+)\s*([A-Z]{3})?/);
  let spokenAmount = rawAmountText;
  if (parsedParts) {
    const numStr = parsedParts[1].replace(/[\s\u00A0\u202F]/g, '');
    const ccyStr = parsedParts[2] ? ' ' + parsedParts[2] : '';
    const normalizedNum = numStr.includes(',') && !numStr.includes('.')
      ? numStr.replace(',', '.')
      : numStr.replace(/,(?=\d{3}(\D|$))/g, '');
    const val = parseFloat(normalizedNum);
    if (!Number.isNaN(val)) {
      spokenAmount = `${val.toLocaleString(speechLocale, { maximumFractionDigits: 2 })}${ccyStr}`;
    }
  }

  const message = lang === 'en'
    ? `Xaalya net estimate — ${spokenAmount} — This is what your loved one can receive. Before sending, compare. Xaalya, the independent comparator.`
    : `Estimation nette Xaalya — ${spokenAmount} — Voilà ce que la personne que vous aimez peut recevoir. Avant d’envoyer, comparez. Xaalya, le comparateur indépendant.`;

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch (_) {}

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = speechLocale;
  utterance.rate = 0.95;

  try {
    const voices = window.speechSynthesis.getVoices() || [];
    const prefix = speechLocale.split('-')[0].toLowerCase();
    const matchedVoice = voices.find((v) => (v.lang || '').toLowerCase() === speechLocale.toLowerCase())
      || voices.find((v) => (v.lang || '').toLowerCase().startsWith(prefix))
      || voices.find((v) => (v.lang || '').toLowerCase().startsWith('fr'))
      || voices[0];
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    }
  } catch (_) {}

  const btnLabel = document.getElementById('xaalya-net-audio-label') || document.getElementById('listenEstimateLabel');
  const originalText = btnLabel ? btnLabel.textContent : '';
  if (btnLabel) btnLabel.textContent = lang === 'en' ? 'Speaking...' : 'Lecture en cours...';
  utterance.onend = () => { if (btnLabel && originalText) btnLabel.textContent = originalText; };
  utterance.onerror = (ev) => {
    console.warn("Erreur lecture audio:", ev);
    if (btnLabel && originalText) btnLabel.textContent = originalText;
  };

  window.speechSynthesis.speak(utterance);
}
