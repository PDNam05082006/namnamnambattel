(function (global) {
  const VB = (global.VB = global.VB || {});
  const h = VB.h;

  VB.Header = function Header({
    roomId,
    role,
    volume,
    onVolumeChange,
    onLeaveRoom,
    look,
    openWardrobe,
  }) {
    const isSolo = role === 'solo';

    return h(
      'header',
      {
        className: 'sticky top-0 z-30 border-b-[1.5px]',
        style: {
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-main)',
        },
      },
      h(
        'div',
        {
          className:
            'max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3',
        },
        h(
          'div',
          { className: 'flex items-center gap-2.5 min-w-0' },
          h(
            'div',
            {
              className:
                'w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0',
              style: {
                backgroundColor: 'var(--bg-accent-dark)',
                color: 'var(--text-on-dark)',
              },
            },
            h(VB.Icon, { name: 'swords', size: 18 })
          ),
          h(
            'span',
            {
              className: 'font-bold text-xl tracking-tight truncate',
              style: { color: 'var(--text-main)' },
            },
            'NamBattle'
          )
        ),
        h(
          'div',
          { className: 'relative flex items-center gap-2 shrink-0' },
          !roomId && h('offline-tools',{class:'header-network'}),
          !roomId && h('button', {
            type: 'button', className: 'closet-open vb-btn-secondary', onClick: openWardrobe,
            'aria-label': 'Phòng thay đồ', 'aria-haspopup': 'dialog', title: 'Phòng thay đồ',
          }, h(VB.Chibi, { look, portrait: true }), h('span', null, 'Phòng thay đồ')),
          roomId &&
            h(
              'button',
              {
                type: 'button',
                onClick: onLeaveRoom,
                'aria-label': isSolo ? 'Thoát' : 'Rời phòng',
                className:
                  'vb-btn-secondary inline-flex items-center gap-1.5 px-3.5 text-sm',
                style: { minHeight: '44px' },
              },
              h(VB.Icon, { name: 'logOut', size: 16 }),
              h('span', { className: 'hidden sm:inline' }, isSolo ? 'Thoát' : 'Rời phòng')
            ),
          h(VB.MusicButton),
          h(VolumeControl,{volume,onVolumeChange})
        )
      )
    );
  };

  function VolumeControl({volume,onVolumeChange}){
    const [open,setOpen]=React.useState(false);
    const root=React.useRef(null),trigger=React.useRef(null);
    const last=React.useRef(volume||50);
    const panelId=React.useId();
    React.useEffect(()=>{
      if(!open)return;
      function outside(e){
        if(!root.current?.contains(e.target))setOpen(false);
      }
      function escape(e){
        if(e.key==='Escape'){
          setOpen(false);
          trigger.current?.focus();
        }
      }
      document.addEventListener('pointerdown',outside);
      document.addEventListener('focusin',outside);
      document.addEventListener('keydown',escape);
      return ()=>{
        document.removeEventListener('pointerdown',outside);
        document.removeEventListener('focusin',outside);
        document.removeEventListener('keydown',escape);
      };
    },[open]);
    function change(value){
      if(value)last.current=value;
      onVolumeChange(value);
    }
    const label='Âm lượng '+volume+'%';
    return h('div',{className:'sound-control',ref:root},
      h('button',{type:'button',className:'vb-tile sound-trigger',ref:trigger,
        title:label,'aria-label':label,'aria-expanded':open,'aria-controls':panelId,
        onClick:()=>setOpen(v=>!v)},
        h(VB.Icon,{name:volume?'volume2':'volumeX',size:20})),
      open&&h('div',{id:panelId,className:'vb-tile sound-panel',role:'group','aria-label':'Âm thanh trò chơi'},
        h('div',{className:'sound-title'},h('strong',null,'Âm lượng'),h('output',null,volume+'%')),
        h('small',null,'Giọng đọc và hiệu ứng'),
        h('input',{type:'range',min:0,max:100,step:1,value:volume,'aria-label':'Âm lượng giọng đọc và hiệu ứng',
          'aria-valuetext':volume+'%',onChange:e=>change(+e.target.value)}),
        h('div',{className:'sound-actions'},
          h('button',{type:'button',onClick:()=>change(volume?0:last.current)},volume?'Tắt tiếng':'Bật tiếng'),
          h('button',{type:'button',onClick:()=>change(50)},'Mặc định 50%'))));
  }
})(window);
