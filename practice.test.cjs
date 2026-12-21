const assert=require('node:assert/strict');
global.window=global;
global.VB={};
for (const f of ['vietnamese','practice','metrics','excelParser']) require('./src/utils/'+f+'.js');
for(const [a,b,d] of [['collaborate','colaborate',1],['computer','computerr',1],['computer','computar',1],['computer','computer',0],['apple','aple',1],['','',0]])assert.equal(VB.align(a,b).d,d);
assert.equal(VB.align('collaborate','coll',true).d,0);
assert.equal(VB.align('collaborate','colaborate').parts.filter(x=>x[2]==='bad').length,1);
console.log('Spelling OK');
let data={};global.localStorage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
const game={status:'playing',settings:{mode:'speed_typing'},words:Array.from({length:15},(_,id)=>({id})),players:{host:{currentIndex:1,score:10}}};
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
require('./src/components/Meanings.js');
const w={en:'improve',vi:'cải thiện',id:1};
assert.equal(VB.grade(w,'cai thien',true,false,[w]).d,0);
assert.ok(VB.grade(w,'cai thien',true,true,[w]).d>0);
assert.ok(VB.grade(w,'cải thiên',true,false,[w]).d>0);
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
 for(const csv of ['English,Vietnamese,Accepted Meanings\ncollaborate,hợp tác,cộng tác','English,Vietnamese\ncollaborate,hợp tác; cộng tác']){
   const {words}=await VB.parseVocabularyFile({name:'check.csv',text:async()=>csv});
   for(const answer of ['hợp tác','  CỘNG   TÁC! '.normalize('NFD')])assert.equal(VB.grade(words[0],answer,true,true,words).d,0);
   assert.ok(VB.grade(words[0],'Không hợp tác',true,true,words).d>0);
 }
 assert.deepEqual(VB.buildViAccepted('a, b;c'),['a, b','c']);
 console.log('CSV / NFC / multiple translations / storage OK');
})();

assert.equal(VB.calculateAccuracy(0,0),null);
const initial={currentIndex:0,score:0,correctKeystrokes:0,keystrokes:0,mistakes:0,hintsUsed:0,skippedCount:0};
const opts={points:10,keys:4,keyErrors:1,skip:false,hints:0};
const step=VB.commitAnswer(initial,{id:1},VB.align('apple','aple'),opts);
const final=VB.commitAnswer(step,{id:2},VB.align('collaborate','collaborate'),opts);
assert.equal(final.mistakes,1);
assert.equal(VB.calculateAccuracy(final.correctKeystrokes,final.mistakes),94);
assert.equal(final.score,10);
assert.equal(VB.reviewWords(list,{currentIndex:3,struggledWordIds:[1,2,3]}).length,2);
console.log('Weighted accuracy and deduplication OK');
VB.modeTitles = {};
require('./src/components/Duel.js');
require('./src/components/TypingDuel.js');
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
