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
    elapsedMs,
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
        setWrongMsg('Chưa chính xác! Hãy kiểm tra lại chính tả hoặc bấm Gợi ý.');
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
              'w-16 h-16 mx-auto rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center',
          },
          h(VB.Icon, { name: 'checkCircle', size: 32 })
        ),
        h(
          'h2',
          { className: 'text-2xl font-extrabold text-slate-900' },
          'Bạn đã hoàn thành phần thi chính tả!'
        ),
        h(
          'div',
          { className: 'grid grid-cols-3 gap-3 max-w-md mx-auto pt-2' },
          h(
            'div',
            { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
            h('p', { className: 'text-xs text-slate-500' }, 'Điểm'),
            h('p', { className: 'text-xl font-black text-violet-600' }, localPlayer.score)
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

    const targetChars = currentWord.en.split('');
    const nonSpaceTotal = targetChars.filter((c) => c !== ' ').length;
    const wordPartsCount = currentWord.en.trim().split(/\s+/).length;
    const potentialPoints = calcPointsForHints(revealedIndices.length);
    const canHint = !feedbackState && revealedIndices.length < Math.max(1, nonSpaceTotal - 1);

    // Group characters into space-separated words for clean visual placeholders
    const wordGroups = [];
    let currentGroup = [];
    targetChars.forEach((ch, absIdx) => {
      if (ch === ' ') {
        if (currentGroup.length) wordGroups.push(currentGroup);
        currentGroup = [];
      } else {
        currentGroup.push({ ch, absIdx });
      }
    });
    if (currentGroup.length) wordGroups.push(currentGroup);

    return h(
      'div',
      {
        onClick: focusInput,
        className:
          'bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5',
      },
      // Top row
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
          h(
            'span',
            {
              className:
                'px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-bold',
            },
            `Điểm câu này: +${potentialPoints}đ`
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
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs sm:text-sm font-bold transition-colors',
          },
          h(VB.Icon, { name: 'volume2', size: 16 }),
          'Nghe phát âm'
        )
      ),

      // Vietnamese Meaning
      h(
        'div',
        { className: 'text-center space-y-2 py-2' },
        h(
          'p',
          { className: 'text-xs font-bold uppercase tracking-wider text-slate-400' },
          'Nghĩa tiếng Việt'
        ),
        h(
          'h2',
          { className: 'text-2xl sm:text-3xl font-extrabold text-slate-900' },
          currentWord.vi
        ),
        h(
          'p',
          { className: 'text-xs text-slate-400 font-medium' },
          wordPartsCount > 1
            ? `Cụm ${wordPartsCount} từ • ${nonSpaceTotal} chữ cái`
            : `${nonSpaceTotal} chữ cái`
        )
      ),

      // Character Placeholders
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-center gap-x-5 gap-y-3 py-1' },
        wordGroups.map((group, gIdx) =>
          h(
            'div',
            { key: gIdx, className: 'flex flex-wrap items-center justify-center gap-1.5' },
            group.map(({ ch, absIdx }) => {
              const isRevealed = revealedIndices.includes(absIdx);
              const typedChar = typed.trimStart()[absIdx];
              const showChar = isRevealed
                ? ch
                : typedChar && typedChar !== ' '
                ? typedChar
                : '_';

              return h(
                'span',
                {
                  key: absIdx,
                  className:
                    'w-8 h-10 sm:w-10 sm:h-12 rounded-xl border-2 font-mono-code font-bold text-lg sm:text-xl flex items-center justify-center transition-all ' +
                    (isRevealed
                      ? 'bg-amber-50 border-amber-400 text-amber-800 shadow-sm'
                      : typedChar && typedChar !== ' '
                      ? 'bg-indigo-50/70 border-indigo-300 text-indigo-900'
                      : 'bg-slate-50 border-slate-200 text-slate-300'),
                },
                showChar
              );
            })
          )
        )
      ),

      // Feedback banner for Correct / Skip (1.5s reveal)
      feedbackState
        ? h(
            'div',
            {
              className:
                'max-w-lg mx-auto rounded-2xl p-5 text-center space-y-2 animate-pop-in border ' +
                (feedbackState.type === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'),
            },
            h(
              'p',
              { className: 'text-xs font-bold uppercase tracking-wider' },
              feedbackState.type === 'correct'
                ? `✓ Chính xác! +${feedbackState.points} điểm`
                : 'Đã bỏ qua — Đáp án đúng là:'
            ),
            h(
              'p',
              { className: 'font-mono-code text-2xl sm:text-3xl font-extrabold' },
              feedbackState.word.en
            ),
            feedbackState.word.note &&
              h(
                'p',
                { className: 'text-xs font-mono opacity-75' },
                feedbackState.word.note
              )
          )
        : h(
            'form',
            { onSubmit: handleSubmit, className: 'max-w-lg mx-auto space-y-4' },
            h(
              'div',
              { key: 'mem-shake-' + shakeCount, className: shakeCount > 0 && wrongMsg ? 'animate-shake' : '' },
              h('input', {
                ref: inputRef,
                type: 'text',
                value: typed,
                onChange: (e) => {
                  setTyped(e.target.value);
                  if (wrongMsg) setWrongMsg('');
                },
                autoFocus: true,
                autoCapitalize: 'none',
                autoCorrect: 'off',
                autoComplete: 'off',
                spellCheck: false,
                placeholder: 'Gõ từ tiếng Anh rồi nhấn Enter...',
                className:
                  'w-full px-5 py-4 rounded-2xl border-2 text-center font-mono-code text-xl sm:text-2xl font-bold outline-none transition-all ' +
                  (wrongMsg
                    ? 'border-rose-500 bg-rose-50 text-rose-700 focus:ring-4 focus:ring-rose-100'
                    : 'border-violet-300 bg-slate-50/60 text-slate-900 focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-100'),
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
              { className: 'flex flex-wrap items-center justify-between gap-2.5' },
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
                      'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 disabled:opacity-45 text-amber-800 border border-amber-200 text-xs sm:text-sm font-bold transition-colors',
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
                      'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors',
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
                    'px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm transition-colors',
                },
                'Kiểm tra (Enter)'
              )
            )
          )
    );
  };
})(window);
