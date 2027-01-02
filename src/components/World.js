(function(VB){
  const h=VB.h;
  const worlds=['autumn','frost','rain','glow'];
  VB.pickWorld=previous=>{
    const choices=worlds.filter(w=>w!==previous);
    return choices[Math.floor(Math.random()*choices.length)];
  };
  VB.useWorld=world=>worlds.includes(world)?world:'autumn';

  VB.Weather=React.memo(function Weather({terrain}){
    const count={autumn:16,frost:32,rain:46,glow:24}[terrain];
    const speed={autumn:6,frost:8,rain:.85,glow:7}[terrain];
    return h('div',{className:'weather','aria-hidden':true},
      Array.from({length:count},(_,i)=>h('i',{key:i,style:{
        left:(i*41%103)+'%',animationDelay:-(i*1.73%10)+'s',
        animationDuration:speed*(.75+(i*7%11)/20)+'s',
        scale:.55+(i%5)*.16
      }})));
  });

  VB.King=React.memo(function King({phase}){
    return h('span',{className:'keep-beast king form-'+phase,'aria-hidden':true},
      phase>1&&h('svg',{key:phase,viewBox:'0 0 240 210',className:'king-aura'},
        h('circle',{cx:120,cy:108,r:95,fill:'none',stroke:'currentColor',strokeWidth:4,strokeDasharray:'42 8 3 7'}),
        [false,true].map(mirror=>h('g',{key:String(mirror),transform:mirror?'translate(240) scale(-1 1)':undefined,
          stroke:'#321b52',strokeWidth:4,strokeLinejoin:'round',fill:'currentColor'},
          h('path',{d:'M52 106Q-12 77 -18 8L25 46 18 17 65 65 89 97Z'}),
          h('path',{fill:'#fff6c0',d:'M8 43L48 84 32 79Z'}),
          phase===3&&h('path',{d:'M62 138L-25 88 0 134 -14 137 38 174 74 165Z M74 44L61 -9 99 29Z'})))),
      h('img',{src:'./src/art/king.webp',alt:'',draggable:false}),
      phase>1&&h('i',{key:'burst'+phase,className:'king-burst'}));
  });
})(window.VB);
