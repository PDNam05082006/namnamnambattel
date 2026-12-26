(function (global) {
  const VB = global.VB;
  const { useState, useRef, useEffect } = React;
  const h = VB.h;

  function invite(text) {
    let code = text.trim();
    let fb = '';
    if (/^https?:\/\//i.test(code)) {
      try {
        const params = new URL(code).searchParams;
        code = params.get('room') || '';
        fb = params.get('fb') || '';
      } catch (_) { return null; }
    }
    return /^[a-z0-9]{4,6}$/i.test(code) ? { code: code.toUpperCase(), fb } : null;
  }

  function Scanner({ onResult, onClose }) {
    const video = useRef(null);
    const fileInput = useRef(null);
    const [error, setError] = useState('');
    const [camera, setCamera] = useState(true);
    const result = useRef(onResult);
    result.current = onResult;

    useEffect(() => {
      let stopped = false, stream, timer;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      function read(source, width, height) {
        const scale = Math.min(1, 960 / Math.max(width, height));
        canvas.width = width * scale;
        canvas.height = height * scale;
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = global.jsQR(pixels.data, pixels.width, pixels.height);
        if (!qr) return false;
        const room = invite(qr.data);
        if (room) result.current(room);
        else setError('QR này không có mã phòng hợp lệ. Thử mã khác.');
        return !!room;
      }
      function stop() {
        stopped = true;
        clearTimeout(timer);
        stream?.getTracks().forEach(track => track.stop());
      }
      function scan() {
        if (stopped || !video.current) return;
        const v = video.current;
        if (v.readyState >= 2 && read(v, v.videoWidth, v.videoHeight)) return;
        timer = setTimeout(scan, 240);
      }
      async function start() {
        if (!global.jsQR) {
          setCamera(false);
          setError('Không tải được bộ đọc QR. Tải lại trang hoặc nhập mã phòng.');
          return;
        }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
          if (stopped) return stop();
          video.current.srcObject = stream;
          await video.current.play();
          scan();
        } catch (_) {
          if (stopped) return;
          stream?.getTracks().forEach(track => track.stop());
          setCamera(false);
          setError('Không mở được camera. Chọn ảnh QR hoặc nhập mã phòng.');
        }
      }
      async function upload(event) {
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = '';
        let image;
        try {
          image = await createImageBitmap(file);
          if (!stopped && !read(image, image.width, image.height)) setError('Không tìm thấy QR. Chọn ảnh rõ hơn.');
        } catch (_) {
          if (!stopped) setError('Không đọc được ảnh. Thử ảnh PNG hoặc JPG.');
        } finally { image?.close(); }
      }
      const picker = fileInput.current;
      picker.addEventListener('change', upload);
      start();
      return () => { stop(); picker.removeEventListener('change', upload); };
    }, []);
    return h('div', { className: 'join-camera' },
      camera && h('video', { ref: video, playsInline: true, muted: true, 'aria-label': 'Đưa mã QR vào khung hình' }),
      error && h('p', { role: 'alert' }, error),
      h('input', { ref: fileInput, hidden: true, type: 'file', accept: 'image/*', 'aria-label': 'Ảnh mã QR' }),
      h('button', { type: 'button', className: 'vb-btn-secondary', onClick: () => fileInput.current.click() }, 'Chọn ảnh QR'),
      h('button', { type: 'button', className: 'vb-btn-secondary', onClick: onClose }, 'Đóng'));
  }

  VB.RoomCode = function RoomCode({ value, onChange, onRelay }) {
    const cells = useRef([]);
    const [scanning, setScanning] = useState(false);
    const [message, setMessage] = useState('');
    function focus(i) {
      const cell = cells.current[Math.max(0, Math.min(5, i))];
      cell.focus();
      cell.select();
    }
    function accept({ code, fb }) {
      setScanning(false);
      onChange(code);
      setMessage('Đã điền mã phòng ' + code);
      if (fb) onRelay(fb);
      focus(code.length);
    }
    function edit(i, text) {
      setMessage('');
      const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (text && !cleaned) return;
      const pos = Math.min(value.length, i);
      const next = value.slice(0,pos) + cleaned + value.slice(pos + Math.max(1, cleaned.length));
      onChange(next.slice(0,6));
      focus(pos + cleaned.length);
    }
    return h('div', { className: 'join-code' },
      h('fieldset', null,
        h('legend', null, 'Mã phòng'),
        h('p', { id: 'room-help' }, 'Nhập mã 6 ký tự hoặc quét mã QR của chủ phòng.'),
        h('div', { className: 'join-cells' }, Array.from({ length: 6 }, (_, i) =>
          h('input', {
            key: i, ref: el => cells.current[i] = el, id: i ? 'room-code-' + i : 'room-code-input',
            value: value[i] || '', className: 'vb-input', autoComplete: i ? 'off' : 'one-time-code',
            autoCapitalize: 'characters', spellCheck: false, 'aria-label': 'Ký tự ' + (i+1),
            'aria-describedby': 'room-help', onFocus: e => e.target.select(), onClick: e => e.target.select(),
            onChange: e => edit(i, e.target.value),
            onPaste: e => {
              e.preventDefault();
              const text = e.clipboardData.getData('text/plain');
              const room = invite(text);
              if (room) accept(room);
              else if (/^[a-z0-9 -]+$/i.test(text)) edit(i, text);
              else setMessage('Hãy dán mã phòng hoặc liên kết mời.');
            },
            onKeyDown: e => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                focus(i + (e.key === 'ArrowLeft' ? -1 : 1));
              } else if (e.key === 'Backspace' && !value[i] && i > 0) {
                e.preventDefault();
                edit(Math.max(0, Math.min(i,value.length)-1), '');
              }
            },
          })))),
      message && h('p', { role: 'status' }, message),
      scanning ? h(Scanner, { onClose: () => setScanning(false), onResult: accept })
        : h('button', { type: 'button', className: 'vb-btn-secondary', onClick: () => setScanning(true) },
          h(VB.Icon, { name: 'qr' }), 'Quét mã QR'));
  };
})(window);
