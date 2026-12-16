(function (global) {
  const VB = (global.VB = global.VB || {});
  const h = VB.h;

  VB.Header = function Header({
    roomId,
    role,
    transportStatus,
    soundEnabled,
    onToggleSound,
    onLeaveRoom,
  }) {
    const channels = (transportStatus && transportStatus.channels) || [];
    const peerConnected = transportStatus && transportStatus.peerConnected;
    const relayActive = transportStatus && transportStatus.relayActive;
    const cloudActive = transportStatus && transportStatus.cloudActive;

    let syncLabel = 'Chế độ chờ';
    let syncStyle = 'bg-slate-100 text-slate-600';
    let syncIcon = 'wifi';

    if (roomId) {
      if (cloudActive) {
        syncLabel = 'Cloud Sync';
        syncStyle = 'bg-sky-50 text-sky-700 border border-sky-200';
        syncIcon = 'cloud';
      } else if (peerConnected) {
        syncLabel = 'P2P + TURN';
        syncStyle = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      } else if (relayActive) {
        syncLabel = 'Local Relay';
        syncStyle = 'bg-sky-50 text-sky-700 border border-sky-200';
      } else if (channels.includes('tab-sync')) {
        syncLabel = 'Tab Sync';
        syncStyle = 'bg-indigo-50 text-indigo-700 border border-indigo-200';
      } else {
        syncLabel = 'Đang kết nối';
        syncStyle = 'bg-amber-50 text-amber-700 border border-amber-200';
      }
    }

    return h(
      'header',
      {
        className:
          'sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/80',
      },
      h(
        'div',
        {
          className:
            'max-w-5xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3',
        },
        h(
          'div',
          { className: 'flex items-center gap-2.5 sm:gap-3 min-w-0' },
          h(
            'div',
            {
              className:
                'w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200 shrink-0',
            },
            h(VB.Icon, { name: 'swords', size: 19 })
          ),
          h(
            'div',
            { className: 'min-w-0' },
            h(
              'div',
              { className: 'flex items-center gap-2' },
              h(
                'span',
                { className: 'font-extrabold text-slate-900 tracking-tight text-base sm:text-lg truncate' },
                'VocabBattle'
              ),
              h(
                'span',
                {
                  className:
                    'hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700',
                },
                '2P Realtime'
              )
            ),
            h(
              'p',
              { className: 'text-xs text-slate-500 hidden sm:block' },
              'Đấu trường tốc độ, chính tả & dịch nghĩa từ vựng'
            )
          )
        ),
        h(
          'div',
          { className: 'flex items-center gap-1.5 sm:gap-3 shrink-0' },
          roomId &&
            h(
              'div',
              {
                className:
                  'hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold',
              },
              h('span', { className: 'text-slate-500' }, 'Phòng:'),
              h('span', { className: 'font-mono font-bold text-indigo-700 tracking-wider' }, roomId),
              h(
                'span',
                {
                  className:
                    'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ' +
                    (role === 'host'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-emerald-100 text-emerald-700'),
                },
                role === 'host' ? 'Host' : 'Guest'
              )
            ),
          roomId &&
            h(
              'div',
              {
                className:
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold ' +
                  syncStyle,
                title: 'Trạng thái kết nối 2 người chơi',
              },
              h(VB.Icon, { name: syncIcon, size: 13 }),
              h('span', null, syncLabel)
            ),
          h(
            'button',
            {
              type: 'button',
              onClick: onToggleSound,
              className:
                'p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors',
              title: soundEnabled ? 'Tắt tự động phát âm' : 'Bật tự động phát âm',
              'aria-label': soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh',
            },
            h(VB.Icon, { name: soundEnabled ? 'volume2' : 'volumeX', size: 17 })
          ),
          roomId &&
            h(
              'button',
              {
                type: 'button',
                onClick: onLeaveRoom,
                className:
                  'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors',
              },
              h(VB.Icon, { name: 'logOut', size: 14 }),
              h('span', { className: 'hidden sm:inline' }, 'Rời phòng')
            )
        )
      )
    );
  };
})(window);
