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
    ['Mèo kiếm sĩ', '#34425e', '#596989', '#65facc'],
    ['Cáo ninja', '#e85a37', '#ff9750', '#ffdb60'],
    ['Thỏ pháp sư', '#ef87ad', '#ffbacc', '#80e6ff'],
    ['Gấu võ sư', '#363343', '#5b5b70', '#ffab53'],
    ['Rồng lửa', '#963146', '#ed5944', '#ffca65'],
    ['Sói băng', '#839ec3', '#dbf6ff', '#58dfff'],
  ];
  VB.catalog = {
    variant: ['Nữ', 'Nam'],
    hero: heroes.map(row => row[0]),
    suit: ['Vệ binh', 'Nhẫn giả', 'Pháp sư', 'Long giáp', 'Thủy thủ', 'Samurai', 'Thợ săn', 'Hoàng gia', 'Phi hành gia', 'Võ phục', 'Áo tuyết', 'Thiên sứ'],
    hat: ['Để tóc tự nhiên', 'Băng trán', 'Vương miện', 'Hoa mai', 'Kính bay', 'Hào quang', 'Tai nghe', 'Nơ lụa', 'Mầm xanh', 'Sừng hươu', 'Bịt mắt', 'Mũ phù thủy'],
    weapon: ['Kiếm sao', 'Song đao', 'Trượng trăng', 'Thương rồng', 'Rìu đôi', 'Búa thần', 'Cung ngọc', 'Kiếm lửa', 'Đinh ba', 'Quạt lụa', 'Trượng mặt trời', 'Lưỡi hái'],
    effect: ['Gió lốc', 'Hỏa cầu', 'Băng tinh', 'Sao băng', 'Sấm sét', 'Lá bay', 'Phi tiêu', 'Trăng khuyết', 'Trái tim', 'Lông vũ', 'Sóng biển', 'Dơi đêm'],
    color: palettes.map(row => row[0]),
  };
  VB.swatches = palettes.map(row => row[1]);
  VB.cleanLook = value => Object.fromEntries(Object.entries(VB.catalog).map(([key, list]) => {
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

  function ears(hero, hair, light) {
    if (hero === 2) return mirror(
      p('M79 83Q18 20 48 6Q74-4 98 75', snow),
      p('M78 70Q41 22 54 19Q64 16 87 70', '#ffa1b0', 0));
    if (hero === 3) return mirror(oval(57, 71, 34, 32, ink, 4), oval(55, 70, 21, 18, light));
    if (hero === 4) return mirror(
      p('M87 63Q47 56 35 10Q19 64 60 90L55 77 70 82Z', gold),
      p('M34 39Q38 63 59 69L58 59 75 65 57 79Q33 65 34 39', '#db802d', 0),
      p('M36 44 47 39M43 56 55 49', 'none', 2));
    const tip = hero === 1 ? '16 7' : hero === 5 ? '36 9' : '46 24';
    return mirror(
      p('M51 104Q30 82 ' + tip + 'Q74 27 97 61Z', hair, 4),
      p('M54 82 43 38 80 65Z', hero === 5 ? snow : '#ffad9b', 2.6),
      p('M55 85 39 72 54 73 47 62 77 78', light, 0));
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
    const light = heroes[hero][2];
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
      ears(hero, hair, light),
      p('M47 156Q14 91 71 54Q98 34 127 42L116 30 148 41 171 34 164 47Q218 57 212 129L220 147 205 143 215 160 185 155 59 180 27 163 42 157 23 141Z', hair, 4.6),
      p('M62 117Q65 70 130 70Q202 69 203 130Q208 181 144 187Q73 189 62 148Q39 150 44 131Q45 117 62 117Z', complexion),
      p('M65 125 80 96 181 87 200 127 178 112 142 108 114 127 114 116 79 137 83 165Z', '#f5b895', 0),
      male ? p('M76 149 90 153 76 156M192 149 180 153 192 156', hair, 0)
        : h('g', null, oval(86, 158, 12, 5, '#ffac9c'), oval(183, 157, 10, 5, '#ffac9c')),
      h('g',{className:'chibi-eyes'},eye(106),eye(168)),
      h('g',{stroke:'#ec887d',opacity:.68},p('M79 157l-2 4m7-4-2 4m7-4-2 4m94-4-2 4m7-4-2 4m7-4-2 4','none',1.6)),
      oval(137,154,2.6,1.4,'#f1ac8e'),
      p(hero === 1 || hero === 4 ? 'M129 163Q143 169 150 158' : 'M130 162Q136 170 145 162', 'none', 3),
      male ? boyHair(hero, hair, light) : h('g', null,
        p('M83 93Q61 107 75 155L82 175Q49 158 49 115M143 66Q145 103 199 119L188 103 210 113Q214 74 176 57', hair),
        p(fringe, hair),
        p('M51 102Q71 48 128 49L115 58Q171 45 194 87L173 77 183 93 158 77 160 86 136 73 116 87 121 71 79 103 86 85Z', light, 0),
        h('g', { stroke: snow, opacity: .87 }, p('M68 84 80 75M90 69 100 65M171 73 178 78', 'none', 4)),
        hero === 3 && p('M105 54Q126 48 142 62L112 100 119 75 91 89Z', snow, 0)),
      h('g',{opacity:.48},star(91,71,.6),star(99,68,.3),star(183,83,.56)),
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
      case 11: return group(mirror(p('M99 233Q14 244 12 156L41 194 42 169 99 209Z',snow),
        p('M33 199L71 222 57 197 89 222',gem,2)),p('M79 183H167L181 259 123 247 65 259Z',snow),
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
    const [, locks, light, eyes] = heroes[hero];
    const uid=React.useId().replace(/:/g,'');
    const paint=name=>'url(#'+uid+name+')';
    const base=paint('fabric'), hair=paint('hair'), gem=paint('gem');
    function gradient(name,...colors){
      return h('linearGradient',{id:uid+name,x1:'30%',y1:'0%',x2:'65%',y2:'100%'},
        colors.map((stopColor,i)=>h('stop',{key:i,offset:i/(colors.length-1),stopColor})));
    }
    return h('svg', { viewBox: preview === 'weapon' ? '155 25 145 250' : preview === 'suit' ? '5 152 230 145' : portrait ? '14 3 220 202' : '0 0 282 300',
      className: 'chibi ' + pose, 'data-hero': hero, 'data-action':VB.weaponAction(weapon), 'aria-hidden': true, preserveAspectRatio: 'xMidYMax meet',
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
          hero === 1 || hero === 5
            ? h('g', null, p('M108 251Q-3 283 14 146Q24 192 62 192L53 181Q106 189 108 251Z', hair),
                p('M14 151 41 182 37 202 26 190 20 211Z',snow,0))
            : p('M100 258Q34 275 22 222Q16 190 33 201', 'none', hero === 0 ? 14 : 0),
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
