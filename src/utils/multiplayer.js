(function (global) {
  const VB = (global.VB = global.VB || {});

  VB.directionModes = ['arena','castle','fishing','restaurant'];
  VB.roomModes = ['listening','memory_spelling','en_to_vi_meaning',...VB.directionModes];
  VB.parallelMode = mode => mode==='listening'||(mode!=='arena'&&VB.directionModes.includes(mode));
  VB.castleRules = 'Mỗi người giữ một lâu đài với cùng đợt quái và Boss. Ai nhiều điểm hơn thắng. Nếu bằng điểm, ai còn nhiều máu hơn thắng. Bằng cả hai thì hòa.';
  const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PEER_PREFIX = 'vocabbattle-v2-';
  const FIREBASE_STORAGE_KEY = 'vb_firebase_rtdb_url';

  VB.detectDeviceType = function detectDeviceType() {
    const ua = (global.navigator && global.navigator.userAgent) || '';
    const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const isTouchSmall =
      global.navigator &&
      global.navigator.maxTouchPoints > 1 &&
      global.innerWidth &&
      global.innerWidth < 900;
    return isMobileUa || isTouchSmall ? 'mobile' : 'desktop';
  };

  VB.getSavedFirebaseUrl = function getSavedFirebaseUrl() {
    if (VB.firebaseConfig) return '';
    try {
      const params = new URLSearchParams(global.location.search || '');
      const fromUrl = params.get('fb');
      if (fromUrl && /^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)\/?$/i.test(fromUrl.trim())) {
        const cleaned = fromUrl.trim().replace(/\/+$/, '');
        global.localStorage.setItem(FIREBASE_STORAGE_KEY, cleaned);
        return cleaned;
      }
      return (global.localStorage.getItem(FIREBASE_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  };

  VB.saveFirebaseUrl = function saveFirebaseUrl(url) {
    const cleaned = String(url || '').trim().replace(/\/+$/, '');
    if (cleaned && !/^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(cleaned)) {
      throw new Error(
        'URL Firebase Realtime Database không hợp lệ (ví dụ: https://ten-du-an-default-rtdb.firebaseio.com).'
      );
    }
    try {
      if (cleaned) {
        global.localStorage.setItem(FIREBASE_STORAGE_KEY, cleaned);
      } else {
        global.localStorage.removeItem(FIREBASE_STORAGE_KEY);
      }
    } catch (_) {}
    return cleaned;
  };

  VB.generateRoomId = function generateRoomId(length) {
    const len = length || 6;
    const bytes = global.crypto?.getRandomValues?.(new Uint8Array(len));
    let out = '';
    for (let i = 0; i < len; i++) {
      out += ROOM_CHARS[bytes ? bytes[i] % ROOM_CHARS.length : Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    return out;
  };

  VB.generateClientId = function generateClientId() {
    return (
      'c-' +
      Math.random().toString(36).slice(2, 8) +
      '-' +
      Date.now().toString(36).slice(-4)
    );
  };

  VB.createEmptyPlayer = function createEmptyPlayer(name, connected, device) {
    return {
      clientId: '',
      name: name || '',
      device: device || 'desktop',
      connected: Boolean(connected),
      ready: Boolean(connected),
      score: 0, correctCount: 0, keyErrors: 0, errors: {}, selfAccepted: false,
      currentIndex: 0,
      finishedAt: null,
      elapsedMs: 0,
      mistakes: 0,
      keystrokes: 0,
      correctKeystrokes: 0,
      hintsUsed: 0,
      skippedCount: 0,
      struggledWordIds: [],
      skippedWordIds: [],
      hintedWordIds: [],
      rematchRequested: false,
    };
  };

  VB.resetPlayerMatchStats = function resetPlayerMatchStats(player) {
    return {
      ...player,
      castle: null, fishCount:0,
      retryIndex:0, retryQueue:[],
      score: 0, correctCount: 0, keyErrors: 0, errors: {}, selfAccepted: false,
      currentIndex: 0,
      finishedAt: null,
      elapsedMs: 0,
      mistakes: 0,
      keystrokes: 0,
      correctKeystrokes: 0,
      hintsUsed: 0,
      skippedCount: 0,
      struggledWordIds: [],
      skippedWordIds: [],
      hintedWordIds: [],
      rematchRequested: false,
    };
  };

  VB.createInitialRoomState = function createInitialRoomState({
    roomId,
    hostName,
    hostClientId,
    settings,
    sourceWords,
  }) {
    const cleanSettings = {
      mode: VB.roomModes.includes(settings?.mode) ? settings.mode : 'arena',
      duelLanguage: ['vi','quiz'].includes(settings?.duelLanguage)?settings.duelLanguage:'en',
      wordLimit: settings && settings.wordLimit !== undefined ? settings.wordLimit : 15,
      shuffle: settings && typeof settings.shuffle === 'boolean' ? settings.shuffle : true,
      autoAdvance: settings && typeof settings.autoAdvance === 'boolean' ? settings.autoAdvance : true,
      strictVietnameseAccents:
        settings && typeof settings.strictVietnameseAccents === 'boolean'
          ? settings.strictVietnameseAccents
          : true,
      timeLimitSec: settings?.mode!=='restaurant' && settings && typeof settings.timeLimitSec === 'number' ? settings.timeLimitSec : 0,
    };

    const previewWords = VB.prepareMatchWords(sourceWords || [], cleanSettings);

    return {
      roomId,
      status: 'waiting',
      version: 2,
      settings: cleanSettings,
      words: previewWords,
      speedBonusWinner: null,
      matchSeq: 0,
      players: {
        host: {
          ...VB.createEmptyPlayer(hostName || 'Host', true, VB.detectDeviceType()),
          clientId: hostClientId || '',
        },
        guest: VB.createEmptyPlayer('', false, 'desktop'),
      },
    };
  };

  VB.joinFailure = (roomId, status) => {
    if (global.navigator?.onLine === false) return 'Máy đang ngoại tuyến. Hãy kiểm tra kết nối mạng.';
    if (status.peerConnected) return 'Đã kết nối nhưng chưa nhận được dữ liệu phòng. Nhờ chủ phòng mở lại tab NamBattle rồi thử lại.';
    if (status.cloudError) return 'Kết nối Firebase bị gián đoạn. Hãy tải lại trang trên cả hai máy và tạo phòng mới.';
    if (status.cloudActive) return 'Đã kết nối Firebase nhưng chủ phòng chưa phản hồi. Hãy nhờ chủ phòng mở lại tab NamBattle.';
    if (VB.firebaseConfig && roomId.length === 6 && !status.cloudError) return 'Chưa vào được phòng '+roomId+'. Kiểm tra mã 6 ký tự, phòng còn chỗ và chủ phòng đã kết nối Firebase.';
    if (status.peerError === 'missing') return 'Không tải được PeerJS. Mở trang trong Chrome hoặc Safari rồi tải lại.';
    if (status.peerError === 'peer-unavailable') return 'Chưa tìm thấy phòng '+roomId+'. Nhờ chủ phòng kiểm tra mã và chờ báo đã đăng ký phòng trước khi mời lại.';
    if (['network','socket-error','socket-closed','disconnected','server-error'].includes(status.peerError))
      return 'Mất kết nối với máy chủ ghép phòng. Kiểm tra mạng và tải lại trang trên cả hai máy.';
    return 'Phòng '+roomId+' chưa phản hồi. Giữ cả hai tab mở. Nếu hai mạng chặn kết nối trực tiếp, hãy thử cùng Wi-Fi hoặc dùng chung Firebase đã cấu hình.';
  };

  async function checkLocalRelayAvailable() {
    if (!global.location || !global.location.protocol.startsWith('http')) {
      return false;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      const res = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(data && data.ok);
    } catch (_) {
      return false;
    }
  }

  /**
   * Cross-network multi-transport sync engine:
   *  1) Firebase Realtime Database with anonymous auth for six-character rooms
   *  2) PeerJS (WebRTC DataChannel) with Google STUN + Metered OpenRelay STUN/TURN/TURNS (80/443)
   *  3) Local Python HTTP Relay (SSE + REST) for same-PC / LAN browsers
   *  4) BroadcastChannel + localStorage fallback for same-browser tabs
   */
  VB.createRoomTransport = function createRoomTransport({
    role,
    roomId,
    clientId,
    firebaseUrl,
    onMessage,
    onStatusChange,
    onPeerIdCollision,
    onReconnectNeeded,
  }) {
    const cleanRoomId = String(roomId || '').trim().toUpperCase();
    const managed = VB.firebaseConfig && /^[A-Z2-9]{6}$/.test(cleanRoomId);
    let relay;
    const fbBase = managed ? '' : (firebaseUrl || VB.getSavedFirebaseUrl() || '').replace(/\/+$/, '');
    let destroyed = false;
    let seq = 0;

    const seenIds = new Set();
    const seenQueue = [];
    const activeChannels = new Set();

    let bc = null;
    const storageKey = `vb-msg-${cleanRoomId}`;
    let peer = null;
    let peerConns = [];
    let peerError = '';
    let pending = null;
    let cloudError = false;
    let eventSource = null;
    let pollTimer = null;
    let pollSince = 0;
    let relayActive = false;

    let fbEventSource = null;
    let fbActive = false;
    let heartbeatTimer = null;

    function notifyStatus(extra) {
      if (destroyed) return;
      if (typeof onStatusChange === 'function') {
        onStatusChange({
          channels: Array.from(activeChannels),
          peerConnected: peerConns.some((c) => c && c.open),
          relayActive,
          cloudActive: fbActive, peerError, cloudError,
          ...(extra || {}),
        });
      }
    }

    function markSeen(msgId) {
      if (!msgId) return false;
      if (seenIds.has(msgId)) return true;
      seenIds.add(msgId);
      seenQueue.push(msgId);
      if (seenQueue.length > 600) {
        const old = seenQueue.shift();
        seenIds.delete(old);
      }
      return false;
    }

    function handleIncoming(envelope) {
      if (destroyed || !envelope || !envelope.type) return;
      if (envelope.senderId === clientId) return;
      if (markSeen(envelope.msgId)) return;
      if (envelope.type === 'HEARTBEAT_PING') {
        send('HEARTBEAT_PONG', { ts: Date.now() });
        return;
      }
      if (envelope.type === 'HEARTBEAT_PONG') {
        return;
      }
      if (typeof onMessage === 'function') {
        onMessage(envelope);
      }
    }

    function send(type, payload) {
      if (destroyed) return;
      const envelope = {
        msgId: `${clientId}-${++seq}-${Math.random().toString(36).slice(2, 6)}`,
        roomId: cleanRoomId,
        senderRole: role,
        senderId: clientId,
        type,
        payload: payload === undefined ? {} : payload,
        ts: Date.now(),
      };

      // 1. BroadcastChannel
      if (bc) {
        try {
          bc.postMessage(envelope);
        } catch (_) {}
      }

      // 2. localStorage fallback
      try {
        global.localStorage.setItem(storageKey, JSON.stringify(envelope));
      } catch (_) {}

      // 3. PeerJS DataConnections
      if (peerConns.length > 0) {
        peerConns.forEach((conn) => {
          if (conn && conn.open) {
            try {
              conn.send(envelope);
            } catch (_) {}
          }
        });
      }

      // 4. Local HTTP Relay
      if (relayActive) {
        fetch(`/api/rooms/${encodeURIComponent(cleanRoomId)}/message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderRole: role,
            senderId: clientId,
            payload: envelope,
          }),
        }).catch(() => {});
      }

      relay?.send(envelope);
      // 5. Firebase RTDB Cloud Relay
      if (fbBase) {
        const box = role === 'host' ? 'toGuest' : 'toHost';
        fetch(`${fbBase}/vb_rooms/${encodeURIComponent(cleanRoomId)}/${box}.json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(envelope),
        }).catch(() => {});
      }
    }

    // --- Layer 1: BroadcastChannel + localStorage ---
    if (typeof global.BroadcastChannel === 'function') {
      try {
        bc = new global.BroadcastChannel(`vb-room-${cleanRoomId}`);
        bc.onmessage = (event) => handleIncoming(event.data);
        activeChannels.add('tab-sync');
      } catch (_) {}
    }

    function onStorageEvent(e) {
      if (e.key !== storageKey || !e.newValue) return;
      try {
        handleIncoming(JSON.parse(e.newValue));
      } catch (_) {}
    }
    global.addEventListener('storage', onStorageEvent);

    // --- Layer 2: Firebase RTDB REST + SSE ---
    async function initFirebaseRelay() {
      if (!fbBase || destroyed || typeof global.EventSource !== 'function') return;
      const roomEndpoint = `${fbBase}/vb_rooms/${encodeURIComponent(cleanRoomId)}`;

      if (role === 'host') {
        try {
          await fetch(`${roomEndpoint}.json`, { method: 'DELETE' });
        } catch (_) {}
      }

      const inbox = role === 'host' ? 'toHost' : 'toGuest';
      try {
        fbEventSource = new global.EventSource(`${roomEndpoint}/${inbox}.json`);
        const processFbData = (raw) => {
          if (!raw) return;
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!parsed || parsed.data === null || parsed.data === undefined) return;
          const payload = parsed.data;
          if (payload && payload.type && payload.msgId) {
            handleIncoming(payload);
          } else if (typeof payload === 'object') {
            Object.keys(payload)
              .sort()
              .forEach((k) => {
                const item = payload[k];
                if (item && item.type) handleIncoming(item);
              });
          }
        };

        fbEventSource.addEventListener('open', () => {
          cloudError = false;
          fbActive = true;
          activeChannels.add('cloud-firebase');
          notifyStatus();
        });
        fbEventSource.addEventListener('put', (evt) => {
          try {
            processFbData(evt.data);
          } catch (_) {}
        });
        fbEventSource.addEventListener('patch', (evt) => {
          try {
            processFbData(evt.data);
          } catch (_) {}
        });
        fbEventSource.onerror = () => {
          cloudError = true;
          fbActive = false;
          activeChannels.delete('cloud-firebase');
          notifyStatus();
        };
      } catch (_) {}
    }

    // --- Layer 3: Local Python Relay ---
    function startPollingFallback() {
      if (pollTimer || destroyed || !relayActive) return;
      pollTimer = setInterval(async () => {
        if (destroyed || !relayActive) return;
        try {
          const res = await fetch(
            `/api/rooms/${encodeURIComponent(cleanRoomId)}/poll?role=${role}&since=${pollSince}`,
            { cache: 'no-store' }
          );
          if (!res.ok) return;
          const data = await res.json();
          if (data && Array.isArray(data.messages)) {
            data.messages.forEach((m) => {
              if (m.seq > pollSince) pollSince = m.seq;
              handleIncoming(m.payload);
            });
          }
        } catch (_) {}
      }, 300);
    }

    async function initRelay() {
      const ok = await checkLocalRelayAvailable();
      if (!ok || destroyed) return;
      relayActive = true;
      activeChannels.add('local-relay');
      notifyStatus();

      if (role === 'host') {
        try {
          await fetch('/api/rooms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: cleanRoomId }),
          });
        } catch (_) {}
      }

      if (typeof global.EventSource === 'function') {
        try {
          eventSource = new global.EventSource(
            `/api/rooms/${encodeURIComponent(cleanRoomId)}/events?role=${role}`
          );
          eventSource.addEventListener('message', (evt) => {
            try {
              const msg = JSON.parse(evt.data);
              if (msg && typeof msg.seq === 'number' && msg.seq > pollSince) {
                pollSince = msg.seq;
              }
              handleIncoming(msg && msg.payload ? msg.payload : msg);
            } catch (_) {}
          });
          eventSource.onerror = () => {
            if (!destroyed && !pollTimer) {
              startPollingFallback();
            }
          };
        } catch (_) {
          startPollingFallback();
        }
      } else {
        startPollingFallback();
      }
    }

    // --- Layer 4: PeerJS WebRTC with STUN + OpenRelay TURN ---
    function setupPeerConnection(conn) {
      if (!conn || destroyed) return;
      if (role === 'guest') pending = conn;
      peerConns.push(conn);

      conn.on('open', () => {
        if (destroyed) return;
        if (role === 'guest' && conn !== pending) { conn.close(); return; }
        pending = null;
        peerError = '';
        activeChannels.add('peerjs');
        notifyStatus({ justConnectedPeer: role === 'guest' });
      });

      conn.on('data', (data) => handleIncoming(data));

      function remove() {
        if (pending === conn) pending = null;
        peerConns = peerConns.filter(c => c !== conn);
        if (!peerConns.some(c => c.open)) activeChannels.delete('peerjs');
        notifyStatus();
      }
      conn.on('close', remove);
      conn.on('error', remove);
    }

    function connectGuestPeer() {
      if (destroyed || role !== 'guest' || !peer?.open || peer.destroyed ||
          peer.disconnected || pending || peerConns.some(c => c.open)) return;
      try {
        setupPeerConnection(peer.connect(PEER_PREFIX + cleanRoomId, {
          reliable: true, serialization: 'binary',
        }));
      } catch (_) {
        peerError = 'connection';
        notifyStatus();
      }
    }

    // Repeating JOIN_REQUEST alone cannot reopen a failed data channel.
    function retryGuestPeer() {
      if (destroyed || peerConns.some(c => c.open)) return;
      if (pending) {
        const stale = pending;
        pending = null;
        try { stale.close(); } catch (_) {}
        peerConns = peerConns.filter(c => c !== stale);
      }
      connectGuestPeer();
    }

    function initPeerJS() {
      if (typeof global.Peer !== 'function') { peerError = 'missing'; return; }
      try {
        const peerConfig = {
          debug: 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
              { urls: 'stun:openrelay.metered.ca:80' },
              {
                urls: 'turn:openrelay.metered.ca:80',
                username: 'openrelayproject',
                credential: 'openrelayproject',
              },
              {
                urls: 'turn:openrelay.metered.ca:443',
                username: 'openrelayproject',
                credential: 'openrelayproject',
              },
              {
                urls: ['turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'],
                username: 'openrelayproject',
                credential: 'openrelayproject',
              },
            ],
          },
        };

        if (role === 'host') {
          peer = new global.Peer(PEER_PREFIX + cleanRoomId, peerConfig);
          peer.on('open', () => {
            if (destroyed) return;
            peerError = '';
            activeChannels.add('peer-ready');
            notifyStatus();
          });
          peer.on('connection', (conn) => setupPeerConnection(conn));
          peer.on('disconnected', () => {
            activeChannels.delete('peer-ready');
            peerError = 'disconnected';
            notifyStatus();
            if (!destroyed && peer && !peer.destroyed) {
              try {
                peer.reconnect();
              } catch (_) {}
            }
          });
          peer.on('error', (err) => {
            if (destroyed) return;
            peerError = err?.type || 'connection';
            notifyStatus();
            if (err && err.type === 'unavailable-id' && typeof onPeerIdCollision === 'function') {
              onPeerIdCollision();
            }
          });
        } else {
          peer = new global.Peer(peerConfig);
          peer.on('open', () => {
            if (destroyed) return;
            connectGuestPeer();
          });
          peer.on('disconnected', () => {
            activeChannels.delete('peer-ready');
            peerError = 'disconnected';
            notifyStatus();
            if (!destroyed && peer && !peer.destroyed) {
              try {
                peer.reconnect();
              } catch (_) {}
            }
          });
          peer.on('error', err => {
            if (destroyed) return;
            peerError = err?.type || 'connection';
            if (peerError === 'peer-unavailable' && pending) {
              const stale = pending;
              pending = null;
              try { stale.close(); } catch (_) {}
              peerConns = peerConns.filter(c => c !== stale);
            }
            notifyStatus();
          });
        }
      } catch (_) { peerError = "connection"; }
    }

    // Mobile resilience: reconnect & re-sync on network switch or screen wake
    function handleNetworkOrWake() {
      if (destroyed) return;
      if (peer && !peer.destroyed && peer.disconnected) {
        try {
          peer.reconnect();
        } catch (_) {}
      }
      if (role === 'guest') {
        connectGuestPeer();
      }
      if (typeof onReconnectNeeded === 'function') {
        onReconnectNeeded();
      }
    }

    function onVisibilityChange() {
      if (global.document && global.document.visibilityState === 'visible') {
        handleNetworkOrWake();
      }
    }

    global.addEventListener('online', handleNetworkOrWake);
    if (global.document) {
      global.document.addEventListener('visibilitychange', onVisibilityChange);
    }

    heartbeatTimer = setInterval(() => {
      if (!destroyed) {
        send('HEARTBEAT_PING', { ts: Date.now() });
      }
    }, 4500);

    if (managed) {
      relay = VB.firebaseRelay(VB.firebaseConfig, cleanRoomId, role, handleIncoming, ok => {
        fbActive = ok;
        cloudError = !ok;
        if (ok) activeChannels.add('cloud-firebase');
        else activeChannels.delete('cloud-firebase');
        notifyStatus();
        if (ok && role === 'guest') onReconnectNeeded?.();
      });
    } else initFirebaseRelay();
    initRelay();
    initPeerJS();
    notifyStatus();

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      relay?.destroy();
      global.removeEventListener('storage', onStorageEvent);
      global.removeEventListener('online', handleNetworkOrWake);
      if (global.document) {
        global.document.removeEventListener('visibilitychange', onVisibilityChange);
      }

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      if (eventSource) {
        try {
          eventSource.close();
        } catch (_) {}
        eventSource = null;
      }
      if (fbEventSource) {
        try {
          fbEventSource.close();
        } catch (_) {}
        fbEventSource = null;
      }
      if (bc) {
        try {
          bc.close();
        } catch (_) {}
        bc = null;
      }
      peerConns.forEach((conn) => {
        try {
          conn.close();
        } catch (_) {}
      });
      peerConns = [];
      if (peer) {
        try {
          peer.destroy();
        } catch (_) {}
        peer = null;
      }
    }

    return {
      send,
      destroy,
      connectGuestPeer, retryGuestPeer,
      getStatus: () => ({
        channels: Array.from(activeChannels),
        peerConnected: peerConns.some((c) => c && c.open),
        relayActive,
        cloudActive: fbActive, peerError, cloudError,
      }),
    };
  };
})(window);
