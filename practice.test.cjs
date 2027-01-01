const assert=require('node:assert/strict');
global.window=global;
global.VB={};
for (const f of ['vietnamese','practice','metrics','excelParser']) require('./src/utils/'+f+'.js');
for(const [a,b,d] of [['collaborate','colaborate',1],['computer','computerr',1],['computer','computar',1],['computer','computer',0],['apple','aple',1],['','',0]])assert.equal(VB.align(a,b).d,d);
assert.equal(VB.align('collaborate','coll',true).d,0);
assert.equal(VB.align('collaborate','colaborate').parts.filter(x=>x[2]==='bad').length,1);
console.log('Spelling OK');
let data={};global.localStorage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
const game={status:'playing',settings:{mode:'listening'},words:Array.from({length:15},(_,id)=>({id})),players:{host:{currentIndex:1,score:10}}};
for(const reason of ['TIMEOUT','EARLY_EXIT'])assert.equal(VB.soloResult(game,{},1000,reason).soloRecordInfo,null);
assert.equal(Object.keys(data).length,0);
const done=VB.soloResult(game,{currentIndex:15},1000);
assert.equal(done.endReason,'COMPLETED');assert.ok(done.soloRecordInfo.record);
assert.equal(VB.soloResult(done,{},2000),done);
assert.equal(VB.soloResult(game,{currentIndex:15,selfAccepted:true},1000).soloRecordInfo,null);
console.log('End states OK');
const list=[{id:1,en:'bank',vi:'bờ sông',note:'river'},{id:2,en:'bank',vi:'bờ sông',note:'river'},{id:3,en:'run',vi:'chạy'}];
assert.equal(VB.reviewWords(list,{currentIndex:2,struggledWordIds:[1,2,3]}).length,1);
assert.equal(VB.reviewWords(list,{currentIndex:3}).length,0);
assert.equal(VB.soloResult({...game,settings:{review:true}},{currentIndex:15},1000).soloRecordInfo,null);
console.log('Review OK');
const unique=new Set();
for(const name of ['start','business','phrases','code','cloud']){
 const rows=require('./src/decks/'+name+'.json');
 assert.equal(rows.length,50);
 for(const w of rows){assert.ok(w.vi&&w.en);unique.add(w.en)}
 for(const n of [1,10,20,30,50,'all'])assert.equal(VB.prepareMatchWords(rows,{shuffle:true,wordLimit:n}).length,n==='all'?50:n);
}
assert.equal(unique.size,250);
console.log('5 decks / 250 unique terms OK');
require('./src/utils/combined.js');
for(const name of ['start','business','phrases','code','cloud']){
  for(const word of require('./src/decks/'+name+'.json')){
    const card=VB.combinedSentence(word);
    assert.equal(card.fallback,false,word.en);
    assert.equal(card.prompt.replace('____',card.answer),card.sentence);
    assert.equal(card.tokens.join(' '),card.sentence);
    assert.equal(new Set(card.order).size,card.tokens.length);
    assert.notEqual(card.order.map(i=>card.tokens[i]).join(' '),card.sentence);
  }
}
assert.equal(VB.combinedSentence({en:'accessible ( to )'}).answer,'to');
assert.equal(VB.combinedSentence({en:'office',example:'She is in the office.'}).prompt,'She is in the ____.');
assert.equal(VB.combinedSentence({en:'art',example:'We start now.'}).fallback,true);
assert.equal(VB.combinedSentence({en:'read (aloud)'}).answer,'read');
console.log('Combined practice sentences and shuffling OK');
require('./src/components/Meanings.js');
const w={en:'improve',vi:'cải thiện',id:1};
assert.equal(VB.grade(w,'cai thien',true,false,[w]).d,0);
assert.ok(VB.grade(w,'cai thien',true,true,[w]).d>0);
assert.ok(VB.grade(w,'cải thiên',true,false,[w]).d>0);
const reuse={en:'reuse',vi:'tái sử dụng, dùng lại',viAccepted:['tái sử dụng, dùng lại']};
const interview={en:'interview',vi:'phỏng vấn'};
for(const [word,answers] of [[reuse,['tái sử dụng','dùng lại',reuse.vi]],[interview,['buổi phỏng vấn','phỏng vấn','cuộc phỏng vấn']]]){
  for(const answer of answers){
    assert.equal(VB.grade(word,answer,true,true,[word]).d,0);
    assert.equal(VB.grade(word,VB.stripViDiacritics(answer),true,false,[word]).d,0);
    assert.equal(VB.checkVietnameseAnswer(answer,word,true).matched,true);
    assert.ok(VB.grade(word,'không '+answer,true,false,[word]).d>0);
  }
}
assert.equal(VB.translationAnswers(reuse)[0],'tái sử dụng');
for(const [vi,answer] of [
  ['họp','buổi họp'],['cuộc họp','một buổi họp'],['quyển sách','cuốn sách'],
  ['chiếc xe đạp','xe đạp'],['thành công, thắng lợi','sự thành công'],['mèo','một con mèo']
]){
  const custom={en:'custom',vi};
  assert.equal(VB.grade(custom,answer,true,true,[custom]).d,0);
  assert.equal(VB.grade(custom,VB.stripViDiacritics(answer),true,false,[custom]).d,0);
  assert.ok(VB.checkVietnameseAnswer(answer,custom,true).matched);
  assert.ok(VB.grade(custom,'không '+answer,true,true,[custom]).d>0);
}
assert.ok(VB.grade({vi:'quyển sách'},'buổi sách',true,true,[]).d>0);
assert.equal(VB.grade({vi:'gặp mặt',acceptedMeanings:['hội nghị, họp']},'cuộc họp',true,true,[]).d,0);
assert.ok(VB.grade(reuse,'sử dụng',true,false,[reuse]).d>0);
assert.ok(VB.grade(reuse,'tai su dung',true,true,[reuse]).d>0);
assert.deepEqual(VB.translationAnswers({vi:'một nửa (1/2, 0,5)'}),['một nửa (1/2, 0,5)']);
assert.equal(VB.grade({vi:'hỏng / bị lỗi'},'bị lỗi',true,true,[]).d,0);
const ma=[{vi:'má'},{vi:'mã'}];
assert.ok(VB.grade(ma[0],'ma',true,false,ma).ambiguous);
const bank={id:1,deck:'banks',en:'bank',vi:'bờ sông',example:'river'};
assert.ok(VB.savePersonal(bank,['bờ']));
assert.deepEqual(VB.personal({...bank,example:'money'}),[]);
assert(!VB.withMeanings(bank,false).viAccepted.includes('bờ'));
assert(VB.withMeanings({...bank,share:true},false).viAccepted.includes('bờ'));
assert(VB.savePersonal(bank,['bến']));assert.deepEqual(VB.personal(bank),['bến']);
assert(VB.savePersonal(bank,[]));assert.deepEqual(VB.personal(bank),[]);
const normal=localStorage.setItem; localStorage.setItem=()=>{throw Error()};
assert.equal(VB.savePersonal(bank,['bờ']),false);localStorage.setItem=normal;
(async()=>{
 const imported=await VB.parseVocabularyFile({name:'new.csv',text:async()=> 'English,Vietnamese\nmeeting,"họp, gặp mặt"'});
 for(const answer of ['buổi họp','cuộc gặp mặt','họp','gặp mặt'])
   assert.equal(VB.grade(imported.words[0],answer,true,true,imported.words).d,0);
 for(const csv of ['English,Vietnamese,Accepted Meanings\ncollaborate,hợp tác,cộng tác','English,Vietnamese\ncollaborate,hợp tác; cộng tác']){
   const {words}=await VB.parseVocabularyFile({name:'check.csv',text:async()=>csv});
   for(const answer of ['hợp tác','  CỘNG   TÁC! '.normalize('NFD')])assert.equal(VB.grade(words[0],answer,true,true,words).d,0);
   assert.ok(VB.grade(words[0],'Không hợp tác',true,true,words).d>0);
 }
 assert.deepEqual(VB.buildViAccepted('a, b;c'),['a, b','c']);
 console.log('CSV / NFC / multiple translations / storage OK');
})();

