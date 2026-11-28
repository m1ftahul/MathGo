/* audio.js — kesan bunyi ringkas guna WebAudio (tiada fail audio luar) */
(function (root) {
  'use strict';

  var ctx = null;
  var enabled = true;

  function ensureCtx() {
    if (ctx) {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return ctx;
    }
    var Ctor = root.AudioContext || root.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch (err) {
      ctx = null;
    }
    return ctx;
  }

  /** Satu nada pendek dengan envelope lembut supaya tiada bunyi 'klik'. */
  function tone(freq, startOffset, duration, type, gainPeak) {
    var ac = ensureCtx();
    if (!ac) return;

    var t0 = ac.currentTime + startOffset;
    var osc = ac.createOscillator();
    var gain = ac.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    var peak = gainPeak === undefined ? 0.18 : gainPeak;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function play(fn) {
    if (!enabled) return;
    try {
      fn();
    } catch (err) {
      /* jangan biarkan ralat audio mematikan permainan */
    }
  }

  var api = {
    setEnabled: function (on) {
      enabled = !!on;
    },
    isEnabled: function () {
      return enabled;
    },

    /** Panggil pada interaksi pengguna pertama supaya AudioContext dibenarkan. */
    unlock: function () {
      if (!enabled) return;
      ensureCtx();
    },

    correct: function () {
      play(function () {
        tone(523.25, 0, 0.12);      // C5
        tone(659.25, 0.09, 0.16);   // E5
      });
    },

    wrong: function () {
      play(function () {
        tone(180, 0, 0.18, 'square', 0.12);
        tone(140, 0.1, 0.2, 'square', 0.1);
      });
    },

    levelUp: function () {
      play(function () {
        tone(523.25, 0, 0.12);      // C5
        tone(659.25, 0.1, 0.12);    // E5
        tone(783.99, 0.2, 0.12);    // G5
        tone(1046.5, 0.3, 0.28);    // C6
      });
    },

    tick: function () {
      play(function () {
        tone(880, 0, 0.05, 'triangle', 0.08);
      });
    },

    finish: function () {
      play(function () {
        tone(659.25, 0, 0.14);
        tone(523.25, 0.13, 0.24);
      });
    },

    tap: function () {
      play(function () {
        tone(440, 0, 0.05, 'triangle', 0.06);
      });
    }
  };

  root.MathGo = root.MathGo || {};
  root.MathGo.audio = api;
})(window);
