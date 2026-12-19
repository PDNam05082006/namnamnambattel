(function (VB) {
  const { useState, useRef, useEffect } = React;
  const h = VB.h;
  const key = 'vb_wardrobe_v1';
  const categories = { hero: 'Nhân vật', suit: 'Trang phục', hat: 'Phụ kiện', weapon: 'Vũ khí', effect: 'Hiệu ứng' };
  const labels = VB.catalog;
  const effects = ['wind', 'fire', 'frost', 'star', 'bolt', 'leaf', 'shuriken', 'moon', 'heart', 'feather', 'wave', 'bat'];
  VB.shotStyle = look => effects[look?.effect] || '';
  VB.readWardrobe = function () {
    let data;
    try { data = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    return { look: VB.cleanLook(data?.look) };
  };

  VB.Wardrobe = function Wardrobe({ look, onSave, onClose }) {
    const modal = useRef(null);
    const [draft, setDraft] = useState(look);
    const [tab, setTab] = useState('hero');
    const [error, setError] = useState('');
    const [attack, setAttack] = useState(0);
    useEffect(() => {
      const el = modal.current;
      el.showModal();
      return () => el.close();
    }, []);

    function choose(kind, n) {
      setError('');
      setDraft(prev => ({ ...prev, [kind]: n }));
      if (kind === 'effect') setAttack(n => n + 1);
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

    return h('dialog', { ref: modal, className: 'closet', onCancel: onClose, 'aria-labelledby': 'closet-name' },
      h('div', { className: 'closet-head' },
        h('h1', { id: 'closet-name' }, 'Phòng thay đồ'),
        h('button', { className: 'vb-btn-secondary', 'aria-label': 'Đóng phòng thay đồ', onClick: onClose },
          h(VB.Icon, { name: 'close', size: 22 }))),
      h('div', { className: 'closet-body' },
        h('section', { className: 'closet-preview vb-tile-dark' },
          h('h2', null, name),
          h('div', { className: 'closet-stage duel-scene' },
            h(VB.Chibi, { key: attack, look: draft, pose: attack ? 'attack' : '' }),
            attack > 0 && h('i', { key: 'bolt' + attack, className: 'duel-shot ' + VB.shotStyle(draft) })),
          h('div', { className: 'closet-preview-controls' },
            h('button', { className: 'vb-btn-on-dark', onClick: () => setAttack(a => a + 1) },
              h(VB.Icon, { name: 'swords' }), 'Thử ra đòn'),
            h('button', { className: 'closet-reset', onClick: () => { setDraft(look); setError(''); } },
              h(VB.Icon, { name: 'rotateCcw' }), 'Đặt lại'))),
        h('section', { className: 'closet-options vb-tile' },
          h('div', { className: 'closet-tabs', role: 'group', 'aria-label': 'Danh mục' },
            Object.entries(categories).map(([id, title]) => h('button', {
              key: id, 'aria-pressed': tab === id, onClick: () => setTab(id),
            }, title))),
          tab === 'hero' && h('div', { className: 'closet-variant', role: 'group', 'aria-label': 'Kiểu nhân vật' },
            labels.variant.map((title, n) => h('button', {
              key: title, 'aria-pressed': draft.variant === n, onClick: () => choose('variant', n),
            }, title))),
          h('div', { key: tab, className: tab === 'hero' ? 'closet-items' : 'closet-items closet-gear', role: 'group', 'aria-label': categories[tab] },
            labels[tab].map((title, n) => {
              const id = tab + ':' + n;
              const selected = draft[tab] === n;
              return h('button', { key: id, 'aria-pressed': selected, onClick: () => choose(tab, n) },
                tab === 'effect' ? h('i', { className: 'duel-shot ' + effects[n] })
                  : h(VB.Chibi, { look: { ...draft, [tab]: n }, preview: tab, portrait: tab === 'hero' || tab === 'hat' }),
                h('span', null, title),
                selected && h(VB.Icon, { name: 'checkCircle', className: 'closet-check' }));
            })),
          h('div', { className: 'closet-colors', role: 'group', 'aria-label': 'Màu trang phục' },
            h('strong', null, 'Màu trang phục'),
            VB.swatches.map((color,n) => h('button', { key: color, title: labels.color[n],
              'aria-label': labels.color[n], 'aria-pressed': draft.color === n, onClick: () => choose('color', n) },
              h('i', { style: { backgroundColor: color } })))))),
      h('div', { className: 'closet-foot' },
        h('p', { role: 'status' }, error || [name, labels.variant[draft.variant], labels.suit[draft.suit], labels.hat[draft.hat],
          labels.weapon[draft.weapon], labels.effect[draft.effect]].join(' · ')),
        h('button', { className: 'vb-btn-primary', onClick: equip },
          h(VB.Icon, { name: 'check' }), 'Lưu nhân vật')));
  };
})(window.VB);
