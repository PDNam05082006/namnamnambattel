(function (global) {
  const VB = global.VB;
  const h = VB.h;
  VB.modeTitles.arena = 'Đấu trường từ vựng';

  // Live rounds keep running while the player sees the verdict.
  VB.useBattleNotice=function useBattleNotice(){
    const [notice,setNotice]=React.useState(null);
    React.useEffect(()=>{
      if(!notice)return;
      const timer=setTimeout(()=>setNotice(null),notice.correct?900:1300);
      return ()=>clearTimeout(timer);
    },[notice]);
    function notify(correct,label){
      setNotice({correct,label:label||(correct?'Chính xác!':'Chưa đúng!')});
    }
    const status=h('div',{className:'battle-notice',role:'status','aria-atomic':true},
      notice&&h('span',{className:notice.correct?'right':'wrong'},
        h(VB.Icon,{name:notice.correct?'checkCircle':'xCircle',size:22}),notice.label));
    return [notify,ReactDOM.createPortal(status,document.fullscreenElement||document.body)];
  };

  // A streak rewards points only. Each successful turn counts as one hit.
  VB.duelStrike = function (previousCombo, landed) {
    const combo = landed ? previousCombo + 1 : 0;
    return { combo, hits: Number(landed), points: !landed ? 0 : combo % 3 === 0 ? 20 : 10 };
  };

  VB.quizOptions=function(word,words,match){
    // In shared rooms both clients must draw the same distractors for a given round.
    let seed=Number(match)||1;
    for(const ch of word.en)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
    function shuffle(items){
      if(match==null)return VB.shuffleWords(items);
      const list=items.slice();
      for(let i=list.length-1;i>0;i--){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const j=Math.floor(seed/4294967296*(i+1));
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    }
    const key = text => text.trim().normalize('NFC').toLowerCase();
    const used = new Set(VB.translationAnswers(word).map(key));
    const choices = [word.vi];
    for (const item of [...shuffle(words), ...shuffle(VB.SAMPLE_WORDS)]) {
      if (key(word.en) === key(item.en)) continue;
      const meanings = VB.translationAnswers(item).map(key);
      if (meanings.some(value => used.has(value))) continue;
      meanings.forEach(value => used.add(value));
      choices.push(item.vi);
      if (choices.length === 4) break;
    }
    return shuffle(choices);
  };

  VB.QuizChoices=function QuizChoices({word,words,choose,match,disabled=false}){
    const choices=React.useMemo(()=>VB.quizOptions(word,words,match),[word,words,match]);
    const [misses,setMisses]=React.useState([]);
    return h('div',{className:'duel-options quiz-choices'},choices.map(choice=>{
      const missed=misses.includes(choice);
      return h('button',{key:choice,type:'button',disabled:disabled||missed,className:missed?'wrong':'',
        onClick:()=>{
          if(choice!==word.vi)setMisses(old=>[...old,choice]);
          choose(choice);
        }},choice);
    }));
  };

  function health(name, value) {
    return h('div', { className: 'duel-health' },
      h('div', null, h('strong', null, name), h('span', null, value + '/100')),
      h('div', { className: 'duel-gauge', role: 'meter', 'aria-label': 'Máu của ' + name,
        'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { style: { width: value + '%' } })));
  }

  function Fighter({ look, local, petLevel, enemy, attack, hit, lost, winner, amount, upset }) {
    const pose = lost ? 'lost' : winner ? 'victory' : attack ? 'attack' : hit ? 'hit' : '';
    return h('div', { className: enemy ? 'duel-enemy' : 'duel-hero' },
      look ? h(VB.Chibi, { look, pose, flip: enemy }) : h('img', { src: enemy ? './src/art/ember.webp' : './src/art/sprout.svg',
        alt: '', draggable: false, className: pose }),
      look&&h(VB.Pet,{id:look.pet,count:local?undefined:VB.petMilestones[petLevel-1]??0,mood:winner||attack?'excited':lost||hit||upset?'sad':'idle'}),
      hit && !lost && !winner && h('b', null, '−' + amount));
  }

  VB.BattleStage = function BattleStage({ world, left, right, winner, finished, children }) {
    const terrain=VB.useWorld(world);
    function fighter(side, player, opponent) {
      return h(Fighter, {
        look: player.look, petLevel:player.petLevel, local:player.local, enemy: side === 'guest', winner: finished && winner === side,
        lost: finished && winner && winner !== side, attack: !!player.attack,
        hit: !!opponent.attack, amount: opponent.attack, upset:player.upset,
      });
    }
    return h('div', { className: 'duel-stage vb-tile-dark' },
      h('div', { className: 'duel-hud' }, health(left.name, left.hp),
        h(VB.Icon, { name: 'swords', size: 28 }), health(right.name, right.hp)),
      h('div', { className: 'duel-scene world-'+terrain, 'aria-hidden': true },
        h(VB.Weather,{terrain}),
        fighter('host', left, right), fighter('guest', right, left),
        [left, right].map((player, i) => !finished && !!player.attack &&
          h(VB.Attack,{key:i,look:player.look,back:i===1}))),
      h('div', { className: 'duel-ribbon' }, children));
  };

  VB.Duel = function Duel({ roomState, soundEnabled, elapsedMs, remainingMs, onProgress,
    onFinishAll, onRematch, onLeave }) {
    const { words, players, settings } = roomState;
    const me = players.host;
    const finished = roomState.status === 'finished';
    const [notify,notice]=VB.useBattleNotice();
    const [turn, setTurn] = React.useState(null);
    const lock = React.useRef(false);
    const timer = React.useRef(null);
    const index = turn ? turn.index : me.currentIndex;
    const word = words[index];
    const quiz=!settings.duelLanguage||settings.duelLanguage==='quiz';
    const toVi=settings.duelLanguage==='vi';
    const answers=React.useMemo(()=>quiz&&word?VB.quizOptions(word,roomState.pool||words):[],[quiz,word,words,roomState.pool]);
    const [typed,setTyped]=React.useState('');
    const correct = turn?.right;
    const { combo = 0, best = 0, dealt = 0, taken = 0 } = me.duel || {};
    const capacity = settings.review ? words.length : Math.ceil(words.length * 0.65);
    const hp = hits => Math.max(0, Math.ceil(100 * (capacity - hits) / capacity));
    const mine = hp(taken);
    const theirs = hp(dealt);
    const won = mine > theirs;
    const tied = mine === theirs;
    React.useEffect(() => () => clearTimeout(timer.current), [finished]);

    function answer(choice) {
      if (lock.current || finished || !word || !choice) return;
      lock.current = true;
      const right = quiz?choice===word.vi:VB.matchesDuelAnswer(choice,word,settings.duelLanguage);
      const { combo: chain, hits, points } = VB.duelStrike(combo, right);
      const duel = {
        combo: chain, best: Math.max(chain, best),
        dealt: dealt + hits, taken: taken + (right ? 0 : 1),
      };
      const update = {
        errors:right?me.errors:{...me.errors,[word.id]:{answer:quiz||toVi?word.vi:word.en,text:choice}},
        duel, score: me.score + points, currentIndex: index + 1,
        correctCount: (me.correctCount || 0) + Number(right),
        mistakes: me.mistakes + Number(!right),
        struggledWordIds: right ? me.struggledWordIds : [...me.struggledWordIds, word.id],
      };
      const end = update.currentIndex >= words.length || (!settings.review && (duel.dealt >= capacity || duel.taken >= capacity));
      if (soundEnabled && right) VB.playCorrect();
      notify(right);
      setTurn({ choice, right, index, points,
        damage: right ? theirs - hp(duel.dealt) : mine - hp(duel.taken) });
      onProgress(update);
      timer.current = setTimeout(() => {
        if (end) onFinishAll(update);
        else {
          setTyped('');setTurn(null);
          lock.current = false;
        }
      }, right ? 950 : 1550);
    }

    React.useEffect(() => {
      if (finished || turn || !quiz) return;
      function shortcuts(e) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return;
        answer(answers[Number(e.key) - 1]);
      }
      window.addEventListener('keydown', shortcuts);
      return () => window.removeEventListener('keydown', shortcuts);
    }, [answers, turn, finished, soundEnabled]);

    const time = settings.timeLimitSec ? remainingMs : Math.floor(elapsedMs / 1000) * 1000;
    if (finished) return h(VB.ResultsScreen, { roomState, role: 'host', onRematch, onLeaveRoom: onLeave,
      arenaResult: { winner: tied ? null : won ? 'host' : 'guest', mine, theirs } });
    const message = turn ? (correct ? (turn.points === 20 ? 'Thưởng combo · +20 điểm' : 'Tấn công · +10 điểm')
        : 'Quỷ Lửa phản công') : quiz?'Chọn nghĩa đúng để tấn công':'Gõ đáp án rồi nhấn Enter để tấn công';

    return h('section', { className: 'duel' },notice,
      h('div', { className: 'duel-title' },
        h('h1', null, h(VB.Icon, { name: 'swords', size: 26 }), VB.modeTitles.arena),
        h('span', { role: 'timer' }, h(VB.Icon, { name: 'clock' }),
          settings.timeLimitSec ? 'Còn ' : '', VB.formatClock(time))),
      h(VB.BattleStage, {
          finished, winner: tied ? null : won ? 'host' : 'guest',
          left: { local:true, look: me.look, name: me.name || 'Bạn', hp: mine, attack: correct && turn.damage },
          right: { name: 'Quỷ Lửa', hp: theirs, attack: !correct && turn?.damage },
        },
          h('span', null, 'Câu ', h('b', null, (index + 1) + '/' + words.length)),
          h('span', null, 'Điểm ', h('b', null, me.score)),
          h('span', null, 'Combo ', h('b', null, '×' + combo))),
      h('div', { className: 'vb-tile duel-question' },
          h('p', { role: 'status' }, message),
          h('h2', { lang: quiz||toVi?'en':'vi' }, quiz||toVi?word.en:word.vi, (quiz||toVi)&&h('button', { type: 'button', 'aria-label': 'Nghe phát âm',
            onClick: () => VB.speakEnglish(word.en) }, h(VB.Icon, { name: 'volume2', size: 22 }))),
          !quiz?h('form',{className:'solo-duel-input',onSubmit:e=>{e.preventDefault();if(typed.trim())answer(typed);}},
            h('input',{...VB.answerProps,key:index,value:typed,readOnly:!!turn,
              placeholder:toVi?'Gõ nghĩa tiếng Việt':'Gõ từ tiếng Anh',lang:toVi?'vi':'en',
              onChange:e=>setTyped(e.target.value)}),
            h('button',{className:'vb-btn-primary',disabled:!!turn||!typed.trim()},'Tấn công')):
          h('div', { className: 'duel-options' }, answers.map((choice, i) => {
            const state = turn && (choice === word.vi ? 'right' : choice === turn.choice ? 'wrong' : '');
            return h('button', { key: i, type: 'button', className: state || '',
              'aria-disabled': !!turn, 'aria-keyshortcuts': String(i + 1), onClick: () => answer(choice) },
              h('kbd', null, i + 1), choice,
              state && h(VB.Icon, { name: state === 'right' ? 'checkCircle' : 'xCircle', size: 22 }));
          })),
          h('small', null, turn && !correct ? word.en + ' — ' + word.vi :
            !quiz?(toVi?'Nhập một nghĩa có dấu.':'Không phân biệt chữ hoa và chữ thường.'):'Bấm đáp án hoặc nhấn phím 1–4. Cứ 3 câu đúng liên tiếp, bạn được thưởng 10 điểm.'))
    );
  };
})(window);
