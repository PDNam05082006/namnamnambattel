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

  VB.Attack=function Attack({look,back=false,target,preview=false}){
    const ref=React.useRef(null);
    const effect=look?.effect??1, action=VB.weaponAction(look?.weapon);
    const [edge,light]=magic[effect]||magic[0];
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
        Array.from({length:10},(_,i)=>h('path',{key:i,transform:'rotate('+(i*36+14)+')',d:i%2?'M32 0H39':'M34 0H51',stroke:i%2?'white':light,strokeWidth:3}))));
  };
})(window.VB);
