(function (global) {
  const VB = (global.VB = global.VB || {});
  const h = VB.h;

  VB.Header = function Header({
    roomId,
    role,
    soundEnabled,
    onToggleSound,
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
            'VocabBattle'
          )
        ),
        h(
          'div',
          { className: 'flex items-center gap-2 shrink-0' },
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
          h(
            'button',
            {
              type: 'button',
              onClick: onToggleSound,
              className:
                'vb-tile inline-flex items-center justify-center cursor-pointer transition-transform duration-150 hover:-translate-y-0.5',
              style: {
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                color: soundEnabled ? 'var(--border-main)' : 'var(--text-muted)',
              },
              title: soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh',
              'aria-label': soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh',
              'aria-pressed': soundEnabled,
            },
            h(VB.Icon, { name: soundEnabled ? 'volume2' : 'volumeX', size: 20 })
          )
        )
      )
    );
  };
})(window);
