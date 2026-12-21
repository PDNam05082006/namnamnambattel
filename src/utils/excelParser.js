(function (global) {
  const VB = (global.VB = global.VB || {});

  const LEGACY_HEADER_KEYWORDS = [
    'word',
    'english',
    'từ vựng',
    'tu vung',
    'nghĩa',
    'nghia',
    'meaning',
    'vocab',
    'vocabulary',
    'tiếng anh',
    'tieng anh',
    'tiếng việt',
    'tieng viet',
    'term',
    'definition',
    'phonetic',
    'phiên âm',
  ];

  function cleanCell(val, joinLinesWith) {
    const sep = joinLinesWith || ' ';
    return String(val === undefined || val === null ? '' : val)
      .normalize('NFC')
      .replace(/\r?\n+/g, sep)
      .trim()
      .replace(/\s+/g, ' ');
  }

  function colIndexToLetter(idx) {
    if (idx < 0) return '—';
    let s = '';
    let n = idx;
    while (n >= 0) {
      s = String.fromCharCode((n % 26) + 65) + s;
      n = Math.floor(n / 26) - 1;
    }
    return s;
  }

  VB.colIndexToLetter = colIndexToLetter;

  /**
   * Split only on semicolons. Commas can be part of one explanation.
   * Also cleans optional part-of-speech prefixes like "(v) trải qua" -> "trải qua".
   */
  VB.buildViAccepted = function buildViAccepted(viText) {
    const raw = cleanCell(viText, '; ');
    if (!raw) return [];

    const parts = raw
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);

    const out = [];
    const seen = new Set();
    function pushUnique(v) {
      const clean = v.normalize('NFC').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    }

    parts.forEach((p) => {
      pushUnique(p);
      // Strip optional POS prefixes like "(v)", "(n):", "(adj)", "v -", etc.
      const stripped = p
        .replace(/^\([a-zA-Z.,/\s]+\)\s*:?\s*/g, '')
        .replace(/^(n|v|adj|adv|prep|conj)\s*:\s*/i, '')
        .trim();
      if (stripped && stripped !== p) {
        pushUnique(stripped);
      }
    });

    if (out.length === 0) pushUnique(raw);
    return out;
  };

  function classifyHeaderCell(text) {
    const t = cleanCell(text).toLowerCase();
    if (!t) return null;

    // Exclude columns whose names share Vietnamese substrings ("từ đồng nghĩa", "loại từ")
    if (t.includes('đồng nghĩa') || t.includes('dong nghia') || t.includes('synonym')) {
      return null;
    }
    if (t === 'loại từ' || t === 'loai tu' || t === 'stt' || t === 'no' || t === 'no.') {
      return null;
    }

    if (
      t === 'english' ||
      t === 'english word' ||
      t === 'word' ||
      t === 'vocab' ||
      t === 'vocabulary' ||
      t === 'term' ||
      t.includes('từ vựng') ||
      t.includes('tu vung') ||
      t.includes('tiếng anh') ||
      t.includes('tieng anh')
    ) {
      return 'en';
    }

    if (
      t === 'nghĩa' ||
      t === 'nghia' ||
      t === 'meaning' ||
      t === 'definition' ||
      t === 'vietnamese' ||
      t === 'vietnamese meaning' ||
      t.includes('nghĩa tiếng việt') ||
      t.includes('nghia tieng viet') ||
      t.includes('tiếng việt') ||
      t.includes('tieng viet')
    ) {
      return 'vi';
    }

    if (
      t.includes('phiên âm') ||
      t.includes('phien am') ||
      t.includes('phonetic') ||
      t === 'ipa' ||
      t === 'note' ||
      t === 'ghi chú' ||
      t === 'ghi chu' ||
      t.includes('phonetic / note')
    ) {
      return 'note';
    }

    return null;
  }

  function isSimpleHeaderRow(row) {
    if (!Array.isArray(row) || row.length === 0) return false;
    const cellsToCheck = row.slice(0, 3).map((c) => cleanCell(c).toLowerCase());
    return cellsToCheck.some((cell) =>
      LEGACY_HEADER_KEYWORDS.some((kw) => cell === kw || cell.includes(kw))
    );
  }

  function detectSheetLayout(rows) {
    const scanLimit = Math.min(15, rows.length);
    for (let r = 0; r < scanLimit; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;

      let enCol = -1;
      let viCol = -1;
      let noteCol = -1, acceptedCol = -1, exampleCol = -1, posCol = -1;

      for (let c = 0; c < row.length; c++) {
        const title=cleanCell(row[c]).toLowerCase();
        if(title==='accepted meanings'){acceptedCol=c;continue;}
        if(['example','ví dụ','example sentence'].includes(title)){exampleCol=c;continue;}
        if(['part of speech','loại từ','pos'].includes(title)){posCol=c;continue;}
        const kind = classifyHeaderCell(row[c]);
        if (kind === 'en' && enCol === -1) enCol = c;
        else if (kind === 'vi' && viCol === -1) viCol = c;
        else if (kind === 'note' && noteCol === -1) noteCol = c;
      }

      if (enCol !== -1 && viCol !== -1 && enCol !== viCol) {
        return {
          enCol,
          viCol,
          noteCol, acceptedCol, exampleCol, posCol,
          startRow: r + 1,
          headerRowIndex: r,
          headerSkipped: true,
          hasVocabHeader: true,
          colLabels: row.map((cell, idx) => ({
            index: idx,
            letter: colIndexToLetter(idx),
            label: cleanCell(cell),
          })),
        };
      }
    }

    const firstRowHeader = rows.length > 0 && isSimpleHeaderRow(rows[0]);
    const maxCols = rows
      .slice(0, 10)
      .reduce((mx, r) => Math.max(mx, Array.isArray(r) ? r.length : 0), 3);
    const headerSrc = firstRowHeader ? rows[0] : [];
    const colLabels = [];
    for (let c = 0; c < maxCols; c++) {
      colLabels.push({
        index: c,
        letter: colIndexToLetter(c),
        label: cleanCell(headerSrc[c]),
      });
    }

    return {
      enCol: 0,
      viCol: 1,
      noteCol: maxCols > 2 && cleanCell(headerSrc[2]).toLowerCase()!=='accepted meanings' ? 2 : -1,
      acceptedCol: headerSrc.findIndex(cell=>cleanCell(cell).toLowerCase()==='accepted meanings'),
      startRow: firstRowHeader ? 1 : 0,
      headerRowIndex: firstRowHeader ? 0 : -1,
      headerSkipped: firstRowHeader,
      hasVocabHeader: false,
      colLabels,
    };
  }

  function extractWordsFromRows(rows, layout) {
    const words = [];
    let skippedEmpty = 0;
    const start = Math.max(0, layout.startRow || 0);
    const enCol = layout.enCol >= 0 ? layout.enCol : 0;
    const viCol = layout.viCol >= 0 ? layout.viCol : 1;
    const noteCol = typeof layout.noteCol === 'number' ? layout.noteCol : -1;

    for (let i = start; i < rows.length; i++) {
      const row = rows[i];
      if (!Array.isArray(row)) {
        skippedEmpty++;
        continue;
      }

      const en = cleanCell(row[enCol], ' ');
      const vi = cleanCell(row[viCol], '; ');
      const note = noteCol >= 0 ? cleanCell(row[noteCol], ' ') : '';

      if (!en && !vi && !note) {
        skippedEmpty++;
        continue;
      }
      if (!en || !vi) {
        skippedEmpty++;
        continue;
      }

      words.push({
        id: words.length + 1,
        en,
        vi,
        acceptedMeanings: VB.meanings(cleanCell(row[layout.acceptedCol],'; ')),
        viAccepted: VB.meanings(VB.buildViAccepted(vi),cleanCell(row[layout.acceptedCol],'; ')),
        example: cleanCell(row[layout.exampleCol]), partOfSpeech: cleanCell(row[layout.posCol]),
        note,
      });
    }

    return { words, skippedEmpty };
  }

  function parseCsvFallback(text) {
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let inQuotes = false;
    const input = text.replace(/^\uFEFF/, '');

    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      const next = input[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentField += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentField += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          currentRow.push(currentField);
          currentField = '';
        } else if (ch === '\r' && next === '\n') {
          currentRow.push(currentField);
          rows.push(currentRow);
          currentRow = [];
          currentField = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          currentRow.push(currentField);
          rows.push(currentRow);
          currentRow = [];
          currentField = '';
        } else {
          currentField += ch;
        }
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      rows.push(currentRow);
    }
    return rows;
  }

  function buildSingleSheetResult(rows, fileName, sheetName) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('File không có dữ liệu. Vui lòng kiểm tra lại.');
    }

    const layout = detectSheetLayout(rows);
    const { words, skippedEmpty } = extractWordsFromRows(rows, layout);

    if (words.length === 0) {
      throw new Error(
        'Không tìm thấy cặp từ vựng hợp lệ nào. Đảm bảo có cột Từ tiếng Anh và cột Nghĩa tiếng Việt.'
      );
    }

    return {
      words,
      skippedEmpty,
      headerSkipped: layout.headerSkipped,
      fileName,
      sheetName: sheetName || 'Sheet1',
      layout,
      sheets: [
        {
          name: sheetName || 'Sheet1',
          hidden: false,
          rows,
          layout,
          wordCount: words.length,
          skippedEmpty,
          hasVocabHeader: layout.hasVocabHeader,
          words,
        },
      ],
    };
  }

  VB.extractFromSheetEntry = function extractFromSheetEntry(sheetEntry, customLayout) {
    const layout = customLayout ? { ...sheetEntry.layout, ...customLayout } : sheetEntry.layout;
    const { words, skippedEmpty } = extractWordsFromRows(sheetEntry.rows, layout);
    return {
      words,
      skippedEmpty,
      headerSkipped: layout.headerSkipped,
      sheetName: sheetEntry.name,
      layout,
    };
  };

  VB.mergeAllVocabSheets = function mergeAllVocabSheets(sheets) {
    const vocabSheets = sheets.filter((s) => s.hasVocabHeader && s.wordCount > 0);
    const sourceList = vocabSheets.length > 0 ? vocabSheets : sheets.filter((s) => s.wordCount > 0);

    const combined = [];
    const seen = new Set();
    let totalSkipped = 0;

    sourceList.forEach((s) => {
      const { words, skippedEmpty } = extractWordsFromRows(s.rows, s.layout);
      totalSkipped += skippedEmpty;
      words.forEach((w) => {
        const key = JSON.stringify([w.en,w.vi,w.note,w.example,w.partOfSpeech,w.acceptedMeanings]);
        if (!seen.has(key)) {
          seen.add(key);
          combined.push({
            ...w,
            id: combined.length + 1,
            en: w.en,
            vi: w.vi,
            viAccepted: w.viAccepted,
            note: w.note,
          });
        }
      });
    });

    return {
      words: combined,
      skippedEmpty: totalSkipped,
      headerSkipped: true,
      sheetName: `Gộp ${sourceList.length} sheet từ vựng`,
      sourceSheetCount: sourceList.length,
    };
  };

  VB.parseVocabularyFile = async function parseVocabularyFile(file) {
    if (!file) throw new Error('Chưa chọn tệp.');
    const lowerName = (file.name || '').toLowerCase();
    const isCsv = lowerName.endsWith('.csv');
    const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

    if (!isCsv && !isExcel) {
      throw new Error('Định dạng không hỗ trợ. Chỉ chấp nhận file .xlsx, .xls hoặc .csv.');
    }

    if (isCsv) {
      const rawText = (await file.text()).replace(/^\uFEFF/, '');
      if (global.XLSX) {
        const workbook = global.XLSX.read(rawText, { type: 'string' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = global.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        return buildSingleSheetResult(rows, file.name, sheetName);
      }
      const rows = parseCsvFallback(rawText);
      return buildSingleSheetResult(rows, file.name, 'CSV');
    }

    if (!global.XLSX) {
      throw new Error(
        'Thư viện đọc Excel (SheetJS) chưa tải được. Hãy kiểm tra kết nối mạng hoặc dùng file .csv.'
      );
    }

    const buffer = new Uint8Array(await file.arrayBuffer());
    const workbook = global.XLSX.read(buffer, { type: 'array' });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('File Excel không chứa trang tính (sheet) nào.');
    }

    const wbMetaSheets = (workbook.Workbook && workbook.Workbook.Sheets) || [];
    const scannedSheets = workbook.SheetNames.map((name, idx) => {
      const sheet = workbook.Sheets[name];
      const rows = global.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const layout = detectSheetLayout(rows);
      const { words, skippedEmpty } = extractWordsFromRows(rows, layout);
      const hiddenFlag =
        wbMetaSheets[idx] && wbMetaSheets[idx].Hidden ? Boolean(wbMetaSheets[idx].Hidden) : false;

      return {
        name,
        hidden: hiddenFlag,
        rows,
        layout,
        wordCount: words.length,
        skippedEmpty,
        hasVocabHeader: layout.hasVocabHeader,
        words,
      };
    });

    const bestSheet =
      scannedSheets.find((s) => !s.hidden && s.hasVocabHeader && s.wordCount > 0) ||
      scannedSheets.find((s) => s.hasVocabHeader && s.wordCount > 0) ||
      scannedSheets.find((s) => !s.hidden && s.wordCount > 0) ||
      scannedSheets.find((s) => s.wordCount > 0);

    if (!bestSheet) {
      throw new Error(
        'Không tìm thấy bảng từ vựng hợp lệ trong các sheet của file Excel. Hãy kiểm tra cột Từ tiếng Anh & Nghĩa tiếng Việt.'
      );
    }

    return {
      words: bestSheet.words,
      skippedEmpty: bestSheet.skippedEmpty,
      headerSkipped: bestSheet.layout.headerSkipped,
      fileName: file.name,
      sheetName: bestSheet.name,
      layout: bestSheet.layout,
      sheets: scannedSheets,
    };
  };

  VB.shuffleWords = function shuffleWords(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  };

  VB.prepareMatchWords = function prepareMatchWords(sourceWords, settings) {
    let list = sourceWords.map((w, idx) => ({
      ...w, id: w.id ?? idx + 1,
      viAccepted: VB.meanings(VB.buildViAccepted(w.vi),w.viAccepted,w.acceptedMeanings),
    }));

    if (settings.shuffle) {
      list = VB.shuffleWords(list);
    }

    const limit = settings.wordLimit;
    if (limit && limit !== 'all') {
      const numericLimit = Number(limit);
      if (numericLimit > 0 && numericLimit < list.length) {
        list = list.slice(0, numericLimit);
      }
    }

    return list;
  };

  VB.downloadSampleExcel = function downloadSampleExcel() {
    const sample = VB.SAMPLE_WORDS || [];
    const data = [
      ['English Word', 'Vietnamese Meaning', 'Phonetic / Note', 'Accepted Meanings'],
      ...sample.map((item) => [item.en, item.vi, item.note || '', (item.viAccepted || []).join('; ')]),
    ];

    if (global.XLSX) {
      const ws = global.XLSX.utils.aoa_to_sheet(data);
      ws['!cols'] = [{ wch: 22 }, { wch: 38 }, { wch: 24 }, { wch: 40 }];
      const wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, ws, 'Vocabulary');
      global.XLSX.writeFile(wb, 'nambattle-sample.xlsx');
      return;
    }

    const csvContent =
      '\uFEFF' +
      data
        .map((row) =>
          row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')
        )
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nambattle-sample.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
})(window);
