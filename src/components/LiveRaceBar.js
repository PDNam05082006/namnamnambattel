(function (global) {
  const VB = global.VB;
  const h = VB.h;
  VB.modeTitles = {
    listening: 'Nghe và gõ',
    memory_spelling: 'Trí nhớ và chính tả',
    en_to_vi_meaning: 'Dịch nghĩa Anh–Việt',
  };

  function meter(value, max, label, variant = '') {
    return h('div', {
      className: 'vb-meter ' + variant, role: 'progressbar', 'aria-label': label,
      'aria-valuenow': value, 'aria-valuemax': max,
    }, h('div', { style: { width: Math.min(100, 100 * value / max) + '%' } }));
  }

  function track(player, total, self, bonus) {
    const done = player.currentIndex || 0;
    const label = self ? 'Bạn' : 'Đối thủ';
    return h('div', null,
      h('div', { className: 'vb-track-label' },
        h('strong', null, player.name === label ? label : label + ' · ' + player.name,
          !player.connected && ' (mất kết nối)', bonus && ' (+20 điểm về đích)'),
        h('span', null, done + '/' + total + ' · ' + player.score + ' điểm')),
      meter(done, total, label, self ? '' : 'vb-rival'));
  }

  function streak(words, index, struggled) {
    const errors = new Set(struggled);
    if (errors.has(words[index]?.id)) return 0;
    let start = index;
    while (start && !errors.has(words[start - 1].id)) start--;
    return index - start;
  }

  VB.GameBoard = function GameBoard({ roomState, role, elapsedMs, remainingMs, soundEnabled,
    onProgress, onFinishAll, onFinishEarly, feedback, onFeedback }) {
    const { players, settings, words, speedBonusWinner, isSolo } = roomState;
    const self = role === 'guest' ? 'guest' : 'host';
    const rival = role === 'guest' ? 'host' : 'guest';
    const player = players[self];
    const other = !isSolo && players[rival];
    const index = player.currentIndex || 0;
    const total = words.length;
    const retry = index >= total && VB.hasRetry(player);
    const finished = !!player.finishedAt || (index >= total && !retry);
    const timed = settings.timeLimitSec > 0;
    const urgent = timed && remainingMs < 5000;
    const combo = React.useMemo(() => streak(words, index, player.struggledWordIds),
      [words, index, player.struggledWordIds]);
    function stat(label, value, cls = '') {
      return h('div', { className: 'vb-tile vb-stat vb-tile-enter ' + cls },
          h('span', null, label), h('strong', null, value));
    }

    return h('section', { className: 'vb-arena' },
      other && h('div', { className: 'vb-tile vb-tracks vb-tile-enter' },
        track(player, total, true, speedBonusWinner === self),
        track(other, total, false, speedBonusWinner === rival)),
      h('div', { className: 'vb-scoreboard' },
        stat('Điểm', player.score || 0),
        h('div', { className: 'vb-tile-dark vb-tile-enter vb-timer' },
          h('div', { className: 'vb-track-label' },
            h('h1', null, VB.modeTitles[settings.mode]),
            h('strong', { role: 'timer', 'aria-label': timed ? 'Còn lại' : 'Đã chơi' },
              h(VB.Icon, { name: urgent ? 'alertCircle' : 'clock' }),
              VB.formatClock(timed ? remainingMs : Math.floor(elapsedMs / 1000) * 1000))),
          timed ? meter(remainingMs, settings.timeLimitSec * 1000, 'Thời gian còn lại', urgent ? 'vb-urgent' : '')
            : meter(index, total, 'Tiến độ')),
        stat('Combo', '×' + combo, 'vb-combo')),
      feedback ? h('div',{className:'vb-feedback-space'}) : finished ? h('section', { className: 'vb-tile-dark vb-ready', role: 'status' },
        h(VB.Icon, { name: 'checkCircle', size: 40 }), h('h2', null, player.castle?.hp===0 ? 'Lâu đài đã thất thủ!' : 'Hoàn thành!'),
        other && h('p', null, other.connected ? 'Đang chờ đối thủ hoàn thành' : 'Đối thủ đã mất kết nối'))
        : h('div', { className: 'vb-tile-enter vb-round' },
            h(settings.mode==='combined'?VB.Combined:VB.PracticeRound, { world:roomState.world,key: retry?'retry-'+player.retryIndex:index, retry, onFeedback, words, match:isSolo?null:roomState.matchSeq, localPlayer: player, settings, soundEnabled, onProgress, onFinishAll })),
      h('div', { className: 'vb-metrics' },
        stat('Độ chính xác', index ? VB.wordAccuracy(player) + '%' : '—'),
        stat(retry?'Cần ôn lại':'Từ còn lại', retry?player.retryQueue.length-(player.retryIndex||0):total-index)),
      (isSolo || (other && !other.connected && finished)) &&
        h('button', { type: 'button', className: 'vb-end', onClick: onFinishEarly },
          isSolo ? 'Kết thúc sớm và xem kết quả' : 'Xem kết quả ngay', h(VB.Icon, { name: 'arrowRight' }))
    );
  };

  let audio;
  VB.playCorrect = function () {
    if (!global.AudioContext || VB.soundVolume===0) return;
    try {
      audio = audio || new AudioContext();
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const now = audio.currentTime;
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.055 * (VB.soundVolume ?? 100)/100, now);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      tone.connect(volume).connect(audio.destination);
      tone.start(now);
      tone.stop(now + 0.16);
    } catch (_) { /* Audio can be unavailable in a restricted browser. */ }
  };

  VB.WordCard = function WordCard({ word, index, total, points, retry, inputRef, wrong, success, listening, fishing, restaurant, pet, children }) {
    const panel = React.useRef(null);
    React.useEffect(() => {
      if (!wrong && !success) return;
      const style = getComputedStyle(panel.current);
      const base = style.getPropertyValue('--bg-tile');
      const flash = style.getPropertyValue(success ? '--bg-correct' : '--bg-wrong');
      const frames = { backgroundColor: [flash, base] };
      if (wrong && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        frames.transform = [0, -5, 4, -3, 2, 0].map(x => 'translateX(' + x + 'px)');
      }
      const animation = panel.current.animate(frames, { duration: success ? 150 : 200, easing: 'ease-out' });
      return () => animation.cancel();
    }, [wrong, success]);

    return h('section', { className: 'vb-tile vb-word-card'+(restaurant?' cafe-round':''), ref: panel,
      onClick: e => { if (!e.target.closest('button,input')) inputRef.current?.focus(); } },
      h('div', { className: 'vb-card-head' },
        h('span', null, retry ? 'Cơ hội cuối · '+(index+1)+'/'+total : 'Từ ' + (index + 1) + '/' + total + ' · ' + points + ' điểm'),
        !restaurant&&!fishing&&h(VB.Pet,{id:pet}),
        !listening && h('button', { type: 'button', 'aria-label': 'Nghe phát âm',
          onClick: () => { VB.speakEnglish(word.en); inputRef.current?.focus(); } },
          h(VB.Icon, { name: 'volume2', size: 22 }))),
      children);
  };

  VB.answerProps = {
    type: 'text', autoFocus: true, autoCapitalize: 'none', autoCorrect: 'off',
    autoComplete: 'off', spellCheck: false, className: 'vb-input vb-answer',
  };
})(window);
