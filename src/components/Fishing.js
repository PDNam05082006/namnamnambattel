(function(VB){
  const h=VB.h;
  VB.modeTitles.fishing='Câu cá từ vựng';
  const key='nambattle.pond.v1';
  const tiers=['Thường','Hiếm','Huyền thoại','Khổng lồ'];
  const species=[
    ['Cá hề',0,'#ff784d','#fff3ce'],['Cá bạc hà',0,'#48ddbe','#196da3'],
    ['Cá chanh',0,'#ffd245','#ff8249'],['Cá san hô',0,'#ff89aa','#fff0cd'],
    ['Cá kiếm lam',1,'#449fff','#97fbff'],['Cá thiên thần',1,'#ad95ff','#fffbd0'],
    ['Cá nóc sao',1,'#ffb747','#fff5a6'],['Cá cánh tiên',1,'#f777ce','#b9ffed'],
    ['Koi mặt trời',2,'#fff4cf','#ff552f'],['Cá rồng',2,'#ffb232','#ff525e'],
    ['Cá đuối đêm',3,'#645acb','#9cffff'],['Cá voi cực quang',3,'#379acd','#84ffe2']
  ];
  VB.hookFish=()=>{
    const r=Math.random(), tier=r<.55?0:r<.85?1:r<.96?2:3;
    const ids=species.flatMap((s,i)=>s[1]===tier?[i]:[]);
    return ids[Math.floor(Math.random()*ids.length)];
  };
  function read(){
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    const counts=species.map((_,i)=>Number.isSafeInteger(data.counts?.[i])?data.counts[i]:0);
    return {counts,tank:species.map((_,i)=>i).filter(i=>counts[i]>0&&data.tank?.includes(i))};
  }
  VB.landFish=id=>{
    try{
      const data=read(),fresh=data.counts[id]===0;
      data.counts[id]++;
      if(fresh&&data.tank.length<6)data.tank.push(id);
      localStorage.setItem(key,JSON.stringify(data));
      return {id,fresh};
    }catch{return {id,error:true};}
  };
  function Fish({id}){
    const [,tier,body,fin]=species[id];
    const path=(d,fill)=>h('path',{d,fill});
    const dot=(cx,cy,r,fill)=>h('circle',{cx,cy,r,fill,stroke:'none'});
    return h('svg',{viewBox:'0 0 132 100',className:'lake-fish','aria-hidden':true,stroke:'#102648',strokeWidth:3,strokeLinejoin:'round'},
      path(id===10?'M34 47Q-2 27 3 7Q-7 42 34 55Z':id===7||id===8?'M38 50Q20 9 3 13Q22 36 5 47Q22 59 2 87Q25 81 38 50Z':'M40 49Q15 23 4 31L10 50L4 71Q20 77 40 49Z',fin),
      path(id===10?'M42 44Q72-8 112 5L88 49L112 95Q66 98 42 44Z':id===5?'M48 51L74 3L93 44L74 96Z':id===11?'M42 50L60 23L72 42Z':'M42 42Q52 10 81 18L91 41Z',fin),
      id===4&&path('M93 45L130 42L96 55Z',body),
      id===9&&path('M62 32L55 6L76 19L88 6L93 33Z',fin),
      h('ellipse',{cx:69,cy:50,rx:id===6?37:43,ry:id===6?37:id===4?20:28,fill:body}),
      path('M34 60Q71 79 107 57Q78 94 34 60Z','#fff6db'),
      id===0||id===1||id===5?path('M47 29Q36 50 47 70L55 73Q46 48 56 25ZM74 22Q62 50 75 77L83 76Q70 49 84 24Z',fin):
        [0,1,2,3,4].map(i=>h('circle',{key:i,cx:42+i*8,cy:39+i%2*9,r:id===8?8:3,stroke:'none',fill:fin})),
      path('M71 54Q42 44 48 63Q59 74 71 54Z',fin),
      dot(91,44,9,'#152544'),dot(94,41,3.5,'white'),dot(84,55,4,'#ff939f'),
      h('path',{d:'M96 56q5 6 10 0',fill:'none',strokeLinecap:'round'}),
      tier>=2&&path('M22 4L25 13L34 16L25 19L22 28L19 19L10 16L19 13Z','#fff18b'));
  }

  VB.Pond=function Pond({look,fish,count}){
    const tier=species[fish][1];
    const uid=React.useId().replace(/:/g,'');
    const hero=VB.cleanLook(look);
    // Match the hand in the two chibi view boxes, keeping the reel clear of the sleeve.
    const offset=hero.wings?'translate(-1 1.5)':undefined;
    return h('div',{className:'lake'},
      h('span',{className:'lake-label'},'Cá cắn câu! · '+tiers[tier]),
      h('span',{className:'lake-count'},'Đã câu '+count),
      h(VB.Chibi,{look:hero}),h(VB.Pet,{id:look?.pet}),
      h('svg',{className:'lake-rod',viewBox:'0 0 600 240',preserveAspectRatio:'none','aria-hidden':true},
        h('defs',null,
          h('radialGradient',{id:uid+'bob',cx:'.3',cy:'.24',r:'.78'},
            h('stop',{stopColor:'#beffff'}),h('stop',{offset:'.38',stopColor:'#12e5c3'}),
            h('stop',{offset:'.78',stopColor:'#057879'}),h('stop',{offset:1,stopColor:'#102f46'}))),
        [0,1].map(i=>h('ellipse',{key:i,className:'lake-wave',cx:427,cy:180,rx:38+i*16,ry:7+i*3,stroke:'#fffacb',strokeWidth:1.6,fill:'none',opacity:i ? .45 : .9})),
        h('g',{transform:offset},
          h('g',{className:'lake-tackle'},
            h('image',{href:'./src/art/jade-rod.webp',x:130,y:45,width:284,height:101,preserveAspectRatio:'none'}),
            h('ellipse',{cx:161,cy:121,rx:6.3,ry:5.8,fill:'#ffdbbb',stroke:'#432936',strokeWidth:1}),
            h('path',{d:'M156 120q2-5 7-3',stroke:'#fff2d9',strokeWidth:1.6,strokeLinecap:'round',fill:'none'}),
            h('path',{d:'M411 58Q423 113 427 158',stroke:'#263745',strokeWidth:2.4,opacity:.55,fill:'none'}),
            h('path',{d:'M411 58Q423 113 427 158',stroke:'#fff8dc',strokeWidth:1.2,fill:'none'}),
            h('g',{transform:'translate(427 172)',stroke:'#402737',strokeWidth:1.2},
              h('path',{d:'M0 -15V-7',stroke:'#ffd172',strokeWidth:3}),
              h('circle',{cy:-15,r:3.1,fill:'#ff6743'}),
              h('ellipse',{rx:8.5,ry:10.5,fill:'url(#'+uid+'bob)'}),
              h('path',{d:'M-9 -2Q0 1 9 -2L9 2Q0 6-9 2Z',fill:'#ffd66d'}),
              h('ellipse',{cx:-3,cy:-5,rx:2,ry:1.5,fill:'white',stroke:'none'}))))),
      h('div',{className:'lake-shadow',style:{width:(11+tier*3)+'%'}},h(Fish,{id:fish})));
  };
  VB.Catch=function Catch({info:{id,fresh,error}}){
    const [name,tier]=species[id];
    return h('span',{className:'lake-catch'},h(Fish,{id}),name+' · '+tiers[tier],
      h('small',null,error?'Không lưu được cá trên thiết bị này.':fresh?'Loài mới trong bộ sưu tập!':'Đã thêm vào bộ sưu tập'));
  };

  VB.Aquarium=function Aquarium({home,caught}){
    const [data,set]=React.useState(()=>{try{return read();}catch{return null;}});
    const [error,fail]=React.useState(false);
    if(!data)return h('p',{role:'alert'},'Không đọc được bể cá trên thiết bị này.');
    const {counts,tank}=data, total=counts.filter(Boolean).length;
    if(home&&!total)return null;
    function toggle(id){
      const next={counts,tank:tank.includes(id)?tank.filter(n=>n!==id):tank.concat(id)};
      try{localStorage.setItem(key,JSON.stringify(next));set(next);fail(false);}catch{fail(true);}
    }
    return h('div',{className:'aquarium'},
      caught!=null&&h('p',null,'Bạn câu được '+caught+' con trong ván này.'),
      !home&&caught==null&&h('p',null,'Trả lời đúng để kéo cá lên. Cá bắt được sẽ lưu trên trình duyệt này.'),
      h('details',null,h('summary',null,h(Fish,{id:2}),'Bể cá của bạn · '+total+'/'+species.length+' loài',h(VB.Icon,{name:'chevronDown'})),
        h('div',{className:'fish-tank'},tank.length?tank.map((id,i)=>h('div',{key:id,style:{top:(i%3*28+2)+'%',left:(i<3?2:51)+'%',animationDelay:-i*3.5+'s'}},h(Fish,{id}))):'Bể đang trống'),
        h('p',null,'Chọn cá để thả vào bể hoặc cất lại · '+tank.length+'/6'),
        error&&h('p',{role:'alert'},'Không lưu được thay đổi.'),
        h('div',{className:'fish-grid'},species.map(([name,tier],id)=>
          h('button',{key:id,type:'button','aria-pressed':tank.includes(id),disabled:!counts[id]||(!tank.includes(id)&&tank.length>=6),onClick:()=>toggle(id)},
            h(Fish,{id}),h('b',null,counts[id]?name+' ×'+counts[id]:'???'),h('small',null,tiers[tier]))))));
  };
})(window.VB);
