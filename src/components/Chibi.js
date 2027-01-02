(function (VB) {
  const h = VB.h;
  const ink = '#202035', snow = '#fffaf0', gold = '#ffce69', skin = '#ffdfc5';
  const palettes = [
    ['Ngọc', '#249e85', '#155b59', '#9efad4'],
    ['Lửa', '#ed6042', '#9e3641', '#ffe6a3'],
    ['Băng', '#579de5', '#284f94', '#aff6ff'],
    ['Đào', '#f278a4', '#993461', '#ffdce8'],
    ['Nắng', '#ffa52f', '#ac5226', '#fff5ae'],
    ['Đêm', '#464e74', '#272740', '#c7deff'],
  ];
  const heroes = [
    ['Mèo Kem', '#665282', '#c8b6f4', '#65facc'],
    ['Cáo Đào', '#e56e53', '#ffba8e', '#ffdb60'],
    ['Thỏ Dâu', '#e876ac', '#ffd2e7', '#80e6ff'],
    ['Gấu Bông', '#935841', '#efbe8f', '#ffab53'],
    ['Nai Kẹo', '#a84bb0', '#faabf3', '#ffca65'],
    ['Sóc Tuyết', '#7599c7', '#e1faff', '#58dfff']
  ];
  const warriors = [
    ['Sư Tử Lôi Đình','#373547','#ecb34f','#ffcd38'],
    ['Hỏa Hổ','#a12d24','#ff7030','#ffab32'],
    ['Ưng Bão Tố','#1b4663','#61cfea','#90f5ff'],
    ['Tê Giác Thép','#31293a','#968585','#ff8356'],
    ['Rồng Chiến','#842237','#ef4655','#ffce46'],
    ['Sói Băng','#263854','#a8c9f3','#47dfff']
  ];
  const species=[
    ['cat','fox','rabbit','bear','deer','squirrel'],
    ['lion','tiger','eagle','rhino','dragon','wolf']
  ];
  VB.heroNames=variant=>(variant===1?warriors:heroes).map(row=>row[0]);
  // Left wing sprites share the same shoulder anchor. The other side is reflected.
  const wings=[
    ['Tháo cánh'],
    ['Thiên sứ','#bcdcff','#fffef6'],
    ['Hắc long','#563376','#df69fc'],
    ['Bướm đào','#ed67ac','#ffd5e8'],
    ['Băng tinh','#418acb','#b6ffff'],
    ['Phượng lửa','#e54437','#ffdb4d'],
    ['Dơi đêm','#373156','#9672ef'],
    ['Lá non','#1f996a','#b6f976'],
    ['Cơ giáp','#456886','#6ef6ff'],
    ['Nguyệt quang','#6358bb','#ffed96'],
    ['Tiên cá','#168ba9','#75f5de'],
    ['Hoa anh đào','#cf5182','#ffc1ca'],
    ['Thần quang','#f0a531','#fff6ba']
  ];
  VB.wingColors=id=>wings[id].slice(1,3);
  function gear(type,id,x,y,width,height){
    return h('image',{href:'./src/art/'+type+'-'+id+'.webp',x,y,width,height,preserveAspectRatio:'none'});
  }
  function wingPair(id){
    return h('g',{className:'hero-wings',transform:'translate(10 0)'},mirror(
      h('g',{className:'hero-wing'},gear('wing',id-1,-56,47,187,180))));
  }
  VB.WingIcon=function WingIcon({id}){
    return h('svg',{className:'wing-icon',viewBox:'-52 30 370 218',stroke:ink,strokeLinejoin:'round','aria-hidden':true},
      id?wingPair(id):h('g',{stroke:'#b9cde8',strokeWidth:10,fill:'none'},
        h('circle',{cx:123,cy:145,r:73}),h('path',{d:'M72 94L174 196'})));
  };
  VB.catalog = {
    variant: ['Nữ', 'Nam'],
    hero: VB.heroNames(0),
    suit: ['Vệ binh', 'Nhẫn giả', 'Pháp sư', 'Long giáp', 'Thủy thủ', 'Samurai', 'Thợ săn', 'Hoàng gia', 'Phi hành gia', 'Võ phục', 'Áo tuyết', 'Thiên sứ'],
    hat: ['Để tóc tự nhiên', 'Băng trán', 'Vương miện', 'Hoa mai', 'Kính bay', 'Hào quang', 'Tai nghe', 'Nơ lụa', 'Mầm xanh', 'Sừng hươu', 'Bịt mắt', 'Mũ phù thủy'],
    weapon: ['Kiếm sao', 'Song đao', 'Trượng trăng', 'Thương rồng', 'Rìu đôi', 'Búa thần', 'Cung ngọc', 'Kiếm lửa', 'Đinh ba', 'Quạt lụa', 'Trượng mặt trời', 'Lưỡi hái'],
    effect: ['Gió lốc', 'Hỏa cầu', 'Băng tinh', 'Sao băng', 'Sấm sét', 'Lá bay', 'Phi tiêu', 'Trăng khuyết', 'Trái tim', 'Lông vũ', 'Sóng biển', 'Dơi đêm'],
    wings: wings.map(row=>row[0]),
    color: palettes.map(row => row[0]),
  };
  VB.swatches = palettes.map(row => row[1]);
  VB.cleanLook = value => Object.fromEntries(Object.entries(VB.catalog).map(([key, list]) => {
    if(key==='wings' && value?.wings==null && value?.suit===11)return [key,1];
    const n = value?.[key];
    return [key, Number.isInteger(n) && n >= 0 && n < list.length ? n : 0];
  }));

  function p(d, fill, strokeWidth = 3.6) {
    return h('path', { d, fill, strokeWidth });
  }
  function oval(cx, cy, rx, ry, fill, strokeWidth = 0) {
    return h('ellipse', { cx, cy, rx, ry, fill, strokeWidth });
  }
  function star(x, y, size, fill = snow) {
    return h('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + size + ')' },
      p('M0-10Q1-1 8 0 1 1 0 10-1 1-8 0-1-1 0-10', fill, 0));
  }
  function mirror(...parts) {
    return h(React.Fragment, null, h('g', null, ...parts),
      h('g', { transform: 'translate(246 0) scale(-1 1)' }, ...parts));
  }

  function tail(kind,hair) {
    const line=(d,stroke,strokeWidth)=>h('path',{d,stroke,strokeWidth,fill:'none'});
    const group=(...items)=>h('g',{className:'tail-'+kind},...items);
    switch(kind){
      case 'tiger':{
        const curve='M97 246C45 286 2 252 14 213Q18 198 29 207';
        return group(line(curve,ink,21),line(curve,'#ff8c29',14),
          h('path',{d:curve,stroke:ink,strokeWidth:16,strokeDasharray:'7 12',strokeLinecap:'butt',fill:'none'}),
          oval(27,206,9,9,ink));
      }
      case 'lion':return group(line('M95 242Q34 291 22 217',ink,15),line('M95 242Q34 291 22 217',gold,9),
        p('M22 229Q-1 221 8 192L19 203 29 185Q51 219 22 229Z','#b45927'));
      case 'fox':return group(p('M108 251Q-3 283 14 146Q24 192 62 192L53 181Q106 189 108 251Z',hair),
        p('M14 151L41 182 37 202 26 190 20 211Z',snow,0));
      case 'wolf':return group(p('M106 241L54 206 49 221 8 200 17 232 6 228Q24 271 88 263Z',hair),
        p('M12 206L39 227 27 230 42 246 20 239Z',snow,0));
      case 'squirrel':return group(p('M87 253C-18 270-7 116 55 143C83 159 63 206 40 179Q31 210 87 217Z',hair),
        p('M43 155C5 152 9 234 62 240Q12 211 32 166Q53 184 43 155Z',snow,0));
      case 'rabbit':return group(oval(42,238,25,24,snow,4),oval(31,229,13,12,snow,3));
      case 'bear':return group(oval(49,242,19,19,hair,4));
      case 'deer':return group(p('M80 247Q25 269 25 214Q63 213 80 247Z',hair),p('M32 223Q42 244 68 242Z',snow,0));
      case 'dragon':return group(p('M105 246L54 219 51 235 32 214 28 226 6 198Q4 284 105 246Z',hair),
        p('M25 226L19 211 33 218 37 201 48 230Z',gold,2));
      case 'rhino':return group(line('M104 237Q55 271 29 243',ink,12),p('M35 243L7 227 17 250 31 256Z','#828ba9'));
      case 'eagle':return group(p('M110 221L12 214 24 234 11 239 72 258Z',snow),p('M88 237L22 225 78 244Z','#457596',0));
      case 'cat':return group(line('M92 244C20 289-16 193 32 210',ink,18),line('M92 244C20 289-16 193 32 210',hair,11));
    }
  }

  function face(hero, hat, male, iris, blush, pose) {
    const kind=species[Number(male)][hero];
    const head=hero+(male?6:0);
    // Align each chin with the collar while keeping the eyes on a shared pivot.
    const dx=[-3,-3,0,-1,-3,-3,1,0,-4,-5,-1,-2][head];
    const victory=pose==='victory', sad=pose==='lost', hit=pose==='hit', attack=pose==='attack';
    const fierce=attack||(male&&[1,3,4].includes(hero));
    function eye(side){
      // Draw outer lashes symmetrically, but keep the light source on the same side.
      const mirrorEye='scale('+side+' 1)';
      const brow=sad?'M-15-18Q-4-17 11-25':fierce||hit?'M-17-25Q-8-25 14-16':
        male?'M-16-21Q-6-25 12-20':'M-12-21Q-3-26 9-22';
      const tall=male?13:16;
      return h('g',{transform:'translate('+(side===1?108:162)+' 144)'},
        h('g',{transform:mirrorEye,stroke:'#61333a',opacity:male ? .95 : .72},p(brow,'none',male?3.8:2.4)),
        victory||hit?h('g',{transform:mirrorEye},
          p(hit?'M-12-6L10 1-12 6':'M-15 3Q-4-15 11 1','none',4.4),
          !male&&p('M-12 0l-5-2','none',2.6)):
        h('g',{className:'hero-lids'},
          oval(0,1,16,tall+1,'#fff9ef'),
          h('g',{className:'hero-gaze'},
            h('g',{transform:'translate('+(attack?3:side*1)+' 0)'},
              oval(0,0,12.8,tall,iris,1.9),
              oval(0,-2,7.2,tall*.72,'#201831'),
              h('path',{d:'M-8 '+(tall-6)+'q8 8 16 0',stroke:'#fff9cb',opacity:.72,strokeWidth:1.7}),
              oval(-5,-6,4.3,4.8,'white'),oval(5,4,2.2,2.3,'white'),
              oval(-8,4,1.3,1.3,snow))),
          h('g',{transform:mirrorEye},
            p(attack?'M-19-15L15-8 16-4Q-6-11-16-7Z':male?'M-19-12Q-8-18 14-10L16-6Q-5-14-16-5Z':
              'M-21-13Q-18-10-15-12Q-3-24 13-13L16-8Q-4-22-15-3Z',ink,1),
            !male&&p('M-13-12l-4-5M-9-15l-2-4','none',2.2),
            p('M-13 '+(tall-4)+'q3 4 8 4','none',1.5)),
          sad&&h('g',null,oval(-side*9,11,6,3,'#93dcff'),oval(-side*10,10,2,1,snow))));
    }
    function mouth(){
      if(sad||hit)return p(hit?'M127 165l5-3 5 3 5-3 4 2':'M129 166q7-7 15 0','none',2.7);
      if(attack)return p('M128 166Q136 154 144 166Q136 164 128 166Z','#9b3941',2);
      if(victory||[2,5,6].includes(head))return h('g',{transform:'translate(136 163) scale('+(victory ? 1 : .68)+')'},
        p('M-13-4Q0 0 13-4Q11 11 0 11T-13-4Z','#69253b',2.4),
        p('M-8 6Q0-1 8 6Q0 13-8 6','#ff818b',0),
        p('M-11-3Q0 1 11-3L9 0Q0 3-9 0',snow,0));
      if(kind==='cat'||kind==='fox')return p('M127 162q4 7 9 0q5 7 9 0','none',2.6);
      return p(male&&hero!==2?'M127 164Q139 168 147 159':'M127 161Q136 171 145 161','none',2.7);
    }
    return h('g', { className: 'chibi-head' },
      h('image',{href:'./src/art/hero-'+head+'.webp',x:14+dx,y:8,width:238,height:186,
        preserveAspectRatio:'xMidYMax meet'}),
      h('g',{opacity:victory?1:male ? .42 : .8},oval(98,158,17,9,blush),oval(172,158,17,9,blush)),
      h('g',{className:'chibi-eyes'},eye(1),eye(-1)),
      !male&&h('g',{stroke:'#e07970',opacity:.65},p('M92 157l-2 4m7-4-2 4m7-4-2 4m69-4-2 4m7-4-2 4m7-4-2 4','none',1.4)),
      oval(136,154,2.6,1.4,'#df947e'),
      h('g',{className:'awake-mouth'},mouth()),
      h('g',{className:'sleep-face',opacity:0},
        p('M96 146q10 9 20 0m33 0q10 9 20 0','none',3.5),
        h('ellipse',{className:'yawn',cx:138,cy:165,rx:5,ry:6,fill:'#80364b',strokeWidth:2})),
      kind==='tiger'&&p('M85 152L97 157 86 156 95 164 88 161M186 152L174 157 185 156 176 164 183 161',ink,0),
      kind==='deer'&&mirror(oval(87,151,2,2,snow),oval(90,146,1.6,1.6,snow)),
      hat!==0&&accessory(hat));
  }

  // Head coordinates are shared with the portrait and sleep animation.
  const mounts=[null,[31,48,205,74],[76,0,115,83],[18,72,73,68],
    [58,50,153,73],[52,-6,160,38],[-22,19,309,157],[23,53,85,68],
    [97,0,76,52],[20,-6,222,118],[84,130,47,33],[-3,-9,271,126]];
  function accessory(id){
    return h('g',null,id===10&&p('M55 114L111 146 210 100','none',4),
      gear('accessory',id,...mounts[id]));
  }

  // Teal cloth is the dye reference. Neutral steel stays silver.
  const dyes=['none','hue-rotate(193deg) saturate(1.7)','hue-rotate(38deg)',
    'hue-rotate(152deg) saturate(1.5)','hue-rotate(226deg) saturate(1.8)','hue-rotate(65deg) saturate(.7) brightness(.8)'];
  VB.suitNames=variant=>variant===1?VB.catalog.suit:[
    'Nữ vệ binh','Kunoichi','Phù thủy sao','Long nữ','Thủy thủ','Kimono hoa',
    'Tiên rừng','Nữ hoàng','Du hành sao','Võ sư','Công chúa tuyết','Thiên thần'];
  function costume(suit,color,variant){
    return h('image',{href:'./src/art/'+(variant===1?'suit':'dress')+'-'+suit+'.webp',
      x:29,y:128,width:208,height:174,style:{filter:dyes[color],clipPath:suit===6&&variant!==1?'inset(0 5% 0 0)':undefined},preserveAspectRatio:'none'});
  }

  // The grip stays fixed across weapons. The bow and scythe have off-center handles.
  const grips=[
    [210,.52,.79,13],[154,.50,.79,21],[220,.50,.73,12],[231,.50,.73,13],
    [177,.52,.74,16],[173,.50,.72,16],[153,.56,.51,8],[197,.50,.78,14],
    [220,.52,.73,12],[133,.50,.70,20],[197,.50,.74,15],[170,.40,.72,3]
  ];
  function weaponShape(id,preview=false){
    const [height,gx,gy,angle]=grips[id];
    const width=height*(id===9 ? .98 : id===11 ? .68 : 1.12);
    if(preview)return gear('weapon',id,205-width*gx,208-height*gy,width,height);
    return h('g',{className:'chibi-weapon'},
      h('g',{transform:'translate(205 208) rotate('+angle+')'},
        gear('weapon',id,-width*gx,-height*gy,width,height),
        h('g',{transform:'translate(0 '+(-height*gy+height*.24)+')'},
          h('g',{className:'weapon-glint'},star(0,0,.95)))));
  }

  VB.Chibi = React.memo(function Chibi({ look, pose = '', flip = false, preview, portrait = false }) {
    const { hero, color, suit, weapon, hat } = look;
    const [, locks, light, eyes] = (look.variant===1?warriors:heroes)[hero];
    const [length,,anchor]=grips[weapon];
    const weaponBox=[205-length*.51,208-length*anchor,length*1.02,length].join(' ');
    const showWings=!portrait&&!preview&&!!look.wings;
    const uid=React.useId().replace(/:/g,'');
    const paint=name=>'url(#'+uid+name+')';
    const hair=paint('hair');
    function gradient(name,...colors){
      return h('linearGradient',{id:uid+name,x1:'30%',y1:'0%',x2:'65%',y2:'100%'},
        colors.map((stopColor,i)=>h('stop',{key:i,offset:i/(colors.length-1),stopColor})));
    }
    return h('svg', { viewBox: preview === 'weapon' ? weaponBox : preview === 'suit' ? '22 125 222 178' : portrait ? '-22 -12 310 215' : showWings ? '-50 0 382 300' : '0 0 282 300',
      className: 'chibi ' + (pose || (!preview&&!portrait?'resting':'')), 'data-hero': hero, 'data-variant':look.variant, 'data-action':VB.weaponAction(weapon), 'aria-hidden': true, preserveAspectRatio: 'xMidYMax meet',
      stroke: ink, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
      h('defs',null,
        gradient('hair',light,locks,locks,ink),
        gradient('sleeve',ink,palettes[color][1],palettes[color][2],ink),
        gradient('hand','#fff2da',skin,'#db875e'),
        gradient('eyes',ink,'#382942',eyes,'#fff8c1'),
        h('radialGradient',{id:uid+'blush'},
          h('stop',{offset:0,stopColor:'#ff726d'}),
          h('stop',{offset:1,stopColor:'#ff726d',stopOpacity:0}))),
      preview === 'weapon' ? weaponShape(weapon,true) : h('g', { transform: flip ? 'translate(282 0) scale(-1 1)' : undefined },
        !portrait && h('g', null,
          showWings&&wingPair(look.wings),
          preview!=='suit'&&tail(species[look.variant||0][hero],hair),
          preview!=='suit'&&h('g',{fill:paint('sleeve'),strokeWidth:2},
            h('rect',{x:51,y:165,width:25,height:48,rx:12,transform:'rotate(13 63 199)'}),
            h('rect',{x:191,y:165,width:25,height:48,rx:12,transform:'rotate(-13 203 199)'})),
          costume(suit,color,look.variant)),
        preview !== 'suit' && h('g',{transform:portrait?undefined:'translate(26 9) scale(.80)'},
          face(hero,hat,look.variant===1,paint('eyes'),paint('blush'),pose)),
        !portrait && preview !== 'suit' && h('g',null,
          weapon===1&&h('g',{transform:'translate(267 0) scale(-1 1)'},weaponShape(1)),
          oval(62,208,14,13,paint('hand'),2),
          weapon===0&&h('g',{className:'hero-shield'},gear('accessory',0,20,174,80,95)),
          weaponShape(weapon),oval(205,208,14,13,paint('hand'),2))));
  });
})(window.VB);
