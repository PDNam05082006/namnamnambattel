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
    elapsedMs,
    onProgress,
    onFinishAll,
  }) {
    const [typed, setTyped] = useState('');
    const [hintCount, setHintCount] = useState(0);
    const [shakeCount, setShakeCount] = useState(0);
    const [wrongMsg, setWrongMsg] = useState('');
    const [feedbackState, setFeedbackState] = useState(null);

    const inputRef = useRef(null);
    const composingRef = useRef(false);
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
            ? 'Chưa đúng nghĩa (hoặc sai dấu tiếng Việt). Hãy thử lại hoặc bấm Gợi ý!'
            : 'Chưa khớp nghĩa tiếng Việt! Hãy thử lại hoặc bấm Gợi ý.'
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

    if (isFinished) {
      const wpm = VB.calculateWPM(localPlayer.correctKeystrokes, localPlayer.elapsedMs || elapsedMs);
      const acc = VB.calculateAccuracy(localPlayer.correctKeystrokes, localPlayer.mistakes);
      return h(
        'div',
        {
          className:
            'bg-white rounded-3xl border border-emerald-200 shadow-sm p-6 sm:p-8 text-center space-y-4 animate-pop-in',
        },
        h(
          'div',
          {
            className:
              'w-16 h-16 mx-auto rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center',
          },
          h(VB.Icon, { name: 'checkCircle', size: 32 })
        ),
        h(
          'h2',
          { className: 'text-2xl font-extrabold text-slate-900' },
          'Bạn đã hoàn thành phần thi dịch nghĩa!'
        ),
        h(
          'div',
          { className: 'grid grid-cols-3 gap-3 max-w-md mx-auto pt-2' },
          h(
            'div',
            { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
            h('p', { className: 'text-xs text-slate-500' }, 'Điểm'),
            h('p', { className: 'text-xl font-black text-sky-600' }, localPlayer.score)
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
        h(
          'p',
          { className: 'text-sm text-slate-500 pt-2 animate-pulse' },
          'Đang chờ đối thủ hoàn thành để tổng kết...'
        )
      );
    }

    const primaryVi =
      (currentWord.viAccepted && currentWord.viAccepted[0]) || currentWord.vi || '';
    const nonSpaceTotal = primaryVi.replace(/\s+/g, '').length;
    const potentialPoints = calcPointsForHints(hintCount);
    const canHint = !feedbackState && hintCount < Math.max(1, nonSpaceTotal - 1);
    const maskedHint = buildMaskedViHint(primaryVi, hintCount);

    return h(
      'div',
      {
        onClick: focusInput,
        className:
          'bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-7 space-y-5',
      },
      // Top row
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2' },
        h(
          'div',
          { className: 'flex flex-wrap items-center gap-2' },
          h(
            'span',
            {
              className:
                'px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold',
            },
            `Từ ${currentIndex + 1} / ${words.length}`
          ),
          h(
            'span',
            {
              className:
                'px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold',
            },
            `Điểm câu này: +${potentialPoints}đ`
          ),
          h(
            'span',
            {
              className:
                'px-2.5 py-1 rounded-full text-[11px] font-semibold ' +
                (strictAccents
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-emerald-50 text-emerald-700'),
            },
            strictAccents ? 'Chấm đúng dấu' : 'Chấm thoáng (≥80%)'
          )
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: (e) => {
              e.stopPropagation();
              VB.speakEnglish(currentWord.en);
              focusInput();
            },
            className:
              'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs sm:text-sm font-bold transition-colors',
          },
          h(VB.Icon, { name: 'volume2', size: 16 }),
          'Nghe phát âm'
        )
      ),

      // English Word Display (Prominent)
      h(
        'div',
        { className: 'text-center space-y-1.5 py-1 sm:py-2' },
        h(
          'p',
          { className: 'text-xs font-bold uppercase tracking-wider text-slate-400' },
          'Nhập nghĩa tiếng việt của từ sau'
        ),
        h(
          'h2',
          {
            className:
              'font-mono-code text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight break-words',
          },
          currentWord.en
        ),
        currentWord.note &&
          h('p', { className: 'text-sm text-slate-500 font-mono' }, currentWord.note)
      ),

      // Hint strip (only shown after clicking Hint)
      maskedHint &&
        h(
          'div',
          {
            className:
              'max-w-lg mx-auto rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-center',
          },
          h(
            'p',
            { className: 'text-[11px] font-bold uppercase tracking-wider text-amber-700' },
            `Gợi ý (${hintCount} chữ cái)`
          ),
          h(
            'p',
            { className: 'font-mono text-base sm:text-lg font-bold text-amber-900 mt-0.5 tracking-wide' },
            maskedHint
          )
        ),

      // Feedback banner or Answer Form
      feedbackState
        ? h(
            'div',
            {
              className:
                'max-w-lg mx-auto rounded-2xl p-5 text-center space-y-1.5 animate-pop-in border ' +
                (feedbackState.type === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'),
            },
            h(
              'p',
              { className: 'text-xs font-bold uppercase tracking-wider' },
              feedbackState.type === 'correct'
                ? `✓ Chính xác! +${feedbackState.points} điểm` +
                    (feedbackState.matchKind === 'flexible' ? ' (Chấm thoáng)' : '')
                : 'Đã bỏ qua — Nghĩa tiếng Việt là:'
            ),
            h(
              'p',
              { className: 'text-xl sm:text-2xl font-extrabold' },
              feedbackState.word.vi
            )
          )
        : h(
            'form',
            { onSubmit: handleSubmit, className: 'max-w-lg mx-auto space-y-3.5' },
            h(
              'div',
              {
                key: 'vi-shake-' + shakeCount,
                className: shakeCount > 0 && wrongMsg ? 'animate-shake' : '',
              },
              h('input', {
                ref: inputRef,
                type: 'text',
                value: typed,
                onCompositionStart: () => {
                  composingRef.current = true;
                },
                onCompositionEnd: (e) => {
                  composingRef.current = false;
                  setTyped(e.target.value);
                },
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229)) {
                    e.preventDefault();
                  }
                },
                onChange: (e) => {
                  setTyped(e.target.value);
                  if (wrongMsg) setWrongMsg('');
                },
                autoFocus: true,
                autoCapitalize: 'sentences',
                autoCorrect: 'on',
                spellCheck: true,
                placeholder: 'Gõ nghĩa tiếng Việt (Telex/VNI) rồi nhấn Enter...',
                className:
                  'w-full px-4 sm:px-5 py-3.5 sm:py-4 rounded-2xl border-2 text-center text-lg sm:text-xl font-bold outline-none transition-all ' +
                  (wrongMsg
                    ? 'border-rose-500 bg-rose-50 text-rose-700 focus:ring-4 focus:ring-rose-100'
                    : 'border-sky-300 bg-slate-50/60 text-slate-900 focus:border-sky-600 focus:bg-white focus:ring-4 focus:ring-sky-100'),
              })
            ),
            wrongMsg &&
              h(
                'p',
                { className: 'text-center text-xs sm:text-sm font-bold text-rose-600' },
                wrongMsg
              ),
            h(
              'div',
              { className: 'flex flex-wrap items-center justify-between gap-2' },
              h(
                'div',
                { className: 'flex items-center gap-2' },
                h(
                  'button',
                  {
                    type: 'button',
                    disabled: !canHint,
                    onClick: (e) => {
                      e.stopPropagation();
                      handleHint();
                    },
                    className:
                      'inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 disabled:opacity-45 text-amber-800 border border-amber-200 text-xs sm:text-sm font-bold transition-colors',
                  },
                  h(VB.Icon, { name: 'lightbulb', size: 15 }),
                  'Gợi ý (+1 chữ cái)'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: (e) => {
                      e.stopPropagation();
                      handleSkip();
                    },
                    className:
                      'inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors',
                  },
                  h(VB.Icon, { name: 'skipForward', size: 15 }),
                  'Bỏ qua'
                )
              ),
              h(
                'button',
                {
                  type: 'submit',
                  className:
                    'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-sm transition-colors',
                },
                h(VB.Icon, { name: 'send', size: 15 }),
                'Gửi / Kiểm tra'
              )
            )
          )
    );
  };
})(window);
