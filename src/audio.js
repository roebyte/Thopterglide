(function () {
  window.TG = window.TG || {};

  // Phrygian dominant desert scale ratios (Hz base = D4-ish 293.66)
  const DESERT_SCALE = [1, 1.067, 1.26, 1.335, 1.498, 1.587, 1.782, 2.0, 2.134, 2.52];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.windGain = null;
      this.windFilter = null;
      this.sandGain = null;
      this.sandFilter = null;
      this.stormGain = null;
      this.stormFilter = null;
      this.masterGain = null;
      this.initialized = false;
      this.lastAimTick = 0;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    suspend() {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
    }

    unlock() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        // Create 2s looping white/pink-ish noise buffer
        const len = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
        }

        // Continuous wind loop
        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 380;
        this.windFilter.Q.value = 1.1;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0;
        windSrc.connect(this.windFilter).connect(this.windGain).connect(this.masterGain);
        windSrc.start();

        // Continuous sand slide loop
        const sandSrc = this.ctx.createBufferSource();
        sandSrc.buffer = this.noiseBuffer;
        sandSrc.loop = true;
        this.sandFilter = this.ctx.createBiquadFilter();
        this.sandFilter.type = 'highpass';
        this.sandFilter.frequency.value = 1100;
        this.sandGain = this.ctx.createGain();
        this.sandGain.gain.value = 0;
        sandSrc.connect(this.sandFilter).connect(this.sandGain).connect(this.masterGain);
        sandSrc.start();

        // Continuous Coriolis storm rumble loop
        const stormSrc = this.ctx.createBufferSource();
        stormSrc.buffer = this.noiseBuffer;
        stormSrc.loop = true;
        this.stormFilter = this.ctx.createBiquadFilter();
        this.stormFilter.type = 'lowpass';
        this.stormFilter.frequency.value = 135;
        this.stormFilter.Q.value = 2.0;
        this.stormGain = this.ctx.createGain();
        this.stormGain.gain.value = 0;
        stormSrc.connect(this.stormFilter).connect(this.stormGain).connect(this.masterGain);
        stormSrc.start();

        this.initialized = true;
      } catch {
        // Audio unsupported or blocked
      }
    }

    updateContinuous(speed, onGround, stormDistMeters, active) {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const speedNorm = Math.max(0, Math.min(1, speed / 1200));

      const windTarget = active ? 0.025 + speedNorm * 0.14 : 0.015;
      this.windGain.gain.setTargetAtTime(windTarget, t, 0.08);
      this.windFilter.frequency.setTargetAtTime(280 + speedNorm * 650, t, 0.08);

      const sandTarget = active && onGround ? Math.min(0.18, speedNorm * 0.22) : 0;
      this.sandGain.gain.setTargetAtTime(sandTarget, t, 0.05);

      const stormProximity = Math.max(0, Math.min(1, 1 - stormDistMeters / 95));
      const stormTarget = active ? 0.03 + stormProximity * stormProximity * 0.28 : 0.035;
      this.stormGain.gain.setTargetAtTime(stormTarget, t, 0.1);
      this.stormFilter.frequency.setTargetAtTime(95 + stormProximity * 180, t, 0.1);
    }

    _noiseBurst(duration, freq, q, gainPeak, type = 'bandpass', freqEnd = null) {
      if (!this.initialized || this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, t);
      if (freqEnd !== null) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
      }
      filter.Q.value = q;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      src.connect(filter).connect(g).connect(this.masterGain);
      src.start(t);
      src.stop(t + duration + 0.02);
    }

    _tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
      if (!this.initialized || this.muted || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(25, freqStart), t);
      if (freqEnd !== null && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t + duration);
      }

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.015, duration * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + duration + 0.03);
    }

    playAimTick(high = false) {
      if (!this.initialized || this.muted || !this.ctx) return;
      const now = performance.now();
      if (now - this.lastAimTick < 110) return;
      this.lastAimTick = now;
      this._tone('triangle', high ? 620 : 420, high ? 540 : 360, 0.035, 0.04);
    }

    playLock() {
      this._tone('triangle', 520, 780, 0.09, 0.14);
    }

    playLaunch(isPerfect) {
      this._noiseBurst(0.55, 180, 0.7, 0.36, 'lowpass', 1800);
      this._tone('sawtooth', 95, 340, 0.38, 0.16);
      this._tone('triangle', 55, 180, 0.44, 0.22);
      if (isPerfect) {
        this._tone('triangle', 293.66, 293.66, 0.45, 0.16, 0.03);
        this._tone('triangle', 440, 440, 0.48, 0.14, 0.07);
        this._tone('sine', 587.33, 880, 0.52, 0.15, 0.11);
      }
    }

    playBounce(strength = 1) {
      const s = Math.max(0.3, Math.min(1.5, strength));
      this._noiseBurst(0.14, 260, 0.9, 0.16 * s, 'lowpass', 90);
      this._tone('sine', 130 * s, 58, 0.14, 0.14 * s);
    }

    playRampLaunch() {
      this._noiseBurst(0.28, 420, 1.2, 0.2, 'bandpass', 2200);
      this._tone('triangle', 220, 620, 0.26, 0.14);
    }

    playSpiceCollect(combo = 1) {
      const idx = Math.min(DESERT_SCALE.length - 1, Math.max(0, (combo - 1) % DESERT_SCALE.length));
      const freq = 293.66 * DESERT_SCALE[idx];
      this._tone('sine', freq, freq * 1.02, 0.24, 0.16);
      this._tone('triangle', freq * 1.5, freq * 1.5, 0.18, 0.07, 0.03);
    }

    playWormRoar() {
      this._noiseBurst(0.95, 160, 1.4, 0.42, 'lowpass', 620);
      this._tone('sawtooth', 58, 34, 0.85, 0.22);
      this._tone('triangle', 92, 48, 0.72, 0.18, 0.05);
    }

    playThumper() {
      this._tone('sine', 110, 38, 0.22, 0.3);
      this._noiseBurst(0.16, 190, 0.8, 0.24, 'lowpass', 70);
      this._tone('sine', 120, 42, 0.25, 0.28, 0.13);
      setTimeout(() => {
        if (!this.muted) this._noiseBurst(0.2, 220, 0.8, 0.2, 'lowpass', 80);
      }, 130);
    }

    playExplosion() {
      this._noiseBurst(0.48, 520, 0.6, 0.42, 'lowpass', 65);
      this._tone('sawtooth', 120, 28, 0.4, 0.24);
    }

    playShieldRicochet() {
      this._tone('sine', 540, 1280, 0.18, 0.18);
      this._tone('triangle', 810, 1620, 0.22, 0.1, 0.02);
    }

    playRockHit() {
      this._noiseBurst(0.22, 480, 0.7, 0.3, 'bandpass', 110);
      this._tone('square', 140, 48, 0.18, 0.12);
    }

    playWingFlap() {
      this._noiseBurst(0.12, 850, 1.1, 0.18, 'bandpass', 320);
      this._noiseBurst(0.1, 1050, 1.2, 0.14, 'bandpass', 420);
      this._tone('triangle', 260, 420, 0.12, 0.09);
    }

    playCarryall() {
      this._tone('sawtooth', 110, 240, 0.35, 0.12);
      this._tone('sine', 330, 660, 0.35, 0.12, 0.08);
    }

    playNewRecord() {
      const notes = [293.66, 369.99, 440, 587.33];
      notes.forEach((n, i) => {
        this._tone('triangle', n, n * 1.005, 0.42, 0.14, i * 0.09);
      });
    }

    playEngulfed() {
      this._noiseBurst(0.75, 420, 0.8, 0.38, 'lowpass', 75);
      this._tone('sawtooth', 130, 36, 0.72, 0.18);
    }

    playSolariCollect() {
      this._tone('sine', 880, 1174.66, 0.12, 0.1);
      this._tone('triangle', 1318.5, 1760, 0.16, 0.08, 0.045);
    }

    playMissionComplete() {
      this._tone('triangle', 392, 392, 0.22, 0.12, 0);
      this._tone('triangle', 493.88, 493.88, 0.24, 0.12, 0.07);
      this._tone('sine', 587.33, 783.99, 0.42, 0.15, 0.14);
    }

    playCardFlip() {
      this._noiseBurst(0.06, 1600, 1.8, 0.1, 'bandpass', 600);
      this._tone('triangle', 520, 740, 0.08, 0.07);
    }

    playPackOpen(rarity = 'common') {
      this._noiseBurst(0.32, 360, 0.9, 0.22, 'bandpass', 2400);
      if (rarity === 'mythic') {
        const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, i) => {
          this._tone('triangle', n, n * 1.012, 0.85, 0.14, i * 0.055);
          this._tone('sine', n * 2, n * 2, 0.45, 0.05, i * 0.055 + 0.03);
        });
      } else if (rarity === 'legendary') {
        const notes = [293.66, 440, 587.33, 739.99, 880, 1174.66];
        notes.forEach((n, i) => {
          this._tone('triangle', n, n * 1.008, 0.65, 0.13, i * 0.065);
        });
      } else if (rarity === 'epic') {
        const notes = [329.63, 493.88, 659.25, 987.77];
        notes.forEach((n, i) => {
          this._tone('triangle', n, n * 1.005, 0.5, 0.12, i * 0.07);
        });
      } else if (rarity === 'rare') {
        this._tone('triangle', 392, 392, 0.32, 0.12, 0.04);
        this._tone('sine', 587.33, 783.99, 0.42, 0.12, 0.12);
      } else {
        this._tone('triangle', 349.23, 523.25, 0.28, 0.1, 0.05);
      }
    }

    playSatelliteBoost() {
      this._tone('sine', 640, 1420, 0.16, 0.12);
      this._tone('triangle', 980, 1960, 0.2, 0.09, 0.05);
      this._noiseBurst(0.18, 1200, 1.4, 0.16, 'bandpass', 2600);
    }

    playBeneGesserit() {
      this._tone('sine', 220, 220, 0.72, 0.14);
      this._tone('triangle', 329.63, 440, 0.76, 0.12, 0.05);
      this._tone('sine', 493.88, 659.25, 0.85, 0.11, 0.12);
      this._noiseBurst(0.45, 520, 1.6, 0.14, 'bandpass', 1800);
    }

    playSpacefoldWarp() {
      this._noiseBurst(1.15, 95, 1.1, 0.36, 'lowpass', 1800);
      const chord = [146.83, 220, 293.66, 440, 587.33, 880];
      chord.forEach((f, i) => {
        this._tone('triangle', f, f * 1.15, 0.9, 0.11, i * 0.08);
      });
      this._tone('sine', 70, 32, 1.1, 0.22, 0.05);
    }
  }

  window.TG.Audio = new SoundEngine();
})();
