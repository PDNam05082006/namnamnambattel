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
