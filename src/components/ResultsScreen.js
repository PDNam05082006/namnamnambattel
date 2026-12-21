(function (VB) {
  const h = VB.h;
  const icon = (name, size = 20) => h(VB.Icon, { name, size });
  const badge = () => h('span', { className: 'result-record' }, icon('award', 16), 'Kỷ lục mới');

  function Review({ words, player, arena, entry }) {
    const [all, setAll] = React.useState(false);
    const missed = new Set(player.struggledWordIds);
    const skipped = new Set(player.skippedWordIds);
    const hinted = new Set(player.hintedWordIds);
    const errors = arena?.mistakes;
    function label(word, i) {
      if (i>=player.currentIndex) return 'Chưa làm';
      if (skipped.has(word.id)) return 'Bỏ qua';
      if (player.errors?.[word.id]?.corrected) return 'Đã sửa đúng';
      if (hinted.has(word.id)) return 'Dùng gợi ý';
      if (errors?.has(word.id)) return 'Gõ sai';
      if (missed.has(word.id)) return errors ? 'Chưa ra đòn' : 'Trả lời sai';
      return '';
    }
    const entries = words.map((word, i) => ({ word, status: label(word,i) }));
    const selected=new Set(entry.words);
    const review=entries.filter(({word})=>selected.has(word));
    return h('section', { className: 'vb-tile result-review vb-tile-enter' },
      h('div', { className: 'result-bar' },
        h('h2', null, icon('bookOpen'), all ? 'Tất cả từ' : 'Từ cần ôn', ' · ', all ? words.length : review.length),
        h('button', { className: 'vb-btn-secondary', onClick: () => setAll(!all) }, all ? 'Xem từ cần ôn' : 'Xem tất cả')),
      review.length>0 && h(VB.ReviewLaunch,{entry}),
      !all && !review.length && h('p', null, player.currentIndex ? 'Bạn không có từ nào cần ôn trong lượt này.' : 'Bạn chưa hoàn thành từ nào.'),
      h('ul', null, (all ? entries : review).map(({ word, status }) =>
        h('li', { key: word.id },
          h('button', { onClick: () => VB.speakEnglish(word.en), 'aria-label': 'Nghe phát âm ' + word.en }, icon('volume2')),
          h('strong', { lang: 'en' }, word.en), h('span', null, word.vi,
            h('small',{style:{display:'block'}},[word.phonetic,word.note,word.example].filter(Boolean).join(' · ')),
            (player.errors?.[word.id]||arena?.answers?.[word.id]) && h(VB.Correction,{error:player.errors?.[word.id]||arena?.answers?.[word.id]})),
          h('small', null, status || 'Đúng')))));
  }

  VB.ResultsScreen = function ResultsScreen({ roomState, role, onRematch, onLeaveRoom, arenaResult: arena }) {
    const { players, words, settings, battle, isSolo, soloRecordInfo: info, leaver } = roomState;
    const side = role === 'guest' ? 'guest' : 'host';
    const rival = side === 'host' ? 'guest' : 'host';
    const me = players[side];
    const other = players[rival];
    const pvp = arena && !isSolo;
    const outcome = arena || (isSolo ? { winner: side } : VB.determineWinner(players.host, players.guest));
    const early=roomState.endReason==='EARLY_EXIT', timed=roomState.endReason==='TIMEOUT';
    const won = !early && !timed && outcome.winner === side;
    const [entry]=React.useState(()=>({
      date:Date.now(),name:me.name,fileMeta:roomState.fileMeta,settings,
      words:VB.reviewWords(words,me,arena?.mistakes),pool:roomState.pool||words
    }));
    const [storageError,setStorageError]=React.useState(false);
    React.useEffect(()=>{
      if(!settings.review)VB.storeProgress(words,Math.min(words.length, me.currentIndex || 0));
      if(entry.words.length||settings.review){
        const old=VB.readData('reviews',[]);
        setStorageError(!VB.writeData('reviews',[entry,...old.filter(r=>r.date!==entry.date)].slice(0,10)));
      }
    },[entry]);
    const title = early?'Bạn đã kết thúc ván chơi sớm':timed?'Hết thời gian!':
      settings.review&&!entry.words.length&&me.currentIndex===words.length?'Tuyệt vời! Bạn đã ôn đúng tất cả từ vựng.':
      isSolo && !arena ? 'Chúc mừng! Bạn đã hoàn thành' : won ? 'Bạn thắng!'
      : !outcome.winner || outcome.winner === 'draw' ? 'Hòa' : isSolo ? 'Quỷ Lửa thắng' : 'Đối thủ thắng';
    const request = players.guest?.rematchRequested;
    const waiting = side === 'guest' && request;
    const previous = info?.previousBest;
    const count = Math.min(words.length, me.currentIndex || 0);
    const correct=pvp?battle[side].strikes||0:arena?me.correctKeystrokes:me.correctCount||0;
    const combo = pvp ? battle[side].best : VB.longestCombo(me, words);
    const wpm = p => VB.calculateWPM(p.correctKeystrokes, p.elapsedMs);
    const acc = p => p.correctKeystrokes || p.mistakes ? VB.calculateAccuracy(p.correctKeystrokes, p.mistakes) : null;
    const rate = p => acc(p) == null ? '—' : acc(p) + '%';
    const record = (key, n) => previous && n > (previous[key] || 0);
    const summary = leaver ? 'Đối thủ đã rời phòng.'
      : arena ? 'Máu còn lại · Bạn ' + arena.mine + ' · ' + (isSolo ? 'Quỷ Lửa ' : 'Đối thủ ') + arena.theirs
      : outcome.reason === 'time' ? 'Hai bên bằng điểm. Người hoàn thành nhanh hơn thắng.'
      : outcome.reason === 'accuracy' ? 'Độ chính xác quyết định kết quả.'
      : null;

    React.useEffect(() => {
      if (won && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) VB.fireConfetti();
    }, []);

    function metric(symbol, label, value, best) {
      return h('div', { className: 'vb-tile vb-tile-enter result-metric' },
        h('h2', null, icon(symbol), label), h('strong', null, value), best && badge());
    }
    function comparison(id) {
      const p = players[id];
      return h('div', { className: 'result-player' },
        h('div', null, h(VB.Chibi, { look: VB.cleanLook(p.look), portrait: true }),
          h('strong', null, p.name, id === side && ' (bạn)'), outcome.winner === id && icon('trophy')),
        h('b', null, p.score + ' điểm'),
        h('p', null, arena ? battle[id].hp + ' máu · ' + (battle[id].strikes || 0) + ' lượt ra đòn · Combo ×' + battle[id].best
          : rate(p) + ' chính xác · ' + wpm(p) + ' WPM · ' + VB.formatDuration(p.elapsedMs)),
        !arena && h('p', null, p.mistakes + ' lỗi · ' + p.hintsUsed + ' gợi ý · ' + p.skippedCount + ' lần bỏ qua'));
    }

    return h('section', { className: 'results' },
      h('section', { className: 'vb-tile-dark vb-tile-enter result-hero' },
        h('div', null,
          h('p', null, icon(won ? 'trophy' : 'award'), VB.modeTitles[settings.mode]),
          h('h1', { role: 'status' }, title),
          h('div', { className: 'result-score' }, h('strong', null, me.score), ' điểm', info?.isNewRecord && badge()),
          timed && !isSolo && h('p',null,!outcome.winner||outcome.winner==='draw'?'Hòa':outcome.winner===side?'Bạn thắng!':'Đối thủ thắng'),
          summary && h('p', null, summary),
          h('p',null,count+'/'+words.length+' từ · '+VB.formatDuration(me.elapsedMs)),
          h('p',null,correct+' '+(pvp?'lượt ra đòn':'đúng')+' · '+(pvp?(count-correct)+' chưa ra đòn':(count-correct-(me.skippedCount||0))+' sai · '+(me.skippedCount||0)+' bỏ qua')+' · '+(words.length-count)+' chưa làm'),
          !arena&&h('p',null,me.mistakes+' lỗi chính tả',settings.mode==='speed_typing'&&me.keystrokes>0?' · Chính xác phím '+Math.round(100*(1-me.keyErrors/me.keystrokes))+'%':''),
          (early||settings.review||me.selfAccepted||timed)&&h('p',null,'Ván này không xét kỷ lục.'),
          storageError&&h('p',{role:'alert'},'Không lưu được lịch sử ôn trên máy này.'),
          roomState.endReason==='KNOCKOUT'&&h('p',null,'Trận đấu kết thúc khi hết máu. Chưa đủ số từ để xét kỷ lục.'),
          info?.record && h('p', null, 'Kỷ lục cá nhân · ' + info.record.bestScore + ' điểm')),
        h(VB.Chibi, { look: VB.cleanLook(me.look), pose: won ? 'victory' : '' })),
      h('div', { className: 'result-metrics' },
        arena ? metric('swords', pvp ? 'Lượt ra đòn' : 'Câu đúng', (pvp ? battle[side].strikes || 0 : me.correctKeystrokes) + '/' + count)
          : metric('zap', 'Tốc độ gõ', wpm(me) + ' WPM', record('bestWpm', wpm(me))),
        pvp ? metric('target', 'Sát thương', 100 - arena.theirs)
          : metric('target', 'Độ chính xác', rate(me), record('bestAccuracy', acc(me))),
        metric('award', 'Combo dài nhất', '×' + combo, record('bestCombo', combo))),
      !isSolo && h('section', { className: 'vb-tile result-compare vb-tile-enter', 'aria-label': 'So sánh hai người chơi' },
        comparison(side), comparison(rival)),
      h('div', { className: 'result-actions' },
        !isSolo && side === 'host' && request && h('p', { role: 'status' }, 'Đối thủ muốn chơi lại.'),
        h('button', { className: 'vb-btn-secondary', onClick: onLeaveRoom }, icon('logOut'), 'Về trang chủ'),
        (isSolo || !arena || other.connected) && h('button', { className: 'vb-btn-primary', disabled: waiting, onClick: onRematch },
          icon('rotateCcw'), waiting ? 'Đang chờ chủ phòng' : 'Chơi lại')),
      h(Review, { words, player: me, arena, entry }));
  };
})(window.VB);
