(function(VB){
  const h=VB.h;
  VB.modeTitles.castle='Phòng thủ lâu đài';
  const pick=list=>list[Math.floor(Math.random()*list.length)];

  const warningMs=2500;
  VB.castlePlan=function(words,language='en'){
    const field=language==='vi'?'vi':'en';
    const bossSize=words.length<=2?words.length:pick([2,3]);
    const at=Math.floor(Math.random()*words.length);
    // Sample the whole match, avoiding duplicate spellings on the same boss.
    let pool=words.map((_,i)=>i);
    const ids=[];
    while(pool.length && ids.length<bossSize){
      const id=pick(pool);
      ids.push(id);
      const answer=VB.normalizeViStrict(words[id][field]);
      pool=pool.filter(i=>VB.normalizeViStrict(words[i][field])!==answer);
    }
    const typingTime=word=>9000+Array.from(word[field]).length*850;
    const plan=words.map((word,id)=>({
      id,ids:[id],kind:pick(['plum','ember','ocean','moss']),
      column:pick([0,1,2]),rest:1000+Math.floor(Math.random()*1501),limit:12000+typingTime(word),gap:5000+Math.floor(Math.random()*4001)
    })).filter(l=>l.id<at||!ids.includes(l.id));
    const boss={id:'boss',ids,boss:true,limit:12000+ids.reduce((t,i)=>t+typingTime(words[i]),0)};
    plan.splice(at,0,boss);
    return plan;
  };

  // Schedule from the actual spawn time, never replay a backlog after a pause.
  VB.castleNext=function(plan,state,age){
    const {index,lanes,readyAt}=state;
    const next=plan[index];
    if(!next||age<readyAt||lanes.length>=2||lanes.some(l=>l.boss))return state;
    if(lanes.length && (next.boss||age<lanes.at(-1).at+next.gap))return state;
    const free=[0,1,2].filter(c=>!lanes.some(l=>l.column===c));
    const column=free.includes(next.column)?next.column:free[0];
    const at=age+(next.boss?warningMs:0);
    // Even a short word behind a long one must leave time for a second answer.
    const limit=Math.max(next.limit,...lanes.map(l=>l.at+l.limit+9000-at));
    return {index:index+1,lanes:[...lanes,{...next,column,at,limit}],readyAt:at};
  };

  VB.castleHint=function(word,shown=[]){
    const slots=Array.from(word).map((ch,i)=>/[\p{L}\p{N}]/u.test(ch)?i:-1).filter(i=>i>=0);
    const left=slots.filter(i=>!shown.includes(i));
    if(!left.length || (shown.length && left.length===1))return shown;
    return [...shown,shown.length?pick(left):left[0]];
  };

  VB.castleScore=function(player,words,ids,hit,boss){
    const prev=player.castle||{hp:5,order:[]};
    const fresh=ids.filter(i=>!prev.order.includes(i));
    const credited=hit&&fresh.length>0;
    const hp=hit?prev.hp:boss?0:Math.max(0,prev.hp-1);
    return {
      castle:{hp,order:prev.order.concat(fresh),
        bossDone:boss?(prev.bossDone||[]).concat(ids):prev.bossDone,
        bossMissed:boss&&!hit?ids.map(i=>words[i].id):prev.bossMissed},
      currentIndex:player.currentIndex+fresh.length,
      correctCount:player.correctCount+Number(credited),
      score:player.score+(credited?20:0),
      struggledWordIds:hit?player.struggledWordIds:player.struggledWordIds.concat(fresh.map(i=>words[i].id))
    };
  };

  const beasts={
    plum:['plum','Dơi tím'],ember:['cinder','Tinh linh lửa'],
    ocean:['ocean','Cá mập băng'],moss:['moss','Mộc tinh'],king:['king','Hắc Long Vương']
  };

  VB.Castle=function Castle({roomState,role,elapsedMs,remainingMs,soundEnabled,onProgress,onFinishAll,onFinishEarly,paused}){
    const {words,players,settings}=roomState;
    const side=role==='guest'?'guest':'host';
    const me=players[side],other=roomState.isSolo?null:players[side==='host'?'guest':'host'];
    const terrain=VB.useWorld(roomState.world);
    const language=settings.duelLanguage||'en';
    const quiz=language==='quiz',toVi=language==='vi';
    const prompt=i=>language==='en'?words[i].vi:words[i].en;
    const solution=i=>toVi?VB.translationAnswers(words[i])[0]||words[i].vi:VB.englishHint(words[i].en);
    const placeholder=toVi?'Gõ nghĩa tiếng Việt':'Gõ từ tiếng Anh';
    const [selected,select]=React.useState(null);
    const [plan]=React.useState(()=>roomState.castlePlan||VB.castlePlan(words,language));
    const [scene,setScene]=React.useState(()=>VB.castleNext(plan,{index:0,lanes:[],readyAt:0},0));
    const [start,setStart]=React.useState(0);
    const [hints,setHints]=React.useState({});
    const input=React.useRef(null);
    const [text,setText]=React.useState('');
    const [notify,notice]=VB.useBattleNotice();
    const [impact,setImpact]=React.useState(null);
    const field=React.useRef(null), lock=React.useRef(false);
    const {hp,order,bossDone=[]}=me.castle||{hp:5,order:[]};
    const [pausedAt,setPausedAt]=React.useState(null);
    const age=(pausedAt??elapsedMs)-start;
    const warning=scene.lanes.some(l=>l.boss&&age<l.at);
    const lanes=warning?[]:scene.lanes;
    const bossHere=lanes.some(l=>l.boss);
    const completed=bossHere?bossDone:order;
    const live=lanes.flatMap(l=>l.ids).filter(i=>!completed.includes(i));
    const guess=VB.normalizeViStrict(text);
    const active=live.includes(selected)?selected:live[0];
    const target=quiz||!guess?undefined:live.find(i=>VB.normalizeViStrict(words[i][language])===guess)
      ?? live.find(i=>VB.matchesDuelAnswer(guess,words[i],language));
    const progress=lane=>Math.max(0,Math.min(1,(age-lane.at)/lane.limit));
    const expired=lanes.find(l=>progress(l)>=1);
    const look=VB.cleanLook(me.look);

    // On mobile the keyboard can cover part of the layout viewport.
    React.useLayoutEffect(()=>{
      const viewport=window.visualViewport, panel=field.current.closest('.keep');
      if(!viewport)return;
      function fit(){
        panel.style.height=viewport.height+'px';
        panel.style.top=viewport.offsetTop+'px';
      }
      fit();
      viewport.addEventListener('resize',fit);
      viewport.addEventListener('scroll',fit);
      return ()=>{
        viewport.removeEventListener('resize',fit);
        viewport.removeEventListener('scroll',fit);
      };
    },[]);

    React.useLayoutEffect(()=>{
      if(paused && pausedAt===null)setPausedAt(elapsedMs);
      if(!paused && pausedAt!==null){
        setStart(t=>t+elapsedMs-pausedAt);
        setPausedAt(null);
      }
    },[paused,pausedAt,elapsedMs]);

    function hint(i){
      if(paused||!live.includes(i))return;
      if(quiz){select(i);return}
      input.current?.focus({preventScroll:true});
      const key=bossHere?'boss-'+i:i;
      const shown=VB.castleHint(solution(i),hints[key]);
      if(!shown.length||shown===hints[key])return;
      setHints({...hints,[key]:shown});
      onProgress({hintsUsed:(me.hintsUsed||0)+1,hintedWordIds:[...new Set([...(me.hintedWordIds||[]),words[i].id])]});
    }

    function resolve(ids,hit){
      if(lock.current||paused)return;
      lock.current=true;
      const lane=lanes.find(l=>l.ids.includes(ids[0]));
      const next=VB.castleScore(me,words,ids,hit,lane.boss);
      const box=field.current.getBoundingClientRect();
      const selector='[data-id="'+lane.id+'"] .keep-beast';
      const enemy=field.current.querySelector(selector).getBoundingClientRect();
      const x=enemy.left+enemy.width/2-box.left,y=enemy.top+enemy.height/2-box.top;
      const finisher=hit&&lane.boss&&lane.ids.every(i=>next.castle.bossDone.includes(i));
      notify(hit,hit?undefined:'Hết giờ!');
      setImpact({ids,hit,next,finisher,points:next.score-me.score,damage:hp-next.castle.hp,
        until:elapsedMs+(finisher&&!settings.timeLimitSec?1050:430),x,y});
      if(hit){
        if(soundEnabled)VB.playCorrect();
        setText('');
      }
      onProgress(next);
    }
    React.useEffect(()=>{
      if(paused||pausedAt!==null)return;
      if(!impact){
        if(expired)resolve(expired.ids.filter(i=>!completed.includes(i)),false);
        else if(target!=null)resolve([target],true);
        else if(!warning)setScene(prev=>VB.castleNext(plan,prev,age));
        return;
      }
      if(elapsedMs<impact.until)return;
      const remaining=lanes.filter(l=>l.ids.some(i=>!completed.includes(i)));
      if(!hp||(!remaining.length&&scene.index===plan.length)){
        onFinishAll(impact.next);
        return;
      }
      const rest=remaining.length?0:(plan[scene.index]?.rest??1000);
      setScene({...scene,lanes:remaining,readyAt:age+rest});
      setImpact(null);lock.current=false;
    },[elapsedMs,paused,pausedAt,impact,target,warning]);

    function hintButton(i){
      return {type:'button',disabled:completed.includes(i),'aria-label':(quiz?'Chọn ':'Gợi ý cho ')+prompt(i),
        onMouseDown:e=>e.preventDefault(),onClick:()=>hint(i)};
    }
    function label(i){
      const done=completed.includes(i);
      const shown=hints[bossHere?'boss-'+i:i];
      const mask=shown&&!done && Array.from(solution(i)).map((ch,k)=>
        shown.includes(k)||!(/[\p{L}\p{N}]/u.test(ch))?ch:'_').join('');
      return h('button',{...hintButton(i),key:i,className:'keep-label'+(done?' struck':quiz&&i===active?' targeted':'')},
        prompt(i),mask&&h('span',{className:'keep-hint','aria-live':'polite'},mask));
    }
    function row(lane){
      const id=lane.ids.find(i=>!completed.includes(i))??lane.ids[0];
      const hit=impact?.ids.some(i=>lane.ids.includes(i));
      const position=progress(lane)*100;
      const kind=lane.boss?'king':lane.kind;
      const [sprite,name]=beasts[kind];
      const phase=lane.boss ? (bossDone.length===0?1:bossDone.length>=lane.ids.length-1?3:2) : 0;
      const column=lane.boss?'1/-1':lane.column+1;
      return h('div',{key:lane.id,className:'keep-lane',style:{gridColumn:column}},
        h('div',{'data-id':lane.id,className:'keep-unit'+(hit?' hurt':'')+(impact?.finisher?' vanquished':''),
          style:{top:position+'%',transform:'translateY(-'+position+'%)'}},
          h('button',{...hintButton(id),className:'keep-creature','aria-label':name+(quiz?' · Chọn ':' · Gợi ý cho ')+prompt(id)},
            lane.boss ? h(VB.King,{phase}) : h('img',{className:'keep-beast '+kind,src:'./src/art/'+sprite+'.webp',width:160,height:140,draggable:false,alt:''})),
          lane.boss?h('div',{className:'keep-list'},lane.ids.map(label)):label(id)));
    }
    const status=warning?'Cảnh báo':bossHere?'Boss':'Phòng thủ';
    return h('section',{className:'keep','aria-label':VB.modeTitles.castle},notice,
      h('div',{className:'keep-board'},
        h('div',{className:'keep-bar'},
          h('button',{type:'button',onClick:onFinishEarly,'aria-label':'Thoát trận'},h(VB.Icon,{name:'logOut',size:20})),
          h('span',{'aria-label':'Máu lâu đài '+hp+'/5',className:'keep-hearts'},'♥'.repeat(hp),h('i',null,'♥'.repeat(5-hp))),
          h('b',null,other?'Đối thủ · '+other.score+'đ · '+(other.castle?.hp??5)+'♥':status),
          h('span',null,me.currentIndex+'/'+words.length+' từ',settings.timeLimitSec>0?' · '+VB.formatClock(remainingMs):''),
          h('strong',null,me.score+' điểm'),
          h('button',{type:'button',onClick:()=>VB.openMusic?.(),'aria-label':'Nhạc nền'},h(VB.Icon,{name:'music',size:18}))),
        h('div',{ref:field,className:'keep-field world-'+terrain+(bossHere?' boss':'')+(impact&&!impact.hit?' breach':'')},
          h('div',{className:'keep-land','aria-hidden':true},
            h('div',{className:'keep-portal'})),
          h(VB.Weather,{terrain}),
          h('div',{className:'keep-wall','aria-hidden':true}),
          h('div',{className:'keep-tower','aria-hidden':true}),
          h('div',{className:'keep-hero'+(impact?.hit?' cast':'')},h(VB.Chibi,{look,pose:impact?.hit?'attack':''}),h(VB.Pet,{id:look.pet,mood:impact?(impact.hit?'excited':'sad'):warning?'excited':'idle'})),
          h('div',{className:'keep-lanes'},lanes.map(row)),
          warning&&h('div',{role:'alert',className:'boss-entry'},
            h('div',{className:'boss-seal'},h('img',{src:'./src/art/king.webp',alt:''})),
            h('strong',null,beasts.king[1]),h('span',null,'Boss sắp xuất hiện!')),
          impact?.finisher&&h('div',{className:'boss-finish',role:'status'},
            h('div',{className:'boss-burst',style:{left:impact.x,top:impact.y}},
              Array.from({length:16},(_,i)=>h('i',{key:i,style:{'--angle':i*22.5+'deg'}}))),
            h('strong',null,'Đã hạ '+beasts.king[1]+'!')),
          impact&&h(React.Fragment,null,
            impact.hit&&h(VB.Attack,{look,target:impact}),
            h('b',{className:'keep-pop',style:{left:impact.x,top:impact.y}},impact.hit?(impact.points?'+20':'✓'):'−'+impact.damage)))),
      h('div',{className:'keep-form'},
        // Some mobile keyboards keep composition open until Enter. Match the visible value on each input.
        quiz?h('div',{className:'keep-quiz'},active!=null&&!impact&&h(React.Fragment,null,
          h('strong',null,prompt(active)),
          h(VB.QuizChoices,{key:(bossHere?'boss':'mob')+active,word:words[active],words,match:roomState.isSolo?null:roomState.matchSeq,disabled:paused,
            choose:choice=>{
              if(choice===words[active].vi)resolve([active],true);
              else {
                notify(false);
                onProgress({struggledWordIds:[...new Set([...(me.struggledWordIds||[]),words[active].id])]});
              }
            }}))):
        h('input',{...VB.answerProps,ref:input,value:text,'aria-label':placeholder,
          placeholder,lang:language,enterKeyHint:'done',onChange:e=>setText(e.target.value),
          onKeyDown:e=>{
            if(e.key!=='Enter'||e.repeat||e.nativeEvent.isComposing||e.keyCode===229)return;
            e.preventDefault();
            if(paused||lock.current||!guess||!live.length||target!=null||expired)return;
            notify(false);
            e.currentTarget.select();
          }})),
      h('p',null,warning?'Chuẩn bị trả lời từng từ trên Boss.':impact?.finisher?'Bạn đã hoàn thành tất cả từ trên Boss!':quiz?'Chạm vào quái hoặc từ trên Boss để đổi mục tiêu.':bossHere?'Chạm vào từng từ trên Boss để nhận gợi ý.':'Chạm vào quái để mở thêm một chữ cái.'));
  };
})(window.VB);
