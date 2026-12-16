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

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  haptic(type = "light") {
    const now = performance.now();
    if (now - this.lastHapticTime < 45) return;
    this.lastHapticTime = now;
    if (!this.tg || !this.tg.HapticFeedback) return;
    try {
      if (type === "success") {
        this.tg.HapticFeedback.notificationOccurred("success");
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
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playImpact(speed, material = "wood", isWall = false) {
    const nowMs = performance.now();
    if (speed < 0.7 || nowMs - this.lastImpactTime < 34) return;
    this.lastImpactTime = nowMs;

    const norm = Math.min(1, (speed - 0.5) / 8.5);
    if (norm > 0.35) this.haptic(norm > 0.75 ? "medium" : "light");
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const profiles = {
      wood: { base: 290, q: 3.5, decay: 0.065, ring: 0.22 },
      bronze: { base: 860, q: 9.0, decay: 0.13, ring: 0.32 },
      ruby: { base: 1420, q: 11.0, decay: 0.11, ring: 0.28 },
      obsidian: { base: 1080, q: 7.5, decay: 0.09, ring: 0.25 }
    };
    const p = profiles[material] || profiles.wood;
    const pitchJitter = 0.88 + Math.random() * 0.26;
    const freq = (isWall ? p.base * 0.78 : p.base) * pitchJitter;

    // Короткий щелчок удара
    const osc = this.ctx.createOscillator();
    osc.type = material === "wood" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + p.decay);

    const oscGain = this.ctx.createGain();
    const vol = Math.max(0.02, norm * p.ring);
    oscGain.gain.setValueAtTime(vol, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + p.decay + 0.01);

    // Приглушённый шум контакта
    const nLen = Math.floor(this.ctx.sampleRate * 0.035);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = nBuf;

    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = isWall ? 750 : freq * 1.4;
    filt.Q.value = p.q * 0.4;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(norm * 0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noise.connect(filt);
    filt.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
  }

  playSettle(hasCrit = false) {
    if (hasCrit) this.haptic("success");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = hasCrit ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 523.25];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(hasCrit ? 0.085 : 0.045, now + idx * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.045 + (hasCrit ? 0.42 : 0.22));

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.45);
    });
  }
}
