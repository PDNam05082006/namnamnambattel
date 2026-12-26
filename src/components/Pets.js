(function(VB){
  const h=VB.h;
  const pets=[
    ['Cáo Nắng','#ff9958','#ffcf78'],
    ['Thỏ Mây','#ffaacc','#ffd9ec'],
    ['Rồng Lá','#58d8aa','#b6f59b'],
    ['Cú Sao','#a28aff','#d5bcff'],
    ['Kỳ Lân Biển','#70cdff','#afeaff'],
    ['Gấu Mật','#d78b57','#ffcb88']
  ];
  VB.catalog.pet=pets.map(p=>p[0]);
  const path=(d,fill,strokeWidth=3)=>h('path',{d,fill,strokeWidth});
  const dot=(cx,cy,r,fill)=>h('circle',{cx,cy,r,fill,stroke:'none'});
  function mirror(draw){
    return [0,1].map(i=>h('g',{key:i,transform:i?'translate(120 0) scale(-1 1)':undefined},draw()));
  }
  const cream='#fff4db', gold='#ffdc62', ink='#29233f';
  function ear(id,c){
    switch(id){
      case 0:return h('g',null,path('M30 55Q15 7 28 16L53 37Z',c),path('M32 42L28 26 42 37Z','#ffccac',0));
      case 1:return h('g',null,path('M38 48C-1 3 43 -18 51 40Z',c),path('M42 39Q23 11 33 12Q39 10 46 36Z',cream,0));
      case 2:return h('g',null,path('M42 49Q22 37 23 16Q36 29 48 26Z',gold),path('M32 46L11 38 17 56 10 58 30 71Z',c));
      case 3:return path('M28 55Q13 42 16 21L51 35Z',c);
      case 4:return path('M27 72Q-3 73 11 49Q23 51 36 65Z',c);
      case 5:return h('g',null,h('circle',{cx:32,cy:36,r:17,fill:c}),dot(32,36,10,'#fcb392'));
    }
  }
  const forms=[
    ['Lửa','Bờm lửa','Hỏa hồ thiên quang','#ff6545','#ffdc78'],
    ['Mây','Nơ mây','Thỏ nguyệt quang','#ef65aa','#ffd4ee'],
    ['Lá','Sừng ngọc','Long thần đại ngàn','#22c89a','#c0ff81'],
    ['Sao','Mặt nạ sao','Cú tinh tú','#895cfb','#e2c5ff'],
    ['Biển','Vây pha lê','Kỳ lân thủy triều','#2988ef','#8dfaff'],
    ['Mật','Tai hoa mật','Gấu hoàng kim','#ea8930','#fff18c']
  ];
  VB.petForm=(id,level)=>['Bé con','Khăn choàng','Đôi cánh','Vương miện','Giáp ngọc',
    forms[id][1],'Cánh pha lê','Hào quang '+forms[id][0].toLowerCase(),'Ấn tinh linh',forms[id][2]][level-1];

  // Each pet has its own silhouette, particle shape and motion.
  function trait(id,color,light){
    return mirror(()=>{
      switch(id){
        case 0:return h('g',null,path('M35 38L15 15Q11 35 21 46L9 40Q12 56 26 61L13 63Q16 80 40 82L31 69Z',color),
          path('M20 30L29 49 25 48Z',gold,0));
        case 1:return h('g',null,path('M36 36Q5 40 16 16Q31 13 36 36Z',color),path('M35 36Q29 9 46 17L42 33Z',light),dot(35,34,5,gold));
        case 2:return h('g',null,path('M32 42Q10 31 17 9L26 23 30 9 40 37Z',light),
          path('M35 38L22 23 26 34Z',color,0));
        case 3:return path('M59 56Q46 34 13 36L27 51 18 50 29 62Q37 46 59 56Z',gold,2);
        case 4:return h('g',null,path('M29 48L7 25 10 52 2 48 13 74 25 70Z',light),
          path('M24 54L12 37 18 55 10 54 20 68Z',color,0));
        case 5:return h('g',null,Array.from({length:5},(_,i)=>h('circle',{key:i,cx:25,cy:19,r:6,
          transform:'rotate('+i*72+' 25 28)',fill:light,strokeWidth:1.5})),dot(25,28,6,color));
      }
    });
  }

  function wings(level,color,light){
    return mirror(()=>h('g',{className:'pet-wing'},
      level===10&&path('M49 82Q16 62 -7 6Q-14 43 8 63L-8 57Q-4 91 38 96Z',gold,2),
      path('M45 83Q18 84 5 37L1 66 10 71 2 72Q7 91 26 92L12 99Q24 110 43 99Z',light,2.5),
      path('M40 89L9 59 17 75 8 75 28 89 17 86 20 91Z',color,0),
      path('M35 95L22 99 30 93Z',cream,0)));
  }

  function aura(id,level,color,light){
    return h('g',{stroke:'none',className:'pet-aura'},
      h('circle',{cx:60,cy:58,r:65,fill:color,opacity:.24}),
      h('circle',{cx:60,cy:58,r:62,fill:'none',stroke:light,strokeWidth:2,opacity:.85}),
      level>=9&&h('g',{className:'pet-seal',stroke:level===10?gold:light,strokeWidth:1.6,fill:'none'},
        h('circle',{cx:60,cy:58,r:69,strokeDasharray:'21 4 2 4'}),
        path('M60 -15L123 94H-3ZM60 131L123 22H-3Z','none',1.5),
        Array.from({length:6},(_,i)=>h('path',{key:i,d:'M60 -18L65 -11 60 -4 55 -11Z',fill:light,
          transform:'rotate('+i*60+' 60 58)'}))));
  }
  function magic(id,level,light){
    const symbols=[
      'M0 7Q-9 5 -4 -4L-2 -1 2 -10Q1 -5 5 -2Q9 5 0 7Z',
      'M-7 4Q-11 -1 -6 -2Q-4 -9 2 -5L4 -2Q12 -2 8 4Z',
      'M-5 7Q-9 -5 7 -8Q9 5 -5 7Z',
      'M0 -9L3 -3 9 0 3 3 0 9 -3 3 -9 0 -3 -3Z',
      'M0 -7A7 7 0 1 1 -.1 -7M-4 -2L-2 -4',
      'M-7 0L-4 -6H4L7 0 4 6H-4Z'
    ];
    return h('g',{className:'pet-magic'},
      Array.from({length:level===10?10:6},(_,i)=>{
        const angle=i*2.4+.4;
        const x=60+Math.sin(angle)*65,y=58+Math.cos(angle)*62;
        return h('g',{key:i,transform:'translate('+x+' '+y+') scale('+(i%3===0?1:.7)+')'},
          h('path',{className:'pet-spark',style:{animationDelay:-i*.47+'s'},d:symbols[id],
            fill:id===4?'#74eaff55':i%2?light:cream,stroke:id===4?'#ceffff':light,strokeWidth:1.5}));
      }));
  }
  VB.petName=id=>VB.readWardrobe().names[id]||pets[id][0];
  VB.Pet=React.memo(function Pet({id=0,count,cheer=false,mood=cheer?'happy':'idle',companion=false}){
    const [asleep,sleep]=React.useState(false);
    React.useEffect(()=>{
      if(!companion)return;
      let timer;
      function wake(){
        sleep(false);
        clearTimeout(timer);
        timer=setTimeout(()=>sleep(true),15000);
      }
      const events=['pointerdown','keydown','scroll'];
      events.forEach(event=>window.addEventListener(event,wake));
      wake();
      return ()=>{clearTimeout(timer);events.forEach(event=>window.removeEventListener(event,wake));};
    },[companion]);
    if(asleep)mood='sleep';
    const excited=mood==='excited',sad=mood==='sad',sleeping=mood==='sleep';
    const [initial]=React.useState(()=>count??VB.petCount());
    const level=VB.petLevel(count??initial);
    const [,base,tint]=pets[id];
    const [,,,color,glow]=forms[id];
    const c=level>=8?color:base,light=level>=8?glow:tint;
    return h('svg',{viewBox:level>=8?'-21 -23 162 162':level>=7?'-5 -6 130 130':'0 0 120 116',
      'data-mood':mood,'data-motion':level>=3||[2,3,4].includes(id)?'fly':'run',
      'data-level':level,'data-pet':id,style:{'--pet-glow':glow},className:'pet-art'+(cheer?' pet-cheer':''),'aria-hidden':true,
      fill:c,stroke:ink,strokeWidth:3,strokeLinejoin:'round',strokeLinecap:'round'},
      level>=8&&aura(id,level,color,glow),
      level>=5&&path('M40 73L21 108 60 103 99 108 80 73Z',level===10?gold:color),
      level>=7?wings(level,color,glow):level>=3&&mirror(()=>path('M38 86Q5 92 3 61L20 68 14 52 42 65Z',cream)),
      id===0&&h('g',null,path('M74 97Q86 73 110 62Q116 101 74 97Z',c),path('M97 71L109 65 108 81 102 77 99 81Z',cream,0)),
      h('ellipse',{cx:60,cy:85,rx:25,ry:22,fill:c}),
      mirror(()=>h('ellipse',{className:'pet-paw',cx:44,cy:103,rx:10,ry:6,fill:cream})),
      mirror(()=>ear(id,c)),
      path('M23 61Q25 28 60 28Q95 28 97 61Q102 90 60 89Q18 90 23 61Z',c),
      path('M27 65Q27 41 60 42T93 65Q96 84 60 85Q24 84 27 65',light,0),
      path('M26 65Q32 37 60 57Q88 37 94 65Q94 86 60 87T26 65',cream,0),
      id===4&&path('M51 39L60 8 69 39 53 34 65 28 55 24',gold),
      id===2&&h('g',null,path('M59 36Q37 27 46 12Q66 17 59 36Z','#8de76c'),path('M59 35Q57 15 80 18Q78 35 59 35Z','#aff683')),
      id===3&&mirror(()=>h('circle',{cx:43,cy:63,r:15,fill:cream,stroke:'#71569d'})),
      level>=6&&trait(id,color,glow),
      level>=5&&path('M60 34L66 41 60 48 54 41Z',level===10?cream:gold,1.5),
      mirror(()=>h('g',null,
        sleeping?path('M35 62Q42 69 50 62','none',3.6):
        sad?h('g',null,path('M34 59Q42 61 49 54','none',3),dot(43,65,5,ink),dot(41,63,2,'white'),
          h('path',{className:'pet-tear',d:'M37 69Q29 80 37 80Q45 80 37 69',fill:'#68caff',stroke:'#3489bf',strokeWidth:1})):
        excited?path('M43 51L46 58L54 60L48 65L50 73L43 69L36 73L38 65L32 60L40 58Z',gold,2):
        mood==='happy'?path('M36 63Q42 54 48 63','none',4):h('g',{className:'pet-eye'},
          h('ellipse',{cx:43,cy:62,rx:6,ry:8,fill:ink}),dot(41,59,2.7,'white')),
        h('ellipse',{cx:34,cy:72,rx:6,ry:3,fill:'#ff989a',stroke:'none'}))),
      sleeping?dot(60,73,3,ink):sad?path('M54 75Q60 68 66 75','none',3):
      excited?path('M53 69H67Q60 85 53 69Z','#fa7290',2):
      id===3?path('M54 67L60 75 66 67 60 65Z',gold):path('M53 70Q56 76 60 70Q64 76 67 70','none',2.6),
      level>=5?h('g',null,
        path('M29 85L43 81Q60 91 77 81L91 85 82 99 72 96 60 109 48 96 38 99Z',level===10?cream:'#3d3b72',2.5),
        path('M35 86L60 96 85 86 60 105Z',gold,1.5),
        path('M60 85L68 94 60 102 52 94Z',glow,2),
        dot(58,92,2,'white')):level>=2&&h('g',null,path('M39 86Q60 94 81 86L91 100 77 96 60 102 39 94Z','#ef557a'),dot(60,95,5,gold)),
      level>=9?h('g',null,
        path('M32 31L18 10 43 18 39 4 54 15 60 -6 66 15 81 4 77 18 102 10 88 31Z',level===10?gold:glow),
        path('M35 25L60 29 85 25 80 34 60 36 40 34Z',cream,2),
        path('M60 10L70 24 60 34 50 24Z',color,2),dot(59,20,3,cream),
        level===10&&mirror(()=>path('M36 22L26 15 30 23Z',cream,0)))
        :level>=4&&path('M42 30L39 12 52 19 60 5 68 19 81 12 78 30Z',gold),
      sleeping&&h('g',{className:'pet-zzz',stroke:'#edfaff',strokeWidth:4,fill:'none'},
        path('M82 30H91L82 40H91M97 11H111L97 25H111','none',4)),
      excited&&mirror(()=>path('M13 39L16 48L24 51L16 54L13 63L10 54L2 51L10 48Z',gold,1.4)),
      level>=8?magic(id,level,glow):level>=3&&mirror(()=>path('M12 16L15 23 22 26 15 29 12 36 9 29 2 26 9 23Z',gold,1.5)));
  });

  VB.PetProgress=function PetProgress({id=0,count,onOpen,report,nickname,defeated}){
    const level=VB.petLevel(count),next=VB.petMilestones[level];
    const title=report?.error?'Chưa lưu được tiến độ':report?.evolved?'Pet đã tiến hóa!':report?.added?'+'+report.added+' từ mới':'Pet đồng hành';
    return h(onOpen?'button':'div',{className:'pet-progress'+(report?.evolved?' evolving':''),onClick:onOpen,type:onOpen?'button':undefined},
      report?.evolved?h('div',{className:'evolution-stage','aria-hidden':true},
        h(VB.Pet,{id,count:count-report.added}),h('i'),h(VB.Pet,{id,count,mood:'excited'})):
        h(VB.Pet,{id,count,mood:defeated?'sad':report?.added?'happy':'idle'}),
      h('span',{className:'pet-info'},
        h('small',{role:'status'},title,report?.evolved&&' · '+VB.petForm(id,level)),
        h('strong',null,nickname===undefined?VB.petName(id):nickname||VB.catalog.pet[id],h('em',null,'Cấp '+level)),
        h('progress',{max:next||count,value:count,'aria-label':'Tiến độ của pet'}),
        h('span',null,next?count+' / '+next+' từ · '+VB.petForm(id,level+1):count+' từ · Cấp tối đa')),
      onOpen&&h('span',{className:'pet-change'},'Đổi pet',h(VB.Icon,{name:'arrowRight',size:16})));
  };
})(window.VB);
