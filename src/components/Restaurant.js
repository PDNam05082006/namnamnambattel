(function(VB){
  const h=VB.h;
  VB.modeTitles.restaurant='Nhà hàng từ vựng';
  VB.served=p=>(p.correctCount||0)+Object.values(p.errors||{}).filter(e=>e.corrected).length;
  const meals=['Bánh kẹp','Mì nóng','Bánh dâu'];
  function meal(id){
    return h('img',{className:'cafe-meal',src:'./src/art/'+['mode-meal','noodles','shortcake'][id]+'.svg',alt:''});
  }
  function scene({look,turn,serving=false}){
    const seat=turn%3,pet=look?.pet??0;
    const guest=(pet+1+turn%5)%6;
    return h('div',{className:'cafe-scene'+(serving?' serving':''),'aria-hidden':true,
        style:{'--seat':(16+seat*34)+'%'}},
      h('div',{className:'cafe-chef'},h(VB.Chibi,{look:VB.cleanLook(look)})),
      h('div',{className:'cafe-counter'},h('span',null,'✦  Bếp nhỏ  ✦')),
      h('div',{className:'cafe-pan'},h('i'),h('i'),h('i')),
      [0,1,2].map(i=>h('div',{key:i,className:'cafe-seat'+(i===seat?' occupied':'')},
        h('div',{className:'cafe-chair'}),
        i===seat&&h('div',{className:'cafe-guest'},h(VB.Pet,{id:guest,count:0,mood:serving?'happy':'idle'}),
          serving&&h('b',null,'♥')),
        h('div',{className:'cafe-table'},h('b',null,i+1)),
        i===seat&&serving&&h('div',{className:'cafe-plate'},meal(i)))),
      h('div',{className:'cafe-server'},h(VB.Pet,{id:pet,mood:serving?'excited':'idle'}),
        serving&&meal(seat)));
  }
  VB.CafeOrder=React.memo(function CafeOrder({look,turn,word,memory,count}){
    return h('div',{className:'cafe'},
      h(scene,{look,turn}),
      h('div',{className:'cafe-ticket'},
        h('div',null,h('span',null,'Bàn '+(turn%3+1)+' · '+meals[turn%3]),h('span',null,'Đã phục vụ '+count+' khách')),
        h('h2',{lang:memory?'vi':'en'},memory?word.vi:word.en)));
  });
  VB.CafeDelivery=function({feedback,dismiss}){
    return h('div',{className:'answer-overlay'},
      h('button',{className:'cafe-delivery',type:'button',onClick:dismiss,autoFocus:true,
        onKeyDown:e=>{if(e.repeat)e.preventDefault()}},
        h('strong',{role:'status'},feedback.retry?'✓ Đã sửa đúng!':'✓ Chính xác!'),
        h('span',null,h('b',{lang:'en'},feedback.word.en),' · ',feedback.word.vi),
        h(scene,{...feedback.cafe,serving:true}),
        h('small',null,'Bàn '+(feedback.cafe.turn%3+1)+' · Chạm để tiếp tục')));
  };
})(window.VB);
