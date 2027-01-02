(function (VB) {
  const { useState, useRef, useEffect } = React;
  const h = VB.h;
  const key = 'vb_wardrobe_v1';
  const categories = { hero: 'Nhân vật', suit: 'Trang phục', hat: 'Phụ kiện', weapon: 'Vũ khí', effect: 'Hiệu ứng', wings:'Cánh', pet:'Pet' };
  const icons = { hero:'user', suit:'shirt', hat:'crown', weapon:'swords', effect:'sparkles', wings:'wings', pet:'award' };
  const labels = VB.catalog;
  VB.readWardrobe = function () {
    let data;
    try { data = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    const names=labels.pet.map((_,i)=>typeof data?.names?.[i]==='string'?data.names[i].trim().slice(0,18):'');
    return { look: VB.cleanLook(data?.look), names };
  };

  VB.Wardrobe = function Wardrobe({ look, initialTab='hero', onSave, onClose }) {
    const modal = useRef(null);
    const grid = useRef(null);
    const [savedNames]=useState(()=>VB.readWardrobe().names);
    const [names,setNames]=useState(savedNames);
    const [mood,setMood]=useState('happy');
    const [draft, setDraft] = useState(look);
    const [tab, setTab] = useState(initialTab);
    const [count]=useState(VB.petCount);
    const petTab=tab==='pet', actualLevel=VB.petLevel(count);
    const [preview,setPreview]=useState(actualLevel);
    const threshold=VB.petMilestones[preview-1];
    const [error, setError] = useState('');
    const [attack, setAttack] = useState(0);
    useEffect(()=>{
      if(!attack)return;
      const timer=setTimeout(()=>setAttack(0),760);
      return ()=>clearTimeout(timer);
    },[attack]);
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
      if (kind === 'effect'||kind === 'weapon'||kind === 'wings') setAttack(n => n + 1);
    }
    function equip() {
      try {
        localStorage.setItem(key, JSON.stringify({ look: draft, names:names.map(n=>n.trim()) }));
      } catch (_) {
        setError('Trình duyệt chưa cho phép lưu. Bật bộ nhớ trang rồi thử lại.');
        return;
      }
      onSave(draft);
      onClose();
    }
    const heroNames=VB.heroNames(draft.variant), suits=VB.suitNames(draft.variant);
    const name = heroNames[draft.hero];
    function cycle(step) {
      const kind=petTab?'pet':'hero';
      choose(kind,(draft[kind]+step+labels[kind].length)%labels[kind].length);
    }

    return h('dialog', { ref: modal, className: 'closet', onCancel: onClose, 'aria-labelledby': 'closet-name' },
      h('div', { className: 'closet-head' },
        h(VB.Icon,{name:'shirt',size:27}),h('h1', { id: 'closet-name' }, 'Phòng thay đồ'),
        h('button', { className: 'vb-btn-secondary', 'aria-label': 'Đóng phòng thay đồ', onClick: onClose },
          h(VB.Icon, { name: 'close', size: 22 }))),
      h('div', { className: 'closet-body' },
        h('section', { className: 'closet-preview vb-tile-dark',style:{'--dye':VB.swatches[draft.color]} },
          h('div',{className:'closet-identity'},
            h('button',{'aria-label':petTab?'Pet trước':'Nhân vật trước',onClick:()=>cycle(-1)},h(VB.Icon,{name:'chevronDown'})),
            h('h2', {'aria-live':'polite'}, petTab?(names[draft.pet].trim()||labels.pet[draft.pet]):name),
            h('button',{'aria-label':petTab?'Pet tiếp theo':'Nhân vật tiếp theo',onClick:()=>cycle(1)},h(VB.Icon,{name:'chevronDown'}))),
          h('div', { className: 'closet-stage duel-scene'+(petTab?' pet-stage':'') },
            h('div',{className:'closet-podium','aria-hidden':true}),
            h('div',{className:'closet-motes','aria-hidden':true},Array.from({length:12},(_,i)=>
              h('i',{key:i,style:{left:(5+i*37%91)+'%',bottom:(9+i*29%73)+'%',animationDelay:-i*.67+'s'}}))),
            !petTab&&h(VB.Chibi, { key: attack, look: draft, pose: attack ? 'attack' : '' }),
            h(VB.Pet,{id:draft.pet,key:petTab?'preview-'+draft.pet+'-'+preview:'pet-'+attack,count:petTab?threshold:count,mood:petTab?mood:attack?"excited":"idle"}),
            !petTab&&attack > 0 && h(VB.Attack,{key:'bolt'+attack,look:draft,preview:true})),
          petTab?h('div',{className:'pet-levels'},
            h('div',{'aria-live':'polite'},
              h('strong',null,'Cấp '+preview+' · '+VB.petForm(draft.pet,preview)),
              h('small',null,preview===actualLevel?'Đang sở hữu':preview<actualLevel?'Đã mở khóa':'Xem trước · Mở ở '+threshold+' từ')),
            h('div',{className:'pet-slider'},
              h('button',{type:'button','aria-label':'Cấp trước',disabled:preview===1,onClick:()=>setPreview(preview-1)},'−'),
              h('input',{type:'range',min:1,max:VB.petMilestones.length,value:preview,'aria-label':'Xem trước cấp pet',
                onChange:e=>setPreview(Number(e.target.value))}),
              h('button',{type:'button','aria-label':'Cấp sau',disabled:preview===VB.petMilestones.length,onClick:()=>setPreview(preview+1)},'+')))
          :h('div', { className: 'closet-preview-controls' },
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
          (tab === 'hero'||tab === 'suit') && h('div', { className: 'closet-variant', role: 'group', 'aria-label': 'Kiểu nhân vật' },
            labels.variant.map((title, n) => h('button', {
              key: title, 'aria-pressed': draft.variant === n, onClick: () => choose('variant', n),
            }, title))),
          h('div', { key: tab, ref:grid, className: ['hero','pet'].includes(tab) ? 'closet-items' : 'closet-items closet-gear', role: 'group', 'aria-label': categories[tab] },
            (tab==='hero'?heroNames:tab==='suit'?suits:labels[tab]).map((title, n) => {
              const id = tab + ':' + n;
              const selected = draft[tab] === n;
              return h('button', { key: id, 'aria-pressed': selected, onClick: () => choose(tab, n) },
                tab === 'wings' ? h(VB.WingIcon,{id:n}) : tab === 'pet' ? h(VB.Pet,{id:n,count}) : tab === 'effect' ? h(VB.Spell,{effect:n})
                  : h(VB.Chibi, { look: { ...draft, [tab]: n }, preview: tab, portrait: tab === 'hero' || tab === 'hat' }),
                h('span', null, title),
                selected && h(VB.Icon, { name: 'checkCircle', className: 'closet-check' }));
            })),
          tab==='pet' ? h('div',{className:'pet-guide'},
            h('label',{className:'pet-nickname'},'Tên pet',
              h('input',{className:'vb-input',maxLength:18,value:names[draft.pet],placeholder:labels.pet[draft.pet],
                onChange:e=>setNames(names.map((n,i)=>i===draft.pet?e.target.value:n))})),
            h('div',{className:'pet-emotions','aria-label':'Xem thử biểu cảm',role:'group'},
              Object.entries({happy:'Vui',sad:'Buồn',sleep:'Ngủ',excited:'Phấn khích'}).map(([id,label])=>
                h('button',{type:'button',key:id,'aria-pressed':mood===id,onClick:()=>setMood(id)},label))),
            h(VB.PetProgress,{id:draft.pet,count,nickname:names[draft.pet].trim()}),
            h('p',null,h('strong',null,VB.petSkill(draft.pet)),' · Pet ra chiêu cùng bạn, không tăng sát thương.'),
            h('button',{className:'vb-btn-on-dark pet-demo',onClick:()=>{setTab('hero');setAttack(n=>n+1);}},
              h(VB.Icon,{name:'swords',size:16}),'Thử đánh cùng pet'))
          : h('div', { className: 'closet-colors', role: 'group', 'aria-label': 'Màu trang phục' },
            h('strong', null, 'Màu trang phục',h('small',null,labels.color[draft.color])),
            VB.swatches.map((color,n) => h('button', { key: color, title: labels.color[n],
              'aria-label': labels.color[n], 'aria-pressed': draft.color === n, onClick: () => choose('color', n) },
              h('i', { style: { backgroundColor: color } },draft.color===n&&h(VB.Icon,{name:'check',size:18}))))))),
      h('div', { className: 'closet-foot' },
        h('button', { className: 'closet-reset', onClick: () => { setDraft(look);setNames(savedNames);setMood('happy'); setError('');setAttack(0);setPreview(actualLevel); } },
          h(VB.Icon, { name: 'rotateCcw' }), 'Đặt lại'),
        h('p', { role: 'status', className:error?'closet-error':'' }, error || [name, labels.variant[draft.variant], suits[draft.suit], labels.hat[draft.hat],
          labels.weapon[draft.weapon], labels.effect[draft.effect],draft.wings?labels.wings[draft.wings]:'Không cánh',names[draft.pet].trim()||labels.pet[draft.pet]].join(' · ')),
        h('button', { className: 'vb-btn-primary', onClick: equip },
          h(VB.Icon, { name: 'check' }), 'Lưu nhân vật')));
  };
})(window.VB);
