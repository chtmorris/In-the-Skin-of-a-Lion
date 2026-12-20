// Web Audio API synthesized soundscape for 1917 Toronto
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.mode = "title";
    this.gustIntensity = 0.25;

    this.windGain = null;
    this.windFilter = null;
    this.streetGain = null;
    this.restGain = null;
    this.musicTimer = null;
    this.creakTimer = null;
    this.bellTimer = null;
    this.noteIdx = 0;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);
      this._initAmbientBeds();
      this.started = true;
      this.setMode(this.mode);
    } catch (e) {}
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _createNoiseBuffer(seconds = 4) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buf;
  }

  _initAmbientBeds() {
    const noiseBuf = this._createNoiseBuffer(4);

    // 1. Howling Don Valley Wind
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 3.2;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSrc.start();

    // 2. 1917 Street Ambience
    const streetSrc = this.ctx.createBufferSource();
    streetSrc.buffer = noiseBuf;
    streetSrc.loop = true;
    const streetFilter = this.ctx.createBiquadFilter();
    streetFilter.type = "lowpass";
    streetFilter.frequency.value = 210;
    this.streetGain = this.ctx.createGain();
    this.streetGain.gain.value = 0.0;
    streetSrc.connect(streetFilter);
    streetFilter.connect(this.streetGain);
    this.streetGain.connect(this.master);
    streetSrc.start();

    // 3. Restaurant warm dark room murmur
    const restSrc = this.ctx.createBufferSource();
    restSrc.buffer = noiseBuf;
    restSrc.loop = true;
    const restFilter = this.ctx.createBiquadFilter();
    restFilter.type = "bandpass";
    restFilter.frequency.value = 420;
    restFilter.Q.value = 0.9;
    this.restGain = this.ctx.createGain();
    this.restGain.gain.value = 0.0;
    restSrc.connect(restFilter);
    restFilter.connect(this.restGain);
    this.restGain.connect(this.master);
    restSrc.start();

    this.creakTimer = setInterval(() => {
      if (!this.started || this.muted) return;
      if (this.mode === "viaduct") this._playBridgeCreak();
    }, 3200);

    this.bellTimer = setInterval(() => {
      if (!this.started || this.muted) return;
      if (this.mode === "street" && Math.random() < 0.45) this._playStreetcarBell();
    }, 6200);

    const scale = [146.83, 155.56, 185.00, 196.00, 220.00, 233.08, 277.18, 293.66];
    const pattern = [0, 4, 2, 3, 4, 5, 4, 2, 1, 0, 2, 4, 6, 4, 3, 0];
    this.musicTimer = setInterval(() => {
      if (!this.started || this.muted) return;
      if (this.mode === "restaurant") {
        const freq = scale[pattern[this.noteIdx % pattern.length]];
        this._pluckString(freq, 0.095, 1.4);
        if (this.noteIdx % 4 === 0) {
          this._pluckString(scale[0] * 0.5, 0.08, 2.2);
        }
        this.noteIdx++;
      }
    }, 520);
  }

  setMode(mode) {
    this.mode = mode;
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const windTarget = mode === "viaduct" ? (0.35 + this.gustIntensity * 0.55) : mode === "title" ? 0.18 : mode === "street" ? 0.06 : 0.01;
    const streetTarget = mode === "street" ? 0.28 : 0.0;
    const restTarget = mode === "restaurant" ? 0.14 : 0.0;

    this.windGain.gain.setTargetAtTime(windTarget, now, 0.5);
    this.streetGain.gain.setTargetAtTime(streetTarget, now, 0.5);
    this.restGain.gain.setTargetAtTime(restTarget, now, 0.5);
  }

  setGust(intensity) {
    this.gustIntensity = Math.max(0, Math.min(1, intensity));
    if (!this.started || !this.ctx || this.mode !== "viaduct") return;
    const now = this.ctx.currentTime;
    this.windFilter.frequency.setTargetAtTime(240 + this.gustIntensity * 720, now, 0.22);
    this.windFilter.Q.setTargetAtTime(2.2 + this.gustIntensity * 4.8, now, 0.22);
    this.windGain.gain.setTargetAtTime(0.28 + this.gustIntensity * 0.68, now, 0.18);
  }

  _playBridgeCreak() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    const base = 68 + Math.random() * 44;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.55);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 180;
    flt.Q.value = 6;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);
    osc.connect(flt); flt.connect(gain); gain.connect(this.master);
    osc.start(now); osc.stop(now + 0.65);
  }

  _playStreetcarBell() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1180, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.05, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.55);
      osc.connect(gain); gain.connect(this.master);
      osc.start(now + offset); osc.stop(now + offset + 0.6);
    });
  }

  _pluckString(freq, vol = 0.09, dur = 1.3) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc2.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.002, now);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(freq * 5, now);
    flt.frequency.exponentialRampToValueAtTime(freq * 1.3, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(flt); osc2.connect(flt); flt.connect(gain); gain.connect(this.master);
    osc.start(now); osc2.start(now);
    osc.stop(now + dur + 0.05); osc2.stop(now + dur + 0.05);
  }

  playGustSurge() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.3);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 1.4);
  }

  playPainGroan() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.42);
    flt.type = "bandpass";
    flt.frequency.value = 340;
    flt.Q.value = 3.5;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(flt); flt.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.5);
  }

  playCatchAndDislocate() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);
    g.gain.setValueAtTime(0.48, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.45);

    const pop = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    pop.type = "triangle";
    pop.frequency.setValueAtTime(440, now + 0.06);
    pop.frequency.exponentialRampToValueAtTime(92, now + 0.17);
    pg.gain.setValueAtTime(0.3, now + 0.06);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    pop.connect(pg); pg.connect(this.master);
    pop.start(now + 0.06); pop.stop(now + 0.22);
  }

  playStep(limp = false) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(limp ? 92 : 128, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
    g.gain.setValueAtTime(limp ? 0.085 : 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.08);
  }

  playGlassClink() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [2240, 2980].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + i * 0.015);
      g.gain.setValueAtTime(0.09, now + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
      osc.connect(g); g.connect(this.master);
      osc.start(now + i * 0.015); osc.stop(now + 0.4);
    });
  }

  playMissionPassed() {
    if (!this.started || !this.ctx || this.muted) return;
    const notes = [293.66, 369.99, 440.0, 587.33];
    notes.forEach((f, idx) => {
      setTimeout(() => this._pluckString(f, 0.16, 1.9), idx * 180);
    });
  }
}
