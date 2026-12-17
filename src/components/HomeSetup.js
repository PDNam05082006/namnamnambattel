(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState } = React;
  const h = VB.h;

  VB.HomeSetup = function HomeSetup({
    initialRoomCode,
    onStartSolo,
    onCreateRoom,
    onJoinRoom,
    joiningState,
    joinError,
  }) {
    const savedPrefs = React.useMemo(
      () => (VB.loadSavedPrefs ? VB.loadSavedPrefs() : {}),
      []
    );

    const [activeTab, setActiveTab] = useState(initialRoomCode ? 'guest' : 'host');

    // Solo & Host shared setup states (initialized from localStorage)
    const [hostName, setHostName] = useState(savedPrefs.playerName || '');
    const [words, setWords] = useState([]);
    const [fileMeta, setFileMeta] = useState(null);
    const [mode, setMode] = useState(savedPrefs.mode || 'speed_typing');
    const [wordLimit, setWordLimit] = useState(
      savedPrefs.wordLimit !== undefined ? savedPrefs.wordLimit : 15
    );
    const [shuffle, setShuffle] = useState(
      savedPrefs.shuffle !== undefined ? Boolean(savedPrefs.shuffle) : true
    );
    const [autoAdvance, setAutoAdvance] = useState(
      savedPrefs.autoAdvance !== undefined ? Boolean(savedPrefs.autoAdvance) : true
    );
    const [strictVietnameseAccents, setStrictVietnameseAccents] = useState(
      savedPrefs.strictVietnameseAccents !== undefined
        ? Boolean(savedPrefs.strictVietnameseAccents)
        : true
    );
    const [timeLimitSec, setTimeLimitSec] = useState(
      savedPrefs.timeLimitSec !== undefined ? Number(savedPrefs.timeLimitSec) : 0
    );
    const [hostError, setHostError] = useState('');
    const [showRules, setShowRules] = useState(false);

    // Guest states
    const [guestName, setGuestName] = useState(savedPrefs.guestName || savedPrefs.playerName || '');
    const [roomCode, setRoomCode] = useState(initialRoomCode || '');
    const [localJoinErr, setLocalJoinErr] = useState('');

    // Optional Firebase RTDB cloud relay configuration
    const [showCloudPanel, setShowCloudPanel] = useState(false);
    const [firebaseUrl, setFirebaseUrl] = useState(() => VB.getSavedFirebaseUrl());
    const [cloudMsg, setCloudMsg] = useState('');
    const [cloudErr, setCloudErr] = useState('');

    function persistPrefs(patch) {
      if (VB.savePrefs) VB.savePrefs(patch);
    }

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
      const isSoloTab = activeTab === 'solo';
      const cleanName = hostName.trim();
      if (!isSoloTab && !cleanName) {
        setHostError('Vui lòng nhập tên hiển thị của bạn để tạo phòng.');
        return;
      }
      if (!words || words.length === 0) {
        setHostError(
          'Vui lòng tải file Excel/CSV từ vựng hoặc bấm "Dùng bộ từ mẫu (Sample Data)".'
        );
        return;
      }
      setHostError('');
      const currentSettings = {
        mode,
        wordLimit,
        shuffle,
        autoAdvance,
        strictVietnameseAccents,
        timeLimitSec,
      };
      persistPrefs({
        playerName: cleanName || hostName.trim(),
        ...currentSettings,
      });

      if (isSoloTab) {
        onStartSolo({
          playerName: cleanName || 'Bạn',
          sourceWords: words,
          fileMeta,
          settings: currentSettings,
        });
      } else {
        onCreateRoom({
          hostName: cleanName,
          sourceWords: words,
          settings: currentSettings,
        });
      }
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
      persistPrefs({ guestName: cleanName });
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

    const isSoloTab = activeTab === 'solo';
    const isHostOrSolo = activeTab === 'host' || activeTab === 'solo';
    const missingItems = [];
    if (!isSoloTab && !hostName.trim()) missingItems.push('nhập tên hiển thị');
    if (!words || words.length === 0) missingItems.push('chọn hoặc tải bộ từ vựng');
    const isReadyToStart = missingItems.length === 0;

    return h(
      'div',
      { className: 'max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 animate-pop-in' },
      // Hero Banner
      h(
        'div',
        {
          className:
            'rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-8 text-white shadow-xl shadow-indigo-950/15 border border-indigo-500/20 relative overflow-hidden',
        },
        h('div', {
          className:
            'pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl',
        }),
        h('div', {
          className:
            'pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl',
        }),
        h(
          'div',
          { className: 'relative z-10 max-w-2xl space-y-2.5' },
          h(
            'div',
            {
              className:
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-300 text-xs font-bold backdrop-blur-sm',
            },
            h(VB.Icon, { name: 'zap', size: 14 }),
            'Đấu trường từ vựng 1P & 2P • Máy tính & Điện thoại'
          ),
          h(
            'h1',
            { className: 'text-xl sm:text-3xl font-extrabold tracking-tight text-white' },
            'Luyện tập & thi đấu từ vựng Excel theo thời gian thực'
          ),
          h(
            'p',
            { className: 'text-slate-300 text-xs sm:text-sm leading-relaxed' },
            'Nạp file từ vựng (.xlsx, .xls, .csv) hoặc dùng bộ từ mẫu để tự luyện một mình ngay lập tức, hoặc tạo phòng quét QR đấu 2 người.'
          ),
          h(
            'div',
            { className: 'flex flex-wrap items-center gap-2 pt-1.5' },
            [
              { icon: 'zap', label: 'Đua Tốc Độ Gõ', color: 'text-indigo-200 bg-indigo-500/20 border-indigo-400/25' },
              { icon: 'brain', label: 'Trí Nhớ & Chính Tả', color: 'text-violet-200 bg-violet-500/20 border-violet-400/25' },
              { icon: 'languages', label: 'Dịch Nghĩa Anh–Việt', color: 'text-sky-200 bg-sky-500/20 border-sky-400/25' },
            ].map((pill) =>
              h(
                'span',
                {
                  key: pill.label,
                  className:
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ' +
                    pill.color,
                },
                h(VB.Icon, { name: pill.icon, size: 12 }),
                pill.label
              )
            )
          )
        )
      ),

      // Role Switch Tabs (Solo / Host / Guest)
      h(
        'div',
        {
          className:
            'bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-1.5 max-w-2xl mx-auto',
        },
        h(
          'button',
          {
            type: 'button',
            onClick: () => {
              setActiveTab('solo');
              setHostError('');
            },
            className:
              'cursor-pointer py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ' +
              (activeTab === 'solo'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'),
          },
          h(VB.Icon, { name: 'user', size: 16 }),
          'Tự luyện (1 người)'
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => {
              setActiveTab('host');
              setHostError('');
            },
            className:
              'cursor-pointer py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ' +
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
            onClick: () => {
              setActiveTab('guest');
              setHostError('');
            },
            className:
              'cursor-pointer py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ' +
              (activeTab === 'guest'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'),
          },
          h(VB.Icon, { name: 'users', size: 16 }),
          'Vào phòng (Guest)'
        )
      ),

      // Solo / Host Form
      isHostOrSolo &&
        h(
          'form',
          {
            onSubmit: submitHost,
            className:
              'bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-7 space-y-6',
          },
          isSoloTab &&
            h(
              'div',
              {
                className:
                  'flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-xs sm:text-sm',
              },
              h(VB.Icon, { name: 'user', size: 17, className: 'text-emerald-600 mt-0.5 shrink-0' }),
              h(
                'div',
                null,
                h('span', { className: 'font-bold' }, 'Chế độ Tự luyện (Solo): '),
                'Chạy trực tiếp trên trình duyệt, không cần tạo phòng hay kết nối mạng với người thứ 2, tự động lưu kỷ lục cá nhân theo bộ từ.'
              )
            ),
          h(
            'div',
            null,
            h(
              'label',
              {
                htmlFor: 'host-name-input',
                className: 'flex items-center gap-2 text-sm font-bold text-slate-800 mb-2',
              },
              h(
                'span',
                {
                  className:
                    'w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center shrink-0',
                },
                '1'
              ),
              isSoloTab
                ? 'Tên của bạn (tùy chọn)'
                : 'Tên hiển thị của bạn (Player 1)'
            ),
            h('input', {
              id: 'host-name-input',
              type: 'text',
              maxLength: 24,
              value: hostName,
              onChange: (e) => {
                setHostName(e.target.value);
                if (hostError) setHostError('');
              },
              placeholder: isSoloTab ? 'Ví dụ: Minh Anh (bỏ trống = Bạn)' : 'Ví dụ: Minh Anh',
              className:
                'w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none text-slate-900 font-medium transition-all',
            })
          ),

          h(
            'div',
            null,
            h(
              'label',
              { className: 'flex items-center gap-2 text-sm font-bold text-slate-800 mb-2' },
              h(
                'span',
                {
                  className:
                    'w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center shrink-0',
                },
                '2'
              ),
              'Bộ từ vựng thi đấu (Excel / CSV)'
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
              { className: 'flex items-center gap-2 text-sm font-bold text-slate-800' },
              h(
                'span',
                {
                  className:
                    'w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center shrink-0',
                },
                '3'
              ),
              'Chọn chế độ & cấu hình trận đấu'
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
                    'cursor-pointer text-left p-4 rounded-2xl border-2 transition-all duration-200 flex items-start gap-3 hover:-translate-y-0.5 hover:shadow-md ' +
                    (mode === 'speed_typing'
                      ? 'border-indigo-600 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-500/15'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 transition-colors ' +
                      (mode === 'speed_typing'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'zap', size: 19 })
                ),
                h(
                  'div',
                  { className: 'min-w-0 flex-1' },
                  h(
                    'div',
                    { className: 'flex items-center justify-between gap-1.5' },
                    h('p', { className: 'font-bold text-slate-900 text-sm' }, 'Đua Tốc Độ Gõ'),
                    h(
                      'span',
                      { className: 'px-1.5 py-0.5 rounded-md bg-indigo-100/80 text-indigo-700 text-[10px] font-bold shrink-0' },
                      '+10đ/từ'
                    )
                  ),
                  h(
                    'p',
                    { className: 'text-xs text-slate-500 mt-1 leading-relaxed' },
                    isSoloTab
                      ? 'Hiện sẵn từ & nghĩa. Gõ thật nhanh để luyện phản xạ (+10đ/từ).'
                      : 'Hiện sẵn từ & nghĩa. Gõ thật nhanh, +10đ/từ và +20đ về đích đầu tiên.'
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
                    'cursor-pointer text-left p-4 rounded-2xl border-2 transition-all duration-200 flex items-start gap-3 hover:-translate-y-0.5 hover:shadow-md ' +
                    (mode === 'memory_spelling'
                      ? 'border-violet-600 bg-violet-50/70 shadow-sm ring-2 ring-violet-500/15'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 transition-colors ' +
                      (mode === 'memory_spelling'
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'brain', size: 19 })
                ),
                h(
                  'div',
                  { className: 'min-w-0 flex-1' },
                  h(
                    'div',
                    { className: 'flex items-center justify-between gap-1.5' },
                    h('p', { className: 'font-bold text-slate-900 text-sm' }, 'Trí Nhớ & Chính Tả'),
                    h(
                      'span',
                      { className: 'px-1.5 py-0.5 rounded-md bg-violet-100/80 text-violet-700 text-[10px] font-bold shrink-0' },
                      '+20đ/từ'
                    )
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
                    'cursor-pointer text-left p-4 rounded-2xl border-2 transition-all duration-200 flex items-start gap-3 hover:-translate-y-0.5 hover:shadow-md ' +
                    (mode === 'en_to_vi_meaning'
                      ? 'border-sky-600 bg-sky-50/70 shadow-sm ring-2 ring-sky-500/15'
                      : 'border-slate-200 hover:border-slate-300 bg-white'),
                },
                h(
                  'div',
                  {
                    className:
                      'p-2.5 rounded-xl shrink-0 transition-colors ' +
                      (mode === 'en_to_vi_meaning'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-600'),
                  },
                  h(VB.Icon, { name: 'languages', size: 19 })
                ),
                h(
                  'div',
                  { className: 'min-w-0 flex-1' },
                  h(
                    'div',
                    { className: 'flex items-center justify-between gap-1.5' },
                    h('p', { className: 'font-bold text-slate-900 text-sm' }, 'Thử Thách Dịch Nghĩa'),
                    h(
                      'span',
                      { className: 'px-1.5 py-0.5 rounded-md bg-sky-100/80 text-sky-700 text-[10px] font-bold shrink-0' },
                      '+20đ/từ'
                    )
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
                          'cursor-pointer px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ' +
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
                          'cursor-pointer px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ' +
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
            ),

            // Collapsible Scoring & Rules Guide
            h(
              'div',
              { className: 'pt-1' },
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setShowRules((v) => !v),
                  className:
                    'cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors',
                },
                h(VB.Icon, { name: 'info', size: 14 }),
                showRules ? 'Ẩn luật chơi & cách tính điểm' : 'Xem luật chơi & cách tính điểm',
                h(VB.Icon, {
                  name: 'chevronDown',
                  size: 14,
                  className: 'transition-transform ' + (showRules ? 'rotate-180' : ''),
                })
              ),
              showRules &&
                h(
                  'div',
                  {
                    className:
                      'mt-2.5 p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-2 leading-relaxed',
                  },
                  h(
                    'p',
                    null,
                    h('strong', { className: 'text-slate-800' }, '• Đua Tốc Độ Gõ: '),
                    '+10đ mỗi từ hoàn thành. Khi đấu 2 người, ai xong trước nhận thêm +20đ thưởng về đích đầu tiên. Gõ sai ký tự sẽ rung nhẹ và tính vào số lỗi.'
                  ),
                  h(
                    'p',
                    null,
                    h('strong', { className: 'text-slate-800' }, '• Trí Nhớ & Dịch Nghĩa: '),
                    '+20đ/từ nếu đúng ngay. Dùng Gợi ý giảm điểm còn +10đ (1 lần), +5đ (2 lần), +2đ (≥3 lần). Bấm Bỏ qua không cộng điểm và lưu vào danh sách cần ôn tập.'
                  ),
                  h(
                    'p',
                    null,
                    h('strong', { className: 'text-slate-800' }, '• Thời gian & Phân định: '),
                    'Trộn ngẫu nhiên đổi thứ tự từ mỗi ván. Nếu hết giờ giới hạn, ván đấu tự kết thúc với điểm hiện tại. Đấu 2 người xếp hạng theo: Điểm cao hơn → Thời gian nhanh hơn → Độ chính xác cao hơn.'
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

          !isReadyToStart &&
            !hostError &&
            h(
              'p',
              { className: 'text-xs text-slate-500 flex items-center gap-1.5' },
              h(VB.Icon, { name: 'info', size: 14, className: 'text-amber-600 shrink-0' }),
              `Để bắt đầu, bạn cần: ${missingItems.join(' và ')}.`
            ),

          h(
            'button',
            {
              type: 'submit',
              className:
                'cursor-pointer w-full py-3.5 px-6 rounded-2xl font-bold text-base shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] ' +
                (!isReadyToStart
                  ? 'bg-slate-200 text-slate-600 hover:bg-slate-300 shadow-none'
                  : isSoloTab
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'),
            },
            h(VB.Icon, { name: 'play', size: 18 }),
            isSoloTab ? 'Bắt đầu tự luyện ngay' : 'Tạo phòng thi đấu'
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

      // Optional Advanced Connection Settings (only for 2P Host / Guest)
      !isSoloTab &&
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
                name: firebaseUrl ? 'cloud' : 'wifi',
                size: 16,
                className: firebaseUrl ? 'text-sky-600' : 'text-emerald-600',
              }),
              h(
                'span',
                { className: 'font-semibold text-slate-700' },
                firebaseUrl
                  ? 'Đang bật đồng bộ Cloud (Firebase) — ổn định khi đấu khác mạng Wi-Fi / 4G'
                  : 'Kết nối trực tiếp tự động (P2P) — hỗ trợ cả cùng mạng và khác mạng'
              )
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setShowCloudPanel((v) => !v),
                className:
                  'cursor-pointer inline-flex items-center gap-1.5 font-bold text-slate-600 hover:text-indigo-700 transition-colors',
              },
              h(VB.Icon, { name: 'settings', size: 14 }),
              showCloudPanel ? 'Ẩn cài đặt nâng cao' : 'Cài đặt kết nối nâng cao'
            )
          ),
          showCloudPanel &&
            h(
              'form',
              {
                onSubmit: handleSaveFirebase,
                className: 'pt-2.5 border-t border-slate-100 space-y-2.5',
              },
              h(
                'p',
                { className: 'text-slate-500 leading-relaxed' },
                'Mặc định ứng dụng dùng PeerJS + TURN (port 443/80). Nếu mạng 4G/5G chặn kết nối P2P, bạn có thể dán URL Firebase Realtime Database để đồng bộ qua Cloud; link mời & mã QR sẽ tự động đính kèm cho người chơi còn lại.'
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
                      'cursor-pointer px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shrink-0',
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
