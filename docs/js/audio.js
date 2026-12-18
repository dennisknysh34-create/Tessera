export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastImpactTime = 0;
    this.lastHapticTime = 0;
    this.tg = window.Telegram && window.Telegram.WebApp;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(val) {
    this.muted = !!val;
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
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

  playThrow() {
    this.haptic("medium");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.14);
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
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.12);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  // Звук и вибрация с ощущением реального веса материала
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

    // 1. Низкочастотный «удар веса» о деревянную столешницу (особенно слышен для Бронзы и Обсидиана)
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

    // 2. Тембр самого материала
    const profiles = {
      wood:     { base: 310,  overtone: 1.5,  q: 3.2,  decay: 0.06,  ring: 0.20, wave: "triangle" },
      bronze:   { base: 520,  overtone: 2.76, q: 11.0, decay: 0.16,  ring: 0.28, wave: "sine" },
      ruby:     { base: 1680, overtone: 2.15, q: 14.0, decay: 0.11,  ring: 0.24, wave: "sine" },
      obsidian: { base: 840,  overtone: 1.82, q: 9.0,  decay: 0.10,  ring: 0.26, wave: "sine" },
      aether:   { base: 1180, overtone: 1.5,  q: 15.0, decay: 0.22,  ring: 0.22, wave: "sine" }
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

    // Обертон для металла, самоцвета и эфира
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

    // Короткий щелчок контакта
    const nLen = Math.floor(this.ctx.sampleRate * 0.03);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.32));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = nBuf;

    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = isWall ? 680 : Math.min(3200, freq * 1.45);
    filt.Q.value = Math.max(1.0, p.q * 0.35);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(norm * 0.13, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    noise.connect(filt);
    filt.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
  }

  _playChord(notes, step = 0.055, vol = 0.075, dur = 0.36, type = "sine") {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const start = now + idx * step;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  playSettle(hasCrit = false, comboCount = 0, bigMult = false) {
    if (bigMult || hasCrit || comboCount >= 2) this.haptic("success");
    else this.haptic("light");

    if (bigMult) {
      this._playChord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.04, 0.09, 0.52, "triangle");
    } else if (hasCrit) {
      this._playChord([523.25, 659.25, 783.99, 1046.5], 0.045, 0.085, 0.42, "sine");
    } else if (comboCount > 0) {
      this._playChord([440, 554.37, 659.25], 0.045, 0.065, 0.3, "sine");
    } else {
      this._playChord([349.23, 440], 0.04, 0.045, 0.2, "sine");
    }
  }

  playRoundWin() {
    this.haptic("success");
    this._playChord([392.0, 493.88, 587.33, 783.99, 987.77], 0.065, 0.09, 0.55, "triangle");
  }

  playVictory() {
    this.haptic("success");
    this._playChord([261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5], 0.075, 0.095, 0.85, "triangle");
  }

  playUpgrade() {
    this.haptic("medium");
    this._playChord([587.33, 880.0], 0.05, 0.08, 0.34, "triangle");
  }

  playAscend() {
    this.haptic("heavy");
    this._playChord([293.66, 440.0, 587.33, 880.0, 1174.66], 0.06, 0.09, 0.72, "sine");
  }

  playGameOver() {
    this.haptic("error");
    this._playChord([329.63, 293.66, 246.94, 196.0], 0.11, 0.08, 0.48, "sawtooth");
  }
}
