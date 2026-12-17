(function (global) {
  const VB = (global.VB = global.VB || {});

  VB.formatDuration = function formatDuration(ms) {
    if (!ms || ms <= 0) return '00:00';
    const totalSeconds = Math.floor(ms / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return `${mm}:${ss}.${tenths}`;
  };

  VB.formatClock = function formatClock(ms) {
    if (!ms || ms < 0) ms = 0;
    const totalSeconds = Math.ceil(ms / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  /**
   * Standard WPM = (correct characters / 5) / elapsed minutes.
   * Clamps minimum duration to 1.5s to prevent extreme spikes on tiny sample matches.
   */
  VB.calculateWPM = function calculateWPM(correctKeystrokes, elapsedMs) {
    if (!correctKeystrokes || correctKeystrokes <= 0) return 0;
    const safeMs = Math.max(elapsedMs || 0, 1500);
    const minutes = safeMs / 60000;
    return Math.round(correctKeystrokes / 5 / minutes);
  };

  VB.calculateAccuracy = function calculateAccuracy(correctKeystrokes, mistakes) {
    const correct = Math.max(0, correctKeystrokes || 0);
    const err = Math.max(0, mistakes || 0);
    const total = correct + err;
    if (total === 0) return 100;
    return Math.max(0, Math.min(100, Math.round((correct / total) * 100)));
  };

  VB.calculateSecPerWord = function calculateSecPerWord(elapsedMs, completedCount) {
    if (!elapsedMs || elapsedMs <= 0 || !completedCount || completedCount <= 0) return '0.0';
    return (elapsedMs / 1000 / completedCount).toFixed(1);
  };

  const PREFS_STORAGE_KEY = 'vb_prefs_v1';
  const SOLO_RECORDS_KEY = 'vb_solo_records_v1';

  VB.loadSavedPrefs = function loadSavedPrefs() {
    try {
      const raw = global.localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  };

  VB.savePrefs = function savePrefs(patch) {
    try {
      const prev = VB.loadSavedPrefs();
      const next = { ...prev, ...patch };
      global.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch (_) {
      return patch || {};
    }
  };

  VB.getSoloSetKey = function getSoloSetKey(fileMeta, mode, wordCount) {
    const name = (fileMeta && fileMeta.fileName) || 'custom';
    const sheet = (fileMeta && fileMeta.sheetName) || '';
    return `${name}::${sheet}::${mode || 'speed_typing'}::${wordCount || 0}`;
  };

  VB.getSoloPersonalBest = function getSoloPersonalBest(setKey) {
    if (!setKey) return null;
    try {
      const raw = global.localStorage.getItem(SOLO_RECORDS_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw);
      return (map && map[setKey]) || null;
    } catch (_) {
      return null;
    }
  };

  VB.updateSoloPersonalBest = function updateSoloPersonalBest(setKey, stats) {
    if (!setKey || !stats) return { record: null, isNewRecord: false };
    try {
      const raw = global.localStorage.getItem(SOLO_RECORDS_KEY);
      const map = raw ? JSON.parse(raw) : {};
      const prev = map[setKey] || null;
      const score = stats.score || 0;
      const elapsedMs = stats.elapsedMs || 0;
      const wpm = stats.wpm || 0;
      const accuracy = stats.accuracy || 0;

      const isBetter =
        !prev ||
        score > (prev.bestScore || 0) ||
        (score === (prev.bestScore || 0) &&
          elapsedMs > 0 &&
          (!prev.bestElapsedMs || elapsedMs < prev.bestElapsedMs));

      const nextRecord = isBetter
        ? {
            bestScore: score,
            bestWpm: wpm,
            bestAccuracy: accuracy,
            bestElapsedMs: elapsedMs,
            updatedAt: Date.now(),
          }
        : prev;

      if (isBetter) {
        map[setKey] = nextRecord;
        global.localStorage.setItem(SOLO_RECORDS_KEY, JSON.stringify(map));
      }

      return {
        record: nextRecord,
        previousBest: prev,
        isNewRecord: Boolean(isBetter && prev),
        isFirstRecord: Boolean(isBetter && !prev),
      };
    } catch (_) {
      return { record: null, previousBest: null, isNewRecord: false, isFirstRecord: false };
    }
  };

  VB.determineWinner = function determineWinner(host, guest) {
    const hScore = host ? host.score || 0 : 0;
    const gScore = guest ? guest.score || 0 : 0;

    if (hScore > gScore) return { winner: 'host', reason: 'score' };
    if (gScore > hScore) return { winner: 'guest', reason: 'score' };

    // Equal score: compare completion time if both finished
    const hTime = host && host.elapsedMs ? host.elapsedMs : Infinity;
    const gTime = guest && guest.elapsedMs ? guest.elapsedMs : Infinity;
    if (Math.abs(hTime - gTime) >= 150) {
      return { winner: hTime < gTime ? 'host' : 'guest', reason: 'time' };
    }

    // Equal score & time: compare accuracy
    const hAcc = VB.calculateAccuracy(host && host.correctKeystrokes, host && host.mistakes);
    const gAcc = VB.calculateAccuracy(guest && guest.correctKeystrokes, guest && guest.mistakes);
    if (hAcc !== gAcc) {
      return { winner: hAcc > gAcc ? 'host' : 'guest', reason: 'accuracy' };
    }

    return { winner: 'draw', reason: 'tie' };
  };
})(window);
