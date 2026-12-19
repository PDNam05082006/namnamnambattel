(function (VB) {
  const normal = 0.16;
  let track;
  VB.duckMusic = quiet => {
    if (track) track.volume = quiet ? 0.035 : normal;
  };

  VB.MusicButton = function MusicButton() {
    const [enabled, setEnabled] = React.useState(() => !!VB.loadSavedPrefs().music);
    const [failed, setFailed] = React.useState(false);
    const audio = React.useRef(null);

    function toggle(next) {
      VB.savePrefs({ music: next });
      setEnabled(next);
      setFailed(false);
    }

    React.useEffect(() => {
      const player = audio.current;
      if (!enabled) return;
      track = player;
      VB.duckMusic(window.speechSynthesis?.speaking);
      let disposed = false;
      function play() {
        if (document.hidden || !player.paused) return;
        player.play().catch(error => {
          // Retry on a user gesture if autoplay was blocked after a reload.
          if (disposed || error.name === 'NotAllowedError' || error.name === 'AbortError') return;
          toggle(false);
          setFailed(true);
        });
      }
      function visibility() {
        if (document.hidden) player.pause();
        else play();
      }
      play();
      document.addEventListener('click', play);
      document.addEventListener('keydown', play);
      document.addEventListener('visibilitychange', visibility);
      return () => {
        disposed = true;
        document.removeEventListener('click', play);
        document.removeEventListener('keydown', play);
        document.removeEventListener('visibilitychange', visibility);
        player.pause();
        track = null;
      };
    }, [enabled]);

    const label = enabled ? 'Tắt nhạc nền' : 'Bật nhạc nền';
    return VB.h(React.Fragment, null,
      VB.h('audio', { ref: audio, src: './src/audio/call-of-silence.mp3', loop: true, preload: 'none' }),
      VB.h('button', { type: 'button', className: 'vb-btn-secondary vb-music',
        title: failed ? 'Không phát được nhạc. Nhấn để thử lại.' : label + ' · Call of Silence',
        'aria-label': label, 'aria-pressed': enabled, onClick: () => toggle(!enabled),
      }, VB.h(VB.Icon, { name: enabled ? 'music' : 'musicOff', size: 20 })));
  };
})(window.VB);
