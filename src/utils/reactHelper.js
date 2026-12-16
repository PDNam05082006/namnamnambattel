(function (global) {
  const VB = (global.VB = global.VB || {});

  /**
   * Ergonomic wrapper around React.createElement allowing omitted props objects.
   */
  VB.h = function h(type, props, ...children) {
    if (props === null || props === undefined) {
      return React.createElement(type, null, ...children);
    }
    if (
      typeof props === 'object' &&
      !Array.isArray(props) &&
      !React.isValidElement(props)
    ) {
      return React.createElement(type, props, ...children);
    }
    return React.createElement(type, null, props, ...children);
  };

  /**
   * Celebratory confetti burst using canvas-confetti with graceful fallback.
   */
  VB.fireConfetti = function fireConfetti() {
    if (typeof global.confetti === 'function') {
      try {
        global.confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.6 },
        });
        setTimeout(() => {
          global.confetti({
            particleCount: 45,
            angle: 60,
            spread: 55,
            origin: { x: 0.1, y: 0.65 },
          });
          global.confetti({
            particleCount: 45,
            angle: 120,
            spread: 55,
            origin: { x: 0.9, y: 0.65 },
          });
        }, 250);
        return;
      } catch (_) {
        // Ignore confetti errors
      }
    }
  };
})(window);
