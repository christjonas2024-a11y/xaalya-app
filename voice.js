/* global getSpokenCurrency, VOICE_CONFIG_16 */ // définies dans index.html, avant ce script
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
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    pt: 'pt-PT',
    de: 'de-DE',
    it: 'it-IT',
    ar: 'ar-SA',
    zh: 'zh-CN',
    sw: 'sw-KE',
    am: 'am-ET',
    yo: 'yo-NG',
    ha: 'ha-NG',
    zu: 'zu-ZA',
    sn: 'sn-ZW',
    ln: 'ln-CD',
    wo: 'wo-SN',
    bm: 'bm-ML'
  };

  // Message lu à voix haute. La marque est écrite « Salia » pour que les voix de synthèse
  // la prononcent comme il faut (elles liraient « Xaalya » lettre à lettre).
  const messagesByLang = {
    fr: (amt) => `Bienvenue sur Salia. Vous pouvez envoyer à vos proches ${amt}. Comparez avant d'envoyer. Salia, le comparateur indépendant. À demain.`,
    en: (amt) => `Welcome to Salia. You can send your loved ones ${amt}. Compare before you send. Salia, the independent comparator. See you tomorrow.`,
    es: (amt) => `Bienvenido a Salia. Puede enviar a sus seres queridos ${amt}. Compare antes de enviar. Salia, el comparador independiente. Hasta mañana.`,
    pt: (amt) => `Bem-vindo à Salia. Pode enviar aos seus entes queridos ${amt}. Compare antes de enviar. Salia, o comparador independente. Até amanhã.`,
    de: (amt) => `Willkommen bei Salia. Sie können Ihren Liebsten ${amt} senden. Vergleichen Sie vor dem Senden. Salia, der unabhängige Vergleichsdienst. Bis morgen.`,
    it: (amt) => `Benvenuto su Salia. Puoi inviare ai tuoi cari ${amt}. Confronta prima di inviare. Salia, il comparatore indipendente. A domani.`,
    ar: (amt) => `مرحبًا بك في ساليا. يمكنك أن ترسل إلى أحبائك ${amt}. قارن قبل أن ترسل. ساليا، المقارن المستقل. إلى الغد.`,
    zh: (amt) => `欢迎来到 Salia。您可以给亲人汇去 ${amt}。汇款前请先比较。Salia，独立比价平台。明天见。`,
    sw: (amt) => `Karibu Salia. Unaweza kuwatumia wapendwa wako ${amt}. Linganisha kabla ya kutuma. Salia, kilinganishi huru. Tuonane kesho.`,
    am: (amt) => `ወደ ሳሊያ እንኳን በደህና መጡ። ለሚወዷቸው ሰዎች ${amt} መላክ ይችላሉ። ከመላክዎ በፊት ያወዳድሩ። ሳሊያ፣ ገለልተኛ ማነፃፀሪያ። ነገ እንገናኝ።`,
    yo: (amt) => `Ẹ káàbọ̀ sí Salia. Ẹ lè fi ${amt} ránṣẹ́ sí àwọn èèyàn yín. Ẹ ṣe àfiwé kí ẹ tó fi ránṣẹ́. Salia, afiwé òmìnira. Ó dìgbà ọ̀la.`,
    ha: (amt) => `Barka da zuwa Salia. Kuna iya aika wa ƙaunatattunku ${amt}. Ku kwatanta kafin ku aika. Salia, mai kwatantawa mai zaman kansa. Sai gobe.`,
    zu: (amt) => `Siyakwamukela ku-Salia. Ungathumela kubathandekayo bakho ${amt}. Qhathanisa ngaphambi kokuthumela. Salia, isiqhathanisi esizimele. Sobonana kusasa.`,
    sn: (amt) => `Mauya kuSalia. Munogona kutumira vadikani venyu ${amt}. Enzanisai musati matumira. Salia, muenzanisi akazvimirira. Tichaonana mangwana.`,
    ln: (amt) => `Boyei malamu na Salia. Okoki kotindela bato na yo ${amt}. Kokanisa liboso ya kotinda. Salia, mokokanisi ya lipanda. Tokomonana lobi.`,
    wo: (amt) => `Dalal ak jàmm ci Salia. Mën nga yónnee sa mbokk ${amt}. Méngaleel laata ngay yónnee. Salia, méngalekat bu moom boppam. Ba suba.`,
    bm: (amt) => `I bisimila Salia la. I bɛ se ka ${amt} ci i somɔgɔw ma. I ka sanga ɲɔgɔn na sani i ka ci. Salia, sanga-minɛn yɛrɛmahɔrɔn. K'an bɛn sini.`
  };

  const speakingLabelByLang = {
    fr: 'Lecture en cours...',
    en: 'Speaking...',
    es: 'Reproduciendo...',
    pt: 'A reproduzir...',
    de: 'Wird vorgelesen...',
    it: 'Lettura in corso...',
    ar: 'جارٍ القراءة...',
    zh: '正在朗读...',
    sw: 'Inasoma...',
    am: 'በማንበብ ላይ...',
    yo: 'Ó ń kà...',
    ha: 'Ana karantawa...',
    zu: 'Kuyafundwa...',
    sn: 'Kuri kuverengwa...',
    ln: 'Ezali kotángama...',
    wo: 'Mi ngi jàng...',
    bm: 'A bɛ kalan...'
  };

  // Aucune voix bambara, wolof ou lingala n'existe dans les navigateurs, et selon l'appareil
  // il peut en manquer d'autres (yoruba, haoussa...). Sans voix capable de lire la langue choisie,
  // nombre compris, tout le message est lu dans la langue officielle occidentale de la région
  // (bambara, wolof, lingala : français ; yoruba, haoussa, zoulou... : anglais), avec une voix
  // qui sait la prononcer : jamais un texte bambara lu par une voix française.
  const FALLBACK_LANG = { bm: 'fr', wo: 'fr', ln: 'fr', yo: 'en', ha: 'en', zu: 'en', sn: 'en', sw: 'en', am: 'en' };

  function pickVoice(voices, locale) {
    const prefix = locale.split('-')[0].toLowerCase();
    return voices.find((v) => (v.lang || '').toLowerCase().replace('_', '-') === locale.toLowerCase())
      || voices.find((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(prefix + '-'))
      || voices.find((v) => (v.lang || '').toLowerCase() === prefix)
      || null;
  }

  function speakWith(voices) {
    let spokenLang = lang;
    let speechLocale = langCodeMap[lang] || 'fr-FR';
    let voice = pickVoice(voices, speechLocale);
    if (!voice && voices.length) {
      spokenLang = FALLBACK_LANG[lang] || 'fr';
      speechLocale = langCodeMap[spokenLang];
      voice = pickVoice(voices, speechLocale) || voices[0];
    }

    const parsedParts = rawAmountText.match(/([\d\s.,\u00A0\u202F]+)\s*([A-Z]{3})?/);
    let spokenAmount = rawAmountText;
    if (parsedParts) {
      const numStr = parsedParts[1].replace(/[\s\u00A0\u202F]/g, '');
      // Le code devise (NGN) est dit en toutes lettres (nairas nigérians) dans la langue lue.
      const ccyCode = parsedParts[2] || '';
      const ccyName = ccyCode && typeof getSpokenCurrency === 'function' ? getSpokenCurrency(ccyCode, spokenLang) : ccyCode;
      const ccyStr = ccyName ? ' ' + ccyName : '';
      const normalizedNum = numStr.includes(',') && !numStr.includes('.')
        ? numStr.replace(',', '.')
        : numStr.replace(/,(?=\d{3}(\D|$))/g, '');
      const val = parseFloat(normalizedNum);
      if (!Number.isNaN(val)) {
        spokenAmount = `${val.toLocaleString(speechLocale, { maximumFractionDigits: 2 })}${ccyStr}`;
      }
    }

    const formatter = messagesByLang[spokenLang] || messagesByLang.fr;
    const utterance = new SpeechSynthesisUtterance(formatter(spokenAmount));
    utterance.lang = speechLocale;
    utterance.rate = 0.95;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }

    const btnLabel = document.getElementById('xaalya-net-audio-label') || document.getElementById('listenEstimateLabel');
    const originalText = btnLabel ? btnLabel.textContent : '';
    if (btnLabel) btnLabel.textContent = speakingLabelByLang[lang] || speakingLabelByLang.fr;
    utterance.onend = () => { if (btnLabel && originalText) btnLabel.textContent = originalText; };
    utterance.onerror = (ev) => {
      console.warn("Erreur lecture audio:", ev);
      if (btnLabel && originalText) btnLabel.textContent = originalText;
    };

    window.speechSynthesis.speak(utterance);
  }

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch (_) {}

  // Chrome charge la liste des voix en différé : on l'attend un court instant au premier appel.
  const voicesNow = window.speechSynthesis.getVoices() || [];
  if (voicesNow.length) {
    speakWith(voicesNow);
  } else {
    let done = false;
    const go = () => { if (done) return; done = true; speakWith(window.speechSynthesis.getVoices() || []); };
    window.speechSynthesis.addEventListener('voiceschanged', go, { once: true });
    setTimeout(go, 600);
  }
}
