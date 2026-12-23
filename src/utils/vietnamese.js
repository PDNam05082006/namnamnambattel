(function (global) {
  const VB = (global.VB = global.VB || {});

  VB.normalizeViStrict = function normalizeViStrict(text) {
    return String(text === undefined || text === null ? '' : text)
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  };

  function stripMinorPunctuation(text) {
    return String(text || '')
      .normalize('NFC')
      .replace(/[.,!?;:'"“”‘’()\[\]{}…\-–—/\\]/g, ' ')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  VB.stripViDiacritics = function stripViDiacritics(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFC');
  };

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;

    const dp = new Array(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;

    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const temp = dp[j];
        if (a[i - 1] === b[j - 1]) {
          dp[j] = prev;
        } else {
          dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
        }
        prev = temp;
      }
    }
    return dp[n];
  }

  VB.stringSimilarity = function stringSimilarity(a, b) {
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    return (maxLen - levenshtein(a, b)) / maxLen;
  };

  VB.checkVietnameseAnswer = function checkVietnameseAnswer(guess, word, strictAccents) {
    const normGuess = VB.normalizeViStrict(guess);
    if (!normGuess) {
      return { matched: false, matchKind: 'none', similarity: 0 };
    }

    const candidates = [];
    const seen = new Set();
    const rawList = [
      ...(VB.translationAnswers ? VB.translationAnswers(word) : word.viAccepted || []),
      ...(VB.buildViAccepted ? VB.buildViAccepted(word.vi) : []),
      word.vi || '',
    ];

    rawList.forEach((c) => {
      const n = VB.normalizeViStrict(c);
      if (n && !seen.has(n)) {
        seen.add(n);
        candidates.push(n);
      }
    });

    // 1. Exact NFC case-insensitive match
    for (let i = 0; i < candidates.length; i++) {
      if (normGuess === candidates[i]) {
        return {
          matched: true,
          matchedCandidate: candidates[i],
          matchKind: 'exact',
          similarity: 1,
        };
      }
    }

    if (VB.matchTranslation?.(candidates,normGuess).size) {
      return { matched:true, matchedCandidate:normGuess, matchKind:'flexible', similarity:1 };
    }
    if (strictAccents) {
      return { matched: false, matchKind: 'none', similarity: 0 };
    }

    // 2. Flexible Match: minor punctuation ignored, >= 80% similarity, or accentless match
    const guessNoPunct = stripMinorPunctuation(normGuess);
    const guessNoAccents = stripMinorPunctuation(VB.stripViDiacritics(normGuess));
    let bestSim = 0;

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const candNoPunct = stripMinorPunctuation(cand);
      const candNoAccents = stripMinorPunctuation(VB.stripViDiacritics(cand));

      if (guessNoPunct && guessNoPunct === candNoPunct) {
        return {
          matched: true,
          matchedCandidate: cand,
          matchKind: 'flexible',
          similarity: 1,
        };
      }

      const sim = VB.stringSimilarity(guessNoPunct, candNoPunct);
      if (sim > bestSim) bestSim = sim;

      if (sim >= 0.8) {
        return {
          matched: true,
          matchedCandidate: cand,
          matchKind: 'flexible',
          similarity: sim,
        };
      }

      if (
        guessNoAccents &&
        candNoAccents &&
        guessNoAccents.length >= 2 &&
        guessNoAccents === candNoAccents
      ) {
        return {
          matched: true,
          matchedCandidate: cand,
          matchKind: 'flexible',
          similarity: Math.max(sim, 0.85),
        };
      }
    }

    return { matched: false, matchKind: 'none', similarity: bestSim };
  };
})(window);
