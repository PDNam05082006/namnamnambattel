(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useRef, useMemo } = React;
  const h = VB.h;

  VB.ExcelUploader = function ExcelUploader({
    words,
    fileMeta,
    onWordsLoaded,
    onRemoveWord,
  }) {
    const [dragging, setDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [workbookData, setWorkbookData] = useState(null); // { fileName, sheets, selectedSheet, layout }
    const [showColMapper, setShowColMapper] = useState(false);
    const fileInputRef = useRef(null);

    async function handleFile(file) {
      if (!file) return;
      setError('');
      setLoading(true);
      try {
        const result = await VB.parseVocabularyFile(file);
        setWorkbookData({
          fileName: result.fileName,
          sheets: result.sheets || [],
          selectedSheet: result.sheetName,
          layout: result.layout,
        });
        setShowColMapper(false);
        onWordsLoaded(result.words, {
          fileName: result.fileName,
          sheetName: result.sheetName,
          headerSkipped: result.headerSkipped,
          skippedEmpty: result.skippedEmpty,
          layout: result.layout,
          isSample: false,
        });
      } catch (err) {
        setError(err && err.message ? err.message : 'Không thể đọc tệp Excel.');
      } finally {
        setLoading(false);
      }
    }

    function handleSheetSelect(sheetKey) {
      if (!workbookData) return;
      setError('');
      if (sheetKey === '__ALL_VOCAB__') {
        const merged = VB.mergeAllVocabSheets(workbookData.sheets);
        if (!merged.words.length) {
          setError('Không có từ vựng nào để gộp.');
          return;
        }
        setWorkbookData((prev) => ({ ...prev, selectedSheet: sheetKey }));
        onWordsLoaded(merged.words, {
          fileName: workbookData.fileName,
          sheetName: merged.sheetName,
          headerSkipped: true,
          skippedEmpty: merged.skippedEmpty,
          isSample: false,
        });
        return;
      }

      const entry = workbookData.sheets.find((s) => s.name === sheetKey);
      if (!entry) return;
      const extracted = VB.extractFromSheetEntry(entry);
      if (extracted.words.length === 0) {
        setError(`Sheet "${entry.name}" chưa trích được cặp từ Anh–Việt hợp lệ. Bạn có thể bấm "Đổi cột" để chọn đúng cột.`);
      }
      setWorkbookData((prev) => ({
        ...prev,
        selectedSheet: entry.name,
        layout: extracted.layout,
      }));
      onWordsLoaded(extracted.words, {
        fileName: workbookData.fileName,
        sheetName: entry.name,
        headerSkipped: extracted.headerSkipped,
        skippedEmpty: extracted.skippedEmpty,
        layout: extracted.layout,
        isSample: false,
      });
    }

    function handleColumnOverride(field, colIdx) {
      if (!workbookData || workbookData.selectedSheet === '__ALL_VOCAB__') return;
      const entry = workbookData.sheets.find((s) => s.name === workbookData.selectedSheet);
      if (!entry) return;

      const nextLayout = {
        ...(workbookData.layout || entry.layout),
        [field]: colIdx,
      };
      const extracted = VB.extractFromSheetEntry(entry, nextLayout);
      setError(
        extracted.words.length === 0
          ? 'Không tìm thấy dòng hợp lệ với cấu hình cột này.'
          : ''
      );
      setWorkbookData((prev) => ({ ...prev, layout: nextLayout }));
      onWordsLoaded(extracted.words, {
        fileName: workbookData.fileName,
        sheetName: entry.name,
        headerSkipped: extracted.headerSkipped,
        skippedEmpty: extracted.skippedEmpty,
        layout: nextLayout,
        isSample: false,
      });
    }

    function handleUseSample() {
      setError('');
      setWorkbookData(null);
      setShowColMapper(false);
      const sample = (VB.SAMPLE_WORDS || []).map((item, idx) => ({
        ...item,
        id: idx + 1,
      }));
      onWordsLoaded(sample, {
        fileName: 'Bộ từ mẫu có sẵn (15 từ)',
        headerSkipped: false,
        skippedEmpty: 0,
        isSample: true,
      });
    }

    function onDrop(e) {
      e.preventDefault();
      e.stopPropagation();
      setDragging(false);
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFile(file);
    }

    const sheets = (workbookData && workbookData.sheets) || [];
    const hasMultipleSheets = sheets.length > 1;
    const vocabSheetsCount = sheets.filter((s) => s.wordCount > 0).length;
    const activeLayout = workbookData && workbookData.layout;
    const colOptions = (activeLayout && activeLayout.colLabels) || [];

    const duplicateInfo = useMemo(() => {
      if (!words || words.length === 0) return { count: 0, examples: [] };
      const seen = new Map();
      const dups = [];
      words.forEach((w) => {
        const key = (w.en || '').trim().toLowerCase();
        if (!key) return;
        const prev = seen.get(key) || 0;
        seen.set(key, prev + 1);
        if (prev === 1) dups.push(w.en);
      });
      return {
        count: words.length - seen.size,
        examples: dups.slice(0, 3),
      };
    }, [words]);

    return h(
      'div',
      { className: 'space-y-4' },
      // Drop zone
      h(
        'div',
        {
          onDragOver: (e) => {
            e.preventDefault();
            setDragging(true);
          },
          onDragLeave: (e) => {
            e.preventDefault();
            setDragging(false);
          },
          onDrop,
          onClick: () => fileInputRef.current && fileInputRef.current.click(),
          className:
            'relative rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ' +
            (dragging
              ? 'border-indigo-500 bg-indigo-50/80 scale-[1.01]'
              : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30'),
        },
        h('input', {
          ref: fileInputRef,
          type: 'file',
          accept: '.xlsx,.xls,.csv',
          className: 'hidden',
          onChange: (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) handleFile(file);
            e.target.value = '';
          },
        }),
        h(
          'div',
          { className: 'flex flex-col items-center gap-2' },
          h(
            'div',
            {
              className:
                'w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center',
            },
            h(VB.Icon, { name: loading ? 'sparkles' : 'upload', size: 22 })
          ),
          h(
            'div',
            null,
            h(
              'p',
              { className: 'font-bold text-slate-800 text-sm sm:text-base' },
              loading
                ? 'Đang phân tích file từ vựng...'
                : 'Kéo thả hoặc chọn file Excel (.xlsx, .xls, .csv)'
            ),
            h(
              'p',
              { className: 'text-xs text-slate-500 mt-1' },
              'Hỗ trợ file chuẩn (A: Anh, B: Việt, C: Phiên âm) và tự nhận diện file nhiều sheet / nhiều cột'
            )
          ),
          h(
            'div',
            {
              className: 'flex flex-wrap items-center justify-center gap-2 mt-2',
              onClick: (e) => e.stopPropagation(),
            },
            h(
              'button',
              {
                type: 'button',
                onClick: () => fileInputRef.current && fileInputRef.current.click(),
                className:
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors',
              },
              h(VB.Icon, { name: 'spreadsheet', size: 15 }),
              'Chọn file từ máy'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: handleUseSample,
                className:
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors',
              },
              h(VB.Icon, { name: 'sparkles', size: 15 }),
              'Dùng bộ từ mẫu (Sample Data)'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: VB.downloadSampleExcel,
                className:
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors',
                title: 'Tải về file Excel mẫu để chỉnh sửa',
              },
              h(VB.Icon, { name: 'download', size: 14 }),
              'Tải file mẫu'
            )
          )
        )
      ),

      // Multi-sheet & Column Mapper bar when inspecting an uploaded workbook
      workbookData &&
        h(
          'div',
          {
            className:
              'rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-3.5 space-y-3',
          },
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2' },
            hasMultipleSheets
              ? h(
                  'div',
                  { className: 'flex flex-wrap items-center gap-2 flex-1 min-w-[200px]' },
                  h(
                    'label',
                    { className: 'text-xs font-bold text-indigo-900 whitespace-nowrap' },
                    `Chọn Sheet (${sheets.length} trang):`
                  ),
                  h(
                    'select',
                    {
                      value: workbookData.selectedSheet,
                      onChange: (e) => handleSheetSelect(e.target.value),
                      className:
                        'flex-1 min-w-[180px] max-w-xs px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500',
                    },
                    sheets.map((s) =>
                      h(
                        'option',
                        { key: s.name, value: s.name },
                        `${s.name} (${s.wordCount} từ${s.hidden ? ' • sheet ẩn' : ''})`
                      )
                    ),
                    vocabSheetsCount > 1 &&
                      h(
                        'option',
                        { value: '__ALL_VOCAB__' },
                        '★ Gộp tất cả sheet từ vựng'
                      )
                  )
                )
              : h(
                  'span',
                  { className: 'text-xs font-bold text-indigo-900' },
                  `Trang tính: ${workbookData.selectedSheet}`
                ),

            workbookData.selectedSheet !== '__ALL_VOCAB__' &&
              activeLayout &&
              h(
                'div',
                { className: 'flex items-center gap-2' },
                h(
                  'span',
                  { className: 'text-[11px] text-indigo-700 font-medium hidden sm:inline' },
                  `Cột: Anh=${VB.colIndexToLetter(activeLayout.enCol)} • Việt=${VB.colIndexToLetter(activeLayout.viCol)}` +
                    (activeLayout.noteCol >= 0
                      ? ` • Phiên âm=${VB.colIndexToLetter(activeLayout.noteCol)}`
                      : '')
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => setShowColMapper((v) => !v),
                    className:
                      'px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition-colors',
                  },
                  showColMapper ? 'Đóng đổi cột' : 'Đổi cột'
                )
              )
          ),

          showColMapper &&
            activeLayout &&
            workbookData.selectedSheet !== '__ALL_VOCAB__' &&
            h(
              'div',
              {
                className:
                  'grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-indigo-200/70',
              },
              [
                { key: 'enCol', label: 'Cột Từ tiếng Anh', allowNone: false },
                { key: 'viCol', label: 'Cột Nghĩa tiếng Việt', allowNone: false },
                { key: 'noteCol', label: 'Cột Phiên âm / Ghi chú', allowNone: true },
              ].map((cfg) =>
                h(
                  'div',
                  { key: cfg.key },
                  h(
                    'label',
                    { className: 'block text-[11px] font-bold text-indigo-900 mb-1' },
                    cfg.label
                  ),
                  h(
                    'select',
                    {
                      value: String(activeLayout[cfg.key]),
                      onChange: (e) => handleColumnOverride(cfg.key, Number(e.target.value)),
                      className:
                        'w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-semibold text-slate-800',
                    },
                    cfg.allowNone && h('option', { value: '-1' }, 'Không dùng'),
                    colOptions.map((col) =>
                      h(
                        'option',
                        { key: col.index, value: String(col.index) },
                        `Cột ${col.letter}${col.label ? ' — ' + col.label : ''}`
                      )
                    )
                  )
                )
              )
            )
        ),

      // Error message
      error &&
        h(
          'div',
          {
            className:
              'flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm',
          },
          h(VB.Icon, { name: 'alertCircle', size: 18, className: 'mt-0.5 text-rose-600' }),
          h('span', null, error)
        ),

      // Parsed preview
      words.length > 0 &&
        h(
          'div',
          {
            className:
              'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm',
          },
          h(
            'div',
            {
              className:
                'px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2',
            },
            h(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              h(VB.Icon, { name: 'checkCircle', size: 16, className: 'text-emerald-600' }),
              h(
                'span',
                { className: 'text-xs sm:text-sm font-bold text-slate-800' },
                (fileMeta && fileMeta.fileName) || 'Danh sách từ vựng'
              ),
              fileMeta &&
                fileMeta.sheetName &&
                !fileMeta.isSample &&
                h(
                  'span',
                  {
                    className:
                      'px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[11px] font-semibold',
                  },
                  fileMeta.sheetName
                ),
              h(
                'span',
                {
                  className:
                    'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold',
                },
                `${words.length} từ`
              )
            ),
            fileMeta &&
              (fileMeta.headerSkipped || fileMeta.skippedEmpty > 0 || duplicateInfo.count > 0) &&
              h(
                'div',
                { className: 'flex flex-wrap items-center gap-1.5 text-[11px]' },
                fileMeta.headerSkipped &&
                  h(
                    'span',
                    { className: 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium' },
                    'Đã bỏ qua tiêu đề'
                  ),
                fileMeta.skippedEmpty > 0 &&
                  h(
                    'span',
                    { className: 'px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold' },
                    `Bỏ qua ${fileMeta.skippedEmpty} dòng trống/thiếu cột`
                  ),
                duplicateInfo.count > 0 &&
                  h(
                    'span',
                    {
                      className:
                        'px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold',
                      title: 'Ví dụ: ' + duplicateInfo.examples.join(', '),
                    },
                    `Phát hiện ${duplicateInfo.count} từ trùng lặp`
                  )
              )
          ),
          duplicateInfo.count > 0 &&
            h(
              'div',
              {
                className:
                  'px-4 py-2 bg-amber-50/70 border-b border-amber-100 text-xs text-amber-800 flex items-center gap-2',
              },
              h(VB.Icon, { name: 'alertCircle', size: 14, className: 'text-amber-600 shrink-0' }),
              h(
                'span',
                null,
                `Lưu ý: Danh sách có ${duplicateInfo.count} từ tiếng Anh trùng lặp` +
                  (duplicateInfo.examples.length
                    ? ` (${duplicateInfo.examples.join(', ')}${duplicateInfo.count > 3 ? ', ...' : ''})`
                    : '') +
                  '. Bạn có thể giữ lại hoặc bấm biểu tượng thùng rác để xóa bớt.'
              )
            ),
          h(
            'div',
            { className: 'max-h-56 overflow-y-auto custom-scrollbar' },
            h(
              'table',
              { className: 'w-full text-left text-xs sm:text-sm' },
              h(
                'thead',
                {
                  className:
                    'sticky top-0 bg-white border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400',
                },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2 px-3 w-10' }, '#'),
                  h('th', { className: 'py-2 px-3' }, 'Từ tiếng Anh'),
                  h('th', { className: 'py-2 px-3' }, 'Nghĩa tiếng Việt'),
                  h('th', { className: 'py-2 px-3 hidden sm:table-cell' }, 'Ghi chú'),
                  h('th', { className: 'py-2 px-3 w-16 text-right' }, '')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                words.map((item, idx) =>
                  h(
                    'tr',
                    { key: item.id + '-' + idx, className: 'hover:bg-slate-50/80' },
                    h('td', { className: 'py-2 px-3 text-slate-400 font-mono text-xs' }, idx + 1),
                    h(
                      'td',
                      { className: 'py-2 px-3 font-semibold text-slate-900 font-mono-code' },
                      item.en
                    ),
                    h('td', { className: 'py-2 px-3 text-slate-700' }, item.vi),
                    h(
                      'td',
                      { className: 'py-2 px-3 text-slate-400 text-xs hidden sm:table-cell' },
                      item.note || '—'
                    ),
                    h(
                      'td',
                      { className: 'py-2 px-3 text-right' },
                      h(
                        'div',
                        { className: 'inline-flex items-center gap-1' },
                        h(
                          'button',
                          {
                            type: 'button',
                            onClick: () => VB.speakEnglish(item.en),
                            className:
                              'p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600',
                            title: 'Nghe phát âm',
                          },
                          h(VB.Icon, { name: 'volume2', size: 14 })
                        ),
                        words.length > 1 &&
                          onRemoveWord &&
                          h(
                            'button',
                            {
                              type: 'button',
                              onClick: () => onRemoveWord(idx),
                              className:
                                'p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600',
                              title: 'Xóa từ này',
                            },
                            h(VB.Icon, { name: 'trash', size: 14 })
                          )
                      )
                    )
                  )
                )
              )
            )
          )
        )
    );
  };
})(window);
