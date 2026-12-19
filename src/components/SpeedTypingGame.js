(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useEffect, useRef } = React;
  const h = VB.h;

  VB.SpeedTypingGame = function SpeedTypingGame({
    words,
    localPlayer,
    settings,
    soundEnabled,
    onLiveKeys,
    onProgress,
    onFinishAll,
  }) {
    const [typed, setTyped] = useState('');
    const [shakeCount, setShakeCount] = useState(0);
    const [success, setSuccess] = useState(0);

    const inputRef = useRef(null);
    const prevTypedRef = useRef('');
    const localStatsRef = useRef({
      score: localPlayer.score || 0,
      currentIndex: localPlayer.currentIndex || 0,
      mistakes: localPlayer.mistakes || 0,
      correctKeystrokes: localPlayer.correctKeystrokes || 0,
      keystrokes: localPlayer.keystrokes || 0,
      struggledWordIds: new Set(localPlayer.struggledWordIds || []),
    });

    const currentIndex = localPlayer.currentIndex || 0;
    const isFinished = Boolean(localPlayer.finishedAt) || currentIndex >= words.length;
    const currentWord = !isFinished ? words[currentIndex] : null;
    const autoAdvance = settings.autoAdvance !== false;

    // Auto-focus typing box whenever round starts or word changes
    useEffect(() => {
      if (!isFinished && inputRef.current) {
        inputRef.current.focus();
      }
    }, [currentIndex, isFinished]);

    useEffect(() => {
      if (!success) return;
      const timer = setTimeout(() => setSuccess(0), 650);
      return () => clearTimeout(timer);
    }, [success]);

    function completeCurrentWord() {
      if (!currentWord) return;
      const stats = localStatsRef.current;
      const nextIndex = currentIndex + 1;
      const newScore = stats.score + 10;

      stats.score = newScore;
      stats.currentIndex = nextIndex;

      setTyped('');
      prevTypedRef.current = '';
      setShakeCount(0);
      setSuccess(nextIndex);
      if (soundEnabled) VB.playCorrect();

      const payload = {
        score: newScore,
        currentIndex: nextIndex,
        mistakes: stats.mistakes,
        keystrokes: stats.keystrokes,
        correctKeystrokes: stats.correctKeystrokes,
        struggledWordIds: Array.from(stats.struggledWordIds),
      };

      if (nextIndex >= words.length) {
        onFinishAll(payload);
      } else {
        onProgress(payload);
      }
    }

    function handleInputChange(e) {
      if (!currentWord || isFinished) return;
      const nextVal = e.target.value;
      const prevVal = prevTypedRef.current;
      const target = currentWord.en;
      const targetLower = target.toLowerCase();
      const nextLower = nextVal.toLowerCase();
      const prevLower = prevVal.toLowerCase();

      const stats = localStatsRef.current;

      // Handle manual mode where trailing space or Enter submits
      if (
        !autoAdvance &&
        nextVal.endsWith(' ') &&
        nextVal.slice(0, -1).trim().toLowerCase() === targetLower
      ) {
        stats.keystrokes += 1;
        completeCurrentWord();
        return;
      }

      if (nextVal.length > prevVal.length) {
        const addedLen = nextVal.length - prevVal.length;
        stats.keystrokes += addedLen;

        if (targetLower.startsWith(nextLower)) {
          stats.correctKeystrokes += addedLen;
          onLiveKeys(stats.correctKeystrokes);
        } else {
          // User typed a wrong character
          const hadValidPrefixBefore = targetLower.startsWith(prevLower);
          if (hadValidPrefixBefore || nextVal.length > prevVal.length) {
            stats.mistakes += 1;
            stats.struggledWordIds.add(currentWord.id);
            setShakeCount((c) => c + 1);
            onProgress({
              score: stats.score,
              currentIndex,
              mistakes: stats.mistakes,
              keystrokes: stats.keystrokes,
              correctKeystrokes: stats.correctKeystrokes,
              struggledWordIds: Array.from(stats.struggledWordIds),
            });
          }
        }
      }

      setSuccess(0);
      setTyped(nextVal);
      prevTypedRef.current = nextVal;

      if (autoAdvance && nextLower === targetLower) {
        completeCurrentWord();
      }
    }

    function handleKeyDown(e) {
      if (!autoAdvance && e.key === 'Enter' && currentWord) {
        e.preventDefault();
        if (typed.trim().toLowerCase() === currentWord.en.toLowerCase()) {
          completeCurrentWord();
        } else {
          setShakeCount((c) => c + 1);
        }
      }
    }

    if (!currentWord) return null;
    const target = currentWord.en;
    const typedLower = typed.toLowerCase();
    const targetLower = target.toLowerCase();
    let matched = 0;
    while (matched < typed.length && matched < target.length && typedLower[matched] === targetLower[matched]) matched++;
    const mismatch = typed.length > matched;
    const complete = typedLower === targetLower;
    const prompt = autoAdvance ? 'Tự chuyển từ khi gõ đúng' : 'Nhấn Enter hoặc phím cách để chuyển từ';

    return h(VB.WordCard, { word: currentWord, index: currentIndex, total: words.length,
      points: 10, inputRef, wrong: success ? 0 : shakeCount, success },
      h('div', { className: 'vb-prompt' },
        h('h2', { className: 'vb-target', lang: 'en', 'aria-label': target },
          target.split('').map((ch, i) => h('span', {
            key: i, className: i < matched ? 'vb-hit' : i < typed.length ? 'vb-miss' : '',
          }, i === matched && !mismatch && h('i', { className: 'vb-caret' }), ch))),
        h('p', null, currentWord.vi),
        currentWord.note && h('small', null, currentWord.note)),
      h('input', { ...VB.answerProps, ref: inputRef, value: typed, onChange: handleInputChange,
        onKeyDown: handleKeyDown, 'aria-invalid': mismatch, 'aria-label': 'Gõ từ tiếng Anh',
        placeholder: 'Gõ từ tiếng Anh' }),
      h('div', { className: 'vb-guidance', role: 'status' },
        (mismatch || success || complete) && h(VB.Icon, { name: mismatch ? 'xCircle' : 'checkCircle' }),
        mismatch ? 'Sai ký tự. Xóa để sửa lại.' : success ? 'Đúng, +10 điểm' : prompt),
      h('small', null, 'Số lỗi · ' + (localPlayer.mistakes || 0))
    );
  };
})(window);
