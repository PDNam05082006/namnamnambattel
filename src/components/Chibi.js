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
  // Left wing paths share the same shoulder anchor. The other side is reflected.
  const wings=[
    ['Tháo cánh'],
    ['Thiên sứ','#bcdcff','#fffef6','M123 194Q21 196-37 58Q-47 108-21 143L-38 132Q-28 177 4 189L-15 191Q12 224 78 217Z','M90 204Q9 192-30 87Q-17 157 11 169L-12 163Q19 203 90 204Z'],
    ['Hắc long','#563376','#df69fc','M122 182L21 80 32 46-40 89-24 90-45 204Q-7 157 14 217Q52 187 84 229Z','M-32 174L14 94-15 128 5 203 15 102 70 205 29 93Z'],
    ['Bướm đào','#ed67ac','#ffd5e8','M122 204C28 28-99 4-17 154Q-52 223 15 250L23 221Q72 234 122 204Z','M70 177Q-43 29-24 105Q-13 153 70 177M45 190Q-24 154-10 212Q13 230 45 190Z'],
    ['Băng tinh','#418acb','#b6ffff','M121 210L10 54 22 125-44 82 1 169-37 158 1 207-19 217 59 225Z','M45 196L-27 105 13 180-18 172 21 204ZM36 161L18 81 63 178Z'],
    ['Phượng lửa','#e54437','#ffdb4d','M121 193Q19 203-14 43L-27 115-40 92Q-44 169 16 188L-30 179Q18 254 121 193Z','M85 204Q14 190-13 94L-9 145-27 133Q-11 180 35 196L5 198Z'],
    ['Dơi đêm','#373156','#9672ef','M123 197Q65 97 16 97L2 64-6 109Q-35 123-46 201Q-8 164 10 225Q47 176 64 227Z','M-32 173Q-15 126 2 120L7 201 15 123 47 187 30 117Z'],
    ['Lá non','#1f996a','#b6f976','M120 211Q-16 235-39 139L0 155Q-29 100 0 48Q16 115 56 118L49 90Q78 109 120 211Z','M74 201Q5 165 1 79Q-9 170 74 201M-24 151Q-2 200 46 207Z'],
    ['Cơ giáp','#456886','#6ef6ff','M121 191L29 88-42 52-28 113 32 167-36 137-11 178 22 193-18 191 21 221 100 216Z','M-31 70L18 111 8 112 50 161-18 109ZM-16 157L-5 170 59 197Z'],
    ['Nguyệt quang','#6358bb','#ffed96','M116 211Q-30 169 10 50Q-80 117-10 201Q37 249 116 211Z','M-6 83Q-40 170 63 215Q-50 190-6 83Z'],
    ['Tiên cá','#168ba9','#75f5de','M116 203Q52 144 45 59Q10 123-43 91Q-10 157-40 203Q3 194 17 251Q41 211 116 203Z','M66 202L-21 109 30 184-24 161 33 195-15 196 11 208 20 232 31 209Z'],
    ['Hoa anh đào','#cf5182','#ffc1ca','M120 205C-4 284-69 180-14 165Q-50 145-40 88L-17 103-17 69Q47 63 52 150Q82 143 120 205Z','M66 194Q-8 90-24 119Q-27 153 66 194M56 207Q-29 156-14 203Q2 232 56 207Z'],
    ['Thần quang','#f0a531','#fff6ba','M122 211L41 74 37 135-28 41-15 126-43 105-9 169-36 166 21 205-13 220 63 228Z','M83 208L-15 77 6 148-22 134 24 186-4 179Z']
  ];
  VB.wingColors=id=>wings[id].slice(1,3);
  function wingPair(id){
    const [,base,shine,shape,detail]=wings[id];
    return h('g',{className:'hero-wings'},mirror(
      h('g',{className:'hero-wing'},p(shape,base,4),p(detail,shine,1.8),
        star(-11,142,.9),star(13,175,.5,shine),
        id===9&&star(10,127,2.2,shine))));
  }
  VB.WingIcon=function WingIcon({id}){
    return h('svg',{className:'wing-icon',viewBox:'-54 32 354 230',stroke:ink,strokeLinejoin:'round','aria-hidden':true},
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

  function ears(kind,hair,light) {
    switch(kind){
      case 'cat':return mirror(p('M46 99Q36 67 43 18Q74 27 97 61Z',hair,4),p('M52 68L51 33 79 57Z','#ffadba',2));
      case 'fox':return mirror(p('M48 98L15 6Q65 15 94 66Z',hair,4),p('M49 72L27 20 75 54Z',snow,2),p('M15 6L45 19 31 22 26 36Z',ink,0));
      case 'rabbit':return mirror(p('M79 83Q18 20 48 6Q74-4 98 75',snow),p('M78 70Q41 22 54 19Q64 16 87 70','#ffa1b0',0));
      case 'bear':return mirror(oval(54,62,33,33,hair,4),oval(54,61,21,21,'#ffcba0',2));
      case 'deer':return mirror(
        h('g',{stroke:ink},p('M88 62L68 37 69 10M68 36L48 26 45 15','none',15)),
        h('g',{stroke:'#ffd198'},p('M88 62L68 37 69 10M68 36L48 26 45 15','none',8)),
        p('M77 84Q27 89 14 44Q62 41 77 84Z',hair),p('M67 74L28 52Q35 75 67 74','#ffb0cb',0));
      case 'squirrel':return mirror(p('M52 84Q19 47 40 14L53 27 55 9Q82 26 86 66Z',hair),p('M52 64Q40 50 48 33L68 55Z',snow,2));
      case 'lion':return mirror(
        p('M117 20L91 5 89 28 51 14 58 38 14 39 29 68 6 89 23 105 6 149 39 142 26 173 81 156 112 64Z','#ad5426'),
        p('M26 52L61 60 22 86 42 88 22 130 51 113 53 150 98 55Z',light,0),
        oval(54,54,25,24,gold,4),oval(55,54,15,15,hair));
      case 'tiger':return mirror(oval(54,43,28,26,ink),oval(54,43,23,21,'#ff892d'),oval(53,43,16,14,snow),p('M28 37L44 36 30 29Z',ink,0));
      case 'eagle':return mirror(p('M69 94Q31 64 15 11L55 42 48 21 92 66Z',snow),p('M71 86L34 43 64 58 60 48 85 75Z',light,2));
      case 'rhino':return mirror(p('M68 83Q19 65 32 27Q69 27 81 64Z','#75849d'),p('M66 70L42 40 63 48Z','#394256',0));
      case 'dragon':return mirror(p('M87 63Q47 56 35 10Q19 64 60 90L55 77 70 82Z',gold),
        p('M34 39Q38 63 59 69L58 59 75 65 57 79Q33 65 34 39','#db802d',0),p('M36 44 47 39M43 56 55 49','none',2));
      case 'wolf':return mirror(p('M45 102L32 6 95 63Z',hair,4),p('M52 82L43 29 80 65Z',snow,2),p('M55 85L39 72 54 73 47 62 77 78',light,0));
    }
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

  function boyHair(hero, hair, light) {
    const fringe = [
      'M42 119 53 85 105 57 178 65 202 110 161 91 170 111 137 94 112 118 115 96 74 117 85 99Z',
      'M41 114 58 69 174 49 207 115 163 88 146 115 144 94 92 120 122 86 61 116 73 94Z',
      'M44 121Q43 63 105 49L175 58 208 113 163 88 176 114 135 92Q111 115 86 114L104 92 74 111 72 93Z',
      'M42 113 50 68 154 46 202 106 163 91 145 105 128 89 105 108 102 91 70 110 72 95Z',
      'M41 118 60 69 135 39 189 73 213 112 157 86 167 110 137 93 119 118 117 94 75 117 87 89Z',
      'M47 119 57 74 154 45 190 75 210 112 166 93 182 114 146 98 128 116 132 91 88 120 97 97Z',
    ][hero];
    const cropped = hero === 0 || hero === 2 || hero === 3;
    return h('g', null,
      p(cropped
        ? 'M47 127 28 111 42 104 23 96 49 79Q57 45 102 43L96 25 126 39 151 20 149 38Q192 45 205 75L218 94 202 91 207 126 179 92 77 87 63 145Z'
        : 'M43 121 17 125 39 96 15 92 49 65 32 50 78 50 69 24 113 39 138 9 147 36 193 22 182 48 226 55 203 73 229 102 205 98 211 133 195 119 184 93 77 87 63 145Z', hair, 4),
      p(fringe, hair),
      p(cropped
        ? 'M53 87Q71 51 114 50L108 38 131 50 144 34 139 51Q178 48 193 81L156 66 166 81 127 67 103 92 113 67 76 91 84 73Z'
        : 'M34 97 76 60 57 58 98 51 89 40 122 53 135 29 136 54 174 36 158 58 204 61 179 72 199 92 143 72 127 94 125 76 92 97 101 75 60 100 73 80Z', light, 0),
      h('g', { stroke: snow }, p('M73 69 87 63M98 60 106 58M166 62 178 65', 'none', 4)),
      hero === 3 && p('M111 40 126 57 148 49 117 91 119 67 94 73Z', snow, 0),
      hero === 5 && p('M150 56 175 39 166 59 193 66 162 71Z', snow, 0));
  }

  function face(hero, hat, color, gem, male, hair, complexion, iris) {
    const kind=species[Number(male)][hero];
    const light = (male?warriors:heroes)[hero][2];
    const fringe = [
      'M51 120Q47 37 126 47L151 70Q142 105 111 119L115 99Q96 120 70 125L79 107Z',
      'M43 119Q41 52 118 48L155 63Q127 109 81 128L99 100Q69 124 43 119Z',
      'M48 125Q45 44 126 48L147 65Q142 93 119 115L116 100 104 115 89 108 72 117 70 100Z',
      'M41 122Q53 34 129 47L155 65Q132 116 106 120L111 98Q84 126 66 121L72 107Z',
      'M40 121 55 83 36 87Q64 45 127 45L168 66 106 123 115 95 69 123 83 98Z',
      'M38 122 60 78 43 81Q73 43 127 45L158 65 121 121 114 97 77 123 85 100Z',
    ][hero];
    function eye(x) {
      if (male) return h('g', { transform: 'translate(' + x + ' 141)' },
        oval(0, 2, 13, 15, ink), oval(0, 4, 10, 10, iris),
        oval(0, 0, 6, 10, ink), oval(4, -6, 4, 4, '#fff'),star(-4,8,.34),
        p(x < 130 ? 'M-19-15-1-14 17-8' : 'M-17-8 1-14 16-15', 'none', 5),
        p(x < 130 ? 'M-19-27 14-19' : 'M-13-19 17-27', 'none', 4));
      return h('g', { transform: 'translate(' + x + ' 142)' },
        oval(0, 0, 14, 19, ink), oval(1, 2, 11, 15, hair),
        oval(1, 7, 10, 10, iris), oval(1, -2, 6, 12, ink),
        oval(5, -9, 5, 6, '#fff'), oval(-5, 7, 2.8, 3, '#fff'),star(4,11,.4),
        p('M-17-12Q-10-25 14-17L17-12Q-2-20-17-7L-22-16Z', ink, 0));
    }
    return h('g', { className: 'chibi-head' },
      ears(kind,hair,light),
      !male&&mirror(
        p('M53 91Q12 91 24 142Q32 166 18 175Q53 179 63 147Z',hair),
        p('M36 116Q30 143 41 151Q33 126 46 114Z',light,0),
        oval(44,101,14,10,'#ff95bf',3)),
      p('M47 156Q14 91 71 54Q98 34 127 42L116 30 148 41 171 34 164 47Q218 57 212 129L220 147 205 143 215 160 185 155 59 180 27 163 42 157 23 141Z', hair, 4.6),
      p('M62 117Q65 70 130 70Q202 69 203 130Q208 181 144 187Q73 189 62 148Q39 150 44 131Q45 117 62 117Z', complexion),
      p('M65 125 80 96 181 87 200 127 178 112 142 108 114 127 114 116 79 137 83 165Z', '#f5b895', 0),
      male ? p('M76 149 90 153 76 156M192 149 180 153 192 156', hair, 0)
        : h('g', null, oval(86, 158, 12, 5, '#ffac9c'), oval(183, 157, 10, 5, '#ffac9c')),
      h('g',{className:'chibi-eyes'},eye(106),eye(168)),
      !male&&h('g',{stroke:'#ec887d',opacity:.68},p('M79 157l-2 4m7-4-2 4m7-4-2 4m94-4-2 4m7-4-2 4m7-4-2 4','none',1.6)),
      oval(137,154,2.6,1.4,'#f1ac8e'),
      h('g',{className:'awake-mouth'},male?p('M129 164Q140 166 149 160','none',3):
        p('M128 162Q133 171 138 163Q143 171 148 162','none',2.8)),
      h('g',{className:'sleep-face',opacity:0},
        p('M96 144q10 9 20 0m42 0q10 9 20 0','none',3.5),
        h('ellipse',{className:'yawn',cx:138,cy:165,rx:5,ry:6,fill:'#80364b',strokeWidth:2})),
      male ? boyHair(hero, hair, light) : h('g', null,
        p('M83 93Q61 107 75 155L82 175Q49 158 49 115M143 66Q145 103 199 119L188 103 210 113Q214 74 176 57', hair),
        p(fringe, hair),
        p('M51 102Q71 48 128 49L115 58Q171 45 194 87L173 77 183 93 158 77 160 86 136 73 116 87 121 71 79 103 86 85Z', light, 0),
        h('g', { stroke: snow, opacity: .87 }, p('M68 84 80 75M90 69 100 65M171 73 178 78', 'none', 4)),
        hero === 3 && p('M105 54Q126 48 142 62L112 100 119 75 91 89Z', snow, 0)),
      h('g',{opacity:.48},star(91,71,.6),star(99,68,.3),star(183,83,.56)),
      male && h('g',null,
        p('M49 121L39 97 68 77 56 101 75 93Z',ink,2),
        p('M45 99L61 87 49 106Z',gold,0),
        kind==='tiger'&&h('g',null,
          p('M76 147L94 155 77 153 91 165 77 160M199 147L182 155 198 153 184 165 197 160Z',ink,0),
          p('M91 49L106 79 107 55 125 90 129 43 142 75 154 45Z',ink,0)),
        kind==='rhino'&&p('M101 79Q141 59 142 8Q165 43 147 79Z',snow,4),
        kind==='eagle'&&p('M126 156L138 150 150 156 138 168Z',gold,2)),
      kind==='deer'&&mirror(oval(76,150,3,3,snow),oval(81,144,2,2,snow)),
      !male&&!hat&&h('g',{transform:'translate(57 95) rotate(-23)'},
        p('M0 0Q-30-25-21 6Q-21 19 0 5Q23 19 22 1Q26-23 0 0Z','#ff81ac',3),
        oval(0,2,7,7,gold,2),star(0,2,.5)),
      hat === 1 && h('g', null,
        p('M43 93Q106 57 206 84L208 100Q113 76 43 112Z', color),
        p('M107 76 142 73 147 94 110 96Z', snow), star(127, 85, .9, ink)),
      hat === 2 && h('g', { transform: 'rotate(-9 108 49)' },
        p('M72 62 61 24 89 40 107 10 128 39 154 23 143 61Z', gold),
        p('M71 55 144 54', 'none', 2), p('M98 42 108 28 118 42 109 53Z', color, 2)),
      hat === 3 && h('g', { transform: 'translate(63 92)' },
        [0,72,144,216,288].map(n => h('g', { key:n, transform:'rotate('+n+')' }, oval(0,-12,9,12,'#ff9eb2',2))),
        oval(0,0,7,7,gold,2)),
      accessory(hat, color, gem),
      !hat && h('g', { transform: 'translate(62 104) rotate(14)' },
        p('M0-14 12 0 0 14-12 0Z', gold, 2.5), star(0,0,.8,gem)),
      oval(57,147,5,6,gold,2), !male && p('M57 152 64 163 57 172 50 163Z', gem, 2));
  }

  function accessory(id, base, gem) {
    const group = (...parts) => h('g', null, ...parts);
    switch (id) {
      case 4: return group(p('M36 89Q123 44 210 89L210 105Q123 71 36 105Z', ink),
        mirror(oval(89,80,33,25,gold,4),oval(89,80,26,19,'#56c9e9',3),star(79,75,1.1)));
      case 5: return group(h('g',{stroke:gold},oval(123,29,69,17,'none',10)),
        star(61,21,1.6),star(185,40,1.4,gold));
      case 6: return group(p('M34 131C19-11 227-11 212 131L200 131C209 10 37 10 46 131Z',base),
        mirror(oval(38,133,23,35,ink),oval(35,132,16,27,base,3),star(34,132,1.3,gem)));
      case 7: return group(p('M73 69Q2 78 26 22Q54 20 73 56Q81 10 117 14Q129 62 73 69Z',base),
        p('M47 47 73 63 98 37','none',3),oval(72,61,13,12,gem,3));
      case 8: return group(p('M122 53Q68 52 72 16Q116 13 122 53Q127 3 176 9Q167 53 122 53Z','#87db68'),
        p('M92 31 123 53 152 24M123 53V71','none',4),oval(123,70,8,6,gold,2));
      case 9: return mirror(p('M79 76Q18 65 25 14L45 43 56 9 62 49 93 59Z','#e0a26d'),
        oval(78,69,13,12,base,3),star(78,69,.9));
      case 10: return group(p('M45 99L108 145 204 78','none',8),
        p('M81 122Q104 115 131 124Q133 170 101 164Q79 161 81 122Z',ink),star(105,141,1.4,gold));
      case 11: return group(p('M58 74Q87 2 160 6L190 44 146 32 177 77Z',base),
        p('M63 61Q111 45 162 56L173 73 59 78Z',gold),
        oval(118,80,103,18,base,4),star(114,34,1.5,gem),star(189,44,1.2,gold));
    }
  }

  function costume(id, base, dark, gem) {
    const group = (...parts) => h('g', null, ...parts);
    switch (id) {
      case 4: return group(p('M76 179H170L183 246H66Z',snow),
        p('M69 181L123 220 176 181 157 178 123 201 98 178Z',dark),
        p('M122 213L96 204V231L122 220 150 232V204Z','#ed5160'),oval(123,217,7,8,gold,2));
      case 5: return group(mirror(p('M90 180L49 189 34 228 91 217Z',dark),
        p('M47 200L88 191M42 214L86 204','none',4)),
        p('M84 184H162L168 245 123 259 78 245Z',base),
        mirror(p('M84 201L123 217V231L83 215ZM81 226L123 240V250L80 238Z',gold,2)));
      case 6: return group(p('M79 171L165 175 199 258 160 243 143 266 113 242 84 264 41 248Z',dark),
        p('M69 180Q123 225 178 180L158 219 126 236 84 217Z',base),
        p('M112 224Q104 192 148 194Q145 226 112 224Z',gem),p('M108 230L136 205','none',2));
      case 7: return group(p('M76 175H170L185 262 123 241 61 262Z',base),
        mirror(p('M123 220L65 185 79 216 123 252Z',gold),oval(67,193,24,12,gold,3),
          p('M52 200V216M62 203V221M72 202V219','none',3)),star(123,230,1.3));
      case 8: return group(mirror(oval(66,211,21,30,snow,4)),p('M78 179H168L177 243Q123 271 69 243Z',snow),
        oval(123,186,53,14,dark,4),p('M92 206H154V239H92Z',ink),p('M99 213H147V223H99Z',gem,0),
        oval(104,231,4,4,'#ef605b'),oval(118,231,4,4,gold));
      case 9: return group(p('M75 177H171L190 261H56Z',snow),p('M81 181L130 229 142 216 99 180Z',dark),
        p('M161 179L99 238H120L176 187Z',base),p('M69 228H177V242H126L148 263 133 268 114 242H69Z',ink));
      case 10: return group(p('M83 178H163L197 260H49Z',base),p('M114 194H132V258H114Z',snow),
        mirror(oval(69,203,24,21,snow,3),oval(94,209,21,16,snow,3)),oval(123,216,13,13,gold,3),star(123,216,1));
      case 11: return group(p('M79 183H167L181 259 123 247 65 259Z',snow),
        p('M77 188L123 235 169 188 123 210Z',gold),star(123,235,1.6,base));
    }
  }

  function weaponHead(id, base, gem) {
    const group = (...parts) => h('g', null, ...parts);
    switch (id) {
      case 4: return group(p('M244 115L203 74Q171 111 186 157L236 136 266 175Q286 141 272 94Z',snow),
        p('M196 103L241 119 275 118 264 151 236 130 190 139Z',base),oval(237,126,12,13,gold,3));
      case 5: return group(p('M202 80L279 99 263 159 187 139Z',base),
        p('M200 79L213 83 198 143 185 140ZM267 96L279 99 264 160 251 157Z',gold),star(232,119,2,gem));
      case 6: return group(p('M201 70L213 259 262 137Z','none',3),
        p('M201 70Q275 99 241 170L218 241 201 267Q266 211 265 143Q266 90 201 70Z',base),
        p('M180 151L258 164','none',5),p('M250 150L279 168 246 178Z',gold));
      case 7: return group(p('M206 186Q177 139 241 91L233 113Q261 94 258 43Q298 168 228 195Z','#f55439'),
        p('M217 184L222 143 230 154 261 105 235 189Z',gold,0),p('M188 170L252 188 241 201 194 188Z',gold));
      case 8: return group(p('M232 151Q188 137 209 69L226 101 214 100 230 128 246 67 236 70 257 35 264 77 256 70 243 131 265 113 255 111 279 84Q279 150 232 151Z',gold),
        oval(233,148,10,13,base,3));
      case 9: return group(p('M225 181L168 107Q219 47 279 107Z',base),
        p('M225 179L183 94M225 179L209 81M225 179L238 81M225 179L266 96','none',3),
        p('M181 125Q222 88 266 125L255 139Q223 114 192 139Z',gem,2));
      case 10: return group(p('M240 55L250 86 273 78 263 105 279 122 251 127 244 158 227 132 194 138 209 111 192 91 223 93Z',gold),
        oval(237,109,23,23,base,4),star(237,109,1.8,gem));
      case 11: return group(p('M195 108Q285 33 273 191Q260 110 199 134Z',snow),
        p('M201 108Q273 51 272 158Q256 95 198 126Z',base,2),oval(238,118,12,12,gold,3),star(238,118,.9,ink));
    }
  }

  function weaponShape(weapon, color, jewel, metal, trim) {
    const shine=(d,width=3)=>h('g',{stroke:'#fff8db'},p(d,'none',width));
    const rune=(x,y,r)=>h('g',{transform:'translate('+x+' '+y+') rotate(14)'},
      p('M0-16 12 0 0 16-12 0Z',trim,2),oval(0,0,r,r,color,1.7),star(0,0,.62));
    return h('g', { className: 'chibi-weapon' },
      p('M205 253 236 126', 'none', 14),
      h('g',{stroke:trim},p('M205 253 236 126','none',8)),
      h('g',{stroke:ink},p('M210 249l-8-8m10 0-8-8m16-29-8-8','none',2)),
      p('M197 250L207 246 214 255 203 266Z',trim,2.5),star(205,255,.55),
      weaponHead(weapon, color, jewel),
      weapon === 0 && h('g', null,
        p('M208 187 237 90 266 52 265 103 234 194Z', metal, 4),
        p('M222 189 257 83 256 103 232 187Z', jewel, 0),
        p('M220 177 245 111', 'none', 2),
        shine('M226 148 239 105M241 99 245 90'),
        p('M183 158 208 172 221 180 247 180 261 173 239 201 199 191Z', trim),
        p('M208 185 224 173 235 192 219 203Z', color, 2), star(221,188,.7)),
      weapon === 1 && h('g', null,
        p('M208 190Q263 131 263 84Q280 140 231 202Z', metal),
        p('M217 187Q251 159 263 118Q254 166 226 193Z', color, 0),
        p('M201 171 243 206 237 215 193 178Z', trim),rune(219,190,7)),
      weapon === 2 && h('g', null,
        p('M242 87Q196 119 240 140Q264 146 274 117Q278 160 241 163Q205 161 207 122Q208 95 242 87Z', gold),
        p('M249 86 257 106 275 111 257 119 249 137 241 120 224 111 241 104Z', color, 3), star(249,111,.85),
        p('M217 160 239 165 228 179Z', jewel),shine('M214 126Q212 113 222 104'),star(264,91,.8)),
      weapon === 3 && h('g', null,
        p('M212 154 244 98 262 37 272 113 245 163 239 141 222 173Z', gold),
        p('M236 136 260 80 256 118Z', color, 2),
        p('M214 157Q256 163 263 190L238 176 242 189Q225 186 214 157Z', color),
        shine('M246 103 260 56'),rune(231,151,7)),
      weapon===4&&h('g',null,shine('M200 91Q186 115 190 143M271 107Q277 139 265 162'),rune(237,126,7)),
      weapon===5&&h('g',null,p('M204 87 269 103 264 113 199 97Z',jewel,0),
        shine('M208 89 260 102'),p('M206 133 246 143','none',2),star(232,120,1.15)),
      weapon===6&&h('g',null,shine('M230 87Q275 120 249 175'),
        p('M185 153 164 135 169 150 158 162Z',jewel,2),rune(256,163,7)),
      weapon===7&&h('g',null,p('M223 174L238 127 237 145 260 93 241 168Z','#fffad1',0),
        rune(219,184,7),star(242,92,.85,'#ffec89')),
      weapon===8&&h('g',null,p('M253 58 251 97 241 120Z',jewel,0),rune(233,146,8)),
      weapon===9&&h('g',null,shine('M178 106Q221 62 269 107'),star(222,103,1.2),rune(226,174,7)),
      weapon===10&&h('g',null,oval(237,109,18,18,jewel,2),star(237,109,1.45,color),star(237,109,.7)),
      weapon===11&&h('g',null,shine('M216 98Q260 75 268 117'),p('M249 116Q266 123 271 164L262 139Z',jewel,0)),
      h('g',{className:'weapon-glint'},star(242,111,1.2),star(251,103,.47)));
  }

  VB.Chibi = React.memo(function Chibi({ look, pose = '', flip = false, preview, portrait = false }) {
    const { hero, color, suit, weapon, hat } = look;
    const [, dye, dark, crystal] = palettes[color];
    const [, locks, light, eyes] = (look.variant===1?warriors:heroes)[hero];
    const showWings=!portrait&&!preview&&!!look.wings;
    const uid=React.useId().replace(/:/g,'');
    const paint=name=>'url(#'+uid+name+')';
    const base=paint('fabric'), hair=paint('hair'), gem=paint('gem');
    function gradient(name,...colors){
      return h('linearGradient',{id:uid+name,x1:'30%',y1:'0%',x2:'65%',y2:'100%'},
        colors.map((stopColor,i)=>h('stop',{key:i,offset:i/(colors.length-1),stopColor})));
    }
    return h('svg', { viewBox: preview === 'weapon' ? '155 25 145 250' : preview === 'suit' ? '5 152 230 145' : portrait ? '0 0 246 204' : showWings ? '-50 0 382 300' : '0 0 282 300',
      className: 'chibi ' + (pose || (!preview&&!portrait?'resting':'')), 'data-hero': hero, 'data-variant':look.variant, 'data-action':VB.weaponAction(weapon), 'aria-hidden': true, preserveAspectRatio: 'xMidYMax meet',
      stroke: ink, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
      h('defs',null,
        gradient('hair',light,locks,locks,ink),
        gradient('face','#ffcea8','#fff2da',skin,'#ffbc9e'),
        gradient('eyes',ink,eyes,'#fffbd9'),
        gradient('fabric',crystal,dye,dye,dark),
      gradient('gem','#fff',crystal,crystal,dye),
      gradient('steel','#d4fbff','#fff','#9ebedd','#fff','#6c95bc'),
      gradient('trim','#fffcbb','#ffd267','#f39a32','#ffe694')),
      preview === 'weapon' ? weaponShape(weapon,base,gem,paint('steel'),paint('trim')) : h('g', { transform: flip ? 'translate(282 0) scale(-1 1)' : undefined },
        !portrait && h('g', null,
          showWings&&wingPair(look.wings),
          tail(species[look.variant||0][hero],hair),
          p('M91 166Q69 210 36 261L73 253 61 270 133 250 192 267 165 178Z',dark),
          p('M65 242 89 197 79 237 97 216 89 246Z',base,0),
          mirror(p('M91 232 121 240 107 288 65 285Q60 272 78 265Z',ink),
            p('M79 251 113 260 109 272 73 262Z',base,2),
            p('M65 285Q66 268 82 268L109 279 111 289 64 289Z',dark),
            p('M70 280 81 275 94 281Z',gold,0),
            h('g',{stroke:gold},p('M69 285H105M83 255l21 6','none',2)),star(90,263,.44)),
          p('M90 169 161 167 181 244Q136 273 72 241Z',suit === 1 ? ink : base),
          suit === 0 && h('g', null, p('M83 194 130 202 167 189 157 223 126 239 91 219Z',snow),
            p('M94 201 126 217 157 198 128 231Z',gem,2)),
          suit === 1 && h('g',null, p('M85 192 159 233 170 219 97 179Z',dark),
            p('M107 229 157 184 171 194 127 233Z',base),p('M88 213 101 219M81 221 98 231','none',2)),
          suit === 2 && h('g',null,p('M92 180 162 182 196 255 139 269 126 251 109 269 57 254Z',base),
            p('M91 183 126 213 160 184 126 249Z',snow),star(97,243,1,gold),star(159,241,1,gold)),
          suit === 3 && h('g',null,mirror(p('M91 176 45 164 61 209 43 200 72 230 103 200Z',gold)),
            p('M85 202 125 221 165 200 125 243Z',dark),star(126,220,1.5,gold)),
          p('M79 228Q124 246 172 225L176 237Q132 261 76 240Z',ink),
          p('M114 232H140V249H114Z',gold,2),oval(127,241,6,6,gem,1.5),
          p('M82 185Q55 185 53 220L75 235 101 207M154 189Q175 179 195 204L207 199 214 220 186 231 155 214Z',base),
          p('M74 177Q48 168 8 183L35 192 17 209Q54 209 88 189Z',gem),
          p('M70 160Q107 189 173 168L167 194 133 207 73 189Z',dark),
          p('M76 174Q117 191 170 178L139 196 79 185Z',gem,0),
          p('M121 191 138 186 149 200 132 216 117 202Z',gold,2),star(132,200,.85,base)),
        !portrait && costume(suit, base, dark, gem),
        !portrait && look.variant===1 && mirror(
          p('M50 208L31 174 60 182 77 166 100 190 83 213Z',dark,4),
          p('M41 182L61 191 77 177 92 191 80 203 55 199Z',base,2),
          p('M40 181L64 187 78 172 84 178 65 195 47 190Z',gold,2),
          oval(62,200,4,4,gem,1)),
        !portrait && !look.variant && h('g',null,
          p('M129 201Q92 168 101 210Q101 220 129 206Q160 225 160 199Q158 182 129 201Z',gem,3),
          p('M130 198Q119 188 119 201Q119 207 130 214Q143 206 142 198Q140 189 130 198Z','#ff94b4',2)),
        preview !== 'suit' && face(hero, hat, base, gem, look.variant === 1,hair,paint('face'),paint('eyes')),
        !portrait && preview !== 'suit' && h('g',null,
          weapon === 1 && p('M91 225 80 244Q17 235 6 172Q39 215 91 225Z', snow),
          oval(72,228,16,14,skin,3.5),
          weapon === 0 && h('g',null, p('M28 208 66 193 102 211Q95 251 65 264Q31 246 28 208Z',gold),
            p('M38 214 65 203 91 215Q87 238 65 253Q43 240 38 214Z',dark,2),
            p('M39 215 65 204V251Q44 239 39 215Z',base,0),
            oval(65,199,2,2,snow),oval(34,212,2,2,snow),oval(96,213,2,2,snow),star(65,226,1.9,gem)),
          weaponShape(weapon,base,gem,paint('steel'),paint('trim')),oval(211,220,15,14,skin,3.5),
          p('M184 202 202 203 197 229 182 228Z',gold,3))));
  });
})(window.VB);
