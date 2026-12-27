/* Pure Web Audio API Retro GBA SFX Engine (Zero Music, Clean Tactile SFX) */
(function (global) {
  "use strict";

  var ctx = null;
  var muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(type, f0, f1, dur, vol, delay) {
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    }
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  function noise(dur, vol, delay, filterFreq) {
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var sampleCount = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, sampleCount, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    var src = ac.createBufferSource();
    src.buffer = buf;
    var filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq || 900, t0);
    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.1, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.01);
  }

  global.AudioSFX = {
    unlock: function () { ensureCtx(); },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      return muted;
    },
    playCast: function () {
      noise(0.14, 0.11, 0, 1400);
      tone("triangle", 320, 680, 0.13, 0.08, 0);
    },
    playPlop: function () {
      tone("sine", 520, 190, 0.11, 0.14, 0);
      tone("sine", 240, 420, 0.08, 0.09, 0.07);
      noise(0.08, 0.06, 0.02, 700);
    },
    playNibble: function () {
      tone("sine", 360, 260, 0.07, 0.09, 0);
    },
    playStrike: function () {
      tone("square", 660, 880, 0.08, 0.12, 0);
      tone("square", 880, 1180, 0.11, 0.12, 0.08);
      noise(0.16, 0.11, 0.02, 1100);
    },
    playReelTick: function (tension) {
      var freq = 320 + Math.round((tension || 0) * 420);
      tone("square", freq, freq * 0.85, 0.028, 0.055, 0);
    },
    playCatch: function (isPB) {
      var notes = isPB ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
      for (var i = 0; i < notes.length; i++) {
        tone("square", notes[i], notes[i], 0.11, 0.1, i * 0.085);
      }
    },
    playLineSnap: function () {
      tone("sawtooth", 440, 110, 0.25, 0.12, 0);
    },
    playBark: function () {
      tone("square", 460, 620, 0.065, 0.1, 0);
      tone("triangle", 580, 360, 0.07, 0.1, 0.065);
      tone("square", 500, 660, 0.065, 0.09, 0.16);
    },
    playSoftball: function () {
      tone("triangle", 260, 520, 0.09, 0.11, 0);
      tone("triangle", 340, 220, 0.07, 0.08, 0.1);
    },
    playTreat: function () {
      tone("triangle", 587, 880, 0.08, 0.1, 0);
      tone("triangle", 880, 1175, 0.1, 0.1, 0.09);
    },
    playShutter: function () {
      noise(0.05, 0.14, 0, 2400);
      tone("square", 980, 420, 0.05, 0.08, 0.03);
      tone("triangle", 300, 540, 0.14, 0.06, 0.09);
    },
    playStep: function () {
      noise(0.045, 0.07, 0, 520);
    },
    playChirp: function () {
      tone("triangle", 980, 1320, 0.06, 0.09, 0);
      tone("triangle", 1320, 1560, 0.07, 0.08, 0.06);
    },
    playBoatSplash: function () {
      noise(0.11, 0.08, 0, 950);
      tone("sine", 280, 440, 0.08, 0.06, 0);
    }
  };
})(window);
