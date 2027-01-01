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

    if (!matrix) return h('p', { className: 'lobby-hint' }, 'Không tải được QR. Dùng mã phòng để vào.');

    const pad = 4;
    const vbSize = matrix.count + pad * 2;
    return h(
      'svg',
      {
        width: size,
        height: size,
        viewBox: `0 0 ${vbSize} ${vbSize}`,
        className: 'lobby-qr', shapeRendering: 'crispEdges',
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
          fill: '#10192c',
        })
      )
    );
  }

  VB.WaitingRoom = function WaitingRoom({
    roomState, transportStatus,
    role,
    sourceWordsCount,
    onUpdateSettings,
    onToggleReady,
    onStartGame,
  }) {
    const [copiedType, setCopiedType] = useState('');

    const { roomId, settings, words, players, status } = roomState;
    const host = players.host;
    const guest = players.guest;
    const canStart = role === 'host' && guest.connected && guest.ready && words.length > 0;

    async function copyText(text, kind) {
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
        else {
          const field = document.createElement('textarea');
          field.value = text;
          document.body.appendChild(field);
          field.select();
          try {
            if (!document.execCommand('copy')) throw Error();
          } finally { field.remove(); }
        }
        setCopiedType(kind);
        setTimeout(() => setCopiedType(current => current === kind ? '' : current), 2000);
      } catch (_) { setCopiedType('error'); }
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

    const owner = role === 'host';
    const directional=VB.directionModes.includes(settings.mode);
    const arena = settings.mode === 'arena';
    const meaning = settings.mode === 'en_to_vi_meaning';
    const modes = VB.roomModes;
    const icon = (name, size = 18) => h(VB.Icon, { name, size });
    const hint = !guest.connected ? 'Chờ người thứ hai vào phòng'
      : !guest.ready ? (owner ? 'Chờ đối thủ sẵn sàng' : 'Bấm sẵn sàng để tiếp tục')
      : owner ? 'Cả hai đã sẵn sàng' : 'Chờ chủ phòng bắt đầu';

    function player(person, id) {
      const present = id === 'host' || person.connected;
      const ready = id === 'host' || person.ready;
      return h('li', { className: 'lobby-player' + (present ? '' : ' empty') },
        h('div', { className: 'lobby-avatar' }, present
          ? h(VB.Chibi, { look: VB.cleanLook(person.look), portrait: true }) : icon('user', 26)),
        present ? h('div', null,
          h('strong', null, person.name || (id === 'host' ? 'Chủ phòng' : 'Khách'), role === id && ' (bạn)'),
          h('small', null, id === 'host' ? 'Chủ phòng' : 'Khách', ' · ',
            person.device === 'mobile' ? 'Điện thoại' : 'Máy tính'))
          : h('span', null, 'Đang chờ đối thủ'),
        present && h('span', { className: 'lobby-status' },
          icon(ready ? 'checkCircle' : 'clock'), ready ? 'Sẵn sàng' : 'Chưa sẵn sàng'));
    }
    function copyButton(kind, label, symbol) {
      const done = copiedType === kind;
      return h('button', { className: 'vb-btn-secondary', 'aria-live': 'polite',
        onClick: () => copyText(kind === 'code' ? roomId : inviteUrl, kind) },
        icon(done ? 'check' : symbol), done ? 'Đã sao chép' : label);
    }
    function field(label, key, options) {
      return h('label', null, label, h('select', { className: 'vb-input', value: settings[key],
        onChange: e => onUpdateSettings({ [key]: key === 'wordLimit' && e.target.value !== 'all'
          ? Number(e.target.value) : e.target.value }) },
        options.map(([value, title]) => h('option', { key: value, value }, title))));
    }
    function toggle(label, checked, change) {
      return h('label', { className: 'vb-toggle' },
        h('input', { type: 'checkbox', checked, onChange: e => change(e.target.checked) }), label);
    }

    return h('main', { className: 'lobby' },
      h('h1', null, 'Phòng chờ'),
      h('div', { className: 'lobby-grid' },
        h('section', { className: 'vb-tile vb-tile-enter lobby-invite' },
          h('h2', null, 'Mã phòng'),
          h('strong', { className: 'select-all font-mono-code' }, roomId),
          h(QrCodeSvg, { value: inviteUrl, size: 154 }),
          h('p', { className: 'lobby-hint' }, 'Quét QR hoặc nhập mã để vào phòng'),
          role==='host' && !guest.connected && h('p',{className:'lobby-hint',role:'status'},
            transportStatus?.cloudActive ? 'Đã kết nối Firebase. Gửi liên kết hoặc mã QR cho bạn chơi.' :
            transportStatus?.channels.includes('peer-ready') ? 'Đã đăng ký phòng. Giữ tab này mở khi mời bạn.' :
            transportStatus?.peerError ? 'Chưa đăng ký được phòng qua Internet. Kiểm tra mạng và tải lại trang.' :
            'Đang đăng ký phòng qua Internet…'),
          h('div', { className: 'lobby-actions' }, copyButton('code','Sao chép mã','copy'),
            copyButton('link','Sao chép link','link')),
          copiedType === 'error' && h('p', { role: 'alert' }, 'Không sao chép được. Chọn mã phòng rồi sao chép thủ công.')),
        h('section', { className: 'vb-tile-dark vb-tile-enter lobby-roster' },
          h('h2', null, icon('users',24), 'Người chơi', h('span', null, guest.connected ? '2/2' : '1/2')),
          h('ul', { 'aria-live': 'polite' }, player(host,'host'), player(guest,'guest')),
          h('p', { role: 'status' }, hint),
          h('button', { className: 'vb-btn-on-dark', disabled: status !== 'waiting' || (owner && !canStart),
            onClick: owner ? onStartGame : onToggleReady },
            icon(owner ? 'play' : guest.ready ? 'clock' : 'check'),
            owner ? 'Bắt đầu' : guest.ready ? 'Bỏ sẵn sàng' : 'Sẵn sàng'))),
      h('section', { className: 'vb-tile vb-tile-enter lobby-settings' },
        h('h2', null, icon('settings',22), 'Thiết lập trận đấu'),
        h('p', { className: 'lobby-hint' }, activeCount + ' từ · ',
          settings.timeLimitSec > 0 ? settings.timeLimitSec / 60 + ' phút' : 'Không giới hạn thời gian'),
        owner ? h('div', { className: 'lobby-fields' },
          field('Chế độ chơi', 'mode', modes.map(id => [id, VB.modeTitles[id]])),
          field('Số lượng từ','wordLimit', [...new Set([...[5,10,15,20,30,50,100].filter(n=>n<=totalAvailable),settings.wordLimit,'all'])].map(n =>
            [n, n === 'all' ? 'Tất cả (' + totalAvailable + ' từ)' : n + ' từ'])),
          directional && h(VB.DuelDirection, { value: settings.duelLanguage, onChange: duelLanguage => onUpdateSettings({ duelLanguage }) }),
          toggle('Trộn từ', settings.shuffle, shuffle => onUpdateSettings({ shuffle })),
          meaning && toggle('Cho phép gõ không dấu', !settings.strictVietnameseAccents,
            value => onUpdateSettings({ strictVietnameseAccents: !value })))
          : h('div', null, h('strong', null, VB.modeTitles[settings.mode]), settings.shuffle ? ' · Trộn từ' : ' · Theo thứ tự',
            meaning && (settings.strictVietnameseAccents ? ' · Đúng dấu' : ' · Cho phép gõ không dấu'),
            directional && h(VB.DuelDirection, { value: settings.duelLanguage })),
        settings.mode==='fishing' && h('p',{className:'lobby-hint'},'Cả hai cùng câu cá với một bộ từ. Trả lời đúng để kéo cá lên. Người nhiều điểm hơn thắng.'),
        settings.mode==='restaurant' && h('p',{className:'lobby-hint'},'Mỗi người phục vụ khách trong quán của mình với cùng bộ từ. Không giới hạn thời gian. Người nhiều điểm hơn thắng.'),
        settings.mode === 'castle' && h('p', { className: 'lobby-hint' }, VB.castleRules),
        settings.mode === 'listening' && h('p', { className: 'lobby-hint' }, 'Nghe rồi gõ từ tiếng Anh và nghĩa tiếng Việt. Bạn có thể nghe lại hoặc nghe chậm mà không mất điểm.'),
        arena && h('p', { className: 'lobby-hint' }, 'Trả lời đúng trước để ra đòn. Cứ 3 đòn liên tiếp, bạn được thưởng 10 điểm. Combo không tăng sát thương. Nếu cả hai bỏ qua, đáp án sẽ hiện và không ai mất máu.')));
  };
})(window);
