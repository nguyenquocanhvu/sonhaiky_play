// Âm thanh tự tạo hoàn toàn bằng WebAudio, không dùng tệp thu sẵn.
export class AudioEngine {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.noiseBuf = null;
    this.seqTimer = null;
    this.musicOn = false;
    this.step = 0;
    this.nextNote = 0;
    this.intensity = 0;
    this.duck = 1;
    this.lastSfx = {};
    this.padStarted = false;
    this.volume = 0.72;
  }

  unlock() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 22;
      comp.ratio.value = 5;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.62;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.master);
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
  }

  setPaused(p) {
    this.duck = p ? 0.4 : 1;
    if (this.musicGain && this.ctx && this.musicOn) {
      this.musicGain.gain.setTargetAtTime(this.muted ? 0 : 0.95 * this.duck, this.ctx.currentTime, 0.12);
    }
  }

  setIntensity(v) {
    this.intensity = v;
  }

  startMusic() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    this.musicOn = true;
    this.nextNote = this.ctx.currentTime + 0.12;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : 0.95 * this.duck, this.ctx.currentTime, 0.5);
    this.startPad();
    if (!this.seqTimer) this.seqTimer = setInterval(() => this.schedule(), 110);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
  }

  startPad() {
    if (this.padStarted || !this.ctx) return;
    this.padStarted = true;
    const t = this.ctx.currentTime;
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.055;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.7;
    [73.42, 110.0, 146.83].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (i - 1) * 5;
      const g = this.ctx.createGain();
      g.gain.value = i === 0 ? 0.6 : 0.32;
      o.connect(g);
      g.connect(lp);
      o.start(t);
    });
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 150;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start(t);
    lp.connect(padGain);
    padGain.connect(this.musicGain);
  }

  schedule() {
    if (!this.musicOn || !this.ctx) return;
    const stepDur = 0.42;
    let guard = 0;
    while (this.nextNote < this.ctx.currentTime + 0.3 && guard++ < 8) {
      this.playStep(this.step, this.nextNote);
      this.nextNote += stepDur;
      this.step++;
    }
  }

  playStep(step, t) {
    const scale = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];
    const motif = [0, 2, 4, 3, 2, 5, 4, 2, 1, 3, 2, 0, 4, 3, 2, -1, 0, 2, 4, 6, 5, 4, 2, 3, 1, 2, 0, -1, 2, 3, 4, 2];
    const idx = motif[step % motif.length];
    const beat = step % 8;
    if (step > 2 && idx >= 0 && Math.random() < 0.78) this.pluck(scale[idx], t, 1.15, 0.11, 'triangle');
    if (beat === 0) this.pluck(146.83, t, 2.2, 0.16, 'sine');
    if (beat === 4) this.pluck(110.0, t, 2.0, 0.12, 'sine');
    if (beat === 2 || beat === 6) this.pluck(scale[Math.min(7, Math.max(0, idx + 2))] * 2, t + 0.21, 0.7, 0.035, 'sine');
    if (this.intensity > 0) {
      if (beat % 2 === 0) this.drum(t, this.intensity > 1 ? 0.17 : 0.1, 72);
      if (this.intensity > 1 && beat === 5) this.drum(t + 0.2, 0.07, 96);
    }
    if (step % 32 === 12) this.bell(t + 0.1, 0.045);
  }

  pluck(freq, t, dur, vol, type = 'triangle') {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(Math.min(4200, freq * 5), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.4), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    g.connect(this.musicGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  drum(t, vol, freq) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.26);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(t);
    o.stop(t + 0.4);
  }

  bell(t, vol = 0.08) {
    if (!this.ctx) return;
    [1, 2.01, 3.02].forEach((mul, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 392 * mul;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol / (i + 1.3), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6 / (1 + i * 0.4));
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(t);
      o.stop(t + 3.2);
    });
  }

  noise(t, dur, vol, f0, f1, type = 'bandpass', q = 0.9) {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.05);
  }

  tone(t, f0, f1, dur, vol, type = 'sine') {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  // opts.vol: 0..1, opts.pitch: 0.8..1.2
  sfx(name, opts = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const gap = name === 'pickup' || name === 'hit' ? 0.045 : name === 'sword' || name === 'wave' ? 0.08 : 0.03;
    if (this.lastSfx[name] && now - this.lastSfx[name] < gap) return;
    this.lastSfx[name] = now;
    const t = now + 0.006;
    const v = (opts.vol == null ? 1 : opts.vol) * (opts.pitch || 1);
    switch (name) {
      case 'ui':
        this.tone(t, 660 * v, 880 * v, 0.07, 0.1, 'triangle');
        break;
      case 'select':
        this.tone(t, 392, 587, 0.16, 0.12, 'triangle');
        this.tone(t + 0.08, 587, 784, 0.2, 0.08, 'sine');
        break;
      case 'sword':
        this.noise(t, 0.13, 0.2 * v, 4200 * v, 1200, 'bandpass', 1.4);
        this.tone(t, 1100 * v, 520 * v, 0.1, 0.045, 'triangle');
        break;
      case 'wave':
        this.noise(t, 0.26, 0.16 * v, 950, 380, 'lowpass', 0.7);
        this.tone(t, 440 * v, 240, 0.2, 0.06, 'sine');
        break;
      case 'fire':
        this.noise(t, 0.24, 0.2 * v, 700, 1800, 'bandpass', 0.8);
        this.tone(t, 190 * v, 90, 0.2, 0.06, 'sawtooth');
        break;
      case 'explode':
        this.noise(t, 0.42, 0.32 * v, 1100, 80, 'lowpass', 0.7);
        this.tone(t, 130, 42, 0.36, 0.2 * v, 'sine');
        break;
      case 'ice':
        this.tone(t, 1660 * v, 1240, 0.12, 0.07, 'triangle');
        this.tone(t + 0.035, 2210 * v, 1760, 0.16, 0.05, 'sine');
        this.noise(t, 0.1, 0.07 * v, 5200, 2800, 'highpass', 0.8);
        break;
      case 'thunder':
        this.noise(t, 0.1, 0.38 * v, 3000, 600, 'highpass', 0.7);
        this.noise(t + 0.04, 0.95, 0.3 * v, 320, 55, 'lowpass', 0.6);
        this.tone(t, 92, 30, 0.75, 0.24 * v, 'sine');
        break;
      case 'wood':
        this.tone(t, 240 * v, 140, 0.12, 0.13, 'triangle');
        this.noise(t + 0.01, 0.18, 0.11 * v, 1400, 420, 'bandpass', 0.8);
        break;
      case 'earth':
        this.tone(t, 86, 38, 0.34, 0.26 * v, 'sine');
        this.noise(t, 0.34, 0.2 * v, 300, 90, 'lowpass', 0.6);
        break;
      case 'metal':
        this.tone(t, 1480 * v, 1320, 0.19, 0.075, 'triangle');
        this.tone(t, 2210 * v, 1960, 0.14, 0.045, 'sine');
        break;
      case 'pickup':
        this.tone(t, 880 * v, 1320 * v, 0.07, 0.035, 'sine');
        break;
      case 'levelup':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(t + i * 0.085, f, f * 1.01, 0.55, 0.11, 'triangle'));
        this.bell(t + 0.35, 0.06);
        break;
      case 'ult':
        this.tone(t, 110, 55, 0.9, 0.22, 'sawtooth');
        [293.66, 440, 587.33, 880].forEach((f, i) => this.tone(t + i * 0.09, f, f * 1.02, 0.9, 0.1, 'triangle'));
        this.noise(t, 0.8, 0.15 * v, 500, 2400, 'bandpass', 0.7);
        this.bell(t + 0.25, 0.07);
        break;
      case 'fusion':
        [523.25, 659.25, 783.99].forEach((f, i) => this.tone(t + i * 0.06, f, f, 0.4, 0.08, 'sine'));
        this.noise(t, 0.25, 0.08, 2400, 4800, 'bandpass', 1.2);
        break;
      case 'hurt':
        this.tone(t, 170, 70, 0.2, 0.22 * v, 'square');
        this.noise(t, 0.16, 0.2 * v, 600, 160, 'lowpass', 0.7);
        break;
      case 'die':
        this.noise(t, 0.3, 0.2, 900, 140, 'lowpass', 0.7);
        this.tone(t, 150, 50, 0.32, 0.13, 'sine');
        break;
      case 'boss':
        this.tone(t, 65, 42, 1.3, 0.32, 'sawtooth');
        this.noise(t, 1.1, 0.22, 220, 800, 'bandpass', 0.7);
        this.bell(t + 0.35, 0.08);
        break;
      case 'bossDie':
        this.noise(t, 1.2, 0.4, 1500, 60, 'lowpass', 0.6);
        this.tone(t, 120, 28, 1.1, 0.3, 'sine');
        [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(t + 0.2 + i * 0.1, f, f, 1.1, 0.09, 'triangle'));
        break;
      case 'win':
        [293.66, 392, 440, 587.33, 783.99, 880].forEach((f, i) => this.tone(t + i * 0.14, f, f, 1.3, 0.12, 'triangle'));
        this.bell(t + 0.7, 0.1);
        break;
      case 'lose':
        [293.66, 261.63, 220, 164.81].forEach((f, i) => this.tone(t + i * 0.22, f, f * 0.97, 0.9, 0.12, 'triangle'));
        this.tone(t, 65, 42, 1.4, 0.18, 'sine');
        break;
      default:
        break;
    }
  }
}
