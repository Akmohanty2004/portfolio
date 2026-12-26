/**
 * Procedural Web Audio synthesizer for the 3D driving portfolio:
 * - Harmonic sports car engine + 6-speed simulated RPM & turbo whine
 * - Filtered white-noise tire scrub & aerodynamic wind sound
 * - Door latch, engine ignition, and arrival notification chimes
 * Zero external audio files required; cleans up cleanly on exit.
 */
export class DrivingAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineGain = null;
    this.oscLow = null;
    this.oscMid = null;
    this.oscFilter = null;
    this.tireGain = null;
    this.tireFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.muted = false;
    this.paused = false;
    this.started = false;
  }

  init() {
    if (this.started || typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.28;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Engine harmonic synth chain
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = "lowpass";
      engFilter.frequency.value = 180;
      engFilter.Q.value = 2.2;

      const engGain = ctx.createGain();
      engGain.gain.value = 0.0001;

      const oscLow = ctx.createOscillator();
      oscLow.type = "sawtooth";
      oscLow.frequency.value = 46;

      const oscMid = ctx.createOscillator();
      oscMid.type = "triangle";
      oscMid.frequency.value = 92;

      const midTrim = ctx.createGain();
      midTrim.gain.value = 0.45;

      oscLow.connect(engFilter);
      oscMid.connect(midTrim);
      midTrim.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);

      oscLow.start();
      oscMid.start();

      // Shared white-noise buffer for wind & tire scrub
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const createNoiseLoop = (filterType, freq, q) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = freq;
        filter.Q.value = q;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start();
        return { filter, gain };
      };

      const tire = createNoiseLoop("bandpass", 1350, 3.8);
      const wind = createNoiseLoop("lowpass", 420, 0.7);

      this.oscLow = oscLow;
      this.oscMid = oscMid;
      this.oscFilter = engFilter;
      this.engineGain = engGain;
      this.tireFilter = tire.filter;
      this.tireGain = tire.gain;
      this.windFilter = wind.filter;
      this.windGain = wind.gain;
      this.started = true;
    } catch {
      // Audio initialization blocked cleanly until next user gesture
    }
  }

  resume() {
    if (!this.started) this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._syncMasterVolume();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this._syncMasterVolume();
  }

  _syncMasterVolume() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted || this.paused ? 0 : 0.28;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  updateTelemetry({ activeCar, absSpeedKmh, throttle, driftIntensity, vehicleType = "car" }) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!activeCar) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.15);
      this.tireGain.gain.setTargetAtTime(0.0001, now, 0.1);
      this.windGain.gain.setTargetAtTime(0.018, now, 0.25);
      return;
    }

    const isBike = vehicleType === "bike";
    // 6-speed gearbox curve (GT coupe V8 burble vs high-revving inline-4 Superbike scream!)
    const maxKmh = isBike ? 205 : 145;
    const speedRatio = Math.min(1, absSpeedKmh / maxKmh);
    const gearSaw = ((speedRatio * (isBike ? 5.8 : 5.2)) % 1) * 0.68 + speedRatio * 0.32;
    const rpmNorm = Math.min(1, 0.12 + gearSaw * 0.78 + (throttle > 0 ? 0.14 : 0));

    const baseFreq = isBike ? 112 + rpmNorm * 285 : 44 + rpmNorm * 108;
    this.oscLow.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.oscMid.frequency.setTargetAtTime(baseFreq * (isBike ? 2.02 : 1.98), now, 0.04);
    this.oscFilter.frequency.setTargetAtTime(
      isBike ? 380 + rpmNorm * 1450 : 160 + rpmNorm * 720,
      now,
      0.05
    );
    this.engineGain.gain.setTargetAtTime(
      throttle > 0 ? (isBike ? 0.22 : 0.26) + rpmNorm * 0.18 : 0.12 + rpmNorm * 0.08,
      now,
      0.06
    );

    const windVol = 0.015 + speedRatio * 0.14;
    this.windGain.gain.setTargetAtTime(windVol, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(340 + speedRatio * 960, now, 0.12);

    const tireVol = Math.min(0.24, Math.max(0, driftIntensity * 0.22));
    this.tireGain.gain.setTargetAtTime(tireVol > 0.01 ? tireVol : 0.0001, now, 0.05);
    this.tireFilter.frequency.setTargetAtTime(1150 + speedRatio * 520, now, 0.05);
  }

  playDoorLatch() {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playIgnition(vehicleType = "car") {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const isBike = vehicleType === "bike";
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(isBike ? 115 : 52, now);
    osc.frequency.exponentialRampToValueAtTime(isBike ? 420 : 175, now + 0.26);
    osc.frequency.exponentialRampToValueAtTime(isBike ? 132 : 64, now + 0.85);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(isBike ? 1850 : 920, now);
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.96);
  }

  playArrivalChime() {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.16, now + idx * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.5);
    });
  }

  playKeyCollect() {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [659.25, 880, 1174.66].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      g.gain.setValueAtTime(0.001, now + idx * 0.065);
      g.gain.linearRampToValueAtTime(0.24, now + idx * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.38);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.42);
    });
  }

  playGarageUnlock() {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      g.gain.setValueAtTime(0.001, now + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.26, now + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.6);
    });
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.started = false;
  }
}
