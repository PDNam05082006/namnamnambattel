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
        const message = err?.message || '';
        setError(/^(Không tìm thấy|Thư viện|Định dạng)/.test(message)
          ? message : 'Không đọc được tệp. Kiểm tra hai cột Anh–Việt rồi lưu lại dạng .xlsx hoặc .csv.');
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
        setError(`Trang tính "${entry.name}" chưa trích được cặp từ Anh–Việt hợp lệ. Bạn có thể bấm "Đổi cột" để chọn đúng cột.`);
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
        fileName: 'Bộ từ mẫu',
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

    function removeDeck() {
      setWorkbookData(null);
      setShowColMapper(false);
      setError('');
      onWordsLoaded([], null);
    }

    function action(icon, label, onClick) {
      return h('button', { type: 'button', onClick, title: label, 'aria-label': label },
        h(VB.Icon, { name: icon }));
    }

    if (!fileMeta) return h('div', { className: 'vb-upload' },
      h('input', {
        ref: fileInputRef, hidden: true, type: 'file', accept: '.xlsx,.xls,.csv',
        onChange: e => { handleFile(e.target.files[0]); e.target.value = ''; },
      }),
      h('button', {
        type: 'button', className: 'vb-drop', disabled: loading, 'data-dragging': dragging,
        onClick: () => fileInputRef.current.click(),
        onDragOver: e => { e.preventDefault(); setDragging(true); },
        onDragLeave: () => setDragging(false), onDrop,
      }, h(VB.Icon, { name: 'upload', size: 24 }),
        loading ? 'Đang đọc tệp…' : 'Kéo thả hoặc chọn tệp',
        h('span', null, '.xlsx, .xls, .csv')),
      h('div', { className: 'vb-file-actions' },
        h('button', { type: 'button', className: 'vb-btn-secondary', disabled: loading,
          onClick: handleUseSample }, 'Dùng bộ từ mẫu'),
        h('button', { type: 'button', onClick: VB.downloadSampleExcel },
          h(VB.Icon, { name: 'download', size: 16 }), 'Tải tệp mẫu')
      ),
      error && h('p', { role: 'alert' }, error)
    );

    return h('div', { className: 'vb-loaded' },
      h('div', { className: 'vb-filename' },
        h(VB.Icon, { name: words.length ? 'checkCircle' : 'alertCircle', size: 22 }),
        h('strong', { role: 'status' }, fileMeta.fileName + ' · ' + words.length + ' từ'),
        action('trash', 'Xóa bộ từ', removeDeck)
      ),
      workbookData && h('div', null,
        hasMultipleSheets
          ? h('label', null, 'Trang tính',
              h('select', { className: 'vb-input', value: workbookData.selectedSheet,
                onChange: e => handleSheetSelect(e.target.value) },
                sheets.map(sheet => h('option', { key: sheet.name, value: sheet.name },
                  sheet.name + ' (' + sheet.wordCount + ' từ' + (sheet.hidden ? ', ẩn' : '') + ')')),
                vocabSheetsCount > 1 && h('option', { value: '__ALL_VOCAB__' }, 'Gộp các trang có từ vựng')))
          : h('p', null, 'Trang tính ' + workbookData.selectedSheet),
        workbookData.selectedSheet !== '__ALL_VOCAB__' && activeLayout && h('div', null,
          h('button', { type: 'button', 'aria-expanded': showColMapper,
            onClick: () => setShowColMapper(v => !v) },
            showColMapper ? 'Ẩn tùy chọn cột' : 'Đổi cột', h(VB.Icon, { name: 'chevronDown' })),
          showColMapper && [['enCol','Tiếng Anh'], ['viCol','Tiếng Việt'], ['noteCol','Phiên âm']].map(([key,label]) =>
            h('label', { key }, label,
              h('select', { className: 'vb-input', value: activeLayout[key],
                onChange: e => handleColumnOverride(key, Number(e.target.value)) },
                key === 'noteCol' && h('option', { value: -1 }, 'Không dùng'),
                colOptions.map(col => h('option', { key: col.index, value: col.index },
                  'Cột ' + col.letter + (col.label ? ' — ' + col.label : ''))))))
        )
      ),
      error && h('p', { role: 'alert' }, error),
      fileMeta.headerSkipped && h('p', null, 'Đã bỏ qua dòng tiêu đề.'),
      fileMeta.skippedEmpty > 0 && h('p', null, 'Đã bỏ qua ' + fileMeta.skippedEmpty + ' dòng trống hoặc thiếu cột.'),
      duplicateInfo.count > 0 && h('p', null, duplicateInfo.count + ' từ trùng lặp (' + duplicateInfo.examples.join(', ') + '). Bạn có thể xóa trong danh sách.'),
      words.length > 0 && h('details', null,
        h('summary', null, 'Xem danh sách từ', h(VB.Icon, { name: 'chevronDown' })),
        h('ol', { className: 'custom-scrollbar' }, words.map((item, idx) =>
          h('li', { key: item.id + '-' + idx },
            h('div', null, h('strong', null, item.en), item.note && ' · ' + item.note, h('p', null, item.vi)),
            action('volume2', 'Nghe ' + item.en, () => VB.speakEnglish(item.en)),
            words.length > 1 && onRemoveWord && action('trash', 'Xóa ' + item.en, () => onRemoveWord(idx))
          )))
      )
    );
  };
})(window);
