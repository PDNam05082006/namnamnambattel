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
  // Expand at grading time so existing decks and review history work without re-import.
  VB.translationAnswers = word => {
    const saved=VB.meanings(word.vi,word.viAccepted,word.acceptedMeanings);
    const parts=[];
    for(const value of saved){
      let depth=0,start=0;
      for(let i=0;i<value.length;i++){
        const ch=value[i];
        if('([{'.includes(ch))depth++;
        else if(')]}'.includes(ch))depth=Math.max(0,depth-1);
        else if(!depth && ',，/|'.includes(ch)){
          if(/\d/.test(value[i-1]) && /\d/.test(value[i+1]))continue;
          parts.push(value.slice(start,i));
          start=i+1;
        }
      }
      parts.push(value.slice(start));
    }
    const answers=VB.meanings(parts,saved);
    if(word.vi?.includes(';') && answers.length>1)answers.push(word.vi);
    return answers;
  };
  // Compare complete phrases, allowing one leading classifier on either side.
  const groups=['buổi cuộc','cái chiếc','quyển cuốn','sự việc','tấm bức','bài','con','chuyến','trận','lần','bản','quả trái'];
  const prefixes=new Map(), plainPrefixes=new Map();
  groups.forEach(group=>group.split(' ').forEach(prefix=>{
    prefixes.set(prefix,group);
    plainPrefixes.set(VB.stripViDiacritics(prefix),group);
  }));
  function phrase(text,plain){
    const tokens=text.split(' ');
    if(tokens.length>1 && tokens[0]===(plain?'mot':'một'))tokens.shift();
    const group=tokens.length>1 && (plain?plainPrefixes:prefixes).get(tokens[0]);
    if(group)tokens.shift();
    return {group,core:tokens.join(' ')};
  }
  VB.matchTranslation = (answers,guess,plain=false) => {
    const input=phrase(guess,plain);
    const compare=plain?VB.stripViDiacritics:s=>s;
    const matches=new Set();
    for(const answer of answers){
      const value=vi(answer);
      const saved=phrase(value,false);
      if(compare(value)===guess || (compare(saved.core)===input.core &&
          (!saved.group || !input.group || saved.group===input.group))){
        matches.add(saved.core);
      }
    }
    return matches;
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
  const optionalEnglish = /(\([^()]*\))/g;
  const compactEnglish = text => norm(text).replace(/[\s()]/g,'');
  VB.englishHint = answer => answer.replace(optionalEnglish,'').trim().replace(/\s+/g,' ')
    || answer.replace(/[()]/g,'').trim();
  VB.matchesEnglish = (answer,text) => {
    const guess=compactEnglish(text);
    if(!guess) return false;
    if(compactEnglish(answer)===guess) return true;
    if(!answer.includes('(')) return false;
    // Track reachable positions without expanding every combination of optional groups.
    let positions=new Set([0]);
    for(const part of answer.split(optionalEnglish)){
      const token=compactEnglish(part);
      if(!token) continue;
      const next=part.startsWith('(')&&part.endsWith(')')?new Set(positions):new Set();
      for(const pos of positions) if(guess.startsWith(token,pos)) next.add(pos+token.length);
      if(!next.size) return false;
      positions=next;
    }
    return positions.has(guess.length);
  };
  VB.grade = (word, text, translation, strict, words) => {
    if(!translation){
      if(VB.matchesEnglish(word.en,text)) return VB.align(word.en,word.en);
      const short=VB.englishHint(word.en);
      const grade=VB.align(short,text);
      if(short===word.en) return grade;
      const full=VB.align(word.en.replace(/[()]/g,''),text);
      return full.d<grade.d?full:grade;
    }
    const guess=vi(text), fold=VB.stripViDiacritics;
    const list=VB.translationAnswers(word);
    const plain=!strict && fold(guess)===guess;
    const matches=VB.matchTranslation(list,guess,plain);
    if(matches.size){
      if(plain)for(const w of words){
        if(w!==word)for(const core of VB.matchTranslation(VB.translationAnswers(w),guess,true))matches.add(core);
        if(matches.size>1)return {ambiguous:true};
      }
      return VB.align(guess,guess);
    }
    let best;
    for(const s of list){
      const candidate=VB.align(vi(s),guess);
      if(!best||candidate.d<best.d)best=candidate;
    }
    return best||VB.align(word.vi,guess);
  };
  VB.gradeListening = (word,text,meaning,strict,words) => {
    const english=VB.grade(word,text,false);
    const vietnamese=VB.grade(word,meaning,true,strict,words);
    if(vietnamese.ambiguous)return vietnamese;
    if(!english.d&&!vietnamese.d)return english;
    const both=english.d&&vietnamese.d;
    return {
      d:english.d+vietnamese.d,
      typed:both?text+' · '+meaning:english.d?text:meaning,
      answer:both?english.answer+' · '+vietnamese.answer:english.d?english.answer:vietnamese.answer,
      reason:both?'Chưa đúng cả hai phần':english.d?'Sai từ tiếng Anh':'Sai nghĩa tiếng Việt'
    };
  };
  VB.readData = (key, fallback) => {
    try {return JSON.parse(localStorage.getItem('vb11_'+key)) ?? fallback;} catch {return fallback;}
  };
  VB.writeData = (key,data) => {
    try {localStorage.setItem('vb11_'+key,JSON.stringify(data));return true;} catch {return false;}
  };
  const milestones=VB.petMilestones=[0,20,50,100,150,250,400,600,800,1000];
  const levelFor=VB.petLevel=n=>milestones.filter(m=>n>=m).length;
  function knownWords(){
    const data=VB.readData('petWords',[]);
    return new Set(Array.isArray(data)?data:[]);
  }
  VB.petCount=()=>knownWords().size;
  VB.growPet=(words,player)=>{
    const known=knownWords(), before=known.size;
    const missed=new Set(player.struggledWordIds), skipped=new Set(player.skippedWordIds);
    const hinted=new Set(player.hintedWordIds);
    for(const word of words.slice(0,player.currentIndex||0)){
      const id=word.id;
      const error=player.errors?.[id];
      const hintOnly=hinted.has(id)&&!error&&!player.castle;
      if(skipped.has(id)||(missed.has(id)&&!error?.corrected&&!hintOnly))continue;
      const en=word.en.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
      if(en)known.add(en);
    }
    const count=known.size;
    if(count>before&&!VB.writeData('petWords',[...known]))return {count:before,error:true};
    return {count,added:count-before,evolved:levelFor(count)>levelFor(before)};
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
      retryQueue:wrong&&!skip?[...(p.retryQueue||[]),p.currentIndex]:p.retryQueue||[],
      correctCount:(p.correctCount||0)+Number(!wrong),
      mistakes:p.mistakes+(skip?0:grade.d),
      skippedCount:p.skippedCount+Number(skip),hintsUsed:p.hintsUsed+hints,
      selfAccepted:!!(p.selfAccepted||manual),
      struggledWordIds:add(p.struggledWordIds,wrong||error||hints),
      skippedWordIds:add(p.skippedWordIds,skip), hintedWordIds:add(p.hintedWordIds,hints),
      errors:error?{...p.errors,[w.id]:{...error,corrected:!wrong}}:p.errors||{}};
  };
  VB.commitRetry = (p,w,correct) => ({
    currentIndex:p.currentIndex, score:p.score, retryQueue:p.retryQueue,
    retryIndex:(p.retryIndex||0)+1,
    errors:{...p.errors,[w.id]:{...p.errors[w.id],corrected:correct}}
  });
  VB.hasRetry = p => (p.retryIndex||0)<(p.retryQueue?.length||0);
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
      if(['castle','arena','restaurant','fishing'].includes(settings.mode)&&settings.duelLanguage&&
          settings.duelLanguage!==(settings.mode==='arena'?'quiz':'en'))rules.push(settings.duelLanguage);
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
