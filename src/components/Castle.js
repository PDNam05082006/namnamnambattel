(function(VB){
  const h=VB.h;
  VB.modeTitles.castle='Phòng thủ lâu đài';
  const pick=list=>list[Math.floor(Math.random()*list.length)];

  const warningMs=2500;
  VB.castlePlan=function(words){
    const bossSize=words.length<=2?words.length:pick([2,3]);
    const at=Math.floor(Math.random()*words.length);
    // Sample the whole match, avoiding duplicate spellings on the same boss.
    let pool=words.map((_,i)=>i);
    const ids=[];
    while(pool.length && ids.length<bossSize){
      const id=pick(pool);
      ids.push(id);
      const answer=VB.normalizeViStrict(words[id].en);
      pool=pool.filter(i=>VB.normalizeViStrict(words[i].en)!==answer);
    }
    const typingTime=word=>9000+Array.from(word.en).length*850;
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

  function Monster({kind,boss}){
    return h('svg',{className:'keep-beast '+kind,viewBox:'0 0 100 88','aria-hidden':true,
      stroke:'#29203f',strokeWidth:3.5,strokeLinejoin:'round',strokeLinecap:'round'},
      h('ellipse',{cx:49,cy:80,rx:33,ry:6,fill:'#183c433d',stroke:'none'}),
      (boss||kind==='plum')&&h('path',{fill:'#67418f',d:'M30 60Q18 50 4 65L8 47 2 38Q11 37 9 16Q31 22 38 45H66Q68 22 93 16Q88 36 98 38L90 47 96 64Q79 51 68 64Z'}),
      h('path',{fill:'currentColor',d:'M22 61Q9 77 26 77L39 71H60L78 78Q88 75 78 63 M21 39Q25 18 48 20Q77 17 80 46Q95 78 49 75Q3 77 21 39Z'}),
      h('path',{fill:'#fff',opacity:.21,stroke:'none',d:'M23 41Q33 17 63 28Q37 29 23 53Z'}),
      kind==='moss'?h('path',{fill:'#a1e345',d:'M48 21Q28 26 23 5Q44 0 48 21Q52 1 75 6Q69 25 48 21Z'})
        :h('path',{fill:'#ffe1a1',d:'M21 40Q10 28 17 10Q22 24 35 26ZM65 25Q77 22 82 9Q88 30 77 39Z'}),
      h('path',{fill:'#fff9dc',d:'M26 39L44 47Q29 61 26 39ZM71 39L53 47Q68 61 71 39Z'}),
      h('path',{fill:'#472342',d:'M35 57Q47 61 62 56Q53 76 35 57Z'}),
      h('path',{fill:'white',strokeWidth:1,d:'M39 58L44 65L47 59M53 59L56 65L60 57'}),
      boss&&h('g',null,
        h('path',{fill:'#ffc54a',d:'M33 24L27 6L42 13L50 2L59 13L73 6L67 24Z'}),
        h('path',{fill:'#f54064',strokeWidth:2,d:'M45 16L50 10L55 16L50 22Z'}),
        h('path',{fill:'#ffc54a',d:'M20 50L9 57L22 60L26 69L31 60ZM80 50L91 57L78 60L74 69L69 60Z'})));
  }

  VB.Castle=function Castle({roomState,role,elapsedMs,remainingMs,soundEnabled,onProgress,onFinishAll,onFinishEarly,paused}){
    const {words,players,settings}=roomState;
    const side=role==='guest'?'guest':'host';
    const me=players[side],other=roomState.isSolo?null:players[side==='host'?'guest':'host'];
    const [plan]=React.useState(()=>roomState.castlePlan||VB.castlePlan(words));
    const [scene,setScene]=React.useState(()=>VB.castleNext(plan,{index:0,lanes:[],readyAt:0},0));
    const [start,setStart]=React.useState(0);
    const [hints,setHints]=React.useState({});
    const input=React.useRef(null);
    const [text,setText]=React.useState('');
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
    const target=!guess?undefined:live.find(i=>VB.normalizeViStrict(words[i].en)===guess);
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
      input.current?.focus({preventScroll:true});
      const key=bossHere?'boss-'+i:i;
      const shown=VB.castleHint(words[i].en,hints[key]);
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
      setImpact({ids,hit,next,points:next.score-me.score,damage:hp-next.castle.hp,until:elapsedMs+430,x,y});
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
      return {type:'button',disabled:completed.includes(i),'aria-label':'Gợi ý cho '+words[i].vi,
        onMouseDown:e=>e.preventDefault(),onClick:()=>hint(i)};
    }
    function label(i){
      const done=completed.includes(i);
      const shown=hints[bossHere?'boss-'+i:i];
      const mask=shown&&!done && Array.from(words[i].en).map((ch,k)=>
        shown.includes(k)||!(/[\p{L}\p{N}]/u.test(ch))?ch:'_').join('');
      return h('button',{...hintButton(i),key:i,className:'keep-label'+(done?' struck':'')},
        words[i].vi,mask&&h('span',{className:'keep-hint','aria-live':'polite'},mask));
    }
    function row(lane){
      const id=lane.ids.find(i=>!completed.includes(i))??lane.ids[0];
      const hit=impact?.ids.some(i=>lane.ids.includes(i));
      const position=progress(lane)*100;
      const column=lane.boss?'1/-1':lane.column+1;
      return h('div',{key:lane.id,className:'keep-lane',style:{gridColumn:column}},
        h('div',{'data-id':lane.id,className:'keep-unit'+(hit?' hurt':''),
          style:{top:position+'%',transform:'translateY(-'+position+'%)'}},
          h('button',{...hintButton(id),className:'keep-creature'},
            h(Monster,{kind:lane.boss?'king':lane.kind,boss:lane.boss})),
          lane.boss?h('div',{className:'keep-list'},lane.ids.map(label)):label(id)));
    }
    const status=warning?'Cảnh báo':bossHere?'Boss':'Phòng thủ';
    return h('section',{className:'keep','aria-label':VB.modeTitles.castle},
      h('div',{className:'keep-board'},
        h('div',{className:'keep-bar'},
          h('button',{type:'button',onClick:onFinishEarly,'aria-label':'Thoát trận'},h(VB.Icon,{name:'logOut',size:20})),
          h('span',{'aria-label':'Máu lâu đài '+hp+'/5',className:'keep-hearts'},'♥'.repeat(hp),h('i',null,'♥'.repeat(5-hp))),
          h('b',null,other?'Đối thủ · '+other.score+'đ · '+(other.castle?.hp??5)+'♥':status),
          h('span',null,me.currentIndex+'/'+words.length+' từ',settings.timeLimitSec>0?' · '+VB.formatClock(remainingMs):''),
          h('strong',null,me.score+' điểm'),
          h('button',{type:'button',onClick:()=>VB.openMusic?.(),'aria-label':'Nhạc nền'},h(VB.Icon,{name:'music',size:18}))),
        h('div',{ref:field,className:'keep-field'+(bossHere?' boss':'')+(impact&&!impact.hit?' breach':'')},
          h('div',{className:'keep-tower'}),
          h('div',{className:'keep-hero'+(impact?.hit?' cast':'')},h(VB.Chibi,{look})),
          h('div',{className:'keep-lanes'},lanes.map(row)),
          warning&&h('div',{role:'alert',className:'keep-warning'},'Boss sắp xuất hiện!'),
          impact&&h(React.Fragment,null,
            impact.hit&&h('i',{className:'duel-shot '+VB.shotStyle(look),style:{'--x':impact.x+'px','--y':impact.y+'px'}}),
            h('b',{className:'keep-pop',style:{left:impact.x,top:impact.y}},impact.hit?(impact.points?'+20':'✓'):'−'+impact.damage)))),
      h('div',{className:'keep-form'},
        // Some mobile keyboards keep composition open until Enter. Match the visible value on each input.
        h('input',{...VB.answerProps,ref:input,value:text,'aria-label':'Gõ từ tiếng Anh',
          placeholder:'Gõ từ tiếng Anh',onChange:e=>setText(e.target.value)})),
      h('p',null,bossHere?'Chạm vào từng nghĩa trên Boss để nhận gợi ý.':'Chạm vào quái để mở thêm một chữ cái.'));
  };
})(window.VB);
