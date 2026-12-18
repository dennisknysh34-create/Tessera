export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastImpactTime = 0;
    this.lastHapticTime = 0;
    this.lastVoiceTime = 0;
    this.tg = window.Telegram && window.Telegram.WebApp;
    this.ambientNodes = null;
    this.currentChapter = 1;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.muted && !this.ambientNodes) {
      this._startAmbient();
    }
  }

  setMuted(val) {
    this.muted = !!val;
    this._updateAmbientGain();
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._updateAmbientGain();
    return this.muted;
  }

  setChapterAmbient(chapterId) {
    this.currentChapter = chapterId;
    if (!this.ambientNodes || !this.ctx) return;
    const freqs = { 1: 73.4, 2: 65.4, 3: 55.0, 4: 61.7, 5: 82.4, 6: 98.0 };
    const base = freqs[chapterId] || 73.4;
    const now = this.ctx.currentTime;
    this.ambientNodes.osc1.frequency.setTargetAtTime(base, now, 0.8);
    this.ambientNodes.osc2.frequency.setTargetAtTime(base * 1.498, now, 0.8);
    this.ambientNodes.filt.frequency.setTargetAtTime(chapterId >= 5 ? 360 : 210, now, 0.8);
  }

  _startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.value = 73.4;
      osc2.frequency.value = 110.0;

      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 210;

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.018;

      osc1.connect(filt);
      osc2.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start();
      osc2.start();
      this.ambientNodes = { osc1, osc2, filt, gain };
      this.setChapterAmbient(this.currentChapter);
    } catch (_) {}
  }

  _updateAmbientGain() {
    if (!this.ambientNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.ambientNodes.gain.gain.setTargetAtTime(this.muted ? 0 : 0.018, now, 0.15);
  }

  haptic(type = "light") {
    const now = performance.now();
    if (now - this.lastHapticTime < 38) return;
    this.lastHapticTime = now;
    if (!this.tg || !this.tg.HapticFeedback) return;
    try {
      if (type === "success" || type === "warning" || type === "error") {
        this.tg.HapticFeedback.notificationOccurred(type);
      } else {
        this.tg.HapticFeedback.impactOccurred(type);
      }
    } catch (_) {}
  }

  // Процедурный голос Мастера Подземелий (как в классических RPG / Inscryption)
  playDMSyllable(mood = "narrative", charCode = 65) {
    const nowMs = performance.now();
    if (this.muted || !this.ctx || nowMs - this.lastVoiceTime < 46) return;
    this.lastVoiceTime = nowMs;

    const profiles = {
      narrative: { f0: 118, span: 22, formant: 620, q: 4.5, dur: 0.055, vol: 0.042, wave: "sawtooth" },
      mock:      { f0: 148, span: 36, formant: 880, q: 5.5, dur: 0.050, vol: 0.040, wave: "triangle" },
      hype:      { f0: 158, span: 34, formant: 950, q: 4.2, dur: 0.058, vol: 0.046, wave: "sawtooth" },
      boss:      { f0: 88,  span: 16, formant: 460, q: 6.0, dur: 0.070, vol: 0.052, wave: "sawtooth" },
      awe:       { f0: 132, span: 40, formant: 1120, q: 7.0, dur: 0.068, vol: 0.044, wave: "triangle" }
    };
    const p = profiles[mood] || profiles.narrative;
    const now = this.ctx.currentTime;
    const hash = ((charCode * 37) % 17) / 17;
    const pitch = p.f0 + (hash - 0.5) * p.span;

    const osc = this.ctx.createOscillator();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * (mood === "mock" ? 1.08 : 0.92), now + p.dur);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(p.formant * (0.85 + hash * 0.35), now);
    bp.Q.value = p.q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(p.vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + p.dur + 0.01);
  }

  playThrow(isAuto = false) {
    if (!isAuto) this.haptic("medium");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.13);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(1320, now + 0.11);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isAuto ? 0.075 : 0.145, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playImpact(speed, material = "wood", isWall = false, thudWeight = 0.25) {
    const nowMs = performance.now();
    if (speed < 0.75 || nowMs - this.lastImpactTime < 30) return;
    this.lastImpactTime = nowMs;

    const norm = Math.min(1, (speed - 0.5) / 11.0);
    const heavyScore = norm * (0.45 + thudWeight * 0.85);
    if (heavyScore > 0.72) this.haptic("heavy");
    else if (heavyScore > 0.36) this.haptic("medium");
    else if (norm > 0.28) this.haptic("light");

    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (thudWeight >= 0.35 && norm > 0.12) {
      const subOsc = this.ctx.createOscillator();
      subOsc.type = "sine";
      const startFreq = 105 - thudWeight * 34;
      const endFreq = 42 - thudWeight * 12;
      subOsc.frequency.setValueAtTime(startFreq, now);
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(26, endFreq), now + 0.095);

      const subGain = this.ctx.createGain();
      const subVol = Math.min(0.42, norm * thudWeight * 0.44);
      subGain.gain.setValueAtTime(subVol, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);

      subOsc.connect(subGain);
      subGain.connect(this.ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.115);
    }

    const profiles = {
      wood:     { base: 310,  overtone: 1.5,  q: 3.2,  decay: 0.06, ring: 0.20, wave: "triangle" },
      bronze:   { base: 520,  overtone: 2.76, q: 11.0, decay: 0.16, ring: 0.28, wave: "sine" },
      ruby:     { base: 1680, overtone: 2.15, q: 14.0, decay: 0.11, ring: 0.24, wave: "sine" },
      obsidian: { base: 840,  overtone: 1.82, q: 9.0,  decay: 0.10, ring: 0.26, wave: "sine" },
      aether:   { base: 1180, overtone: 1.5,  q: 15.0, decay: 0.22, ring: 0.22, wave: "sine" }
    };
    const p = profiles[material] || profiles.wood;
    const pitchJitter = 0.90 + Math.random() * 0.22;
    const freq = (isWall ? p.base * 0.82 : p.base) * pitchJitter;

    const osc = this.ctx.createOscillator();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (material === "aether" ? 1.06 : 0.72), now + p.decay);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(Math.max(0.015, norm * p.ring), now);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + p.decay + 0.015);

    if (material !== "wood" && norm > 0.2) {
      const ov = this.ctx.createOscillator();
      ov.type = "sine";
      ov.frequency.setValueAtTime(freq * p.overtone, now);
      const ovGain = this.ctx.createGain();
      ovGain.gain.setValueAtTime(norm * p.ring * 0.36, now);
      ovGain.gain.exponentialRampToValueAtTime(0.0006, now + p.decay * 0.85);
      ov.connect(ovGain);
      ovGain.connect(this.ctx.destination);
      ov.start(now);
      ov.stop(now + p.decay + 0.01);
    }
  }

  _playChord(notes, step = 0.05, vol = 0.072, dur = 0.34, type = "sine") {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const start = now + idx * step;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  playHit(isCrit = false, isCrush = false) {
    this.haptic(isCrit || isCrush ? "heavy" : "light");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isCrit ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(isCrush ? 130 : isCrit ? 220 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (isCrush ? 0.18 : 0.11));

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isCrush ? 0.22 : isCrit ? 0.14 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isCrush ? 0.19 : 0.12));

    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    if (isCrit) {
      this._playChord([659.25, 987.77, 1318.5], 0.03, 0.06, 0.28, "sine");
    }
  }

  playLightning() {
    this.haptic("heavy");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.26);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filt = this.ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.setValueAtTime(1800, now);
    filt.frequency.exponentialRampToValueAtTime(220, now + 0.24);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filt);
    filt.connect(g);
    g.connect(this.ctx.destination);
    noise.start(now);

    this._playChord([880, 1174.66, 1760], 0.025, 0.065, 0.35, "sawtooth");
  }

  playBossAttack() {
    this.haptic("error");
    this._playChord([164.81, 146.83, 110.0], 0.08, 0.12, 0.45, "sawtooth");
  }

  playKill(isBoss = false) {
    this.haptic("success");
    if (isBoss) {
      this._playChord([392.0, 493.88, 587.33, 783.99, 1046.5], 0.06, 0.09, 0.65, "triangle");
    } else {
      this._playChord([987.77, 1318.51, 1567.98], 0.04, 0.062, 0.26, "sine");
    }
  }

  playUpgrade() {
    this.haptic("medium");
    this._playChord([523.25, 783.99], 0.045, 0.075, 0.3, "triangle");
  }

  playAscend() {
    this.haptic("heavy");
    this._playChord([293.66, 440.0, 587.33, 880.0, 1174.66], 0.06, 0.09, 0.78, "sine");
  }
}
