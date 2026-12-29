(function (global) {
  const VB = (global.VB = global.VB || {});

  let cachedVoices = [];
  let currentSpeech;

  function loadVoices() {
    if (!('speechSynthesis' in global)) return [];
    cachedVoices = global.speechSynthesis.getVoices() || [];
    return cachedVoices;
  }

  if ('speechSynthesis' in global) {
    loadVoices();
    if (typeof global.speechSynthesis.onvoiceschanged !== 'undefined') {
      global.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function pickEnglishVoice() {
    const available = cachedVoices.length ? cachedVoices : loadVoices();
    const voices = global.navigator?.onLine===false ? available.filter(v=>v.localService) : available;
    if (!voices.length) return null;

    const usExact = voices.filter(
      (v) => v.lang && v.lang.toLowerCase() === 'en-us'
    );
    const preferredUs = usExact.find((v) =>
      /google|natural|aria|zira|guy|samantha|jenny/i.test(v.name)
    );
    if (preferredUs) return preferredUs;
    if (usExact.length) return usExact[0];

    const enAny = voices.find(
      (v) => v.lang && v.lang.toLowerCase().startsWith('en')
    );
    return enAny || null;
  }

  VB.isSpeechSupported = function isSpeechSupported() {
    return typeof global.speechSynthesis !== 'undefined' && typeof global.SpeechSynthesisUtterance !== 'undefined';
  };

  VB.stopSpeech = function stopSpeech() {
    if (!VB.isSpeechSupported()) return;
    try {
      currentSpeech = null;
      VB.duckMusic(false);
      global.speechSynthesis.cancel();
    } catch (_) {
      // Ignore
    }
  };

  VB.speakEnglish = function speakEnglish(text, options) {
    if (!text || !VB.isSpeechSupported()) return false;
    if(VB.soundVolume===0)return false;
    const opts = options || {};
    try {
      VB.stopSpeech();
      const utterance = new global.SpeechSynthesisUtterance(String(text));
      utterance.lang = 'en-US';
      utterance.volume = (VB.soundVolume ?? 100)/100;
      utterance.rate = typeof opts.rate === 'number' ? opts.rate : 0.94 * (opts.speed ?? 1);
      utterance.pitch = typeof opts.pitch === 'number' ? opts.pitch : 1.0;
      const voice = pickEnglishVoice();
      if (voice) utterance.voice = voice;
      currentSpeech = utterance;
      utterance.onstart = () => {
        if (currentSpeech === utterance) VB.duckMusic(true);
      };
      utterance.onend = utterance.onerror = (event) => {
        if (currentSpeech === utterance) {
          currentSpeech = null;
          VB.duckMusic(false);
          if (event.type === 'error') opts.onError?.();
        }
      };
      global.speechSynthesis.speak(utterance);
      return true;
    } catch (_) {
      return false;
    }
  };
})(window);
