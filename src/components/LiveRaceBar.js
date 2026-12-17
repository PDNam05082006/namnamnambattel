(function (global) {
  const VB = (global.VB = global.VB || {});
  const h = VB.h;

  function TrackRow({ player, totalWords, isSelf, isHost, speedBonusWinner, roleKey }) {
    const completed = Math.min(player.currentIndex || 0, totalWords);
    const pct = totalWords > 0 ? Math.min(100, Math.round((completed / totalWords) * 100)) : 0;
    const initials = (player.name || (isHost ? 'P1' : 'P2')).slice(0, 2).toUpperCase();

    const barColor = isHost
      ? 'bg-gradient-to-r from-indigo-500 to-indigo-600'
      : 'bg-gradient-to-r from-emerald-500 to-teal-500';
    const avatarColor = isHost ? 'bg-indigo-600 ring-indigo-200' : 'bg-emerald-600 ring-emerald-200';
    const badgeColor = isHost ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700';

    return h(
      'div',
      { className: 'space-y-1' },
      h(
        'div',
        { className: 'flex items-center justify-between text-xs sm:text-sm' },
        h(
          'div',
          { className: 'flex items-center gap-1.5 sm:gap-2 min-w-0' },
          h(
            'span',
            {
              className:
                'w-5 h-5 sm:w-6 sm:h-6 rounded-full text-[9px] sm:text-[10px] font-extrabold text-white flex items-center justify-center shrink-0 ' +
                (isHost ? 'bg-indigo-600' : 'bg-emerald-600'),
            },
            initials
          ),
          h(
            'span',
            { className: 'font-bold text-slate-900 truncate' },
            player.name || (isHost ? 'Player 1' : 'Player 2')
          ),
          isSelf &&
            h(
              'span',
              {
                className:
                  'px-1.5 py-0.5 rounded-md text-[10px] font-bold ' + badgeColor,
              },
              'Bạn'
            ),
          !player.connected &&
            h(
              'span',
              {
                className:
                  'px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[10px] font-bold',
              },
              'Mất kết nối'
            ),
          speedBonusWinner === roleKey &&
            h(
              'span',
              {
                className:
                  'px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold',
              },
              '⚡ +20đ về đích'
            )
        ),
        h(
          'div',
          { className: 'flex items-center gap-2 sm:gap-3 shrink-0' },
          h(
            'span',
            { className: 'text-xs text-slate-500 font-semibold font-mono' },
            `${completed}/${totalWords}`
          ),
          h(
            'span',
            {
              className:
                'px-2 sm:px-2.5 py-0.5 rounded-lg font-extrabold text-xs ' +
                (isHost ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'),
            },
            `${player.score || 0} điểm`
          )
        )
      ),
      h(
        'div',
        { className: 'relative h-3 rounded-full bg-slate-100 border border-slate-200/80 overflow-visible' },
        h('div', {
          className:
            'h-full rounded-full transition-all duration-300 ease-out ' + barColor,
          style: { width: `${pct}%` },
        }),
        h(
          'div',
          {
            className:
              'absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 sm:w-5 sm:h-5 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow ring-2 transition-all duration-300 ease-out ' +
              avatarColor,
            style: { left: `${Math.max(2, Math.min(98, pct))}%` },
          },
          pct === 100 ? '✓' : initials.slice(0, 1)
        )
      )
    );
  }

  VB.LiveRaceBar = function LiveRaceBar({
    roomState,
    role,
    elapsedMs,
    remainingMs,
    onFinishEarlyIfDisconnected,
  }) {
    const { settings, words, players, speedBonusWinner, isSolo } = roomState;
    const totalWords = words.length;
    const opponent = !isSolo ? (role === 'host' ? players.guest : players.host) : null;
    const localPlayer = role === 'guest' ? players.guest : players.host;
    const hasTimer = settings.timeLimitSec > 0;

    let modeLabel = 'Đua Tốc Độ Gõ';
    let modeBadgeStyle = 'bg-indigo-50 text-indigo-700';
    let modeIcon = 'zap';

    if (settings.mode === 'memory_spelling') {
      modeLabel = 'Thử Thách Trí Nhớ & Chính Tả';
      modeBadgeStyle = 'bg-violet-50 text-violet-700';
      modeIcon = 'brain';
    } else if (settings.mode === 'en_to_vi_meaning') {
      modeLabel = 'Thử Thách Dịch Nghĩa (Anh → Việt)';
      modeBadgeStyle = 'bg-sky-50 text-sky-700';
      modeIcon = 'languages';
    }

    return h(
      'div',
      {
        className:
          'bg-white rounded-3xl border border-slate-200 shadow-sm p-3.5 sm:p-5 space-y-3',
      },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100' },
        h(
          'span',
          {
            className:
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold ' +
              modeBadgeStyle,
          },
          h(VB.Icon, { name: modeIcon, size: 14 }),
          modeLabel
        ),
        h(
          'div',
          { className: 'flex items-center gap-1.5 text-xs sm:text-sm font-bold font-mono' },
          h(VB.Icon, {
            name: 'clock',
            size: 15,
            className:
              hasTimer && remainingMs <= 15000 ? 'text-rose-600 animate-pulse' : 'text-slate-500',
          }),
          hasTimer
            ? h(
                'span',
                {
                  className:
                    remainingMs <= 15000 ? 'text-rose-600' : 'text-slate-700',
                },
                'Còn lại: ' + VB.formatClock(remainingMs)
              )
            : h('span', { className: 'text-slate-700' }, VB.formatClock(elapsedMs))
        )
      ),

      h(
        'div',
        { className: 'space-y-2.5 sm:space-y-3' },
        h(TrackRow, {
          player: players.host,
          totalWords,
          isSelf: isSolo || role === 'host',
          isHost: true,
          speedBonusWinner,
          roleKey: 'host',
        }),
        !isSolo &&
          players.guest &&
          h(TrackRow, {
            player: players.guest,
            totalWords,
            isSelf: role === 'guest',
            isHost: false,
            speedBonusWinner,
            roleKey: 'guest',
          })
      ),

      isSolo &&
        onFinishEarlyIfDisconnected &&
        h(
          'div',
          { className: 'flex justify-end pt-1' },
          h(
            'button',
            {
              type: 'button',
              onClick: onFinishEarlyIfDisconnected,
              className:
                'cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors',
            },
            'Kết thúc sớm & xem tổng kết'
          )
        ),

      !isSolo &&
        opponent &&
        !opponent.connected &&
        localPlayer.finishedAt &&
        h(
          'div',
          {
            className:
              'pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5',
          },
          h('span', null, 'Đối thủ hiện đã mất kết nối khỏi phòng.'),
          onFinishEarlyIfDisconnected &&
            h(
              'button',
              {
                type: 'button',
                onClick: onFinishEarlyIfDisconnected,
                className:
                  'px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold',
              },
              'Xem kết quả ngay'
            )
        )
    );
  };
})(window);
