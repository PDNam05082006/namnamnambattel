(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useEffect } = React;
  const h = VB.h;

  function PlayerStatCard({ player, roleKey, isWinner, isSelf, speedBonusWinner }) {
    const isHost = roleKey === 'host';
    const wpm = VB.calculateWPM(player.correctKeystrokes, player.elapsedMs);
    const acc = VB.calculateAccuracy(player.correctKeystrokes, player.mistakes);

    return h(
      'div',
      {
        className:
          'rounded-3xl bg-white p-5 sm:p-6 border-2 transition-all space-y-4 ' +
          (isWinner
            ? 'border-amber-400 shadow-lg shadow-amber-100/70 ring-4 ring-amber-50'
            : 'border-slate-200 shadow-sm'),
      },
      h(
        'div',
        { className: 'flex items-center justify-between gap-3' },
        h(
          'div',
          { className: 'flex items-center gap-3 min-w-0' },
          h(
            'div',
            {
              className:
                'w-12 h-12 rounded-2xl text-white flex items-center justify-center font-black text-lg shrink-0 ' +
                (isHost ? 'bg-indigo-600' : 'bg-emerald-600'),
            },
            (player.name || (isHost ? 'P1' : 'P2')).slice(0, 2).toUpperCase()
          ),
          h(
            'div',
            { className: 'min-w-0' },
            h(
              'div',
              { className: 'flex items-center gap-2' },
              h(
                'h3',
                { className: 'font-extrabold text-slate-900 text-base sm:text-lg truncate' },
                player.name || (isHost ? 'Player 1' : 'Player 2')
              ),
              isSelf &&
                h(
                  'span',
                  {
                    className:
                      'px-2 py-0.5 rounded-full text-[10px] font-bold ' +
                      (isHost
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-emerald-100 text-emerald-700'),
                  },
                  'Bạn'
                )
            ),
            h(
              'p',
              { className: 'text-xs text-slate-500' },
              isHost ? 'Player 1 (Host)' : 'Player 2 (Guest)'
            )
          )
        ),
        isWinner &&
          h(
            'span',
            {
              className:
                'inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold shrink-0',
            },
            h(VB.Icon, { name: 'crown', size: 14 }),
            'CHIẾN THẮNG'
          )
      ),

      // 4 Key Metrics
      h(
        'div',
        { className: 'grid grid-cols-2 gap-3' },
        h(
          'div',
          { className: 'p-3.5 rounded-2xl bg-slate-50 border border-slate-100' },
          h('p', { className: 'text-[11px] font-bold text-slate-400 uppercase' }, 'Tổng điểm'),
          h(
            'p',
            {
              className:
                'text-2xl font-black mt-0.5 ' +
                (isHost ? 'text-indigo-600' : 'text-emerald-600'),
            },
            `${player.score || 0}đ`
          )
        ),
        h(
          'div',
          { className: 'p-3.5 rounded-2xl bg-slate-50 border border-slate-100' },
          h('p', { className: 'text-[11px] font-bold text-slate-400 uppercase' }, 'Thời gian'),
          h(
            'p',
            { className: 'text-2xl font-black text-slate-900 mt-0.5 font-mono' },
            player.elapsedMs ? VB.formatDuration(player.elapsedMs) : '—'
          )
        ),
        h(
          'div',
          { className: 'p-3.5 rounded-2xl bg-slate-50 border border-slate-100' },
          h('p', { className: 'text-[11px] font-bold text-slate-400 uppercase' }, 'Tốc độ (WPM)'),
          h('p', { className: 'text-2xl font-black text-slate-900 mt-0.5' }, wpm)
        ),
        h(
          'div',
          { className: 'p-3.5 rounded-2xl bg-slate-50 border border-slate-100' },
          h('p', { className: 'text-[11px] font-bold text-slate-400 uppercase' }, 'Độ chính xác'),
          h('p', { className: 'text-2xl font-black text-emerald-600 mt-0.5' }, `${acc}%`)
        )
      ),

      // Secondary details
      h(
        'div',
        {
          className:
            'flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1 border-t border-slate-100',
        },
        h('span', null, `Số lỗi: ${player.mistakes || 0}`),
        h('span', null, `Gợi ý: ${player.hintsUsed || 0}`),
        h('span', null, `Bỏ qua: ${player.skippedCount || 0}`),
        speedBonusWinner === roleKey &&
          h(
            'span',
            { className: 'text-amber-700 font-bold' },
            '⚡ +20đ về đích trước'
          )
      )
    );
  }

  VB.ResultsScreen = function ResultsScreen({
    roomState,
    role,
    onRematch,
    onLeaveRoom,
  }) {
    const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'struggled'

    const { players, words, speedBonusWinner, isSolo, soloRecordInfo, fileMeta } = roomState;
    const host = players.host;
    const guest = players.guest;
    const localPlayer = role === 'guest' && guest ? guest : host;
    const opponent = isSolo ? null : role === 'host' ? guest : host;

    const outcome = isSolo ? { winner: 'solo', reason: 'solo' } : VB.determineWinner(host, guest);
    const winnerName =
      isSolo
        ? localPlayer.name
        : outcome.winner === 'host'
        ? host.name
        : outcome.winner === 'guest'
        ? guest.name
        : '';

    const didLocalWin = isSolo || outcome.winner === role;

    useEffect(() => {
      VB.fireConfetti();
    }, []);

    const struggledSet = new Set(localPlayer.struggledWordIds || []);
    const skippedSet = new Set(localPlayer.skippedWordIds || []);
    const hintedSet = new Set(localPlayer.hintedWordIds || []);

    const struggledCount = words.filter((w) => struggledSet.has(w.id)).length;
    const displayedWords =
      reviewFilter === 'struggled'
        ? words.filter((w) => struggledSet.has(w.id))
        : words;

    let headlineText = '';
    let sublineText = '';
    if (isSolo) {
      headlineText = 'Hoàn thành bài tự luyện!';
      const completedWords = Math.min(localPlayer.currentIndex || 0, words.length);
      const setLabel = (fileMeta && fileMeta.fileName) || 'Bộ từ vựng';
      sublineText = `${localPlayer.name || 'Bạn'} đã hoàn thành ${completedWords}/${words.length} từ (${setLabel}).`;
    } else if (outcome.winner === 'draw') {
      headlineText = 'Trận đấu Hòa đầy kịch tính!';
      sublineText = 'Cả hai người chơi đều đạt thành tích ngang tài ngang sức.';
    } else {
      headlineText = `${winnerName} giành chiến thắng!`;
      if (outcome.reason === 'time') {
        sublineText = didLocalWin
          ? 'Bằng điểm nhau nhưng bạn hoàn thành nhanh hơn!'
          : 'Bằng điểm nhau nhưng đối thủ về đích nhanh hơn một chút.';
      } else if (outcome.reason === 'accuracy') {
        sublineText = 'Phân định thắng thua nhờ độ chính xác cao hơn!';
      } else {
        sublineText = didLocalWin
          ? 'Chúc mừng bạn đã dẫn đầu bảng điểm trận này!'
          : 'Cố gắng luyện tập thêm và phục thù ở ván tiếp theo nhé!';
      }
    }

    return h(
      'div',
      { className: 'max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-pop-in' },

      // Winner Banner
      h(
        'div',
        {
          className:
            'rounded-3xl p-6 sm:p-8 text-center text-white shadow-lg relative overflow-hidden ' +
            (outcome.winner === 'draw'
              ? 'bg-gradient-to-br from-slate-700 to-slate-900'
              : didLocalWin
              ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 shadow-amber-200'
              : 'bg-gradient-to-br from-indigo-600 to-violet-700 shadow-indigo-200'),
        },
        h(
          'div',
          {
            className:
              'w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3',
          },
          h(VB.Icon, { name: 'trophy', size: 34 })
        ),
        h('h1', { className: 'text-2xl sm:text-4xl font-black tracking-tight' }, headlineText),
        h('p', { className: 'text-white/90 text-sm sm:text-base mt-2 max-w-xl mx-auto' }, sublineText),

        // New Solo Personal Best badge
        isSolo &&
          soloRecordInfo &&
          (soloRecordInfo.isNewRecord || soloRecordInfo.isFirstRecord) &&
          h(
            'div',
            {
              className:
                'mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-amber-700 font-extrabold text-xs sm:text-sm shadow',
            },
            h(VB.Icon, { name: 'award', size: 15 }),
            soloRecordInfo.isNewRecord ? 'Kỷ lục cá nhân mới!' : 'Đã lưu kỷ lục cá nhân đầu tiên!'
          ),

        // Opponent rematch notice
        !isSolo &&
          opponent &&
          opponent.rematchRequested &&
          h(
            'div',
            {
              className:
                'mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-indigo-700 font-bold text-xs sm:text-sm shadow',
            },
            h(VB.Icon, { name: 'sparkles', size: 15 }),
            `${opponent.name} muốn Chơi lại!`
          ),

        // Actions
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-center gap-3 mt-6' },
          h(
            'button',
            {
              type: 'button',
              onClick: onRematch,
              disabled: role === 'guest' && localPlayer.rematchRequested,
              className:
                'cursor-pointer inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-75 disabled:cursor-not-allowed font-extrabold text-sm sm:text-base shadow-md transition-all active:scale-[0.98]',
            },
            h(VB.Icon, { name: 'rotateCcw', size: 18 }),
            isSolo
              ? 'Luyện lại ngay'
              : role === 'host'
              ? 'Chơi lại (Rematch)'
              : localPlayer.rematchRequested
              ? 'Đã gửi yêu cầu Chơi lại...'
              : 'Chơi lại (Rematch)'
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: onLeaveRoom,
              className:
                'cursor-pointer inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition-colors',
            },
            h(VB.Icon, { name: 'logOut', size: 16 }),
            'Thoát về trang chủ'
          )
        )
      ),

      // Solo Summary Card OR Side-by-side 2P Player Comparison
      isSolo
        ? (() => {
            const wpm = VB.calculateWPM(localPlayer.correctKeystrokes, localPlayer.elapsedMs);
            const acc = VB.calculateAccuracy(localPlayer.correctKeystrokes, localPlayer.mistakes);
            const completedCount = Math.min(localPlayer.currentIndex || 0, words.length);
            const secPerWord = VB.calculateSecPerWord(localPlayer.elapsedMs, completedCount);
            const rec = soloRecordInfo && soloRecordInfo.record;

            return h(
              'div',
              {
                className:
                  'rounded-3xl bg-white p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5',
              },
              h(
                'div',
                { className: 'grid grid-cols-2 lg:grid-cols-4 gap-3' },
                h(
                  'div',
                  { className: 'p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100' },
                  h('p', { className: 'text-[11px] font-bold text-indigo-700 uppercase' }, 'Tổng điểm'),
                  h('p', { className: 'text-2xl sm:text-3xl font-black text-indigo-700 mt-1' }, `${localPlayer.score || 0}đ`)
                ),
                h(
                  'div',
                  { className: 'p-4 rounded-2xl bg-slate-50 border border-slate-200/70' },
                  h('p', { className: 'text-[11px] font-bold text-slate-500 uppercase' }, 'Tốc độ gõ'),
                  h('p', { className: 'text-2xl sm:text-3xl font-black text-slate-900 mt-1' }, `${wpm} WPM`),
                  h('p', { className: 'text-xs text-slate-500 mt-0.5 font-medium' }, `${secPerWord} giây / từ`)
                ),
                h(
                  'div',
                  { className: 'p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100' },
                  h('p', { className: 'text-[11px] font-bold text-emerald-700 uppercase' }, 'Độ chính xác'),
                  h('p', { className: 'text-2xl sm:text-3xl font-black text-emerald-700 mt-1' }, `${acc}%`),
                  h('p', { className: 'text-xs text-emerald-700/80 mt-0.5 font-medium' }, `Lỗi: ${localPlayer.mistakes || 0}`)
                ),
                h(
                  'div',
                  { className: 'p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80' },
                  h('p', { className: 'text-[11px] font-bold text-amber-800 uppercase flex items-center gap-1' },
                    h(VB.Icon, { name: 'award', size: 13 }),
                    'Kỷ lục cá nhân'
                  ),
                  h(
                    'p',
                    { className: 'text-2xl sm:text-3xl font-black text-amber-700 mt-1' },
                    rec ? `${rec.bestScore}đ` : `${localPlayer.score || 0}đ`
                  ),
                  h(
                    'p',
                    { className: 'text-xs text-amber-800/80 mt-0.5 font-medium' },
                    rec && rec.bestElapsedMs
                      ? `${VB.formatDuration(rec.bestElapsedMs)} • ${rec.bestWpm} WPM`
                      : 'Bộ từ hiện tại'
                  )
                )
              ),
              h(
                'div',
                {
                  className:
                    'flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-600',
                },
                h('span', null, `Thời gian: `, h('strong', { className: 'font-mono text-slate-900' }, localPlayer.elapsedMs ? VB.formatDuration(localPlayer.elapsedMs) : '—')),
                h('span', null, `Đã hoàn thành: `, h('strong', { className: 'text-slate-900' }, `${completedCount}/${words.length} từ`)),
                h('span', null, `Dùng gợi ý: `, h('strong', { className: 'text-slate-900' }, localPlayer.hintsUsed || 0)),
                h('span', null, `Bỏ qua: `, h('strong', { className: 'text-slate-900' }, localPlayer.skippedCount || 0))
              )
            );
          })()
        : h(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
            h(PlayerStatCard, {
              player: host,
              roleKey: 'host',
              isWinner: outcome.winner === 'host',
              isSelf: role === 'host',
              speedBonusWinner,
            }),
            h(PlayerStatCard, {
              player: guest,
              roleKey: 'guest',
              isWinner: outcome.winner === 'guest',
              isSelf: role === 'guest',
              speedBonusWinner,
            })
          ),

      // Word Review Table
      h(
        'div',
        {
          className:
            'bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden',
        },
        h(
          'div',
          {
            className:
              'px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3',
          },
          h(
            'div',
            { className: 'flex items-center gap-2' },
            h(VB.Icon, { name: 'bookOpen', size: 18, className: 'text-indigo-600' }),
            h('h2', { className: 'font-extrabold text-slate-900 text-base' }, 'Bảng tổng kết từ vựng')
          ),
          h(
            'div',
            { className: 'flex items-center gap-2' },
            h(
              'button',
              {
                type: 'button',
                onClick: () => setReviewFilter('all'),
                className:
                  'cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ' +
                  (reviewFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'),
              },
              `Tất cả (${words.length})`
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setReviewFilter('struggled'),
                className:
                  'cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ' +
                  (reviewFilter === 'struggled'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'),
              },
              `Cần ôn tập (${struggledCount})`
            )
          )
        ),

        displayedWords.length === 0
          ? h(
              'div',
              { className: 'p-8 text-center text-slate-600 text-sm flex flex-col items-center gap-2' },
              h(
                'div',
                {
                  className:
                    'w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center',
                },
                h(VB.Icon, { name: 'checkCircle', size: 20 })
              ),
              h('span', { className: 'font-semibold' }, 'Tuyệt vời! Bạn không mắc lỗi hay bỏ qua từ nào trong trận này.')
            )
          : h(
              'div',
              { className: 'divide-y divide-slate-100 max-h-96 overflow-y-auto custom-scrollbar' },
              displayedWords.map((word, idx) => {
                const wordIndexInMatch = words.findIndex((w) => w.id === word.id);
                const isUnattempted =
                  wordIndexInMatch >= 0 && wordIndexInMatch >= (localPlayer.currentIndex || 0);
                const isSkipped = skippedSet.has(word.id);
                const isHinted = hintedSet.has(word.id);
                const isStruggled = struggledSet.has(word.id);

                let rowBg = 'hover:bg-slate-50/80';
                let badge = h(
                  'span',
                  {
                    className:
                      'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold',
                  },
                  'Hoàn hảo'
                );

                if (isSkipped) {
                  rowBg = 'bg-rose-50/50 hover:bg-rose-50/80';
                  badge = h(
                    'span',
                    {
                      className:
                        'px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold',
                    },
                    'Đã bỏ qua'
                  );
                } else if (isUnattempted) {
                  rowBg = 'bg-slate-50/60 hover:bg-slate-50';
                  badge = h(
                    'span',
                    {
                      className:
                        'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold',
                    },
                    'Chưa làm'
                  );
                } else if (isStruggled && isHinted) {
                  rowBg = 'bg-amber-50/50 hover:bg-amber-50/80';
                  badge = h(
                    'span',
                    {
                      className:
                        'px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold',
                    },
                    'Dùng gợi ý'
                  );
                } else if (isStruggled) {
                  rowBg = 'bg-amber-50/40 hover:bg-amber-50/70';
                  badge = h(
                    'span',
                    {
                      className:
                        'px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold',
                    },
                    'Có lỗi sai'
                  );
                }

                return h(
                  'div',
                  {
                    key: word.id,
                    className:
                      'px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ' +
                      rowBg,
                  },
                  h(
                    'div',
                    { className: 'flex items-center gap-3 min-w-0 flex-1' },
                    h(
                      'span',
                      { className: 'text-xs font-mono text-slate-400 w-6 shrink-0' },
                      `${idx + 1}.`
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        onClick: () => VB.speakEnglish(word.en),
                        className:
                          'p-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-600 hover:text-indigo-600 shrink-0 transition-colors',
                        title: 'Nghe phát âm',
                      },
                      h(VB.Icon, { name: 'volume2', size: 15 })
                    ),
                    h(
                      'div',
                      { className: 'min-w-0' },
                      h(
                        'div',
                        { className: 'flex flex-wrap items-baseline gap-2' },
                        h(
                          'span',
                          { className: 'font-mono-code font-bold text-slate-900 text-base' },
                          word.en
                        ),
                        word.note &&
                          h(
                            'span',
                            { className: 'text-xs text-slate-400 font-mono' },
                            word.note
                          )
                      ),
                      h('p', { className: 'text-sm text-slate-600' }, word.vi)
                    )
                  ),
                  h('div', { className: 'shrink-0' }, badge)
                );
              })
            )
      )
    );
  };
})(window);