assert.equal(VB.wordAccuracy({}),null);
const initial={currentIndex:0,score:0,correctKeystrokes:0,keystrokes:0,mistakes:0,hintsUsed:0,skippedCount:0};
const opts={points:10,keys:4,keyErrors:1,skip:false,hints:0};
const step=VB.commitAnswer(initial,{id:1},VB.align('apple','aple'),opts);
const final=VB.commitAnswer(step,{id:2},VB.align('collaborate','collaborate'),opts);
assert.equal(final.mistakes,1);
assert.equal(VB.wordAccuracy(final),50);
const skipped=VB.commitAnswer(final,{id:3},VB.align('conduct meeting',''),{...opts,skip:true});
assert.equal(skipped.mistakes,1);
assert.equal(skipped.skippedCount,1);
assert.equal(VB.wordAccuracy(skipped),33);
assert.equal(VB.wordAccuracy({correctCount:9,currentIndex:18,skippedCount:7}),50);
assert.equal(VB.practiceMode('speed_typing'),'listening');
const record=VB.soloResult({...game,words:list},skipped,3000).soloRecordInfo.record;
assert.equal(record.bestWordAccuracy,33);
assert.equal(VB.getOverallSoloBest().bestAccuracy,33);
assert.equal(final.score,10);
assert.equal(VB.reviewWords(list,{currentIndex:3,struggledWordIds:[1,2,3]}).length,2);
console.log('Word accuracy and deduplication OK');
VB.modeTitles = {};
require('./src/components/Castle.js');
const firstHint=VB.castleHint('ice cream');
assert.deepEqual(firstHint,[0]);
const more=VB.castleHint('ice cream',firstHint);
assert.equal(new Set(more).size,2);
assert.ok(!more.includes(3));
assert.deepEqual(VB.castleHint('go',[0]),[0]);
assert.deepEqual(VB.castleHint('“hello”'),[1]);
for(let n=1;n<=150;n++){
  const words=Array.from({length:n},(_,id)=>({id,en:'word'+id}));
  const plan=VB.castlePlan(words);
  assert.deepEqual([...new Set(plan.flatMap(l=>l.ids))].sort((a,b)=>a-b),words.map(w=>w.id));
  const bossIndex=plan.findIndex(l=>l.boss);
  const bossIds=plan[bossIndex].ids;
  assert.equal(new Set(bossIds).size,bossIds.length);
  assert.ok(plan.slice(bossIndex+1).every(l=>!bossIds.includes(l.id)));
  assert.equal(plan.filter(l=>l.boss).length,1);
  assert.ok(n===1||[2,3].includes(plan.find(l=>l.boss).ids.length));
  assert.ok(plan.every(l=>l.boss || (l.gap>=5000 && l.gap<=9000)));
}
// Even if the boss takes the first three words, the first regular target is longer.
const schedule=VB.castlePlan(['a very long phrase','a long phrase','long phrase','phrase','word','a'].map(en=>({en})));
const ordinary=schedule.filter(l=>!l.boss);
const king=schedule.find(l=>l.boss);
const empty={index:0,lanes:[],readyAt:0};
const first=VB.castleNext(ordinary,empty,0);
assert.ok(first.lanes[0].limit>ordinary[1].limit);
assert.equal(VB.castleNext(ordinary,first,ordinary[1].gap-1),first);
const pair=VB.castleNext(ordinary,first,ordinary[1].gap);
assert.equal(pair.lanes.length,2);
assert.notEqual(pair.lanes[0].column,pair.lanes[1].column);
assert.ok(pair.lanes[1].at+pair.lanes[1].limit>=pair.lanes[0].limit+9000);
assert.equal(VB.castleNext(ordinary,pair,22000),pair);
assert.equal(VB.castleNext([ordinary[0],king],first,20000),first);
const soloBoss=VB.castleNext([king,...ordinary],empty,0);
assert.equal(soloBoss.lanes[0].at,2500);
assert.equal(VB.castleNext([king,...ordinary],soloBoss,20000),soloBoss);
const defenders={score:0,currentIndex:0,correctCount:0,struggledWordIds:[]};
const hit=VB.castleScore(defenders,list,[2],true,false);
const repeated=VB.castleScore(hit,list,[2],true,true);
assert.deepEqual(repeated.castle.bossDone,[2]);
assert.deepEqual(repeated.castle.order,[2]);
assert.equal(repeated.score,20);
assert.equal(repeated.correctCount,1);
const fresh=VB.castleScore(repeated,list,[1],true,true);
assert.equal(fresh.score,40);
assert.equal(fresh.currentIndex,2);
assert.deepEqual(fresh.castle.bossDone,[2,1]);
const missedRepeat=VB.castleScore(hit,list,[2],false,true);
assert.equal(missedRepeat.currentIndex,1);
assert.deepEqual(missedRepeat.castle.bossMissed,[list[2].id]);
const miss=VB.castleScore(hit,list,[0],false,false);
assert.equal(miss.castle.hp,4);
assert.equal(miss.score,20);
const stopped=VB.soloResult({...game,words:list},miss,5000,'EARLY_EXIT');
assert.deepEqual(stopped.words.map(w=>w.id),[3,1,2]);
assert.deepEqual(VB.reviewWords(stopped.words,miss),[list[0]]);
const breach=VB.castleScore(hit,list,[0,1],false,true);
const lost=VB.soloResult({...game,words:list},breach,8000);
assert.equal(lost.endReason,'BREACH');
assert.equal(lost.soloRecordInfo,null);
require('./src/utils/multiplayer.js');
let attempts=VB.resetPlayerMatchStats({});
for(const [id,skip,d] of [[1,false,1],[2,false,0],[3,true,0],[4,false,1]]){
  attempts={...attempts,...VB.commitAnswer(attempts,{id},{d},{
    skip,points:20,hints:0,error:d?{text:'x',answer:'y'}:null
  })};
}
assert.deepEqual(attempts.retryQueue,[0,3]);
attempts={...attempts,...VB.commitRetry(attempts,{id:1},true)};
assert.ok(VB.hasRetry(attempts));
attempts={...attempts,...VB.commitRetry(attempts,{id:4},false)};
assert.ok(!VB.hasRetry(attempts));
assert.equal(attempts.errors[1].corrected,true);
assert.equal(attempts.errors[4].corrected,false);
assert.deepEqual([attempts.score,attempts.currentIndex,attempts.correctCount],[20,4,1]);
assert.ok(!VB.hasRetry(VB.resetPlayerMatchStats(attempts)));
console.log('Final retry queue and first-attempt scoring OK');
assert.equal(VB.resetPlayerMatchStats({...fresh,fishCount:8}).fishCount,0);
for(const mode of ['arena','castle','fishing','restaurant']){
  for(const duelLanguage of ['en','vi','quiz']){
    const room=VB.createInitialRoomState({settings:{mode,duelLanguage,timeLimitSec:120},sourceWords:list});
    assert.equal(room.settings.mode,mode);
    assert.equal(room.settings.duelLanguage,duelLanguage);
    assert.equal(room.settings.timeLimitSec,mode==='restaurant'?0:120);
    assert.equal(VB.parallelMode(mode),mode!=='arena');
  }
}
for(const mode of ['listening','castle','fishing','restaurant']){
  const room=VB.createInitialRoomState({settings:{mode,shuffle:false},sourceWords:list});
  assert.equal(room.settings.mode,mode);
  assert.deepEqual(room.words.map(w=>w.id),list.map(w=>w.id));
}
assert.equal(VB.resetPlayerMatchStats(breach).castle,null);
assert.equal(VB.castleWinner({host:hit,guest:miss}).winner,'host');
assert.equal(VB.castleWinner({host:hit,guest:fresh}).winner,'guest');
assert.equal(VB.castleWinner({host:hit,guest:repeated}).winner,'draw');
assert.equal(VB.castleWinner({host:breach,guest:miss}).winner,'guest');
assert.deepEqual(VB.castleWordOrder(list,miss.castle.order),[list[2],list[0],list[1]]);
assert.deepEqual(VB.castleWordOrder(list,fresh.castle.order),[list[2],list[1],list[0]]);
console.log('Castle pacing, targeting, review and boss OK');
require('./src/components/Duel.js');
require('./src/components/TypingDuel.js');
const optionalWord={en:'accessible ( to )',vi:'có thể tiếp cận'};
for(const input of ['accessible','accessible to','ACCESSIBLE(TO)','accessibleto',' accessible ( to ) ','accessible  to']){
  assert.equal(VB.grade(optionalWord,input,false).d,0,input);
  assert.ok(VB.matchesDuelAnswer(input,optionalWord,'en'),input);
}
for(const input of ['','( )','to','accessibl','accessible t','accessible for']){
  assert.ok(VB.grade(optionalWord,input,false).d>0,input);
  assert.equal(VB.matchesDuelAnswer(input,optionalWord,'en'),false,input);
}
assert.equal(VB.englishHint(optionalWord.en),'accessible');
assert.equal(optionalWord.en,'accessible ( to )');
assert.ok(VB.matchesEnglish('look (it) up (again)','lookupagain'));
assert.ok(VB.matchesEnglish('look (it) up (again)','look it up'));
assert.ok(!VB.matchesEnglish('look (it) up (again)','look it'));
assert.ok(VB.matchesEnglish('take off','takeoff'));
assert.ok(!VB.matchesEnglish('take off','take'));
console.log('Optional English groups and spacing OK');
const heard={id:9,en:'reuse',vi:'tái sử dụng, dùng lại'};
for(const [en,vi,strict,ok] of [
  ['Reuse','dùng lại',true,true],['reuse','tai su dung',false,true],
  ['reuse','tai su dung',true,false],['reuse','khác',false,false],
  ['resue','dùng lại',true,false],['wrong','sai',false,false]
]){
  const grade=VB.gradeListening(heard,en,vi,strict,[heard]);
  assert.equal(grade.d===0,ok);
  const result=VB.commitAnswer({currentIndex:0,score:0,mistakes:0,hintsUsed:0,skippedCount:0},heard,grade,{points:20,hints:0});
  assert.equal(result.score,ok?20:0);
  assert.deepEqual(result.retryQueue,ok?[]:[0]);
}
console.log('Bilingual listening OK');
assert.deepEqual(VB.duelStrike(2,true),{combo:3,hits:1,points:20});
assert.deepEqual(VB.duelStrike(5,false),{combo:0,hits:0,points:0});
let duelState={battle:VB.nextDuelRound(),words:Array.from({length:20},(_,id)=>({id})),
  players:{host:{score:0},guest:{score:0}}};
