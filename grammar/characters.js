(function(VB){
  // Shared facial proportions, with a separate pose and props for each lesson.
  const ink='#4a2725', brown='#dfa78b', white='#fffdf8', honey='#ffcf77';
  const path=(d,fill='none',width=3.2)=>`<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
  const dot=(x,y,r,fill=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="${fill}"/>`;
  const g=(transform,content)=>`<g transform="${transform}">${content}</g>`;
  const oval=(x,y,rx,ry,color,angle=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" transform="rotate(${angle} ${x} ${y})"/>`;
  const spark=(x,y,s=1)=>g('translate('+x+' '+y+') scale('+s+')',
    '<g class="wink">'+path('M0-11Q1-2 8 0Q1 2 0 11Q-2 2-8 0Q-1-2 0-11Z','#ffe88f',0)+'</g>');
  const heart=(x,y,s=1)=>g('translate('+x+' '+y+') scale('+s+')',
    path('M0 9C-22-4-7-16 0-6C8-16 22-4 0 9Z','#ff7991',2.4));
  const bow=()=>path('M-10 1Q-25-10-25 4T-9 12Q0 22 9 12Q25 18 25 4T10 1Z',ink);
  function face(color,x,y,tilt,mood,look=0){
    const panda=color===white;
    const ears=[-40,40].map(cx=>oval(cx,-29,12,12,panda?ink:brown)+(panda?'':dot(cx,-29,7))).join('');
    const head=path('M-53 8C-53-25-32-44 0-44C33-44 54-23 54 8C54 33 36 42 0 42C-36 42-53 33-53 8Z',color);
    const eyes=['happy','music'].includes(mood)?path('M-25 11Q-20 3-14 11M14 11Q20 3 25 11'):
      dot(-19,10,5)+(mood==='wink'?path('M14 6L23 10 14 14'):dot(19,10,5));
    let mouth=path('M-4 12Q-6 25 0 24Q6 25 4 12Z','#ff8c94',2.1)+path('M-6 10Q-4 15 0 11Q4 15 6 10','none',2);
    if(mood==='curious')mouth=oval(0,16,4,5,'#ff9697');
    if(mood==='read')mouth=path('M-6 14Q-3 19 0 14Q3 19 6 14','none',2.3);
    const blush=panda?'#ffc1b9':'#ffcb90';
    return g('translate('+x+' '+y+') rotate('+tilt+')',ears+head+
      g('translate('+look+' 0)',dot(-35,23,9,blush)+dot(35,23,9,blush)+eyes+mouth));
  }
  function seated(color,x=80){
    return g('translate('+x+' 0)',path('M-28 84Q-49 126-24 132Q-1 138 26 132Q45 121 28 84Z',color)+
      oval(-26,126,13,16,color,-28)+oval(26,126,13,16,color,28)+
      (color===white?g('translate(0 98) scale(.52)',bow()):''));
  }
  function block(x,y,a,letter,color){
    return g('translate('+x+' '+y+') rotate('+a+')',
      `<rect x="-16" y="-15" width="32" height="34" rx="6" fill="${color}"/>`+
      '<rect x="-13" y="-12" width="26" height="25" rx="5" fill="white" opacity=".3" stroke="none"/>'+
      `<text y="8" text-anchor="middle" fill="${ink}" stroke="none" font-family="sans-serif" font-weight="bold" font-size="22">${letter}</text>`);
  }
  function pencil(x,y,angle){
    return g('translate('+x+' '+y+') rotate('+angle+')',
      path('M-9-31Q0-36 9-31V24L0 43-9 24Z',honey)+path('M-9-21V-33Q0-41 9-33V-21Z','#ff8598')+
      path('M-9 24L0 43 9 24Z','#ffe9c3')+path('M-3 36L0 43 3 36Z',ink,2)+path('M-3-14V17','#fff',1.6));
  }
  const page=(x,y,r)=>g('translate('+x+' '+y+') rotate('+r+')',
    path('M-37-19H25L38 17H-26Z','#fff6d9')+path('M-24-9H12M-20 1H5','#b79276',2.6));
  const motion=(name,parts)=>`<g class="${name}">${parts}</g>`;
  function buddies(state){
    const cheer=state==='cheer',care=state==='support';
    return [brown,white].map((color,i)=>{
      const dir=i?-1:1;
      return motion(i?'buddy-b':'buddy-a',g('translate('+(i?205:100)+' 10)',
        seated(color,0)+face(color,0,58,dir*(care?12:5),cheer?'happy':care?'wink':'read',dir*3)+
        oval(-37,cheer?77:101,11,17,color,-35)+oval(37,cheer?77:101,11,17,color,35)));
    }).join('')+(cheer?spark(29,56,1.5)+spark(273,37,1.6)+spark(157,15):'')+
      (care?motion('love',heart(151,103,1.7)):'');
  }
  const poses={
    study:()=>buddies('study'),cheer:()=>buddies('cheer'),support:()=>buddies('support'),
    translate:()=>seated(white,78)+face(white,77,56,-5,'wink')+
      motion('lift',block(32,94,-14,'V','#8fe6ff')+oval(34,117,11,12,white))+
      motion('file-card',block(122,94,14,'A',honey)+oval(119,117,11,12,white))+
      path('M61 114H93L85 106M93 114L85 122','none',4)+spark(140,29),
    order:()=>seated(brown,91)+face(brown,93,60,10,'wink',-4)+
      motion('lift',block(39,50,-20,'A','#84dcff')+oval(44,75,11,14,brown,-40))+
      block(55,117,0,'B',honey)+block(90,117,0,'C','#ffa3aa')+
      oval(119,105,10,14,brown,35)+spark(17,21)+spark(147,34,.8),
    gap:()=>seated(white,67)+face(white,64,59,-10,'read',6)+
      page(75,123,-6)+oval(43,108,13,9,white,-10)+
      motion('write',pencil(112,89,32)+oval(105,99,13,10,white,-25))+spark(131,28)+spark(146,43,.6),
    error:()=>g('rotate(7 72 80)',seated(white,68)+face(white,66,54,2,'curious',6))+
      motion('inspect',path('M114 89L137 119Q144 130 132 132L105 95Z','#fc8f91')+
      oval(93,69,30,30,'#9ce8ff')+dot(93,69,25,'#f4ffff')+dot(92,68,10)+dot(95,65,3,'white')+
      path('M74 63Q78 53 87 51','none',3)+oval(119,107,12,10,white,-25))+
      path('M129 22L137 10M138 32L151 27','none',4),
    rewrite:()=>seated(brown,75)+
      motion('think',face(brown,72,57,0,'read',0)+
        '<g fill="#fff4" stroke="#523333">'+oval(53,67,16,14,'#ffffff25')+oval(91,67,16,14,'#ffffff25')+
        path('M69 66Q72 62 75 66M37 64L26 61M107 64L118 61')+'</g>')+
      path('M13 111H139L153 136H5Z','#cb8060')+
      path('M37 103H107L125 141H27Z','#fff5d4')+
      path('M51 114H85M48 124H74','none',2.6)+oval(34,106,13,10,brown,-12)+
      motion('quill',path('M103 99Q95 59 151 40L146 65 134 72 144 73Q133 96 103 99Z','#86e6dc')+
        path('M139 55Q110 82 86 126','none',4)+oval(111,103,13,10,brown,-24))+
      spark(15,31,.84)+spark(138,18,.65),
    audio:()=>seated(brown,76)+motion('beat',g('rotate(-11 78 64)',
      face(brown,77,64,0,'music')+path('M20 67C10-5 141-11 135 66','none',10)+
      '<g stroke="#79f6de">'+path('M20 67C10-5 141-11 135 66','none',5)+'</g>'+
      [22,133].map(x=>oval(x,72,13,21,'#44bcae')+oval(x,72,8,16,'#9bf9ea')).join('')))+
      oval(45,106,10,13,brown,-18)+oval(106,106,10,13,brown,18)+
      '<g class="note" stroke="#a6ffee">'+path('M147 39V16L135 21','none',4)+dot(141,39,7,'#a6ffee')+'</g>'+spark(15,44,.8),
    bank:()=>seated(white,91)+face(white,89,53,8,'happy',-3)+
      path('M20 81H62L73 93H131L122 137H24Z','#ffac62')+
      motion('file-card',block(51,96,-12,'A','#afa2ff'))+block(88,101,9,'B','#ffbdc6')+
      path('M25 107H145L128 142H18Z','#b5ec80')+path('M69 120H95','none',4)+
      oval(41,103,12,10,white,-5)+oval(118,103,12,10,white,8)+heart(26,36,.89),
    library:()=>g('translate(20 1)',seated(brown,81)+motion('read-left',face(brown,82,62,-8,'happy',5)))+
      g('translate(124 0)',seated(white,80)+motion('read-right',face(white,83,58,9,'read',-5)))+
      path('M69 107Q115 106 154 124Q191 106 240 107L226 169Q193 165 154 180Q115 165 85 169Z','#ec8796')+
      path('M77 99Q122 96 154 117Q188 96 233 99L220 160Q186 156 154 171Q119 157 90 160Z','#ffefc2')+
      path('M154 117V170M103 116L134 124M106 131L131 137M176 124L206 116M175 137L202 130','none',2.4)+
      path('M187 161L185 180 195 174 201 180 202 159Z','#76dfca',2)+
      oval(80,121,11,14,brown,-26)+oval(227,121,11,14,white,26)+
      motion('love',heart(154,29,.98))+spark(29,54,1.2)+spark(275,88)+spark(289,62,.6)
  };
  VB.grammarArt=key=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','friends');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('viewBox',['library','study','cheer','support'].includes(key)?'0 0 310 186':'0 0 160 150');
    svg.innerHTML=`<g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.2">${poses[key]()}</g>`;
    return svg;
  };
})(window.VB);
