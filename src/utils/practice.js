(function(VB) {
  const norm = VB.normalizeViStrict;
  const vi = t => norm(t).replace(/[.!?…,;:]+$/u,'').trim();
  VB.meanings = (...items) => {
    const unique = new Map();
    for (const value of items.flat().filter(Boolean)) {
      for (const text of value.split(';')) {
        const key = vi(text);
        if (/[\p{L}\p{N}]/u.test(key) && !unique.has(key)) unique.set(key,text.trim());
      }
    }
    return [...unique.values()];
  };
  // Rows consume input, columns consume reference. During typing the suffix is free.
  VB.align = (answer, text, live = false) => {
    const a = Array.from(norm(answer)), b = Array.from(norm(text));
    const rows = [Uint32Array.from({length:a.length+1},(_,j)=>j)];
    for(let i=1;i<=b.length;i++){
      const row = new Uint32Array(a.length+1), prev = rows[i-1];
      rows.push(row);
      row[0]=i;
      for(let j=1;j<=a.length;j++) row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+Number(a[j-1]!==b[i-1]));
    }
    let i=b.length, j=a.length;
    if(live){
      j=Math.min(i,j);
      for(let k=0;k<=a.length;k++) if(rows[i][k]<rows[i][j]) j=k;
    }
    const d=rows[i][j], parts=[];
    for(let k=a.length-1;k>=j;k--) parts.push([a[k],'','']);
    while(i||j){
      const cost=rows[i][j];
      if(i&&j&&cost===rows[i-1][j-1]+Number(a[j-1]!==b[i-1])){
        parts.push([a[j-1],b[i-1],a[j-1]===b[i-1]?'ok':'bad']); i--; j--;
      }else if(j&&cost===rows[i][j-1]+1) parts.push([a[--j],'_','bad']);
      else parts.push(['_',b[--i],'bad']);
    }
    return {d,L:Math.max(a.length,b.length),parts:parts.reverse(),answer};
  };
  VB.grade = (word, text, translation, strict, words) => {
    if(!translation) return VB.align(word.en,text);
    const guess=vi(text), fold=VB.stripViDiacritics;
    const list=VB.meanings(word.vi,word.viAccepted,word.acceptedMeanings);
    const exact=list.find(s=>vi(s)===guess);

    if(!strict && fold(guess)===guess && list.some(s=>fold(vi(s))===guess)){
      const matches=new Set();
      for(const w of words) for(const s of VB.meanings(w.vi,w.viAccepted,w.acceptedMeanings))
        if(fold(vi(s))===guess) matches.add(vi(s));
      if(matches.size>1) return {ambiguous:true};
      return VB.align(guess,guess);
    }
    if(exact) return VB.align(vi(exact),guess);
    let best;
    for(const s of list){
      const candidate=VB.align(vi(s),guess);
      if(!best||candidate.d<best.d)best=candidate;
    }
    return best||VB.align(word.vi,guess);
  };
  VB.readData = (key, fallback) => {
    try {return JSON.parse(localStorage.getItem('vb11_'+key)) ?? fallback;} catch {return fallback;}
  };
  VB.writeData = (key,data) => {
    try {localStorage.setItem('vb11_'+key,JSON.stringify(data));return true;} catch {return false;}
  };
  VB.personalKey = w => w.origin || JSON.stringify([w.deck,w.id,w.en,w.vi,w.example,w.note,w.partOfSpeech]);
  VB.personal = w => VB.readData('meanings',{})[VB.personalKey(w)] || [];
  VB.savePersonal = (w,items) => {
    const data=VB.readData('meanings',{}), key=VB.personalKey(w);
    if(items.length) data[key]=VB.meanings(items);
    else delete data[key];
    return VB.writeData('meanings',data);
  };
  VB.practiceMode = mode => !mode || mode === 'speed_typing' ? 'listening' : mode;
  VB.reviewWords = (words,p,extra) => {
    const ids=new Set([...(p.struggledWordIds||[]),...(p.skippedWordIds||[]),...(p.hintedWordIds||[]),...(extra||[])]);
    const seen=new Set();
    return words.slice(0,p.currentIndex).filter(w=>{
      const key=JSON.stringify([norm(w.en),vi(w.vi),w.example,w.note]);
      if(!ids.has(w.id)||seen.has(key))return false;
      seen.add(key);return true;
    });
  };
  VB.commitAnswer = (p,w,grade,{points,skip,hints,error,manual}) => {
    const add=(list,flag)=>flag ? [...new Set([...(list||[]),w.id])] : list||[];
    const wrong=skip||grade.d>0;
    return {currentIndex:p.currentIndex+1,score:p.score+(wrong?0:points),
      correctCount:(p.correctCount||0)+Number(!wrong),
      mistakes:p.mistakes+(skip?0:grade.d),
      skippedCount:p.skippedCount+Number(skip),hintsUsed:p.hintsUsed+hints,
      selfAccepted:!!(p.selfAccepted||manual),
      struggledWordIds:add(p.struggledWordIds,wrong||error||hints),
      skippedWordIds:add(p.skippedWordIds,skip), hintedWordIds:add(p.hintedWordIds,hints),
      errors:error?{...p.errors,[w.id]:{...error,corrected:!wrong}}:p.errors||{}};
  };
  VB.castleWordOrder = (words,order) => {
    if(!order)return words;
    const done=new Set(order);
    return [...order.map(i=>words[i]),...words.filter((_,i)=>!done.has(i))];
  };
  VB.castleWinner = ({host,guest}) => {
    const diff=host.score-guest.score || (host.castle?.hp??5)-(guest.castle?.hp??5);
    return {winner:diff>0?'host':diff<0?'guest':'draw'};
  };
  VB.soloResult = (state, patch, elapsed, reason) => {
    if(state.status!=='playing') return state;
    const {settings,fileMeta}=state;
    const player={...state.players.host,...patch,elapsedMs:elapsed,finishedAt:Date.now()};
    // Targets can be defeated out of order. Keep completed words first for review and progress.
    const words=VB.castleWordOrder(state.words,player.castle?.order);
    const full=player.currentIndex===words.length;
    const endReason=reason || (player.castle?.hp===0?'BREACH':full?'COMPLETED':'KNOCKOUT');
    let soloRecordInfo=null;
    if(full && endReason==='COMPLETED' && !settings.review && !player.selfAccepted){
      const rules=[settings.mode,settings.timeLimitSec,settings.shuffle,settings.autoAdvance,settings.strictVietnameseAccents];
      const key=VB.getSoloSetKey(fileMeta,JSON.stringify([rules,state.deckKey]),words.length);
      soloRecordInfo=VB.updateSoloPersonalBest(key,{
        score:player.score, elapsedMs:elapsed, combo:VB.longestCombo(player,words),
        accuracy:VB.wordAccuracy(player) ?? 0
      });
    }
    return {...state,words,status:'finished',endReason,soloRecordInfo,players:{...state.players,host:player}};
  };
  VB.PracticeContext=typeof React==='undefined'?null:React.createContext(null);
  VB.EndDialog=function EndDialog({cancel,confirm}){
    const ref=React.useRef(null),h=VB.h;
    React.useEffect(()=>{ref.current.showModal();},[]);
    return h('dialog',{ref,className:'vb-tile learn-dialog',onCancel:cancel,'aria-labelledby':'end-title'},
      h('h2',{id:'end-title'},'Bạn có chắc chắn muốn kết thúc ván chơi?'),
      h('p',null,'Tiến trình hiện tại sẽ không được tính vào kỷ lục cá nhân.'),
      h('div',{className:'learn-actions'},
        h('button',{className:'vb-btn-secondary',onClick:cancel},'Tiếp tục chơi'),
        h('button',{className:'vb-btn-primary',onClick:confirm},'Kết thúc ván')));
  };
})(window.VB);
