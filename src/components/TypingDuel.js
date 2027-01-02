(function (global) {
  const VB = global.VB;
  const h = VB.h;
  const directions = {
    quiz: 'Chọn 1 trong 4 đáp án',
    en: 'Hiện tiếng Việt → Gõ tiếng Anh',
    vi: 'Hiện tiếng Anh → Gõ tiếng Việt',
  };

  VB.DuelDirection = function DuelDirection({ value = 'en', onChange }) {
    if (!onChange) return h('p', { className: 'duel-direction' }, directions[value]);
    return h('label', { className: 'duel-direction' }, 'Chiều dịch',
      h('select', { className: 'vb-input', value, onChange: e => onChange(e.target.value) },
        Object.entries(directions).map(([key, label]) => h('option', { key, value: key }, label))));
  };

  VB.matchesDuelAnswer = function (text, word, language) {
    if (!text.trim()) return false;
    if(language==='quiz')return text===word.vi;
    return language === 'vi'
      ? VB.checkVietnameseAnswer(text, word, true).matched
      : VB.matchesEnglish(word.en,text);
  };

  function ready(fighter) {
    return { hp: 100, hits: 0, combo: 0, best: 0, ...fighter, attack: 0 };
  }

  VB.nextDuelRound = function (previous) {
    return {
      round: previous ? previous.round + 1 : 0, resolved: false,
      host: ready(previous?.host), guest: ready(previous?.guest),
    };
  };

  VB.resolveDuel = function (state, sides) {
    const { battle, players, words } = state;
    const capacity = Math.min(10, Math.ceil(words.length * 0.6));
    const next = { ...battle, resolved: true };
    const results = { ...players };
    for (const side of ['host', 'guest']) {
      const strike = VB.duelStrike(battle[side].combo, sides.has(side));
      const { combo, points } = strike;
      const rival = side === 'host' ? 'guest' : 'host';
      const hits = battle[side].hits + strike.hits;
      const hp = Math.max(0, 100 - Math.round(hits * 100 / capacity));
      next[rival] = { ...next[rival], hp };
      next[side] = {
        ...next[side], combo, best: Math.max(combo, battle[side].best), hits,
        attack: battle[rival].hp - hp,
      };
      results[side] = { ...players[side], score: players[side].score + points,
        currentIndex: battle.round + 1 };
      const player = results[side];
      next[side].strikes = hits;
      if (!combo) {
        const id = words[battle.round].id;
        player.struggledWordIds = [...player.struggledWordIds, id];
        if (!sides.size) player.skippedWordIds = [...player.skippedWordIds, id];
      }
    }
    return { ...state, battle: next, players: results };
  };

  function TypingRound({ word, words, round, match, role, mine, other, resolved, onAnswer, language, skips, notify, onWrong, onEdit }) {
    const [typed, setTyped] = React.useState('');
    const [sent, setSent] = React.useState(false);
    const [wrong, setWrong] = React.useState(false);
    const composing = React.useRef(false);
    const locked = React.useRef(false);
    const input = React.useRef(null);
    const quiz=language==='quiz';
    const vietnamese = quiz||language === 'vi';
    const prompt = vietnamese ? word.en : word.vi;
    const answer = vietnamese ? word.vi : word.en;
    const placeholder = vietnamese ? 'Gõ nghĩa tiếng Việt' : 'Gõ từ tiếng Anh';

    function change(value) {
      if (locked.current || resolved) return;
      setTyped(value);
      if(wrong)onEdit();
      setWrong(false);
      if (!composing.current && VB.matchesDuelAnswer(value, word, language)) {
        locked.current = true;
        setSent(true);
        notify(true);
        onAnswer({ text: value, round, match });
      }
    }

    React.useEffect(() => {
      if (!sent || resolved || role !== 'guest') return;
      const retry = setInterval(() => onAnswer({ text: typed, round, match }), 800);
      return () => clearInterval(retry);
    }, [sent, resolved, role, round, match, typed]);

    const message = resolved
      ? mine.attack && other.attack ? 'Cả hai cùng ra đòn'
        : mine.attack ? (mine.combo % 3 === 0 ? 'Thưởng combo +10 điểm · ' : 'Bạn tấn công · ') + '−' + mine.attack + ' máu đối thủ'
        : other.attack ? 'Bạn trúng đòn · −' + other.attack + ' máu' : 'Hai người đã bỏ qua từ này'
      : sent ? 'Đã trả lời đúng, đang chờ kết quả'
      : wrong ? 'Chưa đúng. Bạn có thể sửa và thử lại.'
      : quiz?'Chọn nghĩa đúng để ra đòn':vietnamese ? 'Nhìn từ tiếng Anh, nhớ nghĩa tiếng Việt' : 'Nhìn nghĩa tiếng Việt, nhớ từ tiếng Anh';

    return h('div', { className: 'vb-tile duel-question duel-typing' },
      h('p', { role: 'status' }, message),
      h('h2', { className: 'vb-target', lang: vietnamese ? 'en' : 'vi' },
        prompt,
        vietnamese && h('button', { type: 'button', 'aria-label': 'Nghe phát âm',
          onClick: () => { VB.speakEnglish(word.en); input.current?.focus(); } }, h(VB.Icon, { name: 'volume2', size: 22 }))),
      resolved ? h('div', { className: 'duel-solution', role: 'status' }, 'Đáp án đúng · ', h('strong', { lang: quiz?'vi':language }, answer))
        : quiz?h(VB.QuizChoices,{word,words,match,disabled:sent,choose:value=>{
            if(locked.current)return;
            if(value===word.vi)change(value);
            else {onWrong(word,value);setWrong(true);}
          }})
        : h('input', { ...VB.answerProps, ref: input, value: typed, lang: language,
            'aria-label': placeholder, placeholder, enterKeyHint: 'done',
            readOnly: sent, 'aria-invalid': wrong,
            onCompositionStart: () => { composing.current = true; },
            onCompositionEnd: e => { composing.current = false; change(e.target.value); },
            onChange: e => change(e.target.value),
            onKeyDown: e => {
              if (e.key === 'Enter' && !composing.current && !e.nativeEvent.isComposing && e.keyCode !== 229 && !locked.current) {
                e.preventDefault();
                if (!typed.trim() || e.repeat) return;
                onWrong(word,typed);
                setWrong(true);
                input.current?.select();
              }
            },
            onPaste: e => e.preventDefault(), onDrop: e => e.preventDefault(),
          }),
      !quiz && !resolved && h('small', null, vietnamese
        ? 'Gõ đúng một nghĩa có dấu để tự ra đòn.' : 'Gõ đúng để tự ra đòn. Không phân biệt chữ hoa và chữ thường.'),
      !resolved && !sent && h('button', {
        type: 'button', className: 'duel-pass', disabled: skips.includes(role),
        onClick: () => { onAnswer({ round, match, skip: true }); input.current?.focus(); },
      }, h(VB.Icon, { name: 'skipForward', size: 16 }),
        skips.includes(role) ? 'Đã đề nghị bỏ qua · Chờ đối thủ' : skips.length ? 'Đồng ý bỏ qua từ này' : 'Đề nghị bỏ qua')
    );
  }

  VB.TypingDuel = function TypingDuel({ roomState, role, soundEnabled, elapsedMs, remainingMs,
    onAnswer, onLeave, onRematch }) {
    const { battle, players, words, settings, matchSeq, leaver } = roomState;
    const { host, guest, round, resolved } = battle;
    const opponent = role === 'host' ? 'guest' : 'host';
    const mine = battle[role];
    const other = battle[opponent];
    const finished = roomState.status === 'finished';
    const winner = leaver ? (leaver === role ? opponent : role)
      : host.hp === guest.hp ? null : host.hp > guest.hp ? 'host' : 'guest';
    const [notify,notice]=VB.useBattleNotice();
    const [wrongRound,setWrongRound]=React.useState(null);
    const mistakes = React.useRef(new Set());
    const answers=React.useRef({});
    const time = settings.timeLimitSec ? remainingMs : Math.floor(elapsedMs / 1000) * 1000;

    React.useEffect(() => {
      if (resolved && mine.attack && soundEnabled) VB.playCorrect();
    }, [round, resolved]);

    if (finished) return h(VB.ResultsScreen, { roomState, role, onRematch, onLeaveRoom: onLeave,
      arenaResult: { winner, mine: mine.hp, theirs: other.hp, mistakes: mistakes.current, answers:answers.current } });

    function player(side) {
      const label = players[side].name;
      return { ...battle[side], upset:role===side&&!resolved&&wrongRound===round, local:role===side, petLevel:players[side].petLevel, look: players[side].look, name: role === side && label !== 'Bạn' ? 'Bạn · ' + label : label };
    }

    return h('section', { className: 'duel duel-pvp' },notice,
      h('div', { className: 'duel-title' },
        h('h1', null, h(VB.Icon, { name: 'swords', size: 26 }), 'Đấu trường từ vựng'),
        h('span', { role: 'timer' }, h(VB.Icon, { name: 'clock' }),
          settings.timeLimitSec ? 'Còn ' : '', VB.formatClock(time))),
      h(VB.BattleStage, { world:roomState.world, left: player('host'), right: player('guest'), winner, finished },
        h('span', null, 'Combo ', h('b', null, '×' + host.combo)),
        h('span', null, 'Từ ', h('b', null, (round + 1) + '/' + words.length)),
        h('span', null, 'Combo ', h('b', null, '×' + guest.combo))),
      h(TypingRound, { key: round, word: words[round], words, round, role,
        match: matchSeq, mine, other, resolved, onAnswer, notify,
        language: settings.duelLanguage || 'en', skips: battle.skips || [],
        onEdit:()=>setWrongRound(null),
        onWrong: (word,text) => {
          notify(false);
          setWrongRound(round);
          mistakes.current.add(word.id);
          answers.current[word.id]={text,answer:VB.grade(word,text,settings.duelLanguage!=='en',true,words).answer};
        } }));
  };
})(window);
