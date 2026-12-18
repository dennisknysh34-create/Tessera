export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastImpactTime = 0;
    this.lastHapticTime = 0;
    this.lastVoiceTime = 0;
    this.tg = window.Telegram && window.Telegram.WebApp;
    this.currentChapter = 1;
    this.ambientTimer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.muted && !this.ambientTimer) {
      this._scheduleAmbientTick();
    }
  }

  setMuted(val) {
    this.muted = !!val;
    if (this.muted) {
      clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    } else if (this.ctx && !this.ambientTimer) {
      this._scheduleAmbientTick();
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setChapterAmbient(chapterId) {
    this.currentChapter = chapterId;
  }

  // Настоящий событийный эмбиент без гула и белого шума:
  // треск очага и редкие щипки лютни, капли воды в склепе, удары молота в кузне, астральные колокольчики
  _scheduleAmbientTick() {
    clearTimeout(this.ambientTimer);
    if (this.muted || !this.ctx) {
      this.ambientTimer = null;
      return;
    }
    const delay = 1400 + Math.random() * 2400;
    this.ambientTimer = setTimeout(() => {
      this.ambientTimer = null;
      if (!document.hidden && !this.muted && this.ctx && this.ctx.state === "running") {
        this._playAmbientEvent(this.currentChapter);
      }
      this._scheduleAmbientTick();
    }, delay);
  }

  _playAmbientEvent(ch) {
    const now = this.ctx.currentTime;
    if (ch === 1) {
      // Таверна: либо мягкий треск камина, либо редкий приглушённый щипок лютни (D-минор)
      if (Math.random() < 0.65) {
        this._playCrackle(now, 0.045);
      } else {
        const luteNotes = [293.66, 329.63, 349.23, 440.0, 523.25];
        const f = luteNotes[Math.floor(Math.random() * luteNotes.length)];
        this._playPluck(now, f, 0.032, 0.65);
      }
    } else if (ch === 2) {
      // Катакомбы: капля воды с коротким эхом
      const base = 780 + Math.random() * 420;
      this._playWaterDrop(now, base, 0.038);
      this._playWaterDrop(now + 0.24, base * 0.98, 0.015);
    } else if (ch === 3) {
      // Кузня: далёкий металлический звон наковальни или искра горна
      if (Math.random() < 0.45) {
        this._playAnvil(now, 0.034);
      } else {
        this._playCrackle(now, 0.055);
      }
    } else if (ch === 4) {
      // Чертоги Пепла: треск углей + редкий глубокий вздох жара
      this._playCrackle(now, 0.055);
      if (Math.random() < 0.35) {
        this._playCrackle(now + 0.12, 0.038);
      }
    } else if (ch === 5) {
      // Перевёрнутая Башня: хрустальные колокольчики (минорная пентатоника)
      const chimes = [587.33, 698.46, 880.0, 1046.5, 1174.66];
      const f = chimes[Math.floor(Math.random() * chimes.length)];
      this._playChime(now, f, 0.026, 1.15);
    } else {
      // Стол Архитектора: тихий стук карманных часов + стеклянный обертон
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.02);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.028, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.028);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.035);
      if (Math.random() < 0.45) {
        const notes = [523.25, 622.25, 783.99, 932.33];
        this._playChime(now + 0.08, notes[Math.floor(Math.random() * notes.length)], 0.022, 1.3);
      }
    }
  }

  _playCrackle(now, vol) {
    const len = Math.floor(this.ctx.sampleRate * 0.018);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = 1800 + Math.random() * 1400;
    filt.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
    src.connect(filt); filt.connect(g); g.connect(this.ctx.destination);
    src.start(now);
  }

  _playPluck(now, freq, vol, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(freq * 3.2, now);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.1, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(lp); lp.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  _playWaterDrop(now, freq, vol) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.065);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.1);
  }

  _playAnvil(now, vol) {
    [740, 1185, 1940].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * (0.97 + Math.random() * 0.06), now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.55 / (idx * 0.5 + 1));
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.6);
    });
  }

  _playChime(now, freq, vol, dur) {
    [1, 2.01].forEach((mul, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * mul, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(vol / (idx + 1), now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.03);
    });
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

  // Голос Мастера Подземелий (тёплый бархатный тембр для слогов при печати)
  playDMSyllable(mood = "narrative", charCode = 65) {
    const nowMs = performance.now();
    if (this.muted || !this.ctx || nowMs - this.lastVoiceTime < 44) return;
    this.lastVoiceTime = nowMs;

    const profiles = {
      narrative: { f0: 118, span: 22, formant: 620, q: 4.5, dur: 0.052, vol: 0.044, wave: "sawtooth" },
      mock:      { f0: 146, span: 36, formant: 890, q: 5.5, dur: 0.048, vol: 0.042, wave: "triangle" },
      hype:      { f0: 156, span: 34, formant: 940, q: 4.2, dur: 0.056, vol: 0.048, wave: "sawtooth" },
      boss:      { f0: 88,  span: 16, formant: 460, q: 6.0, dur: 0.068, vol: 0.054, wave: "sawtooth" },
      awe:       { f0: 132, span: 40, formant: 1120, q: 7.0, dur: 0.064, vol: 0.046, wave: "triangle" }
    };
    const p = profiles[mood] || profiles.narrative;
    const now = this.ctx.currentTime;
    const hash = ((charCode * 37) % 17) / 17;
    const pitch = p.f0 + (hash - 0.5) * p.span;

    const osc = this.ctx.createOscillator();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * (mood === "mock" ? 1.09 : 0.92), now + p.dur);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(p.formant * (0.85 + hash * 0.35), now);
    bp.Q.value = p.q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(p.vol, now + 0.011);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);

    osc.connect(bp); bp.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + p.dur + 0.01);
  }

  playThrow() {
    this.haptic("medium");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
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
    filter.frequency.exponentialRampToValueAtTime(1320, now + 0.10);
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.145, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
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
      const startFreq = 108 - thudWeight * 36;
      const endFreq = 42 - thudWeight * 12;
      subOsc.frequency.setValueAtTime(startFreq, now);
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + 0.095);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(Math.min(0.44, norm * thudWeight * 0.44), now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
      subOsc.connect(subGain); subGain.connect(this.ctx.destination);
      subOsc.start(now); subOsc.stop(now + 0.115);
    }

    const profiles = {
      wood:       { base: 310,  overtone: 1.5,  decay: 0.06, ring: 0.20, wave: "triangle" },
      iron:       { base: 540,  overtone: 2.72, decay: 0.15, ring: 0.28, wave: "sine" },
      obsidian:   { base: 820,  overtone: 1.82, decay: 0.10, ring: 0.26, wave: "sine" },
      meteor:     { base: 420,  overtone: 2.35, decay: 0.19, ring: 0.30, wave: "sine" },
      amber:      { base: 980,  overtone: 1.65, decay: 0.07, ring: 0.22, wave: "triangle" },
      ruby:       { base: 1680, overtone: 2.15, decay: 0.11, ring: 0.24, wave: "sine" },
      bloodstone: { base: 1120, overtone: 1.94, decay: 0.12, ring: 0.26, wave: "sine" },
      quartz:     { base: 1480, overtone: 2.40, decay: 0.14, ring: 0.23, wave: "sine" },
      aether:     { base: 1240, overtone: 1.50, decay: 0.22, ring: 0.22, wave: "sine" },
      astral:     { base: 1580, overtone: 1.498,decay: 0.26, ring: 0.24, wave: "sine" }
    };
    const p = profiles[material] || profiles.wood;
    const freq = (isWall ? p.base * 0.84 : p.base) * (0.90 + Math.random() * 0.22);

    const osc = this.ctx.createOscillator();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (material === "aether" || material === "astral" ? 1.07 : 0.72), now + p.decay);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(Math.max(0.015, norm * p.ring), now);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);
    osc.connect(oscGain); oscGain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + p.decay + 0.015);

    if (material !== "wood" && norm > 0.2) {
      const ov = this.ctx.createOscillator();
      ov.type = "sine";
      ov.frequency.setValueAtTime(freq * p.overtone, now);
      const ovGain = this.ctx.createGain();
      ovGain.gain.setValueAtTime(norm * p.ring * 0.34, now);
      ovGain.gain.exponentialRampToValueAtTime(0.0006, now + p.decay * 0.85);
      ov.connect(ovGain); ovGain.connect(this.ctx.destination);
      ov.start(now); ov.stop(now + p.decay + 0.01);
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
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(start); osc.stop(start + dur + 0.02);
    });
  }

  playHit(isCrit = false, isCrush = false) {
    this.haptic(isCrit || isCrush ? "heavy" : "light");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isCrit ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(isCrush ? 128 : isCrit ? 220 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + (isCrush ? 0.18 : 0.11));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isCrush ? 0.22 : isCrit ? 0.14 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isCrush ? 0.19 : 0.12));
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.21);
    if (isCrit) this._playChord([659.25, 987.77, 1318.5], 0.03, 0.06, 0.28, "sine");
  }

  playExplodeCrit() {
    this.haptic("heavy");
    this._playChord([440, 659.25, 880, 1318.5], 0.025, 0.075, 0.36, "sawtooth");
  }

  playLightning() {
    this.haptic("heavy");
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.setValueAtTime(1800, now);
    filt.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filt); filt.connect(g); g.connect(this.ctx.destination);
    noise.start(now);
    this._playChord([880, 1174.66, 1760], 0.025, 0.06, 0.32, "sawtooth");
  }

  playBossAttack() {
    this.haptic("error");
    this._playChord([164.81, 146.83, 110.0], 0.08, 0.12, 0.45, "sawtooth");
  }

  playKill(isBoss = false) {
    this.haptic("success");
    if (isBoss) this._playChord([392.0, 493.88, 587.33, 783.99, 1046.5], 0.06, 0.09, 0.65, "triangle");
    else this._playChord([987.77, 1318.51, 1567.98], 0.04, 0.06, 0.25, "sine");
  }

  playUpgrade() {
    this.haptic("medium");
    this._playChord([523.25, 783.99], 0.045, 0.075, 0.3, "triangle");
  }

  playEvent() {
    this.haptic("medium");
    this._playChord([392.0, 466.16, 587.33], 0.06, 0.065, 0.42, "triangle");
  }

  playAscend() {
    this.haptic("heavy");
    this._playChord([293.66, 440.0, 587.33, 880.0, 1174.66], 0.06, 0.09, 0.78, "sine");
  }
}
