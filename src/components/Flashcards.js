(function(VB){
  const h=VB.h,{useState,useEffect,useRef}=React;
  const savedKey='cards.current',starsKey='cards.stars';
  const pair=w=>JSON.stringify([w.en,w.vi]);
  const button=(text,onClick,props={})=>h('button',{type:'button',onClick,className:'vb-btn-secondary',...props},text);
  VB.cardSession=(words,meta)=>({words,meta,queue:words.map((_,i)=>i),reverse:false});
  VB.CardOptions=function({start}){
    const saved=VB.readData(savedKey,null);
    const stars=Object.values(VB.readData(starsKey,{}));
    return h('div',{className:'fc-options'},
      h('p',null,'Chạm để lật thẻ. Chưa nhớ sẽ gặp lại sau tối đa 3 thẻ, Hơi khó sẽ về cuối lượt. Vuốt trái để ôn lại, phải để đánh dấu đã nhớ.'),
      saved?.queue?.length>0&&button('Học tiếp · '+saved.queue.length+' thẻ còn lại',()=>start(saved)),
      stars.length>0&&button('★ Ôn thẻ yêu thích · '+stars.length,()=>start({...VB.cardSession(stars,{fileName:'Flashcard'}),favoritesOnly:true})));
  };
  VB.Flashcards=function({session,pet,exit}){
    const [deck,setDeck]=useState(session);
    const [flipped,flip]=useState(false);
    const [stars,setStars]=useState(()=>VB.readData(starsKey,{}));
    const [notice,tell]=useState('');
    const [warning,warn]=useState('');
    const [mood,react]=useState('idle');
    const gesture=useRef(null),face=useRef(null);
    const {words,queue,reverse,meta}=deck;
    const current=words[queue[0]],known=words.length-queue.length;
    useEffect(()=>{
      window.scrollTo(0,0);
      return ()=>VB.stopSpeech();
    },[]);
    useEffect(()=>{
      if(session.favoritesOnly)return;
      if(!VB.writeData(savedKey,queue.length?deck:null))warn('Không lưu được tiến độ trên thiết bị này.');
    },[deck]);
    function rate(kind){
      VB.stopSpeech();
      const [id,...rest]=queue;
      if(kind==='again')rest.splice(3,0,id);
      if(kind==='hard')rest.push(id);
      VB.saveBank([current],meta).catch(()=>warn('Không lưu được từ vào kho.'));
      tell(kind==='known'?'Đã nhớ · '+current.en:rest.length===1?'Còn một thẻ, thử lại nhé!':
        kind==='hard'?'Đã đưa về cuối lượt':'Ôn lại sau '+Math.min(3,rest.length-1)+' thẻ');
      react(kind==='known'?'excited':'happy');
      flip(false);
      setDeck({...deck,queue:rest});
      face.current?.focus({preventScroll:true});
    }
    function favorite(){
      const updated={...stars},key=pair(current);
      if(updated[key])delete updated[key];else updated[key]=current;
      if(VB.writeData(starsKey,updated))setStars(updated);
      else warn('Không lưu được thẻ yêu thích.');
    }
    function listen(){
      const fail=()=>tell(VB.soundVolume===0?'Hãy bật âm lượng để nghe.':'Hãy kiểm tra giọng đọc tiếng Anh trên thiết bị.');
      if(!VB.speakEnglish(VB.englishHint(current.en),{onError:fail}))fail();
    }
    const controls=h('div',{className:'fc-row'},button('‹  Thiết lập',exit),
      h('h1',null,'Flashcard'),h(VB.Pet,{id:pet,mood:current?mood:'excited'}));
    if(!current)return h('section',{className:'fc vb-tile'},controls,
      h('h2',null,'Đã nhớ '+words.length+' / '+words.length+' thẻ!'),
      h('p',{role:'alert'},warning),button('Học lại',()=>{
        setDeck({...VB.cardSession(words,meta),reverse});tell('');react('idle');
      }),button('Chọn bộ từ khác',exit,{className:'vb-btn-primary'}));
    const english=reverse===flipped;
    const star=!!stars[pair(current)];
    const note=current.phonetic||current.note;
    const side=en=>h('span',{className:'fc-side'+(en===reverse?' fc-back':''),'aria-hidden':english!==en},
      h('small',null,en?'TIẾNG ANH':'TIẾNG VIỆT'),
      h('strong',{lang:en?'en':'vi'},en?current.en:current.vi),
      en&&note&&h('span',null,note),
      !en&&current.partOfSpeech&&h('span',null,current.partOfSpeech),
      flipped&&english===en&&current.example&&h('em',{lang:'en'},current.example),
      h('small',null,flipped?'Lật lại':'Chạm để lật thẻ'));
    return h('section',{className:'fc vb-tile'},controls,
      h('div',{className:'fc-row'},h('strong',null,'Đã nhớ '+known+' / '+words.length),
        button(reverse?'Việt → Anh':'Anh → Việt',()=>{
          flip(false);VB.stopSpeech();setDeck({...deck,reverse:!reverse});tell('');
        },{title:'Đảo chiều thẻ'})),
      h('progress',{value:known,max:words.length,'aria-label':'Đã nhớ'}),
      h('button',{type:'button',ref:face,className:'fc-card','aria-pressed':flipped,
        onClick:()=>{flip(!flipped);react('idle');tell('')},
        onTouchStart:e=>{
          const t=e.touches[0];
          gesture.current=e.touches.length===1&&flipped?[t.clientX,t.clientY]:null;
        },
        onTouchEnd:e=>{
          if(!gesture.current)return;
          const [x,y]=gesture.current,t=e.changedTouches[0],dx=t.clientX-x;
          gesture.current=null;
          if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(t.clientY-y)*1.6)rate(dx>0?'known':'again');
        }},
        h('span',{className:'fc-turn',key:queue[0]+'-'+queue.length+'-'+reverse},side(true),side(false))),
      h('div',{className:'fc-tools'},
        button(h(React.Fragment,null,h(VB.Icon,{name:'volume2',size:19}),'Nghe'),listen),
        button((star?'★':'☆')+' Yêu thích',favorite,{'aria-pressed':star})),
      h('div',{className:'fc-rates'},
        ...[['again','Chưa nhớ'],['hard','Hơi khó'],['known','Đã nhớ']].map(([kind,label])=>
          button(label,()=>rate(kind),{key:kind,className:kind,disabled:!flipped}))),
      h('p',{role:'status'},notice||(flipped?'Bạn nhớ từ này đến đâu?':'Lật thẻ để tự đánh giá.')),
      warning&&h('p',{role:'alert'},warning));
  };
})(window.VB);
