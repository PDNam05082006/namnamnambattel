(function (global) {
  const VB = (global.VB = global.VB || {});
  const { useState, useEffect, useRef } = React;
  const h = VB.h;

  const savedVolume=VB.readData('soundVolume',50);
  VB.soundVolume=Number.isInteger(savedVolume)&&savedVolume>=0&&savedVolume<=100?savedVolume:50;

  function App() {
    const [screen, setScreen] = useState('home'); // 'home' | 'room'
    const [role, setRole] = useState(null); // 'host' | 'guest'
    const [roomState, setRoomState] = useState(null);
    const bankError=VB.useWordBank(roomState,role);
    const [sourceWords, setSourceWords] = useState([]);
    const [transportStatus, setTransportStatus] = useState({
      channels: [],
      peerConnected: false,
      relayActive: false,
      cloudActive: false,
    });
    const [confirmEnd,setConfirmEnd]=useState(false);
    const [feedback,setFeedback]=useState(null);
    useEffect(()=>{
      if(!feedback)return;
      const duration = feedback.cafe ? 2600 : feedback.battle ? (feedback.correct?2300:3900) : !feedback.correct ? 2600 : feedback.listening || feedback.catchInfo ? 2200 : 1000;
      const timer=setTimeout(()=>setFeedback(null),duration);
      return ()=>clearTimeout(timer);
    },[feedback]);
    const [look, setLook] = useState(() => VB.readWardrobe().look);
    const [wardrobeOpen, setWardrobeOpen] = useState(
      () => new URLSearchParams(global.location.search).get('wardrobe') === '1'
    );
    const [volume,setVolume]=useState(VB.soundVolume);
    const soundEnabled=volume>0;
    function changeVolume(value){
      VB.soundVolume=value;
      setVolume(value);
      VB.writeData('soundVolume',value);
      if(!value)VB.stopSpeech();
    }
    const [countdownValue, setCountdownValue] = useState(3);
    const [elapsedMs, setElapsedMs] = useState(0);
    const [joiningState, setJoiningState] = useState('idle');
    const [joinError, setJoinError] = useState('');

    const clientIdRef = useRef(VB.generateClientId());
    const transportRef = useRef(null);
    const roomStateRef = useRef(null);
    const sourceWordsRef = useRef([]);
    const roleRef = useRef(null);
    const matchStartPerfRef = useRef(0);
    const countdownTimerRef = useRef(null);
    const clockIntervalRef = useRef(null);
    const duelTimer = useRef(null);
    const pendingDuel = useRef(null);
    const joinTimeoutRef = useRef(null);
    const joinRetryIntervalRef = useRef(null);

    roomStateRef.current = roomState;
    sourceWordsRef.current = sourceWords;
    roleRef.current = role;

    // Parse ?room=XXXX (and ?fb=...) from URL on startup
    const initialRoomCode = (() => {
      try {
        if (VB.getSavedFirebaseUrl) VB.getSavedFirebaseUrl();
        const params = new URLSearchParams(global.location.search);
        const code = (params.get('room') || '').trim().toUpperCase();
        return code.length >= 4 ? code.slice(0, 6) : '';
      } catch (_) {
        return '';
      }
    })();

    function clearDuel() {
      clearTimeout(duelTimer.current);
      pendingDuel.current = null;
    }

    function clearTimers() {
      clearDuel();
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      if (clockIntervalRef.current) {
        clearInterval(clockIntervalRef.current);
        clockIntervalRef.current = null;
      }
      if (joinTimeoutRef.current) {
        clearTimeout(joinTimeoutRef.current);
        joinTimeoutRef.current = null;
      }
      if (joinRetryIntervalRef.current) {
        clearInterval(joinRetryIntervalRef.current);
        joinRetryIntervalRef.current = null;
      }
    }

    function teardownTransport() {
      clearTimers();
      VB.stopSpeech();
      if (transportRef.current) {
        try {
          if (roomStateRef.current) {
            transportRef.current.send('LEAVE', { role: roleRef.current });
          }
        } catch (_) {}
        transportRef.current.destroy();
        transportRef.current = null;
      }
    }

    useEffect(() => {
      const handleUnload = () => {
        if (transportRef.current && roomStateRef.current) {
          transportRef.current.send('LEAVE', { role: roleRef.current });
        }
      };
      global.addEventListener('beforeunload', handleUnload);
      return () => {
        global.removeEventListener('beforeunload', handleUnload);
        teardownTransport();
      };
    }, []);

    function startLocalPlayingClock() {
      if (clockIntervalRef.current) clearInterval(clockIntervalRef.current);
      matchStartPerfRef.current = performance.now();
      setElapsedMs(0);

      clockIntervalRef.current = setInterval(() => {
        const current = roomStateRef.current;
        if (!current || current.status !== 'playing') return;
        const nowElapsed = performance.now() - matchStartPerfRef.current;
        setElapsedMs(nowElapsed);

        const limitSec = current.settings && current.settings.timeLimitSec;
        if (limitSec > 0 && nowElapsed >= limitSec * 1000) {
          if (roleRef.current === 'host') {
            hostEndMatchByTimeout(nowElapsed);
          } else if (roleRef.current === 'solo') {
            finishSolo(nowElapsed, {}, 'TIMEOUT');
          }
        }
      }, 150);
    }

    function finishSolo(elapsed, patch, reason) {
      const st = roomStateRef.current;
      if (!st?.isSolo || st.status !== 'playing') return;
      clearTimers();
      const limit = st.settings.timeLimitSec * 1000;
      const timeout = limit && elapsed >= limit;
      const result = VB.soloResult(st, timeout ? {} : patch, Math.round(timeout ? limit : elapsed), timeout ? 'TIMEOUT' : reason);
      roomStateRef.current = result;
      setConfirmEnd(false);
      setRoomState(result);
    }

    function runCountdownSequence(onDone) {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      setCountdownValue(3);
      let currentVal = 3;

      countdownTimerRef.current = setInterval(() => {
        currentVal -= 1;
        if (currentVal > 0) {
          setCountdownValue(currentVal);
        } else if (currentVal === 0) {
          setCountdownValue(0);
        } else {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
          onDone();
        }
      }, 850);
    }

    function hostEndMatchByTimeout(nowElapsed) {
      const st = roomStateRef.current;
      if (!st || st.status === 'finished') return;
      if (clockIntervalRef.current) {
        clearInterval(clockIntervalRef.current);
        clockIntervalRef.current = null;
      }
      if (st.settings.mode === 'arena') {
        finishDuel(null,'TIMEOUT');
        return;
      }
      const nextState = {
        ...st,
        status: 'finished', endReason: 'TIMEOUT',
        players: {
          host: {
            ...st.players.host,
            finishedAt: st.players.host.finishedAt || Date.now(),
            elapsedMs: st.players.host.elapsedMs || Math.round(nowElapsed),
          },
          guest: {
            ...st.players.guest,
            finishedAt: st.players.guest.finishedAt || Date.now(),
            elapsedMs: st.players.guest.elapsedMs || Math.round(nowElapsed),
          },
        },
      };
      commitHostState(nextState);
    }

    function commitHostState(updater) {
      const current = roomStateRef.current;
      if (!current) return;
      const result = typeof updater === 'function' ? updater(current) : updater;
      const next = { ...result, revision: (current.revision || 0) + 1 };
      roomStateRef.current = next;
      setRoomState(next);
      if (transportRef.current) {
        transportRef.current.send('ROOM_STATE', { state: next });
      }
    }

    // Only the host settles a round. A short window allows simultaneous strikes.
    function finishDuel(leaver, endReason) {
      const st = roomStateRef.current;
      if (!st || st.status==='finished') return;
      const final = pendingDuel.current ? VB.resolveDuel(st, pendingDuel.current.sides) : st;
      clearDuel();
      clearInterval(clockIntervalRef.current);
      clearInterval(countdownTimerRef.current);
      const elapsedMs = st.status==='playing' ? Math.round(performance.now()-matchStartPerfRef.current) : 0;
      const players={};
      for(const id of ['host','guest']) players[id]={...final.players[id],elapsedMs,connected:leaver!==id&&final.players[id].connected};
      commitHostState({ ...final, status:'finished', leaver, endReason, players });
    }

    function receiveDuelWord(side, packet) {
      const st = roomStateRef.current;
      if (!packet || !st || st.settings.mode !== 'arena' || st.status !== 'playing' ||
          st.matchSeq !== packet.match || st.battle.resolved || st.battle.round !== packet.round) return;
      const skip = packet.skip === true;
      if (!skip && (typeof packet.text !== 'string' ||
          !VB.matchesDuelAnswer(packet.text, st.words[packet.round], st.settings.duelLanguage))) return;
      const now = performance.now();
      if (st.settings.timeLimitSec && now - matchStartPerfRef.current >= st.settings.timeLimitSec * 1000) {
        finishDuel(null,'TIMEOUT');
        return;
      }
      if (skip) {
        const skips = st.battle.skips || [];
        if (pendingDuel.current || skips.includes(side)) return;
        if (!skips.length) {
          commitHostState({ ...st, battle: { ...st.battle, skips: [side] } });
          return;
        }
        settleDuelRound(new Set());
        return;
      }
      if (pendingDuel.current) {
        if (now - pendingDuel.current.start <= 120) pendingDuel.current.sides.add(side);
        return;
      }
      pendingDuel.current = { start: now, sides: new Set([side]) };
      duelTimer.current = setTimeout(() => settleDuelRound(pendingDuel.current.sides), 120);
    }

    function settleDuelRound(sides) {
      const next = VB.resolveDuel(roomStateRef.current, sides);
      pendingDuel.current = null;
      commitHostState(next);
      const { host, guest, round } = next.battle;
      const last = !host.hp || !guest.hp || round + 1 >= next.words.length;
      duelTimer.current = setTimeout(() => {
        if (last) finishDuel();
        else commitHostState(prev => ({ ...prev, battle: VB.nextDuelRound(prev.battle) }));
      }, 1600);
    }

    function submitDuelWord(packet) {
      if (roleRef.current === 'host') receiveDuelWord('host', packet);
      else transportRef.current?.send('DUEL_WORD', packet);
    }

    function handleHostMessage(envelope) {
      const { type, payload, senderId } = envelope;
      const st = roomStateRef.current;
      if (!st) return;

      if (st.settings.mode === 'arena') {
        if (type === 'GUEST_PROGRESS' || type === 'GUEST_FINISHED') return;
        if (type === 'DUEL_WORD') {
          if (senderId !== st.players.guest.clientId) return;
          if (st.status !== 'playing' || st.battle.resolved || payload?.round !== st.battle.round) {
            transportRef.current?.send('ROOM_STATE', { state: st });
          } else receiveDuelWord('guest', payload);
          return;
        }
        if (type === 'LEAVE') {
          if (senderId !== st.players.guest.clientId) return;
          if (st.status === 'playing' || st.status === 'countdown') {
            finishDuel('guest');
            return;
          }
        }
      }
      if (type === 'JOIN_REQUEST') {
        const guestName = (payload && payload.name) || 'Player 2';
        const guestDevice = (payload && payload.device) || 'desktop';
        const existingGuest = st.players.guest;
        if (
          (existingGuest.connected || (st.settings.mode === 'arena' && st.status !== 'waiting')) &&
          existingGuest.clientId &&
          existingGuest.clientId !== senderId
        ) {
          if (transportRef.current) {
            transportRef.current.send('JOIN_REJECTED', {
              targetId: senderId,
              reason: 'Phòng này đã đủ 2 người chơi!',
            });
          }
          return;
        }

        // Preserve mid-game guest progress if guest reconnected with same clientId
        if (
          existingGuest.clientId === senderId &&
          st.status !== 'waiting'
        ) {
          commitHostState((prev) => ({
            ...prev,
            players: {
              ...prev.players,
              guest: {
                ...prev.players.guest,
                connected: true,
                device: guestDevice,
              },
            },
          }));
          return;
        }

        commitHostState((prev) => ({
          ...prev,
          players: {
            ...prev.players,
            guest: {
              ...VB.createEmptyPlayer(guestName, true, guestDevice),
              look: VB.cleanLook(payload?.look),
              petLevel: Number.isInteger(payload?.petLevel) && VB.petMilestones[payload.petLevel-1]!=null ? payload.petLevel : 1,
              clientId: senderId,
              ready: true,
            },
          },
        }));
        return;
      }

      if (type === 'SYNC_REQUEST') {
        if (transportRef.current) {
          transportRef.current.send('ROOM_STATE', { state: st });
        }
        return;
      }

      if (type === 'READY_TOGGLE') {
        if (st.status !== 'waiting') return;
        commitHostState((prev) => ({
          ...prev,
          players: {
            ...prev.players,
            guest: {
              ...prev.players.guest,
              ready: Boolean(payload && payload.ready),
            },
          },
        }));
        return;
      }

      if (type === 'GUEST_PROGRESS') {
        if (senderId !== st.players.guest.clientId || payload.matchSeq!==st.matchSeq || st.players.guest.finishedAt || payload.currentIndex < st.players.guest.currentIndex ||
            (payload.retryIndex||0)<(st.players.guest.retryIndex||0)) return;
        if (st.status !== 'playing') return;
        commitHostState((prev) => ({
          ...prev,
          players: {
            ...prev.players,
            guest: {
              ...prev.players.guest,
              ...payload,
              connected: true,
            },
          },
        }));
        return;
      }

      if (type === 'GUEST_FINISHED') {
        if (senderId !== st.players.guest.clientId || payload.matchSeq!==st.matchSeq || st.status !== 'playing' || st.players.guest.finishedAt) return;
        commitHostState((prev) => {
          const isSpeedMode = prev.settings.mode === 'speed_typing';
          const guestFinishedFirst = isSpeedMode && !prev.speedBonusWinner;
          const bonus = guestFinishedFirst ? 20 : 0;

          const updatedGuest = {
            ...prev.players.guest,
            ...payload,
            score: (payload.score || 0) + bonus,
            finishedAt: payload.finishedAt || Date.now(),
            connected: true,
          };

          const bothFinished = Boolean(prev.players.host.finishedAt && updatedGuest.finishedAt);

          if (bothFinished && clockIntervalRef.current) {
            clearInterval(clockIntervalRef.current);
            clockIntervalRef.current = null;
          }

          return {
            ...prev,
            status: bothFinished ? 'finished' : prev.status,
            speedBonusWinner: guestFinishedFirst ? 'guest' : prev.speedBonusWinner,
            players: {
              ...prev.players,
              guest: updatedGuest,
            },
          };
        });
        return;
      }

      if (type === 'REMATCH_REQUEST') {
        commitHostState((prev) => ({
          ...prev,
          players: {
            ...prev.players,
            guest: {
              ...prev.players.guest,
              rematchRequested: true,
            },
          },
        }));
        return;
      }

      if (type === 'LEAVE') {
        if (senderId !== st.players.guest.clientId) return;
        if (VB.parallelMode(st.settings.mode) && ['playing','countdown'].includes(st.status)) {
          clearTimers();
          commitHostState({ ...st, status:'finished', leaver:'guest',
            players:{ ...st.players, guest:{ ...st.players.guest, connected:false } } });
          return;
        }
        commitHostState((prev) => {
          if (prev.status === 'waiting') {
            return {
              ...prev,
              players: {
                ...prev.players,
                guest: VB.createEmptyPlayer('', false, 'desktop'),
              },
            };
          }
          return {
            ...prev,
            players: {
              ...prev.players,
              guest: {
                ...prev.players.guest,
                connected: false,
              },
            },
          };
        });
      }
    }

    function handleGuestMessage(envelope) {
      const { type, payload } = envelope;

      if (type === 'JOIN_REJECTED') {
        if (payload && payload.targetId === clientIdRef.current) {
          teardownTransport();
          setJoiningState('idle');
          setJoinError(payload.reason || 'Không thể tham gia phòng.');
          setScreen('home');
          setRoomState(null);
        }
        return;
      }

      if (type === 'ROOM_STATE' && payload && payload.state) {
        let next = payload.state;
        const prev = roomStateRef.current;
        const arena = next.settings.mode === 'arena';
        const parallel = VB.parallelMode(next.settings.mode);
        if (arena || parallel || prev?.settings.mode === 'arena') {
          if (next.players.guest.clientId !== clientIdRef.current ||
              envelope.senderId !== next.players.host.clientId ||
              (prev && (next.revision || 0) <= (prev.revision || 0))) return;
          // An incoming score update can still contain an old copy of our answers.
          if (parallel && prev?.status === 'playing' && next.status === 'playing' &&
              prev.matchSeq === next.matchSeq && prev.players.guest.currentIndex >= next.players.guest.currentIndex) {
            next = { ...next, players:{ ...next.players, guest:prev.players.guest } };
          }
          roomStateRef.current = next;
        }

        if (joinTimeoutRef.current) {
          clearTimeout(joinTimeoutRef.current);
          joinTimeoutRef.current = null;
        }
        if (joinRetryIntervalRef.current) {
          clearInterval(joinRetryIntervalRef.current);
          joinRetryIntervalRef.current = null;
        }

        setJoiningState('idle');
        setJoinError('');
        setScreen('room');

        if (arena || parallel) {
          if (next.status === 'countdown' && prev?.status !== 'countdown') {
            runCountdownSequence(() => {}); // Wait for the host's start message.
          }
          if (next.status === 'playing' && prev?.status !== 'playing') {
            clearInterval(countdownTimerRef.current);
            startLocalPlayingClock();
          }
          if (next.status === 'finished' || next.status === 'waiting') {
            clearInterval(countdownTimerRef.current);
            clearInterval(clockIntervalRef.current);
          }
          setRoomState(next);
          return;
        }

        if (next.status === 'countdown' && (!prev || prev.status !== 'countdown')) {
          setRoomState(next);
          runCountdownSequence(() => {
            setRoomState((curr) =>
              curr && curr.status === 'countdown' ? { ...curr, status: 'playing' } : curr
            );
            startLocalPlayingClock();
          });
          return;
        }

        if (
          prev &&
          prev.status === 'playing' &&
          next.status === 'playing' &&
          prev.matchSeq === next.matchSeq
        ) {
          const prevGuest = prev.players.guest;
          const nextGuest = next.players.guest;
          const mergedGuest =
            prevGuest.currentIndex > nextGuest.currentIndex ||
            (prevGuest.retryIndex||0) > (nextGuest.retryIndex||0) ||
            (prevGuest.finishedAt && !nextGuest.finishedAt)
              ? prevGuest
              : nextGuest;
          setRoomState({
            ...next,
            players: {
              ...next.players,
              guest: mergedGuest,
            },
          });
          return;
        }

        if (next.status === 'finished' && clockIntervalRef.current) {
          clearInterval(clockIntervalRef.current);
          clockIntervalRef.current = null;
        }

        setRoomState(next);
        return;
      }

      if (type === 'LEAVE' && payload && payload.role === 'host') {
        const st = roomStateRef.current;
        if ((st?.settings.mode==='arena'||VB.parallelMode(st?.settings.mode)) && st.status !== 'waiting') {
          if (envelope.senderId !== st.players.host.clientId) return;
          clearTimers();
          const next = { ...st, status: 'finished', leaver: st.status === 'finished' ? st.leaver : 'host',
            players: { ...st.players, host: { ...st.players.host, connected: false } } };
          roomStateRef.current = next;
          setRoomState(next);
          return;
        }
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                players: {
                  ...prev.players,
                  host: { ...prev.players.host, connected: false },
                },
              }
            : prev
        );
      }
    }

    function handleCreateRoom({ hostName, sourceWords: loadedWords, settings }) {
      teardownTransport();
      const roomId = VB.generateRoomId(6);
      const initState = VB.createInitialRoomState({
        roomId,
        hostName,
        hostClientId: clientIdRef.current,
        settings,
        sourceWords: loadedWords,
      });

      initState.players.host.look = look;
      initState.players.host.petLevel = VB.petLevel(VB.petCount());
      setRole('host');
      setSourceWords(loadedWords);
      setRoomState(initState);
      setScreen('room');

      const setupHostTransport = (targetRoomId) => {
        if (transportRef.current) transportRef.current.destroy();
        transportRef.current = VB.createRoomTransport({
          role: 'host',
          roomId: targetRoomId,
          clientId: clientIdRef.current,
          onMessage: handleHostMessage,
          onStatusChange: (status) => setTransportStatus(status),
          onPeerIdCollision: () => {
            const current = roomStateRef.current;
            if (current && !current.players.guest.connected) {
              const freshId = VB.generateRoomId(6);
              setRoomState((prev) => (prev ? { ...prev, roomId: freshId } : prev));
              setupHostTransport(freshId);
            }
          },
          onReconnectNeeded: () => {
            if (transportRef.current && roomStateRef.current) {
              transportRef.current.send('ROOM_STATE', { state: roomStateRef.current });
            }
          },
        });
      };

      setupHostTransport(roomId);
    }

    const defending=roomState?.isSolo && roomState.settings.mode==='castle' &&
      ['countdown','playing'].includes(roomState.status);
    function enterCastle(mode){
      if(mode==='castle' && document.fullscreenEnabled && !document.fullscreenElement){
        rootEl.requestFullscreen?.().catch(()=>{}); // Embedded browsers still get the viewport layout.
      }
    }
    useEffect(()=>{
      if(!defending)return;
      return ()=>{
        if(document.fullscreenElement===rootEl)document.exitFullscreen().catch(()=>{});
      };
    },[defending]);

    function handleStartSolo({ playerName, sourceWords: loadedWords, fileMeta, settings, pool }) {
      enterCastle(settings?.mode);
      teardownTransport();
      const cleanSettings = {
        review: Boolean(settings?.review),
        mode: VB.practiceMode(settings?.mode),
        duelLanguage: settings?.duelLanguage || (settings?.mode==='arena'?'quiz':'en'),
        wordLimit: settings && settings.wordLimit !== undefined ? settings.wordLimit : 15,
        shuffle: settings && settings.shuffle !== undefined ? Boolean(settings.shuffle) : true,
        autoAdvance:
          settings && settings.autoAdvance !== undefined ? Boolean(settings.autoAdvance) : true,
        strictVietnameseAccents:
          settings && settings.strictVietnameseAccents !== undefined
            ? Boolean(settings.strictVietnameseAccents)
            : true,
        timeLimitSec: settings?.mode==='restaurant'?0:Number(settings && settings.timeLimitSec) || 0,
      };
      const matchWords = VB.prepareMatchWords(loadedWords, cleanSettings);
      const initState = {
        roomId: 'SOLO',
        pool: pool || loadedWords,
        deckKey: loadedWords.map(w=>[w.id,w.en,w.vi,w.note,w.example,w.viAccepted]),
        isSolo: true,
        world: VB.pickWorld(),
        status: 'countdown',
        matchSeq: 1,
        speedBonusWinner: null,
        fileMeta: fileMeta || null,
        settings: cleanSettings,
        words: matchWords,
        players: {
          host: {
            ...VB.createEmptyPlayer(playerName || 'Bạn', true, VB.detectDeviceType()),
            look,
            clientId: clientIdRef.current,
            ready: true,
          },
          guest: null,
        },
      };

      setRole('solo');
      setSourceWords(loadedWords);
      setRoomState(initState);
      setScreen('room');

      runCountdownSequence(() => {
        setRoomState((prev) => (prev ? { ...prev, status: 'playing' } : prev));
        startLocalPlayingClock();
      });
    }

    function handleJoinRoom({ guestName, roomId }) {
      teardownTransport();
      setJoinError('');
      setJoiningState('connecting');
      setRole('guest');

      const sendJoin = () => {
        if (transportRef.current) {
          transportRef.current.send('JOIN_REQUEST', {
            name: guestName,
            petLevel:VB.petLevel(VB.petCount()), look,
            clientId: clientIdRef.current,
            device: VB.detectDeviceType(),
          });
        }
      };

      transportRef.current = VB.createRoomTransport({
        role: 'guest',
        roomId,
        clientId: clientIdRef.current,
        onMessage: handleGuestMessage,
        onStatusChange: (status) => {
          setTransportStatus(status);
          if (status && status.justConnectedPeer) {
            sendJoin();
          }
        },
        onReconnectNeeded: () => {
          if (transportRef.current) {
            if (roomStateRef.current) {
              transportRef.current.send('SYNC_REQUEST', { clientId: clientIdRef.current });
            } else {
              sendJoin();
            }
          }
        },
      });

      const joining = transportRef.current;
      let attempts = 0;
      setTimeout(() => {
        if (joining === transportRef.current && !roomStateRef.current) sendJoin();
      }, 80);
      joinRetryIntervalRef.current = setInterval(() => {
        if (++attempts === 10) joining.retryGuestPeer();
        else if (attempts % 2 === 0) joining.connectGuestPeer();
        sendJoin();
      }, 1000);

      joinTimeoutRef.current = setTimeout(() => {
        if (joining === transportRef.current && !roomStateRef.current) {
          const status = joining.getStatus();
          teardownTransport();
          setJoiningState('idle');
          setJoinError(VB.joinFailure(roomId, status));
        }
      }, 22000);
    }

    function handleLeaveRoom() {
      setConfirmEnd(false);
      teardownTransport();
      setScreen('home');
      setRole(null);
      setRoomState(null);
      setJoiningState('idle');
      setJoinError('');
      setTransportStatus({
        channels: [],
        peerConnected: false,
        relayActive: false,
        cloudActive: false,
      });
      try {
        if (global.location.search && global.history && global.history.replaceState) {
          global.history.replaceState({}, '', global.location.pathname);
        }
      } catch (_) {}
    }

    function handleHostUpdateSettings(patch) {
      if (roleRef.current !== 'host') return;
      commitHostState((prev) => {
        const nextSettings = { ...prev.settings, ...patch };
        if(nextSettings.mode==='restaurant')nextSettings.timeLimitSec=0;
        const nextWords = VB.prepareMatchWords(sourceWordsRef.current, nextSettings);
        return {
          ...prev,
          settings: nextSettings,
          words: nextWords,
        };
      });
    }

    function handleGuestToggleReady() {
      if (roleRef.current !== 'guest' || !roomStateRef.current) return;
      const nextReady = !roomStateRef.current.players.guest.ready;
      setRoomState((prev) =>
        prev
          ? {
              ...prev,
              players: {
                ...prev.players,
                guest: { ...prev.players.guest, ready: nextReady },
              },
            }
          : prev
      );
      if (transportRef.current) {
        transportRef.current.send('READY_TOGGLE', { ready: nextReady });
      }
    }

    function handleHostStartGame() {
      if (roleRef.current !== 'host' || !roomStateRef.current) return;
      const st = roomStateRef.current;
      if (st.status !== 'waiting' || !st.players.guest.connected || !st.players.guest.ready) return;
      const matchWords = VB.prepareMatchWords(sourceWordsRef.current, st.settings);

      commitHostState((prev) => ({
        ...prev,
        status: 'countdown', endReason:null,
        world: VB.pickWorld(prev.world),
        castlePlan: st.settings.mode === 'castle' ? VB.castlePlan(matchWords,st.settings.duelLanguage) : null,
        battle: st.settings.mode === 'arena' ? VB.nextDuelRound() : null,
        leaver: null,
        speedBonusWinner: null,
        matchSeq: (prev.matchSeq || 0) + 1,
        words: matchWords,
        players: {
          host: VB.resetPlayerMatchStats(prev.players.host),
          guest: VB.resetPlayerMatchStats(prev.players.guest),
        },
      }));

      runCountdownSequence(() => {
        commitHostState((prev) => ({
          ...prev,
          status: 'playing',
        }));
        startLocalPlayingClock();
      });
    }

    function handleLocalProgress(statsPatch) {
      const current = roomStateRef.current;
      if (!current || current.status !== 'playing') return;

      if (roleRef.current === 'solo') {
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                players: {
                  ...prev.players,
                  host: {
                    ...prev.players.host,
                    ...statsPatch,
                  },
                },
              }
            : prev
        );
        return;
      }

      if (roleRef.current === 'host') {
        commitHostState((prev) => ({
          ...prev,
          players: {
            ...prev.players,
            host: {
              ...prev.players.host,
              ...statsPatch,
            },
          },
        }));
      } else {
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                players: {
                  ...prev.players,
                  guest: { ...prev.players.guest, ...statsPatch },
                },
              }
            : prev
        );
        if (transportRef.current) {
          transportRef.current.send('GUEST_PROGRESS', {...statsPatch, matchSeq:current.matchSeq});
        }
      }
    }

    function handleLocalFinishAll(statsPatch) {
      const current = roomStateRef.current;
      if (!current) return;
      const finishElapsed = Math.round(performance.now() - matchStartPerfRef.current);
      const finalPatch = {
        ...statsPatch,
        elapsedMs: finishElapsed,
        finishedAt: Date.now(),
      };

      if (current.status !== 'playing' || current.players[roleRef.current==='guest'?'guest':'host'].finishedAt) return;
      if (roleRef.current === 'solo') {
        finishSolo(finishElapsed, finalPatch);
        return;
      }

      if (roleRef.current === 'host') {
        commitHostState((prev) => {
          const isSpeedMode = prev.settings.mode === 'speed_typing';
          const hostFinishedFirst = isSpeedMode && !prev.speedBonusWinner;
          const bonus = hostFinishedFirst ? 20 : 0;

          const updatedHost = {
            ...prev.players.host,
            ...finalPatch,
            score: (finalPatch.score || 0) + bonus,
          };
          const bothFinished = Boolean(updatedHost.finishedAt && prev.players.guest.finishedAt);

          if (bothFinished && clockIntervalRef.current) {
            clearInterval(clockIntervalRef.current);
            clockIntervalRef.current = null;
          }

          return {
            ...prev,
            status: bothFinished ? 'finished' : prev.status,
            speedBonusWinner: hostFinishedFirst ? 'host' : prev.speedBonusWinner,
            players: {
              ...prev.players,
              host: updatedHost,
            },
          };
        });
      } else {
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                players: {
                  ...prev.players,
                  guest: { ...prev.players.guest, ...finalPatch },
                },
              }
            : prev
        );
        if (transportRef.current) {
          transportRef.current.send('GUEST_FINISHED', {...finalPatch, matchSeq:current.matchSeq});
        }
      }
    }

    function handleFinishEarlyIfDisconnected() {
      if (roleRef.current === 'solo') {
        setConfirmEnd(true);
      } else if (roleRef.current === 'host') {
        clearTimers();
        commitHostState(prev=>({...prev,status:'finished'}));
      } else {
        clearTimers();
        setRoomState((prev) => (prev ? { ...prev, status: 'finished' } : prev));
      }
    }

    function handleRematch() {
      if (!roomStateRef.current) return;
      if (roleRef.current === 'solo') {
        enterCastle(roomStateRef.current.settings.mode);
        setRoomState((prev) => {
          if (!prev) return prev;
          const matchWords = VB.prepareMatchWords(sourceWordsRef.current, prev.settings);
          return {
            ...prev,
            status: 'countdown',
            world: VB.pickWorld(prev.world),
            soloRecordInfo: null, endReason:null,
            matchSeq: (prev.matchSeq || 0) + 1,
            words: matchWords,
            players: {
              host: {
                ...VB.resetPlayerMatchStats(prev.players.host),
                duel: null,
                castle: null,
                ready: true,
              },
              guest: null,
            },
          };
        });
        runCountdownSequence(() => {
          setRoomState((prev) => (prev ? { ...prev, status: 'playing' } : prev));
          startLocalPlayingClock();
        });
        return;
      }
      if (roleRef.current === 'host') {
        commitHostState((prev) => ({
          ...prev,
          status: 'waiting', castlePlan:null, leaver:null,
          speedBonusWinner: null,
          words: VB.prepareMatchWords(sourceWordsRef.current, prev.settings),
          players: {
            host: {
              ...VB.resetPlayerMatchStats(prev.players.host),
              ready: true,
            },
            guest: {
              ...VB.resetPlayerMatchStats(prev.players.guest),
              ready: prev.players.guest.connected,
            },
          },
        }));
      } else {
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                players: {
                  ...prev.players,
                  guest: { ...prev.players.guest, rematchRequested: true },
                },
              }
            : prev
        );
        if (transportRef.current) {
          transportRef.current.send('REMATCH_REQUEST', {});
        }
      }
    }

    const activeRoomId = roomState ? roomState.roomId : '';
    const remainingMs =
      roomState && roomState.settings && roomState.settings.timeLimitSec > 0
        ? Math.max(0, roomState.settings.timeLimitSec * 1000 - elapsedMs)
        : 0;

    return h(
      VB.PracticeContext.Provider, { value: handleStartSolo },
      h('div', { className: 'min-h-[100dvh] flex flex-col' },
      h(VB.DaySky),
      bankError&&h('p',{role:'alert'},'Không lưu được từ đã học. Kiểm tra dung lượng và quyền lưu dữ liệu trên trình duyệt.'),
      wardrobeOpen && !activeRoomId && h(VB.Wardrobe, {
        look, initialTab:wardrobeOpen==="pet"?"pet":"hero", onSave: setLook, onClose: () => setWardrobeOpen(false),
      }),
      h(VB.Header, {
        look, openWardrobe: () => setWardrobeOpen(true),
        roomId: activeRoomId,
        role,
        transportStatus,
        volume, onVolumeChange:changeVolume,
        onLeaveRoom: roomState?.isSolo && roomState.status==='playing' ? ()=>setConfirmEnd(true) : handleLeaveRoom,
      }),
      feedback && h(VB.AnswerFeedback,{feedback,dismiss:()=>setFeedback(null)}),
      confirmEnd && roomState?.status==='playing' && h(VB.EndDialog,{
        cancel:()=>{ setConfirmEnd(false); requestAnimationFrame(()=>document.querySelector('.vb-answer')?.focus()); },
        confirm:()=>finishSolo(performance.now()-matchStartPerfRef.current,{},'EARLY_EXIT')
      }),
      h(
        'main',
        { className: 'flex-1 pb-8 sm:pb-12' },
        screen === 'home' || !roomState
          ? h(VB.HomeSetup, { look, openWardrobe:()=>setWardrobeOpen(true), openPets:()=>setWardrobeOpen('pet'),
              initialRoomCode,
              onStartSolo: handleStartSolo,
              onCreateRoom: handleCreateRoom,
              onJoinRoom: handleJoinRoom,
              joiningState,
              joinError,
            })
          : roomState.status === 'countdown'
          ? h('section', { className: 'vb-tile-dark vb-ready', role: 'status' },
              h('h1', null, VB.modeTitles[roomState.settings.mode]),
              h('strong', { key: countdownValue, className: 'animate-countdown' }, countdownValue || 'Bắt đầu'),
              h('p', null, roomState.words.length + ' từ')
            )
          : roomState.status === 'waiting'
          ? h(VB.WaitingRoom, {
              transportStatus,
              roomState,
              role,
              sourceWordsCount: sourceWords.length,
              onUpdateSettings: handleHostUpdateSettings,
              onToggleReady: handleGuestToggleReady,
              onStartGame: handleHostStartGame,
            })
          : !roomState.isSolo && roomState.settings.mode === 'arena'
          ? h(VB.TypingDuel, {
              key: roomState.matchSeq, roomState, role, soundEnabled, elapsedMs, remainingMs,
              onAnswer: submitDuelWord, onRematch: handleRematch, onLeave: handleLeaveRoom,
            })
          : roomState.isSolo && roomState.settings.mode === 'arena'
          ? h(VB.Duel, {
              key: roomState.matchSeq, roomState, soundEnabled, elapsedMs, remainingMs,
              onProgress: handleLocalProgress, onFinishAll: handleLocalFinishAll,
              onRematch: handleRematch, onLeave: handleLeaveRoom,
            })
          : roomState.settings.mode === 'castle' && roomState.status === 'playing' &&
            !roomState.players[role==='guest'?'guest':'host'].finishedAt
          ? h(VB.Castle, {
              key: roomState.matchSeq, role, roomState, elapsedMs, remainingMs, soundEnabled, paused:confirmEnd,
              onProgress:handleLocalProgress, onFinishAll:handleLocalFinishAll,
              onFinishEarly:roomState.isSolo?handleFinishEarlyIfDisconnected:handleLeaveRoom,
            })
          : roomState.status === 'playing'
          ? h(VB.GameBoard, {
              feedback, onFeedback:setFeedback,
              key: roomState.matchSeq || 0, roomState, role, elapsedMs, remainingMs, soundEnabled,
              onProgress: handleLocalProgress, onFinishAll: handleLocalFinishAll,
              onFinishEarly: handleFinishEarlyIfDisconnected,
            })
          : h(VB.ResultsScreen, {
              pendingFeedback:!!feedback,
              roomState,
              role,
              onRematch: handleRematch,
              onLeaveRoom: handleLeaveRoom,
            })
      ))
    );
  }

  const rootEl = document.getElementById('root');
  if (rootEl) {
    ReactDOM.createRoot(rootEl).render(h(App));
  }
})(window);
