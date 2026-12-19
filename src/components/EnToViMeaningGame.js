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

  function buildMaskedViHint(text, revealCount) {
    if (!text || revealCount <= 0) return '';
    let shown = 0;
    return text
      .split('')
      .map((ch) => {
        if (ch === ' ') return '  ';
        if (shown < revealCount) {
          shown++;
          return ch;
        }
        return '_';
      })
      .join(' ');
  }

  VB.EnToViMeaningGame = function EnToViMeaningGame({
    words,
    localPlayer,
    settings,
    soundEnabled,
    onProgress,
    onFinishAll,
  }) {
    const [typed, setTyped] = useState('');
    const [hintCount, setHintCount] = useState(0);
    const [shakeCount, setShakeCount] = useState(0);
    const [wrongMsg, setWrongMsg] = useState('');
    const [feedbackState, setFeedbackState] = useState(null);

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
    const strictAccents = settings.strictVietnameseAccents !== false;

    useEffect(() => {
      if (isFinished || !currentWord) return;
      setTyped('');
      setHintCount(0);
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
      if (e && e.nativeEvent && e.nativeEvent.isComposing) return;
      if (!currentWord || feedbackState || isFinished) return;

      const guess = typed.trim();
      if (!guess) return;

      const stats = statsRef.current;
      stats.keystrokes += guess.length;

      const verdict = VB.checkVietnameseAnswer(guess, currentWord, strictAccents);
      if (verdict.matched) {
        if (soundEnabled) VB.playCorrect();
        const pts = calcPointsForHints(hintCount);
        stats.correctKeystrokes += guess.length;
        setWrongMsg('');
        setFeedbackState({
          type: 'correct',
          word: currentWord,
          points: pts,
          matchKind: verdict.matchKind,
        });

        transitionTimerRef.current = setTimeout(() => {
          advanceWord(pts);
        }, 700);
      } else {
        stats.mistakes += 1;
        stats.struggledWordIds.add(currentWord.id);
        setShakeCount((c) => c + 1);
        setWrongMsg(
          strictAccents
            ? 'Kiểm tra lại nghĩa và dấu tiếng Việt.'
            : 'Thử nghĩa khác hoặc dùng gợi ý.'
        );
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
      const primaryVi =
        (currentWord.viAccepted && currentWord.viAccepted[0]) || currentWord.vi || '';
      const nonSpaceCount = primaryVi.replace(/\s+/g, '').length;
      if (hintCount >= Math.max(1, nonSpaceCount - 1)) return;

      const nextCount = hintCount + 1;
      setHintCount(nextCount);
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

      transitionTimerRef.current = setTimeout(() => {
        advanceWord(0);
      }, 1500);
    }

    if (!currentWord) return null;
    const primaryVi =
      (currentWord.viAccepted && currentWord.viAccepted[0]) || currentWord.vi || '';
    const nonSpaceTotal = primaryVi.replace(/\s+/g, '').length;
    const potentialPoints = calcPointsForHints(hintCount);
    const canHint = !feedbackState && hintCount < Math.max(1, nonSpaceTotal - 1);
    const maskedHint = buildMaskedViHint(primaryVi, hintCount);

    return h(VB.RecallCard, {
      key: currentIndex, word: currentWord, index: currentIndex, total: words.length,
      inputRef, typed, setTyped, wrongMsg, setWrongMsg, shakeCount, feedbackState,
      potentialPoints, canHint, handleHint, handleSkip, handleSubmit,
      strictAccents, maskedHint,
    });
  };
})(window);