for(let i=1;i<=9;i++){
  duelState=VB.resolveDuel(duelState,new Set(['host','guest']));
  for(const side of ['host','guest']){
    assert.equal(duelState.battle[side].hp,100-10*i);
    assert.equal(duelState.battle[side].combo,i);
    assert.equal(duelState.players[side].score,10*(i+Math.floor(i/3)));
  }
  duelState.battle=VB.nextDuelRound(duelState.battle);
}
console.log('Arena combo damage OK');

{
  const deck=['Apple',' apple ','read','learn','speak','go','wait'].map((en,id)=>({en,id}));
  const p={currentIndex:6,skippedWordIds:[2],struggledWordIds:[2,3,4,5],hintedWordIds:[3,4],
    errors:{4:{corrected:false},5:{corrected:true}}};
  assert.equal(VB.growPet(deck,p).added,3);
  assert.equal(VB.growPet(deck,p).added,0);
  const thresholds=[0,20,50,100,150,250,400,600,800,1000];
  assert.deepEqual(VB.petMilestones,thresholds);
  assert.equal(VB.petLevel(0),1);
  assert.equal(VB.petLevel(2000),10);
  for(const n of thresholds.slice(1)){
    assert.equal(VB.petLevel(n-1),thresholds.indexOf(n));
    assert.equal(VB.petLevel(n),thresholds.indexOf(n)+1);
    VB.writeData('petWords',Array.from({length:n-1},(_,i)=>String(i)));
    assert.ok(VB.growPet(deck,p).evolved);
    assert.equal(VB.petCount(),n+2);
  }
  console.log('Pet progress and evolution OK');
}

const fruit={en:'apple',vi:'quả táo, táo'};
const pool=[fruit,{en:'other',vi:'táo'},...['mận','ổi','xoài','lê'].map((vi,i)=>({en:'fruit'+i,vi}))];
require('./src/constants/sampleWords.js');
for(const words of [[fruit],pool]){
  const choices=VB.quizOptions(fruit,words,7);
  assert.equal(new Set(choices).size,4);
  assert.ok(!choices.includes('táo'));
  assert.deepEqual(choices,VB.quizOptions(fruit,JSON.parse(JSON.stringify(words)),7));
  assert.deepEqual(choices.filter(c=>VB.matchesDuelAnswer(c,fruit,'quiz')),[fruit.vi]);
}
assert.ok(VB.matchesDuelAnswer('táo',fruit,'vi'));
assert.ok(VB.matchesDuelAnswer('apple',fruit,'en'));
assert.equal(VB.matchesDuelAnswer('apple',fruit,'vi'),false);
console.log('Directions and shared quiz options OK');
