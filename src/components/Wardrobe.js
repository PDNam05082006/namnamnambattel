(function (VB) {
  const { useState, useRef, useEffect } = React;
  const h = VB.h;
  const key = 'vb_wardrobe_v1';
  const categories = { hero: 'Nhân vật', suit: 'Trang phục', hat: 'Phụ kiện', weapon: 'Vũ khí', effect: 'Hiệu ứng' };
  const icons = { hero:'user', suit:'shirt', hat:'crown', weapon:'swords', effect:'sparkles' };
  const labels = VB.catalog;
  VB.readWardrobe = function () {
    let data;
    try { data = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    return { look: VB.cleanLook(data?.look) };
  };

  VB.Wardrobe = function Wardrobe({ look, onSave, onClose }) {
    const modal = useRef(null);
    const grid = useRef(null);
    const [draft, setDraft] = useState(look);
    const [tab, setTab] = useState('hero');
    const [error, setError] = useState('');
    const [attack, setAttack] = useState(0);
    React.useLayoutEffect(()=>{
      const list=grid.current;
      const item=list.querySelector('[aria-pressed=true]');
      if(!item||list.scrollHeight<=list.clientHeight)return;
      const top=item.getBoundingClientRect().top-list.getBoundingClientRect().top;
      if(top<0)list.scrollTop+=top-4;
      else if(top+item.offsetHeight>list.clientHeight)
        list.scrollTop+=top+item.offsetHeight-list.clientHeight+4;
    },[tab,draft[tab]]);
    useEffect(() => {
      const el = modal.current;
      el.showModal();
      return () => el.close();
    }, []);

    function choose(kind, n) {
      setError('');
      setDraft(prev => ({ ...prev, [kind]: n }));
      if (kind === 'effect'||kind === 'weapon') setAttack(n => n + 1);
    }
    function equip() {
      try {
        localStorage.setItem(key, JSON.stringify({ look: draft }));
      } catch (_) {
        setError('Trình duyệt chưa cho phép lưu. Bật bộ nhớ trang rồi thử lại.');
        return;
      }
      onSave(draft);
      onClose();
    }
    const name = labels.hero[draft.hero];
    function cycle(step) {
      choose('hero',(draft.hero+step+labels.hero.length)%labels.hero.length);
    }

    return h('dialog', { ref: modal, className: 'closet', onCancel: onClose, 'aria-labelledby': 'closet-name' },
      h('div', { className: 'closet-head' },
        h(VB.Icon,{name:'shirt',size:27}),h('h1', { id: 'closet-name' }, 'Phòng thay đồ'),
        h('button', { className: 'vb-btn-secondary', 'aria-label': 'Đóng phòng thay đồ', onClick: onClose },
          h(VB.Icon, { name: 'close', size: 22 }))),
      h('div', { className: 'closet-body' },
        h('section', { className: 'closet-preview vb-tile-dark',style:{'--dye':VB.swatches[draft.color]} },
          h('div',{className:'closet-identity'},
            h('button',{'aria-label':'Nhân vật trước',onClick:()=>cycle(-1)},h(VB.Icon,{name:'chevronDown'})),
            h('h2', {'aria-live':'polite'}, name),
            h('button',{'aria-label':'Nhân vật tiếp theo',onClick:()=>cycle(1)},h(VB.Icon,{name:'chevronDown'}))),
          h('div', { className: 'closet-stage duel-scene' },
            h('div',{className:'closet-podium','aria-hidden':true}),
            h('div',{className:'closet-motes','aria-hidden':true},Array.from({length:12},(_,i)=>
              h('i',{key:i,style:{left:(5+i*37%91)+'%',bottom:(9+i*29%73)+'%',animationDelay:-i*.67+'s'}}))),
            h(VB.Chibi, { key: attack, look: draft, pose: attack ? 'attack' : '' }),
            attack > 0 && h(VB.Attack,{key:'bolt'+attack,look:draft,preview:true})),
          h('div', { className: 'closet-preview-controls' },
            h('button', { className: 'vb-btn-on-dark', onClick: () => setAttack(a => a + 1) },
              h(VB.Icon, { name: 'swords' }), 'Thử ra đòn'),
            h('button', { className: 'closet-random', onClick: () => {
              setDraft(Object.fromEntries(Object.entries(labels).map(([key,items])=>
                [key,key==='variant'?draft.variant:Math.floor(Math.random()*items.length)])));
              setError('');setAttack(a=>a+1);
            } },h(VB.Icon,{name:'shuffle'}),'Ngẫu nhiên'))),
        h('section', { className: 'closet-options vb-tile' },
          h('div', { className: 'closet-tabs', role: 'group', 'aria-label': 'Danh mục' },
            Object.entries(categories).map(([id, title]) => h('button', {
              key: id, 'aria-pressed': tab === id, onClick: () => setTab(id),
            }, h(VB.Icon,{name:icons[id],size:21}),h('span',null,title)))),
          tab === 'hero' && h('div', { className: 'closet-variant', role: 'group', 'aria-label': 'Kiểu nhân vật' },
            labels.variant.map((title, n) => h('button', {
              key: title, 'aria-pressed': draft.variant === n, onClick: () => choose('variant', n),
            }, title))),
          h('div', { key: tab, ref:grid, className: tab === 'hero' ? 'closet-items' : 'closet-items closet-gear', role: 'group', 'aria-label': categories[tab] },
            labels[tab].map((title, n) => {
              const id = tab + ':' + n;
              const selected = draft[tab] === n;
              return h('button', { key: id, 'aria-pressed': selected, onClick: () => choose(tab, n) },
                tab === 'effect' ? h(VB.Spell,{effect:n})
                  : h(VB.Chibi, { look: { ...draft, [tab]: n }, preview: tab, portrait: tab === 'hero' || tab === 'hat' }),
                h('span', null, title),
                selected && h(VB.Icon, { name: 'checkCircle', className: 'closet-check' }));
            })),
          h('div', { className: 'closet-colors', role: 'group', 'aria-label': 'Màu trang phục' },
            h('strong', null, 'Màu trang phục',h('small',null,labels.color[draft.color])),
            VB.swatches.map((color,n) => h('button', { key: color, title: labels.color[n],
              'aria-label': labels.color[n], 'aria-pressed': draft.color === n, onClick: () => choose('color', n) },
              h('i', { style: { backgroundColor: color } },draft.color===n&&h(VB.Icon,{name:'check',size:18}))))))),
      h('div', { className: 'closet-foot' },
        h('button', { className: 'closet-reset', onClick: () => { setDraft(look); setError('');setAttack(0); } },
          h(VB.Icon, { name: 'rotateCcw' }), 'Đặt lại'),
        h('p', { role: 'status', className:error?'closet-error':'' }, error || [name, labels.variant[draft.variant], labels.suit[draft.suit], labels.hat[draft.hat],
          labels.weapon[draft.weapon], labels.effect[draft.effect]].join(' · ')),
        h('button', { className: 'vb-btn-primary', onClick: equip },
          h(VB.Icon, { name: 'check' }), 'Lưu nhân vật')));
  };
})(window.VB);
