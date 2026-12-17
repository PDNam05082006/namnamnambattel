(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useMemo } = React;
  const h = VB.h;

  function QrCodeSvg({ value, size = 124 }) {
    const matrix = useMemo(() => {
      if (!value || typeof global.qrcode !== 'function') return null;
      try {
        const qr = global.qrcode(0, 'M');
        qr.addData(value);
        qr.make();
        const count = qr.getModuleCount();
        const rects = [];
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              rects.push({ r, c });
            }
          }
        }
        return { count, rects };
      } catch (_) {
        return null;
      }
    }, [value]);

    if (!matrix) {
      return h(
        'div',
        {
          style: { width: size, height: size },
          className:
            'rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] text-slate-400 text-center p-2',
        },
        'QR Code'
      );
    }

    const pad = 2;
    const vbSize = matrix.count + pad * 2;
    return h(
      'svg',
      {
        width: size,
        height: size,
        viewBox: `0 0 ${vbSize} ${vbSize}`,
        className: 'rounded-xl bg-white p-1 border border-slate-200 shadow-sm shrink-0',
        role: 'img',
        'aria-label': 'Mã QR tham gia phòng',
      },
      h('rect', { x: 0, y: 0, width: vbSize, height: vbSize, fill: '#ffffff' }),
      matrix.rects.map((cell, i) =>
        h('rect', {
          key: i,
          x: cell.c + pad,
          y: cell.r + pad,
          width: 1,
          height: 1,
          fill: '#0f172a',
        })
      )
    );
  }

  function DeviceBadge({ device }) {
    const isMobile = device === 'mobile';
    return h(
      'span',
      {
        className:
          'inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium',
      },
      h(VB.Icon, { name: isMobile ? 'smartphone' : 'monitor', size: 12 }),
      isMobile ? 'Điện thoại' : 'Máy tính'
    );
  }

  VB.WaitingRoom = function WaitingRoom({
    roomState,
    role,
    sourceWordsCount,
    countdownValue,
    onUpdateSettings,
    onToggleReady,
    onStartGame,
  }) {
    const [copiedType, setCopiedType] = useState('');

    const { roomId, settings, words, players, status } = roomState;
    const host = players.host;
    const guest = players.guest;
    const canStart = role === 'host' && guest.connected && guest.ready && words.length > 0;

    function copyText(text, kind) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          setCopiedType(kind);
          setTimeout(() => setCopiedType(''), 2000);
        });
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedType(kind);
        setTimeout(() => setCopiedType(''), 2000);
      }
    }

    function buildInviteUrl() {
      const base =
        global.location.origin && global.location.origin !== 'null'
          ? global.location.origin + global.location.pathname
          : global.location.href.split('?')[0];
      const fb = VB.getSavedFirebaseUrl ? VB.getSavedFirebaseUrl() : '';
      return fb
        ? `${base}?room=${roomId}&fb=${encodeURIComponent(fb)}`
        : `${base}?room=${roomId}`;
    }

    const inviteUrl = buildInviteUrl();
    const totalAvailable = sourceWordsCount || words.length;
    const activeCount =
      settings.wordLimit === 'all'
        ? totalAvailable
        : Math.min(Number(settings.wordLimit) || words.length, totalAvailable);

    const countdownTitle =
      settings.mode === 'speed_typing'
        ? 'Chuẩn bị — Đua Tốc Độ Gõ!'
        : settings.mode === 'memory_spelling'
        ? 'Chuẩn bị — Thử Thách Trí Nhớ & Chính Tả!'
        : 'Chuẩn bị — Thử Thách Dịch Nghĩa (Anh → Việt)!';

    const modeDisplayLabel =
      settings.mode === 'speed_typing'
        ? 'Đua Tốc Độ Gõ'
        : settings.mode === 'memory_spelling'
        ? 'Trí Nhớ & Chính Tả'
        : 'Thử Thách Dịch Nghĩa';

    const modeDisplayIcon =
      settings.mode === 'speed_typing'
        ? 'zap'
        : settings.mode === 'memory_spelling'
        ? 'brain'
        : 'languages';

    return h(
      'div',
      { className: 'max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 animate-pop-in' },

      // Countdown Overlay
      status === 'countdown' &&
        h(
          'div',
          {
            className:
              'fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white',
          },
          h(
            'p',
            { className: 'text-sm sm:text-base uppercase tracking-widest text-indigo-200 font-bold mb-4 text-center' },
            countdownTitle
          ),
          h(
            'div',
            {
              key: String(countdownValue),
              className:
                'animate-countdown text-7xl sm:text-9xl font-black tracking-tight text-white drop-shadow-lg',
            },
            countdownValue > 0 ? countdownValue : 'GO!'
          ),
          h(
            'p',
            { className: 'mt-6 text-sm text-slate-300' },
            `${words.length} từ vựng • Sẵn sàng!`
          )
        ),

      // Room Code + QR Card (Arena Header)
      h(
        'div',
        {
          className:
            'rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 shadow-lg p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5 text-white relative overflow-hidden',
        },
        h('div', {
          className:
            'pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl',
        }),
        h(
          'div',
          { className: 'relative z-10 text-center md:text-left space-y-2.5 flex-1' },
          h(
            'span',
            {
              className:
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-300 text-xs font-bold',
            },
            h(VB.Icon, { name: 'swords', size: 13 }),
            'Phòng chờ đối đầu'
          ),
          h(
            'div',
            { className: 'flex items-center justify-center md:justify-start gap-3' },
            h('span', { className: 'text-sm text-slate-300 font-medium' }, 'Mã phòng:'),
            h(
              'span',
              {
                className:
                  'font-mono font-black text-3xl sm:text-4xl tracking-[0.22em] text-white select-all',
              },
              roomId
            )
          ),
          h(
            'p',
            { className: 'text-xs text-slate-300 max-w-md' },
            'Quét mã QR bằng điện thoại hoặc gửi link mời/mã phòng để người chơi thứ 2 tham gia ngay.'
          ),
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1' },
            h(
              'button',
              {
                type: 'button',
                onClick: () => copyText(roomId, 'code'),
                className:
                  'cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors',
              },
              h(VB.Icon, { name: copiedType === 'code' ? 'check' : 'copy', size: 15 }),
              copiedType === 'code' ? 'Đã chép mã!' : 'Sao chép mã'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => copyText(inviteUrl, 'link'),
                className:
                  'cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition-colors shadow-sm',
              },
              h(VB.Icon, { name: copiedType === 'link' ? 'check' : 'link', size: 15 }),
              copiedType === 'link' ? 'Đã chép link!' : 'Sao chép link mời'
            )
          )
        ),
        h(
          'div',
          { className: 'relative z-10 flex flex-col items-center gap-1.5 shrink-0' },
          h(QrCodeSvg, { value: inviteUrl, size: 116 }),
          h('span', { className: 'text-[10px] font-semibold text-slate-300' }, 'Quét QR để vào nhanh')
        )
      ),

      // 2-Player Cards
      h(
        'div',
        { className: 'grid grid-cols-1 sm:grid-cols-2 gap-4' },
        // Player 1 (Host)
        h(
          'div',
          {
            className:
              'rounded-3xl bg-white border-2 border-indigo-500/80 p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3',
          },
          h(
            'div',
            { className: 'flex items-center gap-3 min-w-0' },
            h(
              'div',
              {
                className:
                  'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-base sm:text-lg shrink-0',
              },
              (host.name || 'P1').slice(0, 2).toUpperCase()
            ),
            h(
              'div',
              { className: 'min-w-0' },
              h(
                'div',
                { className: 'flex items-center gap-2' },
                h(
                  'span',
                  { className: 'font-extrabold text-slate-900 truncate' },
                  host.name || 'Chủ phòng'
                ),
                role === 'host' &&
                  h(
                    'span',
                    {
                      className:
                        'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold',
                    },
                    'Bạn'
                  )
              ),
              h(
                'div',
                { className: 'flex items-center gap-2 mt-0.5' },
                h('span', { className: 'text-xs text-slate-500' }, 'Host'),
                h('span', { className: 'text-slate-300' }, '•'),
                h(DeviceBadge, { device: host.device })
              )
            )
          ),
          h(
            'span',
            {
              className:
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0',
            },
            h(VB.Icon, { name: 'checkCircle', size: 14 }),
            'Sẵn sàng'
          )
        ),

        // Player 2 (Guest)
        h(
          'div',
          {
            className:
              'rounded-3xl bg-white border-2 p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 ' +
              (guest.connected
                ? 'border-emerald-500/80'
                : 'border-dashed border-slate-300 bg-slate-50/70'),
          },
          guest.connected
            ? h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'flex items-center gap-3 min-w-0' },
                  h(
                    'div',
                    {
                      className:
                        'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-base sm:text-lg shrink-0',
                    },
                    (guest.name || 'P2').slice(0, 2).toUpperCase()
                  ),
                  h(
                    'div',
                    { className: 'min-w-0' },
                    h(
                      'div',
                      { className: 'flex items-center gap-2' },
                      h(
                        'span',
                        { className: 'font-extrabold text-slate-900 truncate' },
                        guest.name
                      ),
                      role === 'guest' &&
                        h(
                          'span',
                          {
                            className:
                              'px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold',
                          },
                          'Bạn'
                        )
                    ),
                    h(
                      'div',
                      { className: 'flex items-center gap-2 mt-0.5' },
                      h('span', { className: 'text-xs text-slate-500' }, 'Guest'),
                      h('span', { className: 'text-slate-300' }, '•'),
                      h(DeviceBadge, { device: guest.device })
                    )
                  )
                ),
                h(
                  'span',
                  {
                    className:
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold shrink-0 ' +
                      (guest.ready
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'),
                  },
                  h(VB.Icon, {
                    name: guest.ready ? 'checkCircle' : 'clock',
                    size: 14,
                  }),
                  guest.ready ? 'Sẵn sàng' : 'Chờ chút...'
                )
              )
            : h(
                'div',
                { className: 'flex items-center gap-3 text-slate-400 w-full py-1' },
                h(
                  'div',
                  {
                    className:
                      'w-11 h-11 rounded-2xl bg-slate-200/80 animate-pulse flex items-center justify-center shrink-0',
                  },
                  h(VB.Icon, { name: 'users', size: 20 })
                ),
                h(
                  'div',
                  null,
                  h('p', { className: 'font-bold text-slate-600 text-sm' }, 'Đang chờ Player 2...'),
                  h(
                    'p',
                    { className: 'text-xs text-slate-400' },
                    'Quét mã QR hoặc nhập mã phòng ' + roomId + ' để vào.'
                  )
                )
              )
        )
      ),

      // Match Settings Summary / Host Live Controls
      h(
        'div',
        {
          className:
            'bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4',
        },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2' },
          h('h3', { className: 'font-extrabold text-slate-900 text-base' }, 'Thông tin trận đấu'),
          role === 'host' &&
            h(
              'span',
              { className: 'text-xs text-slate-400' },
              'Chủ phòng có thể điều chỉnh trước khi bắt đầu'
            )
        ),

        role === 'host'
          ? h(
              'div',
              { className: 'space-y-3' },
              h(
                'div',
                { className: 'grid grid-cols-1 sm:grid-cols-3 gap-3' },
                h(
                  'div',
                  null,
                  h('label', { className: 'block text-xs font-bold text-slate-500 mb-1.5' }, 'Chế độ chơi'),
                  h(
                    'select',
                    {
                      value: settings.mode,
                      onChange: (e) => onUpdateSettings({ mode: e.target.value }),
                      className:
                        'w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500',
                    },
                    h('option', { value: 'speed_typing' }, '⚡ Đua Tốc Độ Gõ'),
                    h('option', { value: 'memory_spelling' }, '🧠 Trí Nhớ & Chính Tả'),
                    h('option', { value: 'en_to_vi_meaning' }, '🇻🇳 Thử Thách Dịch Nghĩa (Anh → Việt)')
                  )
                ),
                h(
                  'div',
                  null,
                  h('label', { className: 'block text-xs font-bold text-slate-500 mb-1.5' }, 'Số lượng từ'),
                  h(
                    'select',
                    {
                      value: String(settings.wordLimit),
                      onChange: (e) => {
                        const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                        onUpdateSettings({ wordLimit: val });
                      },
                      className:
                        'w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500',
                    },
                    [5, 10, 15, 20].map((n) =>
                      h('option', { key: n, value: String(n) }, `${n} từ`)
                    ),
                    h('option', { value: 'all' }, `Tất cả (${totalAvailable} từ)`)
                  )
                ),
                h(
                  'div',
                  null,
                  h('label', { className: 'block text-xs font-bold text-slate-500 mb-1.5' }, 'Trộn từ'),
                  h(
                    'label',
                    {
                      className:
                        'flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-sm font-semibold text-slate-800',
                    },
                    h('input', {
                      type: 'checkbox',
                      checked: settings.shuffle,
                      onChange: (e) => onUpdateSettings({ shuffle: e.target.checked }),
                      className: 'w-4 h-4 accent-indigo-600',
                    }),
                    'Trộn ngẫu nhiên'
                  )
                )
              ),
              settings.mode === 'en_to_vi_meaning' &&
                h(
                  'label',
                  {
                    className:
                      'inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50/70 cursor-pointer text-xs font-semibold text-slate-800',
                  },
                  h('input', {
                    type: 'checkbox',
                    checked: !settings.strictVietnameseAccents,
                    onChange: (e) =>
                      onUpdateSettings({ strictVietnameseAccents: !e.target.checked }),
                    className: 'w-4 h-4 accent-sky-600',
                  }),
                  'Chế độ chấm thoáng (Flexible Match — ≥80% hoặc không phân biệt dấu)'
                )
            )
          : h(
              'div',
              { className: 'grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm' },
              h(
                'div',
                { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
                h('p', { className: 'text-[11px] text-slate-400 font-semibold' }, 'Chế độ'),
                h(
                  'p',
                  { className: 'font-bold text-slate-800 mt-0.5 flex items-center gap-1.5' },
                  h(VB.Icon, { name: modeDisplayIcon, size: 14, className: 'text-indigo-600' }),
                  modeDisplayLabel
                )
              ),
              h(
                'div',
                { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
                h('p', { className: 'text-[11px] text-slate-400 font-semibold' }, 'Số từ'),
                h('p', { className: 'font-bold text-slate-800 mt-0.5' }, `${activeCount} từ`)
              ),
              h(
                'div',
                { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
                h('p', { className: 'text-[11px] text-slate-400 font-semibold' }, 'Trộn từ'),
                h(
                  'p',
                  { className: 'font-bold text-slate-800 mt-0.5' },
                  settings.shuffle ? 'Ngẫu nhiên' : 'Theo thứ tự'
                )
              ),
              h(
                'div',
                { className: 'p-3 rounded-2xl bg-slate-50 border border-slate-100' },
                h(
                  'p',
                  { className: 'text-[11px] text-slate-400 font-semibold' },
                  settings.mode === 'en_to_vi_meaning' ? 'Chấm tiếng Việt' : 'Thời gian'
                ),
                h(
                  'p',
                  { className: 'font-bold text-slate-800 mt-0.5' },
                  settings.mode === 'en_to_vi_meaning'
                    ? settings.strictVietnameseAccents
                      ? 'Chính xác dấu'
                      : 'Chấm thoáng'
                    : settings.timeLimitSec > 0
                    ? `${settings.timeLimitSec / 60} phút`
                    : 'Không giới hạn'
                )
              )
            ),

        // Action Bar
        h(
          'div',
          { className: 'pt-2 flex flex-col sm:flex-row items-center justify-end gap-3' },
          role === 'guest'
            ? h(
                React.Fragment,
                null,
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: onToggleReady,
                    className:
                      'cursor-pointer w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-sm transition-all border ' +
                      (guest.ready
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm'),
                  },
                  guest.ready ? 'Tạm hoãn (Bỏ sẵn sàng)' : 'Tôi đã Sẵn sàng!'
                ),
                h(
                  'div',
                  { className: 'text-xs sm:text-sm text-slate-500 font-medium' },
                  'Đang chờ chủ phòng bấm "Bắt đầu"...'
                )
              )
            : h(
                'button',
                {
                  type: 'button',
                  disabled: !canStart || status !== 'waiting',
                  onClick: onStartGame,
                  className:
                    'w-full sm:w-auto px-8 py-3.5 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all ' +
                    (canStart
                      ? 'cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200 active:scale-[0.99]'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'),
                },
                h(VB.Icon, { name: 'play', size: 18 }),
                !guest.connected
                  ? 'Đang chờ Player 2 vào phòng...'
                  : !guest.ready
                  ? 'Đang chờ Player 2 sẵn sàng...'
                  : 'Bắt đầu (Start Game)'
              )
        )
      )
    );
  };
})(window);
