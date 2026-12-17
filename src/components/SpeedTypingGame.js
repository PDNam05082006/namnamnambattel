(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useEffect, useRef } = React;
  const h = VB.h;

  VB.SpeedTypingGame = function SpeedTypingGame({
    words,
    localPlayer,
    settings,
    elapsedMs,
    speedBonusWinner,
    role,
    onProgress,
    onFinishAll,
  }) {
    const [typed, setTyped] = useState('');
    const [shakeCount, setShakeCount] = useState(0);
    const [flashSuccess, setFlashSuccess] = useState(false);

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

    function focusInput() {
      if (inputRef.current) inputRef.current.focus();
    }

    function completeCurrentWord() {
      if (!currentWord) return;
      const stats = localStatsRef.current;
      const nextIndex = currentIndex + 1;
      const newScore = stats.score + 10;

      stats.score = newScore;
      stats.currentIndex = nextIndex;

      setTyped('');
      prevTypedRef.current = '';
      setFlashSuccess(true);
      setTimeout(() => setFlashSuccess(false), 320);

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

    if (isFinished) {
      const wpm = VB.calculateWPM(localPlayer.correctKeystrokes, localPlayer.elapsedMs || elapsedMs);
      const acc = VB.calculateAccuracy(localPlayer.correctKeystrokes, localPlayer.mistakes);
      return h(
        'div',
        {
          className:
            'bg-white rounded-3xl border border-emerald-200 shadow-sm p-8 text-center space-y-4 animate-pop-in',
        },
        h(
          'div',
          {
            className:
              'w-16 h-16 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center',
          },
          h(VB.Icon, { name: 'checkCircle', size: 32 })
        ),
        h(
          'h2',
          { className: 'text-2xl font-extrabold text-slate-900' },
          'Bạn đã hoàn thành tất cả từ!'
        ),
        speedBonusWinner === role &&
          h(
            'div',
            {
              className:
                'inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-bold text-sm',
            },
            h(VB.Icon, { name: 'zap', size: 16 }),
            'Tuyệt vời! Bạn về đích đầu tiên (+20 điểm thưởng)'
          ),
        h(
          'div',
          { className: 'grid grid-cols-3 gap-3 max-w-md mx-auto pt-2' },
          h(
            'div',
            { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
            h('p', { className: 'text-xs text-slate-500' }, 'Điểm'),
            h('p', { className: 'text-xl font-black text-indigo-600' }, localPlayer.score)
          ),
          h(
            'div',
            { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
            h('p', { className: 'text-xs text-slate-500' }, 'Tốc độ'),
            h('p', { className: 'text-xl font-black text-slate-900' }, `${wpm} WPM`)
          ),
          h(
            'div',
            { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
            h('p', { className: 'text-xs text-slate-500' }, 'Chính xác'),
            h('p', { className: 'text-xl font-black text-emerald-600' }, `${acc}%`)
          )
        ),
        role !== 'solo' &&
          h(
            'p',
            { className: 'text-sm text-slate-500 pt-2 animate-pulse' },
            'Đang chờ đối thủ hoàn thành để tổng kết trận đấu...'
          )
      );
    }

    // Compute prefix match & mismatch range for real-time highlighting
    const target = currentWord.en;
    const targetLower = target.toLowerCase();
    const typedLower = typed.toLowerCase();
    let matchLen = 0;
    while (
      matchLen < typedLower.length &&
      matchLen < targetLower.length &&
      typedLower[matchLen] === targetLower[matchLen]
    ) {
      matchLen++;
    }
    const hasMismatch = typedLower.length > matchLen;

    return h(
      'div',
      {
        onClick: focusInput,
        className:
          'bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-5 cursor-text transition-shadow ' +
          (flashSuccess ? 'animate-success-flash border-emerald-400' : ''),
      },
      // Top meta
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2' },
        h(
          'div',
          { className: 'flex items-center gap-2' },
          h(
            'span',
            {
              className:
                'px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold',
            },
            `Từ ${currentIndex + 1} / ${words.length}`
          ),
          flashSuccess &&
            h(
              'span',
              {
                className:
                  'px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold animate-pop-in',
              },
              '✓ +10đ'
            )
        ),
        h(
          'div',
          { className: 'flex items-center gap-2' },
          h(
            'span',
            { className: 'text-xs text-slate-400 font-medium' },
            autoAdvance ? 'Tự động chuyển từ khi gõ đúng' : 'Gõ xong nhấn Enter / Space'
          ),
          h(
            'button',
            {
              type: 'button',
              tabIndex: -1,
              onClick: (e) => {
                e.stopPropagation();
                VB.speakEnglish(currentWord.en);
                focusInput();
              },
              className:
                'p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 transition-colors',
              title: 'Nghe phát âm từ này',
            },
            h(VB.Icon, { name: 'volume2', size: 16 })
          )
        )
      ),

      // Target English Word with per-character coloring
      h(
        'div',
        {
          key: 'shake-' + shakeCount,
          className:
            'text-center space-y-3 py-2 ' + (shakeCount > 0 && hasMismatch ? 'animate-shake' : ''),
        },
        h(
          'div',
          {
            className:
              'font-mono-code text-3xl sm:text-5xl font-bold tracking-wide flex flex-wrap items-center justify-center gap-x-0.5 gap-y-2 select-none',
          },
          target.split('').map((ch, idx) => {
            const isSpace = ch === ' ';
            let cls = 'text-slate-300 border-b-2 border-transparent';

            if (idx < matchLen) {
              cls = 'text-emerald-600 bg-emerald-50 border-b-2 border-emerald-500 rounded-md';
            } else if (hasMismatch && idx < typed.length) {
              cls = 'text-rose-700 bg-rose-100 border-b-2 border-rose-500 rounded-md';
            } else if (!hasMismatch && idx === matchLen) {
              cls = 'text-slate-900 bg-indigo-50/70 border-b-2 border-indigo-600 rounded-t-md';
            } else {
              cls = 'text-slate-400';
            }

            return h(
              'span',
              {
                key: idx,
                className:
                  'inline-flex items-center justify-center px-0.5 transition-colors duration-75 ' +
                  (isSpace ? 'min-w-[0.45em] mx-0.5 ' : '') +
                  cls,
              },
              isSpace ? '\u00A0' : ch
            );
          })
        ),

        // Vietnamese meaning & Note
        h(
          'div',
          { className: 'space-y-1 pt-2' },
          h(
            'p',
            { className: 'text-lg sm:text-xl font-bold text-slate-800' },
            currentWord.vi
          ),
          currentWord.note &&
            h('p', { className: 'text-xs sm:text-sm text-slate-400 font-mono' }, currentWord.note)
        )
      ),

      // Typing Input
      h(
        'div',
        { className: 'max-w-lg mx-auto space-y-2' },
        h('input', {
          ref: inputRef,
          type: 'text',
          value: typed,
          onChange: handleInputChange,
          onKeyDown: handleKeyDown,
          autoFocus: true,
          autoCapitalize: 'none',
          autoCorrect: 'off',
          autoComplete: 'off',
          spellCheck: false,
          placeholder: 'Gõ từ tiếng Anh ở đây...',
          className:
            'w-full px-5 py-4 rounded-2xl border-2 text-center font-mono-code text-xl sm:text-2xl font-bold outline-none transition-all ' +
            (hasMismatch
              ? 'border-rose-500 bg-rose-50 text-rose-700 focus:ring-4 focus:ring-rose-100'
              : 'border-indigo-300 bg-slate-50/60 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100'),
        }),
        h(
          'div',
          { className: 'flex items-center justify-between text-xs px-1' },
          hasMismatch
            ? h(
                'span',
                { className: 'text-rose-600 font-bold' },
                'Sai ký tự! Hãy xóa (Backspace) để sửa lại.'
              )
            : h(
                'span',
                { className: 'text-slate-400' },
                'Ô nhập tự động focus — cứ gõ liên tục!'
              ),
          h(
            'span',
            { className: 'text-slate-500 font-semibold' },
            `Lỗi: ${localPlayer.mistakes || 0}`
          )
        )
      )
    );
  };
})(window);
