(function(VB){
  const h=VB.h;
  // All projectiles face right in a common 64-unit coordinate system.
  const magic=[
    ['#007e76','#63ffca','M-30 4Q-7-23 24-16L13-9Q37-2 23 11Q10 23-9 14Q17 13 14 3Q11-5-10 1L-2-8Z M-24 14Q-10 2 8 4L-12 16Z'],
    ['#d42b38','#ff9e25','M-30-22Q-17-9-7-12L-13-24Q2-21 13-15Q31-10 24 8Q19 24-7 19L-24 12L-10 9Q-24 4-30-22Z'],
    ['#2759c5','#64f5ff','M-25 0L-12-8L-15-23L1-14L13-24L15-10L29 0L14 8L13 23L0 14L-15 23L-12 9Z'],
    ['#c55b15','#ffca39','M4-26L11-8L30-6L16 7L20 24L4 15L-12 24L-9 6L-25-6L-4-8Z'],
    ['#9854ce','#ffdb48','M-31 9L3-24L2-9L30-12L-6 24L-3 6Z'],
    ['#27763f','#a9ef43','M-26 20Q-18-22 28-20Q18 22-16 16L6-7Z'],
    ['#404991','#a9cbff','M-27-24L-2-12L24-27L12-2L27 24L2 12L-24 27L-12 2Z'],
    ['#532aad','#c194ff','M-13-26Q27-23 24 4Q21 29-16 25Q22 0-13-26Z'],
    ['#cc2869','#ff91bd','M0 25Q-38-2-22-18Q-10-28 0-14Q10-28 22-18Q38-2 0 25Z'],
    ['#368fad','#ccfcff','M-29 24L-17 7L-19-5L-13 0Q-8-22 27-24L21-8L8-3L18-2L6 9L-6 8L0 14L-14 14Z'],
    ['#1756bb','#35cfff','M-30 11Q-9-29 14-18Q30-12 21 4Q15-9 5 1Q-2 12 26 13Q5 26-17 11L-7 22Z'],
    ['#432579','#dc84ff','M-29-19L-8-11L-6-19L0-12L7-19L9-10L29-19Q19-5 24 4Q8 0 0 21Q-8 0-24 4Q-19-5-29-19Z']
  ];
  VB.weaponAction=id=>['slash','twin','cast','thrust','heavy','heavy','bow','slash','thrust','fan','cast','slash'][id]||'slash';
  VB.Spell=function Spell({effect}){
    const [edge,light,d]=magic[effect]||magic[0];
    return h('svg',{className:'spell-icon',width:68,height:68,viewBox:'-34 -34 68 68','aria-hidden':true},
      h('path',{d,stroke:edge,fill:light,strokeWidth:5,strokeLinejoin:'round'}),
      h('path',{d,fill:'#fff',opacity:.68,transform:'scale(.64)'}),
      h('path',{d:'M1-11Q2-1 11 0Q2 1 1 11Q0 1-9 0Q0-1 1-11',fill:effect===6?edge:'#fff'}));
  };

  // Companion effects share the hero's animation clock and never resolve a hit.
  const petSpells=[
    ['Hỏa hồ','#ff5236','#ffdb65','M-25-15Q-9-4-5-9L-12-17Q13-17 18-3Q21 17 2 16L-23 9-9 6Z'],
    ['Mây hồng','#df5499','#ffd2ef','M-14 10C-28 6-22-8-13-7C-11-22 8-22 10-8C25-10 26 10 13 10Z'],
    ['Lốc lá','#119867','#acff79','M-20 12Q-19-17 23-14Q17 18-13 16L9-6Z'],
    ['Sao băng','#8652e7','#ffe890','M0-21L6-7 22-6 10 5 14 20 0 12-14 20-10 5-22-6-6-7Z'],
    ['Sóng ngọc','#138bdb','#86f6ff','M-17 0A17 17 0 1 0 17 0A17 17 0 1 0-17 0'],
    ['Mưa mật','#d37712','#ffcf45','M-19 0L-10-17 10-17 19 0 10 17-10 17Z']
  ];
  VB.petSkill=id=>petSpells[id][0];
  function PetMagic({id}){
    const [,edge,light,d]=petSpells[id];
    const token=(key,transform)=>h('g',{key,transform},
      h('path',{d,stroke:edge,strokeWidth:3,fill:light,strokeLinejoin:'round'}),
      h('path',{d:id===4?'M-11-2Q-10-11 0-11':id===1?'M-6-3Q-4-8 0-3Q4-8 6-3Q7 0 0 6Q-7 0-6-3':'M-5-4L0-9 5-4 0 3Z',
        stroke:'white',strokeWidth:2,fill:id===4?'none':'white'}));
    return h('g',{className:'pet-magic-shot','data-skill':VB.petSkill(id)},
      h('g',{stroke:light},
        h('path',{stroke:edge,strokeWidth:9,opacity:.65}),
        h('path',{strokeWidth:4,strokeDasharray:['14 4','2 9','9 6','3 7','1 8','6 5'][id]})),
      h('g',null,token(0,''),token(1,'translate(-24 -12) scale(.46)'),token(2,'translate(-33 9) scale(.3)')),
      h('g',null,Array.from({length:6},(_,i)=>token(i,'rotate('+i*60+') translate(40 0) scale(.42)'))));
  }

  function petFlight(group,pet,box,endX,endY,target,back,id,size){
    const rect=pet.getBoundingClientRect();
    const x=rect.left-box.left+rect.width/2,y=rect.top-box.top+rect.height*.45;
    const [trail,bolt,burst]=group.children;
    const cx=target?Math.min(box.width-16,(x+endX)/2+box.width*.28):(x+endX)/2;
    const cy=target?(y+endY)/2:box.height*(back?1.04:.78);
    const scale=Math.max(.56,size/42);
    return (u,b,reduced)=>{
      const v=1-u;
      if(!reduced){
        const px=x*v*v+2*cx*v*u+endX*u*u,py=y*v*v+2*cy*v*u+endY*u*u;
        const angle=Math.atan2(v*(cy-y)+u*(endY-cy),v*(cx-x)+u*(endX-cx))*180/Math.PI;
        const line='M'+x+' '+y+' Q'+(x*v+cx*u)+' '+(y*v+cy*u)+' '+px+' '+py;
        for(const segment of trail.children)segment.setAttribute('d',line);
        trail.style.opacity=Math.max(0,1-b*3);
        bolt.setAttribute('transform','translate('+px+' '+py+') rotate('+(id===1?0:angle+(id===2||id===3?360*u:0))+') scale('+scale*(.45+.55*Math.min(1,u*5))+')');
        bolt.style.opacity=b?0:1;
      }else{
        trail.style.display=bolt.style.display='none';
      }
      burst.style.opacity=b?1-b:0;
      burst.setAttribute('transform','translate('+endX+' '+endY+') rotate('+(reduced?0:b*60)+') scale('+scale*(reduced?1:1+b)+')');
    };
  }

  // One silhouette, arc height, flutter frequency and rotation per wardrobe wing.
  const wingShots=[
    null,
    ['M-14 7Q-7-10 14-8Q9 1 4 2L6-2Q1 5-8 5L6-4Z',1.2,1,45], // feather
    ['M-16-7L3-4L-1-10L16 0L-1 10L3 4L-16 7L-7 0Z',.75,3,0], // dragon fang
    ['M0 0C-21-24-16 1-8 2C-15 14-3 13 0 4C3 13 15 14 8 2C16 1 21-24 0 0Z',1.1,4,25],
    ['M-15 0L-2-7L16 0L-2 7ZM-6 0L0-3L9 0L0 3Z',.5,0,0], // ice
    ['M-17-8Q-4-6 0-10Q19-8 14 3Q9 15-9 8L-4 4L-16 1L-7-2Z',1,2,0],
    ['M-16-8Q-9-8-4-3L-3-9L0-6L3-9L4-3Q9-8 16-8L12 5Q6 1 0 11Q-6 1-12 5Z',.9,5,-30],
    ['M-13 6Q-11-10 14-7Q9 12-10 8L6-3Z',1.15,2,290],
    ['M-16-8L0-8L10 0L0 8H-16L-6 0ZM6-8L12-8L21 0L12 8H6L15 0Z',.28,0,0],
    ['M-6-13A14 14 0 1 1-6 13Q12 0-6-13Z',1.45,0,190],
    ['M13 0A13 13 0 1 1-13 0A13 13 0 1 1 13 0M8 0A8 8 0 1 0-8 0A8 8 0 1 0 8 0',.8,2,120],
    ['M0 9Q-20-1-6-13L0-8L6-13Q20-1 0 9Z',1.35,3,380],
    ['M0-16L4-4L16 0L4 4L0 16L-4 4L-16 0L-4-4Z',.65,1,270]
  ];
  function WingMagic({id}){
    const [edge,light]=VB.wingColors(id);
    return h('g',{className:'wing-magic','data-wing':id,strokeLinejoin:'round'},
      Array.from({length:6},(_,key)=>h('g',{key},
        h('path',{d:wingShots[id][0],fill:light,fillRule:'evenodd',stroke:edge,strokeWidth:2.5}),
        h('circle',{cx:-4,cy:-4,r:2.4,fill:'white'}))));
  }

  function wingFlight(group,grip,box,back,endX,endY,size,id){
    const [,height,waves,spin]=wingShots[id];
    const particles=Array.from(group.children,(node,i)=>{
      const side=i%2?1:-1, row=Math.floor(i/2);
      const x=grip.e+grip.a*((back?159:123)+side*120)-box.left;
      const y=grip.f+grip.d*132-box.top;
      const angle=Math.atan2(endY-y,endX-x);
      const radius=angle+side*(.65+row*.93);
      return (u,b,reduced)=>{
        const t=reduced?1:Math.max(0,(u-row*.12)/(1-row*.12));
        const arc=side*size*Math.sin(Math.PI*t)*(height*(1.75-row*.5)+.32*Math.sin(waves*Math.PI*t));
        const spread=size*(reduced?1.6:2.4*Math.sqrt(b));
        const px=x+(endX-x)*t-Math.sin(angle)*arc+Math.cos(radius)*spread;
        const py=y+(endY-y)*t+Math.cos(angle)*arc+Math.sin(radius)*spread;
        const rotation=angle*180/Math.PI+side*spin*(t+b);
        const scale=(size/36+.14)*(1-row*.13)*(1-b*.5);
        node.setAttribute('transform','translate('+px+' '+py+') rotate('+rotation+') scale('+scale+')');
        node.style.opacity=(reduced?Number(b>0):Math.min(1,t*8))*(1-b);
      };
    });
    return (...args)=>particles.forEach(draw=>draw(...args));
  }

  VB.Attack=function Attack({look,back=false,target,preview=false}){
    const ref=React.useRef(null);
    const effect=look?.effect??1, action=VB.weaponAction(look?.weapon);
    const [edge,light]=magic[effect]||magic[0];
    const petId=look?.pet;
    React.useLayoutEffect(()=>{
      const svg=ref.current, stage=svg.parentElement;
      const source=stage.querySelector(target?'.keep-hero':preview?'.chibi':back?'.duel-enemy':'.duel-hero');
      const box=stage.getBoundingClientRect(), from=source.getBoundingClientRect();
      const sign=back?-1:1;
      // The sprite can be letterboxed or mirrored, especially on narrow phones.
      const sprite=source.matches('.chibi')?source:source.querySelector('.chibi');
      const grip=sprite?.getScreenCTM();
      const x=grip?grip.e+grip.a*(back?46:236)-box.left:from.left-box.left+from.width*.5+sign*Math.min(from.width,from.height)*.21;
      const y=grip?grip.f+grip.d*126-box.top:from.top-box.top+from.height*.54;
      const opponent=!target&&!preview&&stage.querySelector(back?'.duel-hero':'.duel-enemy').getBoundingClientRect();
      const endX=target?target.x:preview?box.width*.88:opponent.left-box.left+opponent.width/2;
      const endY=target?target.y:preview?box.height*.28:opponent.top-box.top+opponent.height*.52;
      const dx=endX-x,dy=endY-y;
      const size=Math.max(15,Math.min(39,from.height*.2));
      const angle=Math.atan2(dy,dx)*180/Math.PI;
      const curve=action==='bow'||action==='thrust'?0:Math.min(55,Math.hypot(dx,dy)*.18);
      const cx=(x+endX)/2+(target?curve:0),cy=(y+endY)/2-(target?0:sign*curve);
      const [trail,arc,bolt,burst]=svg.children;
      const petGroup=svg.querySelector('.pet-magic-shot');
      const wingGroup=svg.querySelector('.wing-magic');
      const wings=wingGroup&&grip&&wingFlight(wingGroup,grip,box,back,endX,endY,size,look.wings);
      const pet=(preview?stage:source).querySelector('.pet-art');
      const companion=petGroup&&pet&&petFlight(petGroup,pet,box,endX,endY,target,back,petId,size);
      if(petGroup&&!companion)petGroup.style.display='none';
      const set=(node,value)=>node.setAttribute('transform',value);
      const place=(a,b)=>'translate('+a+' '+b+') ';
      const launch=preview?135:target?54:75, land=preview?390:target?218:265;
      const duration=preview?720:target?425:530;
      const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
      const start=performance.now();
      let frame;
      function draw(now){
        const t=Math.max(0,now-start);
        if(t>=duration){svg.style.visibility='hidden';return;}
        const u=Math.max(0,Math.min(1,(t-launch)/(land-launch))),v=1-u;
        const b=Math.max(0,(t-land)/(duration-land));
        if(companion)companion(u,b,reduced);
        if(wings)wings(u,b,reduced);
        const bx=x*v*v+2*cx*v*u+endX*u*u,by=y*v*v+2*cy*v*u+endY*u*u;
        if(!reduced){
          const path='M'+x+' '+y+' Q'+(x*v+cx*u)+' '+(y*v+cy*u)+' '+bx+' '+by;
          for(const line of trail.children)line.setAttribute('d',path);
          trail.style.opacity=Math.max(0,1-b*4);
          arc.style.opacity=Math.sin(Math.PI*Math.min(1,t/land));
          set(arc,place(x,y)+'rotate('+angle+') scale('+size/30+')');
          const spin=effect===6?u*480:effect===3?u*180:0;
          set(bolt,place(bx,by)+'rotate('+(angle+spin)+') scale('+size/32*(.28+.72*Math.min(1,t/launch))+')');
          bolt.style.opacity=b?0:1;
        }
        burst.style.opacity=t<land?0:1-b*b;
        set(burst,place(endX,endY)+'rotate('+angle+') scale('+size/32*(reduced?1:.38+Math.sqrt(b)*1.24)+')');
        frame=requestAnimationFrame(draw);
      }
      draw(start);
      return ()=>cancelAnimationFrame(frame);
    },[]);
    return h('svg',{ref,className:'combat-fx','aria-hidden':true,fill:'none',strokeLinecap:'round'},
      h('g',null,...[ [edge,13,.42],[light,7,.92],['white',2,1] ].map(([stroke,strokeWidth,opacity])=>
        h('path',{key:stroke,stroke,strokeWidth,opacity}))),
      h('g',{stroke:light,strokeWidth:3},
        action==='cast'?h('g',null,h('circle',{r:33}),h('path',{d:'M0-34L30 17H-30ZM0 34L30-17H-30Z',strokeWidth:1.5})):
        action==='bow'||action==='thrust'?h('path',{d:'M-36-10L36 0L-36 10L-10 0Z',fill:'white'}):
        h('g',{fill:'white'},h('path',{d:'M-31-57Q65-14-8 55Q41-13-31-57Z'}),
          (action==='twin'||action==='fan')&&h('path',{d:'M-36 39Q89 6-2-44Q57 7-36 39Z'}))),
      h('g',null,h('g',{transform:'translate(-34 -34)'},h(VB.Spell,{effect}))),
      h('g',null,h('circle',{r:28,stroke:light,strokeWidth:3}),h('circle',{r:22,stroke:'white',strokeWidth:1.4}),
        h('path',{d:'M-46 0L-8-7L3-36L10-7L40 0L10 7L-1 34L-8 7Z',fill:'white',stroke:light,strokeWidth:2}),
        Array.from({length:10},(_,i)=>h('path',{key:i,transform:'rotate('+(i*36+14)+')',d:i%2?'M32 0H39':'M34 0H51',stroke:i%2?'white':light,strokeWidth:3}))),
      petSpells[petId]&&h(PetMagic,{id:petId}),
      wingShots[look?.wings]&&h(WingMagic,{id:look.wings}));
  };
})(window.VB);
