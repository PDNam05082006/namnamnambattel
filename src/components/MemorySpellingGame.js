(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useEffect, useRef } = React;
  const h = VB.h;

  function calcPointsForHints(hintCount) {
    if (hintCount <= 0) return 20;
    if (hintCount === 1) return 10;
    if (hintCount === 2) return 5;
    return 2;
  }

  VB.MemorySpellingGame = function MemorySpellingGame({
    words,
    localPlayer,
    soundEnabled,
    onProgress,
    onFinishAll,
  }) {
    const [typed, setTyped] = useState('');
    const [revealedIndices, setRevealedIndices] = useState([]);
    const [shakeCount, setShakeCount] = useState(0);
    const [wrongMsg, setWrongMsg] = useState('');
    const [feedbackState, setFeedbackState] = useState(null); // null | { type: 'correct' | 'skip', word, points }

    const inputRef = useRef(null);
    const transitionTimerRef = useRef(null);
    const statsRef = useRef({
      score: localPlayer.score || 0,
      currentIndex: localPlayer.currentIndex || 0,
      mistakes: localPlayer.mistakes || 0,
      correctKeystrokes: localPlayer.correctKeystrokes || 0,
      keystrokes: localPlayer.keystrokes || 0,
      hintsUsed: localPlayer.hintsUsed || 0,
      skippedCount: localPlayer.skippedCount || 0,
      struggledWordIds: new Set(localPlayer.struggledWordIds || []),
      skippedWordIds: new Set(localPlayer.skippedWordIds || []),
      hintedWordIds: new Set(localPlayer.hintedWordIds || []),
    });

    const currentIndex = localPlayer.currentIndex || 0;
    const isFinished = Boolean(localPlayer.finishedAt) || currentIndex >= words.length;
    const currentWord = !isFinished ? words[currentIndex] : null;

    // Auto-pronounce and refocus whenever moving to a new word
    useEffect(() => {
      if (isFinished || !currentWord) return;
      setTyped('');
      setRevealedIndices([]);
      setWrongMsg('');
      setFeedbackState(null);

      if (soundEnabled) {
        VB.speakEnglish(currentWord.en);
      }
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, [currentIndex, isFinished]);

    useEffect(() => {
      return () => {
        if (transitionTimerRef.current) {
          clearTimeout(transitionTimerRef.current);
        }
      };
    }, []);

    function focusInput() {
      if (inputRef.current && !feedbackState) {
        inputRef.current.focus();
      }
    }

    function advanceWord(earnedPoints) {
      const stats = statsRef.current;
      const nextIndex = currentIndex + 1;
      stats.score += earnedPoints;
      stats.currentIndex = nextIndex;

      const payload = {
        score: stats.score,
        currentIndex: nextIndex,
        mistakes: stats.mistakes,
        keystrokes: stats.keystrokes,
        correctKeystrokes: stats.correctKeystrokes,
        hintsUsed: stats.hintsUsed,
        skippedCount: stats.skippedCount,
        struggledWordIds: Array.from(stats.struggledWordIds),
        skippedWordIds: Array.from(stats.skippedWordIds),
        hintedWordIds: Array.from(stats.hintedWordIds),
      };

      if (nextIndex >= words.length) {
        onFinishAll(payload);
      } else {
        onProgress(payload);
      }
    }

    function handleSubmit(e) {
      if (e) e.preventDefault();
      if (!currentWord || feedbackState || isFinished) return;

      const guess = typed.trim();
      if (!guess) return;

      const target = currentWord.en;
      const stats = statsRef.current;
      stats.keystrokes += guess.length;

      if (guess.toLowerCase() === target.toLowerCase()) {
        if (soundEnabled) VB.playCorrect();
        const pts = calcPointsForHints(revealedIndices.length);
        stats.correctKeystrokes += target.length;
        setWrongMsg('');
        setFeedbackState({ type: 'correct', word: currentWord, points: pts });

        transitionTimerRef.current = setTimeout(() => {
          advanceWord(pts);
        }, 650);
      } else {
        stats.mistakes += 1;
        stats.struggledWordIds.add(currentWord.id);
        setShakeCount((c) => c + 1);
        setWrongMsg('Kiểm tra lại chính tả hoặc dùng gợi ý.');
        onProgress({
          score: stats.score,
          currentIndex,
          mistakes: stats.mistakes,
          keystrokes: stats.keystrokes,
          correctKeystrokes: stats.correctKeystrokes,
          hintsUsed: stats.hintsUsed,
          skippedCount: stats.skippedCount,
          struggledWordIds: Array.from(stats.struggledWordIds),
          skippedWordIds: Array.from(stats.skippedWordIds),
          hintedWordIds: Array.from(stats.hintedWordIds),
        });
        focusInput();
      }
    }

    function handleHint() {
      if (!currentWord || feedbackState || isFinished) return;
      const chars = currentWord.en.split('');
      const unrevealedNonSpace = [];
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] !== ' ' && !revealedIndices.includes(i)) {
          unrevealedNonSpace.push(i);
        }
      }
      if (unrevealedNonSpace.length === 0) return;

      const nextRevealIdx = unrevealedNonSpace[0];
      const nextRevealed = [...revealedIndices, nextRevealIdx];
      setRevealedIndices(nextRevealed);
      setWrongMsg('');

      const stats = statsRef.current;
      stats.hintsUsed += 1;
      stats.hintedWordIds.add(currentWord.id);
      stats.struggledWordIds.add(currentWord.id);

      onProgress({
        score: stats.score,
        currentIndex,
        mistakes: stats.mistakes,
        keystrokes: stats.keystrokes,
        correctKeystrokes: stats.correctKeystrokes,
        hintsUsed: stats.hintsUsed,
        skippedCount: stats.skippedCount,
        struggledWordIds: Array.from(stats.struggledWordIds),
        skippedWordIds: Array.from(stats.skippedWordIds),
        hintedWordIds: Array.from(stats.hintedWordIds),
      });

      focusInput();
    }

    function handleSkip() {
      if (!currentWord || feedbackState || isFinished) return;
      const stats = statsRef.current;
      stats.skippedCount += 1;
      stats.skippedWordIds.add(currentWord.id);
      stats.struggledWordIds.add(currentWord.id);

      setWrongMsg('');
      setFeedbackState({ type: 'skip', word: currentWord, points: 0 });
      if (soundEnabled) {
        VB.speakEnglish(currentWord.en);
      }

      transitionTimerRef.current = setTimeout(() => {
        advanceWord(0);
      }, 1500);
    }

    if (!currentWord) return null;
    const targetChars = currentWord.en.split('');
    const nonSpaceTotal = targetChars.filter((c) => c !== ' ').length;
    const wordPartsCount = currentWord.en.trim().split(/\s+/).length;
    const potentialPoints = calcPointsForHints(revealedIndices.length);
    const canHint = !feedbackState && revealedIndices.length < Math.max(1, nonSpaceTotal - 1);

    return h(VB.RecallCard, {
      key: currentIndex, word: currentWord, index: currentIndex, total: words.length,
      inputRef, typed, setTyped, wrongMsg, setWrongMsg, shakeCount, feedbackState,
      potentialPoints, canHint, handleHint, handleSkip, handleSubmit,
      memory: true, revealedIndices, wordPartsCount, nonSpaceTotal,
    });
  };
})(window);
