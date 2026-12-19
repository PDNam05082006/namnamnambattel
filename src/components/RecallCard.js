(function (global) {
  const VB = global.VB;
  const h = VB.h;

  VB.RecallCard = function RecallCard({
    word, index, total, inputRef, typed, setTyped, wrongMsg, setWrongMsg, shakeCount,
    feedbackState, potentialPoints, canHint, handleHint, handleSkip, handleSubmit,
    memory, revealedIndices, wordPartsCount, nonSpaceTotal, strictAccents, maskedHint,
  }) {
    const composing = React.useRef(false);
    const [preview, setPreview] = React.useState(!!memory);
    React.useEffect(() => {
      if (!memory) return;
      const timer = setTimeout(() => setPreview(false), 2000);
      return () => clearTimeout(timer);
    }, [memory]);

    const correct = feedbackState?.type === 'correct';
    const placeholder = memory ? 'Gõ lại từ tiếng Anh' : 'Gõ nghĩa tiếng Việt';
    const showWord = !memory || preview || !!feedbackState;
    const masked = memory && !showWord && word.en.split('').map((ch, i) =>
      ch === ' ' ? ' ' : revealedIndices.includes(i) ? ch : typed.trimStart()[i] || '_'
    ).join('');
    const instruction = memory
      ? (preview ? 'Ghi nhớ từ này' : (wordPartsCount > 1 ? wordPartsCount + ' từ · ' : '') + nonSpaceTotal + ' chữ cái')
      : (strictAccents ? 'Nhập đúng dấu tiếng Việt' : 'Chấm thoáng từ 80% hoặc không dấu');

    return h(VB.WordCard, { word, index, total, inputRef, points: potentialPoints,
      wrong: wrongMsg ? shakeCount : 0, success: correct },
      h('div', { className: 'vb-prompt' },
        h('h2', { className: 'vb-target' + (memory && preview && !feedbackState ? ' vb-memorize' : ''), lang: 'en' },
          showWord ? word.en : masked),
        memory && h('p', null, word.vi),
        word.note && (!memory || feedbackState) && h('small', null, word.note),
        maskedHint && !feedbackState && h('p', { className: 'font-mono-code' }, maskedHint),
        !feedbackState && h('small', null, instruction)),
      feedbackState
        ? h('div', { role: 'status', className: 'vb-verdict' },
            h('div', { className: 'vb-guidance' },
              h(VB.Icon, { name: correct ? 'checkCircle' : 'skipForward' }),
              correct ? 'Đúng, +' + feedbackState.points + ' điểm' +
                (feedbackState.matchKind === 'flexible' ? ' (chấm thoáng)' : '') : 'Đã bỏ qua'),
            !memory && h('strong', null, word.vi))
        : h('form', { onSubmit: handleSubmit },
            h('input', { ...VB.answerProps, ref: inputRef, value: typed, placeholder,
              'aria-label': placeholder, 'aria-invalid': !!wrongMsg,
              onCompositionStart: () => { composing.current = true; },
              onCompositionEnd: () => { composing.current = false; },
              onKeyDown: e => {
                if (e.key === 'Enter' && (composing.current || e.nativeEvent.isComposing || e.keyCode === 229)) {
                  e.preventDefault();
                }
              },
              onChange: e => {
                setPreview(false);
                setTyped(e.target.value);
                if (wrongMsg) setWrongMsg('');
              },
            }),
            wrongMsg && h('p', { role: 'alert', className: 'vb-guidance' }, h(VB.Icon, { name: 'xCircle' }), wrongMsg),
            h('div', { className: 'vb-commands' },
              h('button', { type: 'button', className: 'vb-btn-secondary', disabled: !canHint,
                onClick: () => { setPreview(false); handleHint(); } },
                h(VB.Icon, { name: 'lightbulb' }), 'Gợi ý'),
              h('button', { type: 'button', className: 'vb-btn-secondary', onClick: handleSkip },
                h(VB.Icon, { name: 'skipForward' }), 'Bỏ qua'),
              h('button', { type: 'submit', className: 'vb-btn-primary' },
                'Kiểm tra', h(VB.Icon, { name: 'arrowRight' }))))
    );
  };
})(window);
