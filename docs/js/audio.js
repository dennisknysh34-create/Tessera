// Частоты нот для тёмно-фэнтезийных гармоний (D minor / A minor / Phrygian)
const NOTE = {
  A1: 55.00, Bb1: 58.27, C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, G2: 98.00,
  A2: 110.00, Bb2: 116.54, C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00,
  A3: 220.00, Bb3: 233.08, C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.00,
  A4: 440.00, Bb4: 466.16, C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
};

// Три полноценные музыкальные темы (по 32 шага = 4 такта 8/8, плавная циклическая мелодия)
const TRACKS = {
  // Тёплая меланхоличная таверна / Застава (в духе Тристрама и Дома Аида, D-минор)
  hub: {
    stepMs: 390,
    chords: [
      { bass: NOTE.D2, pad: [NOTE.D3, NOTE.A3, NOTE.F4] },
      { bass: NOTE.Bb1, pad: [NOTE.Bb2, NOTE.F3, NOTE.D4] },
      { bass: NOTE.G2, pad: [NOTE.G2, NOTE.D3, NOTE.Bb3] },
      { bass: NOTE.A1, pad: [NOTE.A2, NOTE.E3, NOTE.Cs4] }
    ],
    arp: [
      NOTE.D3, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.E4, NOTE.D4, NOTE.A3, NOTE.F3,
      NOTE.Bb2, NOTE.F3, NOTE.Bb3, NOTE.D4, NOTE.C4, NOTE.Bb3, NOTE.F3, NOTE.D3,
      NOTE.G2, NOTE.D3, NOTE.G3, NOTE.Bb3, NOTE.A3, NOTE.G3, NOTE.D3, NOTE.Bb2,
      NOTE.A2, NOTE.E3, NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.Cs4, NOTE.A3, NOTE.E3
    ],
    lead: [
      NOTE.A4, 0, 0, NOTE.G4, NOTE.F4, 0, NOTE.E4, 0,
      NOTE.F4, 0, 0, NOTE.D4, 0, 0, 0, 0,
      NOTE.G4, 0, NOTE.F4, NOTE.E4, NOTE.D4, 0, NOTE.F4, 0,
      NOTE.E4, 0, 0, NOTE.Cs4, NOTE.A3, 0, 0, 0
    ]
  },
  // Подземелье: напряжённый мрачный грув (D-минор / Фригийский оттенок)
  dungeon: {
    stepMs: 310,
    chords: [
      { bass: NOTE.D2, pad: [NOTE.D3, NOTE.A3] },
      { bass: NOTE.Eb2, pad: [NOTE.Eb3, NOTE.Bb3] },
      { bass: NOTE.C2, pad: [NOTE.C3, NOTE.G3] },
      { bass: NOTE.A1, pad: [NOTE.A2, NOTE.E3] }
    ],
    arp: [
      NOTE.D3, NOTE.A3, NOTE.F3, NOTE.A3, NOTE.D4, NOTE.A3, NOTE.F3, NOTE.E3,
      NOTE.Eb3, NOTE.Bb3, NOTE.G3, NOTE.Bb3, NOTE.D4, NOTE.Bb3, NOTE.G3, NOTE.F3,
      NOTE.C3, NOTE.G3, NOTE.E3, NOTE.G3, NOTE.C4, NOTE.G3, NOTE.E3, NOTE.D3,
      NOTE.A2, NOTE.E3, NOTE.Cs3, NOTE.E3, NOTE.A3, NOTE.G3, NOTE.F3, NOTE.E3
    ],
    lead: [
      0, 0, NOTE.F4, 0, NOTE.E4, 0, NOTE.D4, 0,
      0, 0, NOTE.G4, 0, NOTE.F4, 0, NOTE.Eb4, 0,
      0, 0, NOTE.E4, 0, NOTE.D4, 0, NOTE.C4, 0,
      NOTE.Cs4, 0, NOTE.E4, 0, NOTE.A4, 0, 0, 0
    ]
  },
  // Босс: собранный пульсирующий минор
  boss: {
    stepMs: 245,
    chords: [
      { bass: NOTE.D2, pad: [NOTE.D3, NOTE.F3, NOTE.A3] },
      { bass: NOTE.C2, pad: [NOTE.C3, NOTE.G3, NOTE.Bb3] },
      { bass: NOTE.Bb1, pad: [NOTE.Bb2, NOTE.F3, NOTE.A3] },
      { bass: NOTE.A1, pad: [NOTE.A2, NOTE.E3, NOTE.Cs4] }
    ],
    arp: [
      NOTE.D3, NOTE.D4, NOTE.A3, NOTE.F3, NOTE.D3, NOTE.A3, NOTE.F4, NOTE.E4,
      NOTE.C3, NOTE.C4, NOTE.G3, NOTE.E3, NOTE.C3, NOTE.G3, NOTE.E4, NOTE.D4,
      NOTE.Bb2, NOTE.Bb3, NOTE.F3, NOTE.D3, NOTE.Bb2, NOTE.F3, NOTE.D4, NOTE.C4,
      NOTE.A2, NOTE.A3, NOTE.E3, NOTE.Cs3, NOTE.A2, NOTE.Cs4, NOTE.E4, NOTE.G4
    ],
    lead: [
      NOTE.D5, 0, NOTE.A4, 0, NOTE.F4, NOTE.G4, NOTE.A4, 0,
      NOTE.C5, 0, NOTE.G4, 0, NOTE.E4, NOTE.F4, NOTE.G4, 0,
      NOTE.Bb4, 0, NOTE.F4, 0, NOTE.D4, NOTE.E4, NOTE.F4, 0,
      NOTE.A4, 0, NOTE.Cs5, 0, NOTE.E5, 0, NOTE.A4, 0
    ]
  }
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicBus = null;
    this.delayNode = null;
    this.sfxMuted = false;
    this.musicMuted = false;

    this.currentTheme = "hub";
    this.seqTimer = null;
    this.seqStep = 0;

    this.lastImpactTime = 0;
    this.lastHapticTime = 0;
    this.lastVoiceTime = 0;
    this.tg = window.Telegram && window.Telegram.WebApp;

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this._stopSequencer();
      } else if (this.ctx && !this.musicMuted) {
        this._startSequencer();
      }
    });
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._buildMusicBus();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicMuted && !this.seqTimer && !document.hidden) {
      this._startSequencer();
    }
  }

  _buildMusicBus() {
    // Общая шина музыки с тёплым фильтром и мягким эхо-ревербом (создаёт атмосферу зала/таверны)
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicMuted ? 0 : 0.42;

    const warmLP = this.ctx.createBiquadFilter();
    warmLP.type = "lowpass";
    warmLP.frequency.value = 2100;

    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.28;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.26;

    this.musicBus.connect(warmLP);
    warmLP.connect(this.ctx.destination);
    warmLP.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(this.ctx.destination);
    this.delayNode = delay;
  }

  setAudioState({ sfxMuted, musicMuted }) {
    if (typeof sfxMuted === "boolean") this.sfxMuted = sfxMuted;
    if (typeof musicMuted === "boolean") this.musicMuted = musicMuted;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicMuted ? 0 : 0.42, this.ctx.currentTime, 0.12);
    }
    if (this.musicMuted) this._stopSequencer();
    else if (this.ctx && !this.seqTimer && !document.hidden) this._startSequencer();
  }

  toggleMuteAll() {
    const nextMuted = !(this.sfxMuted && this.musicMuted);
    this.setAudioState({ sfxMuted: nextMuted, musicMuted: nextMuted });
    return nextMuted;
  }

  toggleMusic() {
    this.setAudioState({ musicMuted: !this.musicMuted });
    return this.musicMuted;
  }

  setMusicTheme(theme) {
    if (!TRACKS[theme]) theme = "hub";
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    this.seqStep = 0;
    if (this.seqTimer) {
      this._stopSequencer();
      if (!this.musicMuted && this.ctx && !document.hidden) this._startSequencer();
    }
  }

  _startSequencer() {
    if (this.seqTimer || this.musicMuted || !this.ctx || !this.musicBus) return;
    const tick = () => {
      if (this.musicMuted || document.hidden || !this.ctx || this.ctx.state !== "running") {
        this.seqTimer = null;
        return;
      }
      const tr = TRACKS[this.currentTheme] || TRACKS.hub;
      const step = this.seqStep % 32;
      const now = this.ctx.currentTime;

      // 1. На начале каждого такта (шаг 0, 8, 16, 24) — тёплая виолончель / пэд
      if (step % 8 === 0) {
        const ch = tr.chords[Math.floor(step / 8) % tr.chords.length];
        const barSec = (tr.stepMs * 8) / 1000;
        this._playCelloNote(now, ch.bass, barSec * 0.96, this.currentTheme === "boss" ? 0.12 : 0.095);
        ch.pad.forEach((pf) => this._playPadNote(now, pf, barSec * 0.92, 0.036));
      }

      // 2. Перебор лютни / акустической арфы
      const arpFreq = tr.arp[step];
      if (arpFreq) {
        this._playLutePluck(now, arpFreq, this.currentTheme === "boss" ? 0.078 : 0.068, (tr.stepMs * 2.4) / 1000);
      }

      // 3. Мелодический голос (появляется мягко и читаемо)
      const leadFreq = tr.lead[step];
      if (leadFreq) {
        this._playLeadBell(now, leadFreq, this.currentTheme === "hub" ? 0.048 : 0.056, (tr.stepMs * 3.0) / 1000);
      }

      // 4. Лёгкий глухой бочковой пульс на теме Босса
      if (this.currentTheme === "boss" && (step % 4 === 0 || step % 8 === 6)) {
        this._playSoftDrum(now, step % 8 === 0 ? 0.11 : 0.065);
      }

      this.seqStep = (this.seqStep + 1) % 32;
      this.seqTimer = setTimeout(tick, tr.stepMs);
    };
    this.seqTimer = setTimeout(tick, 120);
  }

  _stopSequencer() {
    if (this.seqTimer) {
      clearTimeout(this.seqTimer);
      this.seqTimer = null;
    }
  }

  _playLutePluck(now, freq, vol, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(freq * 4.2, now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.15), now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(lp); lp.connect(g); g.connect(this.musicBus);
    osc.start(now); osc.stop(now + dur + 0.03);
  }

  _playCelloNote(now, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 340;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.35);
    g.gain.setValueAtTime(vol * 0.85, now + Math.max(0.4, dur - 0.35));
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(lp); lp.connect(g); g.connect(this.musicBus);
    osc.start(now); osc.stop(now + dur + 0.04);
  }

  _playPadNote(now, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    osc.connect(g); g.connect(this.musicBus);
    osc.start(now); osc.stop(now + dur + 0.04);
  }

  _playLeadBell(now, freq, vol, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    osc.connect(g); g.connect(this.musicBus);
    osc.start(now); osc.stop(now + dur + 0.03);
  }

  _playSoftDrum(now, vol) {
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.16);
    osc.connect(g); g.connect(this.musicBus);
    osc.start(now); osc.stop(now + 0.18);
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

  playDMSyllable(mood = "narrative", charCode = 65) {
    const nowMs = performance.now();
    if (this.sfxMuted || !this.ctx || nowMs - this.lastVoiceTime < 44) return;
    this.lastVoiceTime = nowMs;

    const profiles = {
      narrative: { f0: 118, span: 22, formant: 620, q: 4.5, dur: 0.050, vol: 0.042, wave: "sawtooth" },
      mock:      { f0: 146, span: 36, formant: 880, q: 5.5, dur: 0.046, vol: 0.040, wave: "triangle" },
      hype:      { f0: 156, span: 34, formant: 940, q: 4.2, dur: 0.054, vol: 0.045, wave: "sawtooth" },
      boss:      { f0: 88,  span: 16, formant: 460, q: 6.0, dur: 0.064, vol: 0.050, wave: "sawtooth" },
      awe:       { f0: 132, span: 40, formant: 1100, q: 7.0, dur: 0.060, vol: 0.044, wave: "triangle" }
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
    if (this.sfxMuted || !this.ctx) return;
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

    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (thudWeight >= 0.35 && norm > 0.12) {
      const subOsc = this.ctx.createOscillator();
      subOsc.type = "sine";
      const startFreq = 108 - thudWeight * 36;
      const endFreq = 42 - thudWeight * 12;
      subOsc.frequency.setValueAtTime(startFreq, now);
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + 0.095);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(Math.min(0.42, norm * thudWeight * 0.42), now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
      subOsc.connect(subGain); subGain.connect(this.ctx.destination);
      subOsc.start(now); subOsc.stop(now + 0.115);
    }

    const profiles = {
      wood:       { base: 310,  overtone: 1.5,   decay: 0.06, ring: 0.20, wave: "triangle" },
      iron:       { base: 540,  overtone: 2.72,  decay: 0.15, ring: 0.28, wave: "sine" },
      obsidian:   { base: 820,  overtone: 1.82,  decay: 0.10, ring: 0.26, wave: "sine" },
      meteor:     { base: 420,  overtone: 2.35,  decay: 0.19, ring: 0.30, wave: "sine" },
      amber:      { base: 980,  overtone: 1.65,  decay: 0.07, ring: 0.22, wave: "triangle" },
      ruby:       { base: 1680, overtone: 2.15,  decay: 0.11, ring: 0.24, wave: "sine" },
      bloodstone: { base: 1120, overtone: 1.94,  decay: 0.12, ring: 0.26, wave: "sine" },
      quartz:     { base: 1480, overtone: 2.40,  decay: 0.14, ring: 0.23, wave: "sine" },
      aether:     { base: 1240, overtone: 1.50,  decay: 0.22, ring: 0.22, wave: "sine" },
      astral:     { base: 1580, overtone: 1.498, decay: 0.26, ring: 0.24, wave: "sine" }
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
  }

  _playChord(notes, step = 0.045, vol = 0.07, dur = 0.32, type = "sine") {
    if (this.sfxMuted || !this.ctx) return;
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

  playSlotBreak(isThreat = false) {
    this.haptic(isThreat ? "heavy" : "medium");
    if (isThreat) this._playChord([392.0, 587.33, 783.99], 0.03, 0.08, 0.30, "triangle");
    else this._playChord([329.63, 493.88], 0.03, 0.068, 0.24, "triangle");
  }

  playSkillCast() {
    this.haptic("light");
    this._playChord([587.33, 880.0], 0.028, 0.06, 0.22, "sine");
  }

  playArmorCrack() {
    this.haptic("medium");
    this._playChord([246.94, 196.0, 146.83], 0.025, 0.075, 0.22, "sawtooth");
  }

  playPhaseShift() {
    this.haptic("heavy");
    this._playChord([146.83, 174.61, 220.0, 293.66, 277.18], 0.065, 0.095, 0.72, "sawtooth");
  }

  playAchievement() {
    this.haptic("success");
    this._playChord([587.33, 880.0, 1174.66], 0.055, 0.068, 0.42, "triangle");
  }

  playShield() {
    this.haptic("medium");
    this._playChord([220.0, 329.63, 440.0], 0.03, 0.075, 0.26, "triangle");
  }

  playEnemyHit() {
    this.haptic("error");
    this._playChord([164.81, 138.59, 110.0], 0.06, 0.11, 0.38, "sawtooth");
  }

  playKill(isBoss = false) {
    this.haptic("success");
    if (isBoss) this._playChord([293.66, 369.99, 440.0, 587.33, 739.99, 880.0], 0.055, 0.085, 0.65, "triangle");
    else this._playChord([587.33, 739.99, 880.0, 1174.66], 0.04, 0.07, 0.36, "triangle");
  }

  playBuild() {
    this.haptic("heavy");
    this._playChord([293.66, 440.0, 587.33, 880.0], 0.055, 0.085, 0.55, "triangle");
  }

  playDefeat() {
    this.haptic("error");
    this._playChord([293.66, 261.63, 220.0, 146.83], 0.12, 0.085, 0.6, "sawtooth");
  }
}
