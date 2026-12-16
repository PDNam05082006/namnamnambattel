(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState } = React;
  const h = VB.h;

  VB.HomeSetup = function HomeSetup({
    initialRoomCode,
    onCreateRoom,
    onJoinRoom,
    joiningState,
    joinError,
  }) {
    const [activeTab, setActiveTab] = useState(initialRoomCode ? 'guest' : 'host');

    // Host states
    const [hostName, setHostName] = useState('');
    const [words, setWords] = useState([]);
    const [fileMeta, setFileMeta] = useState(null);
    const [mode, setMode] = useState('speed_typing');
    const [wordLimit, setWordLimit] = useState(15);
    const [shuffle, setShuffle] = useState(true);
    const [autoAdvance, setAutoAdvance] = useState(true);
    const [strictVietnameseAccents, setStrictVietnameseAccents] = useState(true);
    const [timeLimitSec, setTimeLimitSec] = useState(0);
    const [hostError, setHostError] = useState('');

    // Guest states
    const [guestName, setGuestName] = useState('');
    const [roomCode, setRoomCode] = useState(initialRoomCode || '');
    const [localJoinErr, setLocalJoinErr] = useState('');

    // Optional Firebase RTDB cloud relay configuration
    const [showCloudPanel, setShowCloudPanel] = useState(false);
    const [firebaseUrl, setFirebaseUrl] = useState(() => VB.getSavedFirebaseUrl());
    const [cloudMsg, setCloudMsg] = useState('');
    const [cloudErr, setCloudErr] = useState('');

    function handleWordsLoaded(newWords, meta) {
      setWords(newWords);
      setFileMeta(meta);
      setHostError('');
      if (newWords.length > 0 && newWords.length <= 10 && wordLimit === 15) {
        setWordLimit('all');
      }
    }

    function handleRemoveWord(idx) {
      setWords((prev) => prev.filter((_, i) => i !== idx));
    }

    function handleSaveFirebase(e) {
      e.preventDefault();
      setCloudErr('');
      setCloudMsg('');
      try {
        const saved = VB.saveFirebaseUrl(firebaseUrl);
        setFirebaseUrl(saved);
        setCloudMsg(
          saved
            ? 'Đã lưu Firebase Realtime Database! Link mời & QR code sẽ tự động đồng bộ qua Cloud.'
            : 'Đã xóa cấu hình Firebase; ứng dụng dùng PeerJS + TURN & Local Relay mặc định.'
        );
      } catch (err) {
        setCloudErr(err && err.message ? err.message : 'URL không hợp lệ.');
      }
    }

    function submitHost(e) {
      e.preventDefault();
      const cleanName = hostName.trim();
      if (!cleanName) {
        setHostError('Vui lòng nhập tên hiển thị của bạn.');
        return;
      }
      if (!words || words.length === 0) {
        setHostError(
          'Vui lòng tải file Excel/CSV từ vựng hoặc bấm "Dùng bộ từ mẫu (Sample Data)".'
        );
        return;
      }
      setHostError('');
      onCreateRoom({
        hostName: cleanName,
        sourceWords: words,
        settings: {
          mode,
          wordLimit,
          shuffle,
          autoAdvance,
          strictVietnameseAccents,
          timeLimitSec,
        },
      });
    }

    function submitGuest(e) {
      e.preventDefault();
      const cleanName = guestName.trim() || (initialRoomCode ? 'Player 2' : '');
      const cleanCode = roomCode.trim().toUpperCase();
      if (!cleanName) {
        setLocalJoinErr('Vui lòng nhập tên hiển thị của bạn.');
        return;
      }
      if (cleanCode.length < 4) {
        setLocalJoinErr('Mã phòng gồm 4–6 ký tự (ví dụ: X9K2).');
        return;
      }
      setLocalJoinErr('');
      onJoinRoom({
        guestName: cleanName,
        roomId: cleanCode,
      });
    }

    const limitOptions = [
      { value: 5, label: '5 từ' },
      { value: 10, label: '10 từ' },
      { value: 15, label: '15 từ' },
      { value: 20, label: '20 từ' },
      { value: 'all', label: words.length > 0 ? `Tất cả (${words.length})` : 'Tất cả' },
    ];

    return h(
      'div',
      { className: 'max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 animate-pop-in' },
      // Hero Banner
      h(
        'div',
        {
          className:
            'rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-5 sm:p-8 text-white shadow-lg shadow-indigo-200/70 relative overflow-hidden',
        },
        h(
          'div',
          { className: 'relative z-10 max-w-2xl space-y-2' },
          h(
            'div',
            {
              className:
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-indigo-50 text-xs font-bold backdrop-blur-sm',
            },
            h(VB.Icon, { name: 'zap', size: 14 }),
            'Đấu trường từ vựng 2 người • Máy tính & Điện thoại'
          ),
          h(
            'h1',
            { className: 'text-xl sm:text-3xl font-extrabold tracking-tight' },
            'Thi đấu tốc độ gõ, chính tả & dịch nghĩa từ vựng Excel'
          ),
          h(
            'p',
            { className: 'text-indigo-100 text-xs sm:text-base leading-relaxed' },
            'Nạp danh sách từ vựng (.xlsx, .xls, .csv), tạo mã phòng hoặc quét QR để thi đấu trực tiếp giữa laptop và điện thoại qua 3 chế độ.'
          )
        )
      ),

      // Role Switch Tabs
      h(
        'div',
        {
          className:
            'bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-2 gap-1.5 max-w-md mx-auto',
        },
        h(
          'button',
          {
            type: 'button',
            onClick: () => setActiveTab('host'),
            className:
              'py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ' +
              (activeTab === 'host'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'),
          },
          h(VB.Icon, { name: 'crown', size: 16 }),
          'Tạo phòng (Host)'
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => setActiveTab('guest'),
            className:
              'py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ' +
              (activeTab === 'guest'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'),
          },
          h(VB.Icon, { name: 'users', size: 16 }),
          'Vào phòng (Guest)'
        )
      ),

      // Host Form
      activeTab === 'host' &&
        h(
          'form',
          {
            onSubmit: submitHost,
            className:
              'bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-7 space-y-6',
          },
          h(
            'div',
            null,
            h(
              'label',
              {
                htmlFor: 'host-name-input',
                className: 'block text-sm font-bold text-slate-800 mb-2',
              },
              '1. Tên hiển thị của bạn (Player 1)'
            ),
            h('input', {
              id: 'host-name-input',
              type: 'text',
              maxLength: 24,
              value: hostName,
              onChange: (e) => setHostName(e.target.value),
              placeholder: 'Ví dụ: Minh Anh',
              className:
                'w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none text-slate-900 font-medium transition-all',
            })
          ),

          h(
            'div',
            null,
            h(
              'label',
              { className: 'block text-sm font-bold text-slate-800 mb-2' },
              '2. Bộ từ vựng thi đấu (Excel / CSV)'
            ),
            h(VB.ExcelUploader, {
              words,
              fileMeta,
              onWordsLoaded: handleWordsLoaded,
              onRemoveWord: handleRemoveWord,
            })
          ),

          h(
            'div',
            { className: 'space-y-4 pt-2 border-t border-slate-100' },
            h(
              'label',
              { className: 'block text-sm font-bold text-slate-800' },
              '3. Chọn chế độ & cấu hình trận đấu'
            ),
            h(
              'div',
              { className: 'grid grid-cols-1 md:grid-cols-3 gap-3' },
              // Mode 1
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setMode('speed_typing'),
                  className:
                    'text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ' +
                    (mode === 'speed_typing'
                      ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 ' +
                      (mode === 'speed_typing'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'zap', size: 19 })
                ),
                h(
                  'div',
                  null,
                  h('p', { className: 'font-bold text-slate-900 text-sm' }, 'Đua Tốc Độ Gõ'),
                  h(
                    'p',
                    { className: 'text-xs text-slate-500 mt-1 leading-relaxed' },
                    'Hiện sẵn từ & nghĩa. Gõ thật nhanh, +10đ/từ và +20đ về đích đầu.'
                  )
                )
              ),
              // Mode 2
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setMode('memory_spelling'),
                  className:
                    'text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ' +
                    (mode === 'memory_spelling'
                      ? 'border-violet-600 bg-violet-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 ' +
                      (mode === 'memory_spelling'
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'brain', size: 19 })
                ),
                h(
                  'div',
                  null,
                  h(
                    'p',
                    { className: 'font-bold text-slate-900 text-sm' },
                    'Trí Nhớ & Chính Tả'
                  ),
                  h(
                    'p',
                    { className: 'text-xs text-slate-500 mt-1 leading-relaxed' },
                    'Ẩn từ tiếng Anh, xem nghĩa & nghe phát âm để gõ lại chính xác.'
                  )
                )
              ),
              // Mode 3
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setMode('en_to_vi_meaning'),
                  className:
                    'text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ' +
                    (mode === 'en_to_vi_meaning'
                      ? 'border-sky-600 bg-sky-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 ' +
                      (mode === 'en_to_vi_meaning'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'languages', size: 19 })
                ),
                h(
                  'div',
                  null,
                  h(
                    'p',
                    { className: 'font-bold text-slate-900 text-sm' },
                    'Thử Thách Dịch Nghĩa'
                  ),
                  h(
                    'p',
                    { className: 'text-xs text-slate-500 mt-1 leading-relaxed' },
                    'Hiện từ tiếng Anh & phát âm, nhập nghĩa tiếng Việt (+20đ/từ).'
                  )
                )
              )
            ),

            // Word Limit + Timer
            h(
              'div',
              { className: 'grid grid-cols-1 md:grid-cols-2 gap-4 pt-1' },
              h(
                'div',
                null,
                h(
                  'span',
                  { className: 'block text-xs font-bold text-slate-600 mb-2' },
                  'Số lượng từ mỗi trận'
                ),
                h(
                  'div',
                  { className: 'flex flex-wrap gap-2' },
                  limitOptions.map((opt) =>
                    h(
                      'button',
                      {
                        key: String(opt.value),
                        type: 'button',
                        onClick: () => setWordLimit(opt.value),
                        className:
                          'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ' +
                          (wordLimit === opt.value
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'),
                      },
                      opt.label
                    )
                  )
                )
              ),
              h(
                'div',
                null,
                h(
                  'span',
                  { className: 'block text-xs font-bold text-slate-600 mb-2' },
                  'Giới hạn thời gian (tùy chọn)'
                ),
                h(
                  'div',
                  { className: 'flex flex-wrap gap-2' },
                  [
                    { value: 0, label: 'Không giới hạn' },
                    { value: 120, label: '2 phút' },
                    { value: 180, label: '3 phút' },
                    { value: 300, label: '5 phút' },
                  ].map((opt) =>
                    h(
                      'button',
                      {
                        key: opt.value,
                        type: 'button',
                        onClick: () => setTimeLimitSec(opt.value),
                        className:
                          'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ' +
                          (timeLimitSec === opt.value
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'),
                      },
                      opt.label
                    )
                  )
                )
              )
            ),

            // Mode-specific toggles
            h(
              'div',
              { className: 'flex flex-wrap gap-3 pt-1' },
              h(
                'label',
                {
                  className:
                    'inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200',
                },
                h('input', {
                  type: 'checkbox',
                  checked: shuffle,
                  onChange: (e) => setShuffle(e.target.checked),
                  className: 'w-4 h-4 accent-indigo-600 rounded',
                }),
                h(VB.Icon, { name: 'shuffle', size: 15, className: 'text-indigo-600' }),
                h('span', { className: 'text-xs font-semibold text-slate-700' }, 'Trộn ngẫu nhiên')
              ),
              mode === 'speed_typing' &&
                h(
                  'label',
                  {
                    className:
                      'inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200',
                  },
                  h('input', {
                    type: 'checkbox',
                    checked: autoAdvance,
                    onChange: (e) => setAutoAdvance(e.target.checked),
                    className: 'w-4 h-4 accent-indigo-600 rounded',
                  }),
                  h(VB.Icon, { name: 'keyboard', size: 15, className: 'text-indigo-600' }),
                  h(
                    'span',
                    { className: 'text-xs font-semibold text-slate-700' },
                    'Tự chuyển từ ngay khi gõ đúng ký tự cuối'
                  )
                ),
              mode === 'en_to_vi_meaning' &&
                h(
                  'label',
                  {
                    className:
                      'inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-sky-50/70 border border-sky-200',
                  },
                  h('input', {
                    type: 'checkbox',
                    checked: !strictVietnameseAccents,
                    onChange: (e) => setStrictVietnameseAccents(!e.target.checked),
                    className: 'w-4 h-4 accent-sky-600 rounded',
                  }),
                  h(VB.Icon, { name: 'languages', size: 15, className: 'text-sky-600' }),
                  h(
                    'span',
                    { className: 'text-xs font-semibold text-slate-700' },
                    'Chế độ chấm thoáng (Flexible Match: ≥80% hoặc bỏ qua dấu)'
                  )
                )
            )
          ),

          hostError &&
            h(
              'div',
              {
                className:
                  'flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium',
              },
              h(VB.Icon, { name: 'alertCircle', size: 18 }),
              hostError
            ),

          h(
            'button',
            {
              type: 'submit',
              className:
                'w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-base shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all',
            },
            h(VB.Icon, { name: 'play', size: 18 }),
            'Tạo phòng thi đấu'
          )
        ),

      // Guest Form
      activeTab === 'guest' &&
        h(
          'form',
          {
            onSubmit: submitGuest,
            className:
              'bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8 max-w-lg mx-auto space-y-5',
          },
          h(
            'div',
            { className: 'text-center space-y-1' },
            h(
              'h2',
              { className: 'text-xl font-extrabold text-slate-900' },
              'Tham gia phòng đấu'
            ),
            h(
              'p',
              { className: 'text-xs sm:text-sm text-slate-500' },
              'Nhập tên của bạn và mã phòng (hoặc mở link/quét QR từ chủ phòng).'
            )
          ),
          h(
            'div',
            null,
            h(
              'label',
              {
                htmlFor: 'guest-name-input',
                className: 'block text-sm font-bold text-slate-800 mb-1.5',
              },
              'Tên hiển thị của bạn (Player 2)'
            ),
            h('input', {
              id: 'guest-name-input',
              type: 'text',
              maxLength: 24,
              autoFocus: Boolean(initialRoomCode),
              value: guestName,
              onChange: (e) => setGuestName(e.target.value),
              placeholder: initialRoomCode
                ? 'Nhập tên của bạn (bỏ trống = Player 2)'
                : 'Ví dụ: Hoàng Nam',
              className:
                'w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none font-medium transition-all',
            })
          ),
          h(
            'div',
            null,
            h(
              'label',
              {
                htmlFor: 'room-code-input',
                className: 'block text-sm font-bold text-slate-800 mb-1.5',
              },
              'Mã phòng (Room ID)'
            ),
            h('input', {
              id: 'room-code-input',
              type: 'text',
              maxLength: 6,
              value: roomCode,
              onChange: (e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')),
              placeholder: 'VD: X9K2',
              autoCapitalize: 'characters',
              className:
                'w-full px-4 py-3.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none font-mono font-extrabold text-2xl tracking-[0.25em] text-center uppercase transition-all',
            })
          ),
          (localJoinErr || joinError) &&
            h(
              'div',
              {
                className:
                  'flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm',
              },
              h(VB.Icon, { name: 'alertCircle', size: 18, className: 'mt-0.5' }),
              h('span', null, localJoinErr || joinError)
            ),
          h(
            'button',
            {
              type: 'submit',
              disabled: joiningState === 'connecting',
              className:
                'w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-base shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition-all',
            },
            h(VB.Icon, { name: 'users', size: 18 }),
            joiningState === 'connecting' ? 'Đang kết nối tới phòng...' : 'Vào phòng ngay'
          )
        ),

      // Optional Cloud Relay Settings (Wi-Fi <-> 4G/5G)
      h(
        'div',
        {
          className:
            'rounded-2xl bg-white border border-slate-200/90 px-4 py-3 text-xs text-slate-600 space-y-3',
        },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2' },
          h(
            'div',
            { className: 'flex items-center gap-2' },
            h(VB.Icon, {
              name: 'cloud',
              size: 16,
              className: firebaseUrl ? 'text-sky-600' : 'text-slate-400',
            }),
            h(
              'span',
              { className: 'font-semibold text-slate-700' },
              firebaseUrl
                ? 'Đã bật Cloud Relay (Firebase RTDB) cho đấu khác mạng Wi-Fi / 4G'
                : 'Kết nối khác mạng mặc định: PeerJS + TURN (port 443/80)'
            )
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => setShowCloudPanel((v) => !v),
              className: 'font-bold text-indigo-600 hover:text-indigo-700',
            },
            showCloudPanel ? 'Ẩn cấu hình Cloud' : 'Cấu hình Firebase Cloud'
          )
        ),
        showCloudPanel &&
          h(
            'form',
            {
              onSubmit: handleSaveFirebase,
              className: 'pt-2 border-t border-slate-100 space-y-2.5',
            },
            h(
              'p',
              { className: 'text-slate-500 leading-relaxed' },
              'Nếu mạng di động 4G/5G chặn kết nối P2P, hãy dán URL Firebase Realtime Database (chế độ test hoặc cho phép đọc/ghi `/vb_rooms`). Link mời & mã QR sẽ tự động đính kèm cấu hình này cho người chơi còn lại.'
            ),
            h(
              'div',
              { className: 'flex flex-col sm:flex-row gap-2' },
              h('input', {
                type: 'url',
                value: firebaseUrl,
                onChange: (e) => setFirebaseUrl(e.target.value),
                placeholder: 'https://ten-du-an-default-rtdb.firebaseio.com',
                className:
                  'flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none focus:border-sky-500',
              }),
              h(
                'button',
                {
                  type: 'submit',
                  className:
                    'px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shrink-0',
                },
                'Lưu URL'
              )
            ),
            cloudErr && h('p', { className: 'text-rose-600 font-semibold' }, cloudErr),
            cloudMsg && h('p', { className: 'text-emerald-700 font-semibold' }, cloudMsg)
          )
      )
    );
  };
})(window);
