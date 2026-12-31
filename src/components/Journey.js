(function(VB){
  const h=VB.h;
  VB.ThemePicker=function ThemePicker(){
    const dialog=React.useRef(null);
    const [theme,setTheme]=React.useState(document.documentElement.dataset.theme);
    React.useEffect(()=>{
      const sync=()=>setTheme(document.documentElement.dataset.theme);
      window.addEventListener('themechange',sync);
      sync();
      return ()=>window.removeEventListener('themechange',sync);
    },[]);
    return h(React.Fragment,null,
      h('button',{type:'button',className:'theme-open','aria-haspopup':'dialog',
        onClick:()=>dialog.current.showModal()},h(VB.Icon,{name:'sparkles',size:20}),'Chủ đề'),
      h('dialog',{ref:dialog,className:'theme-picker','aria-labelledby':'themes-title'},
        h('div',{className:'profile-heading'},
          h('h2',{id:'themes-title'},'Chủ đề NamBattle'),
          h('button',{type:'button','aria-label':'Đóng',onClick:()=>dialog.current.close()},h(VB.Icon,{name:'close'}))),
        h('weather-picker'),
        h('div',{className:'themes'},VB.themes.map(([id,title,caption])=>
          h('button',{key:id,type:'button','data-theme':id,'aria-pressed':theme===id,onClick:()=>{
            VB.setTheme(id);dialog.current.close();
          }},h('span',{className:'theme-view'}),h('strong',null,title,theme===id?' ✓':''),h('small',null,caption))))));
  };

  VB.DaySky=React.memo(function DaySky(){
    return h('div',{className:'day-sky','aria-hidden':true},h('weather-layer'));
  });

  const ranks=[
    [0,'Tân binh'],[20,'Người khám phá'],[60,'Thợ săn từ'],
    [120,'Hiệp sĩ ngôn từ'],[240,'Bậc thầy từ vựng'],[500,'Huyền thoại']
  ];
  VB.PlayerProfile=function PlayerProfile({look,best,count}){
    const modal=React.useRef(null);
    const [prefs]=React.useState(()=>VB.loadSavedPrefs());
    const name=prefs.playerName||prefs.guestName||VB.heroNames(look.variant)[look.hero];
    const level=1+Math.floor(count/20);
    const rank=ranks.filter(([min])=>min<=count).length-1;
    const next=ranks[rank+1];
    const combo=best?.bestCombo||0, accuracy=best?.bestAccuracy||0;
    const badges=[
      ['bookOpen','Trang đầu','Trả lời đúng từ đầu tiên',count>=1],
      ['sparkles','Bạn đồng hành','Giúp pet tiến hóa',count>=20],
      ['zap','Liền mạch','Đạt combo 10 khi tự luyện',combo>=10],
      ['target','Thiện xạ','Đạt 90% chính xác khi tự luyện',accuracy>=90],
      ['award','Bách từ','Trả lời đúng 100 từ',count>=100],
      ['crown','Kho báu','Trả lời đúng 500 từ',count>=500]
    ];
    const earned=badges.filter(b=>b[3]).length;
    const icon=(name,size=20)=>h(VB.Icon,{name,size});
    const identity=h('span',{className:'player-id'},
      h('span',{className:'player-avatar'},h(VB.Chibi,{look,portrait:true})),
      h('span',{className:'player-details'},
        h('strong',null,name),
        h('span',null,'Cấp '+level+' · '+ranks[rank][1]),
        h('progress',{max:20,value:count%20,'aria-label':'Tiến độ lên cấp'})));
    return h(React.Fragment,null,
      h('button',{className:'profile-open',type:'button','aria-haspopup':'dialog',
        onClick:()=>modal.current.showModal()},
        identity,h('span',{className:'profile-link'},icon('trophy',17),'Hồ sơ',icon('arrowRight',16))),
      h('dialog',{ref:modal,className:'profile-dialog','aria-labelledby':'profile-heading'},
        h('div',{className:'profile-heading'},h('h2',{id:'profile-heading'},'Hồ sơ người chơi'),
          h('button',{type:'button','aria-label':'Đóng hồ sơ',onClick:()=>modal.current.close()},icon('close'))),
        h('div',{className:'profile-cover'},identity,h(VB.Pet,{id:look.pet,count})),
        h('p',null,'Còn '+(20-count%20)+' từ để lên cấp '+(level+1)+'. ',
          next?'Danh hiệu “'+next[1]+'” mở ở mốc '+next[0]+' từ.':'Bạn đã mở danh hiệu cao nhất.'),
        h('div',{className:'profile-stats'},
          [[count,'Từ đã học'],[combo,'Combo dài nhất'],[best?.bestAccuracy==null?'—':accuracy+'%','Độ chính xác']].map(([value,label])=>
            h('div',{key:label},h('strong',null,value),label))),
        h('h3',null,'Thành tích · '+earned+'/'+badges.length),
        h('div',{className:'profile-badges'},badges.map(([symbol,title,task,unlocked])=>
          h('div',{key:title,'data-earned':unlocked},
            h('span',null,icon(symbol,24)),
            h('div',null,h('strong',null,title),h('small',null,task)),
            unlocked&&h('span',{'aria-label':'Đã đạt',role:'img'},icon('check',16))))),
        h('p',null,'Mỗi từ tiếng Anh đúng chỉ tính một lần. Cấp và thành tích được lưu trên trình duyệt này.')));
  };

  VB.Celebration=React.memo(function Celebration(){
    const [done,setDone]=React.useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    React.useEffect(()=>{
      if(done)return;
      const timer=setTimeout(()=>setDone(true),3100);
      return ()=>clearTimeout(timer);
    },[done]);
    if(done)return null;
    return h('div',{className:'deck-celebration','aria-hidden':true}, Array.from({length:48},(_,i)=>h('i',{key:i,style:{
      left:(i*37%100)+'%',animationDelay:(i*71%630)+'ms',
      '--drift':(i*23%125-62)+'px','--spin':(i%2?-1:1)*(360+i%7*90)+'deg'
    }})));
  });
})(window.VB);
