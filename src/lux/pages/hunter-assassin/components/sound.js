import {isServer} from 'lit';

/**
 * Distinct Web Audio API synthesizer for Hunter Assassin SFX & ambient stealth music.
 * Includes filtered noise buffers for footsteps and blade swishes.
 * SSR-safe and requires zero external audio files.
 */
class HunterSoundEngine {
  constructor() {
    this._ctx = null;
    this._noiseBuffer = null;
    this._bgmTimer = 0;
    this._bgmStep = 0;
    this._bgmActive = false;
    this.muted = false;
  }

  _ensureContext() {
    if (this.muted || isServer) return null;
    const AudioCtx =
      globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this._ctx) {
      this._ctx = new AudioCtx();
    }
    if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  _ensureNoiseBuffer(ctx) {
    if (this._noiseBuffer && this._noiseBuffer.sampleRate === ctx.sampleRate) {
      return this._noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Deterministic-seeded pseudo-noise avoids Math.random SSR warnings
      const x = Math.sin(i * 12.9898) * 43758.5453;
      data[i] = (x - Math.floor(x)) * 2 - 1;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  _playNoise(duration, filterType, freq, gain = 0.05, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const startAt = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._ensureNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startAt);

    const vol = ctx.createGain();
    vol.gain.setValueAtTime(0.0001, startAt);
    vol.gain.linearRampToValueAtTime(gain, startAt + 0.008);
    vol.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    src.connect(filter);
    filter.connect(vol);
    vol.connect(ctx.destination);
    src.start(startAt);
    src.stop(startAt + duration + 0.02);
  }

  _playTone(freq, duration, type = 'sine', gain = 0.08, endFreq = null, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(25, endFreq),
        startAt + duration
      );
    }

    vol.gain.setValueAtTime(0.0001, startAt);
    vol.gain.linearRampToValueAtTime(gain, startAt + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  }

  /** Soft muffled assassin stealth footstep. */
  playPlayerFootstep() {
    this._playNoise(0.045, 'bandpass', 520, 0.028, 0);
    this._playTone(105, 0.045, 'sine', 0.025, 65, 0);
  }

  /** Heavier military boot footstep for patrolling guards. */
  playGuardFootstep() {
    this._playNoise(0.06, 'lowpass', 380, 0.032, 0);
    this._playTone(82, 0.065, 'triangle', 0.032, 48, 0);
  }

  /** Sharp steel knife slash swish. */
  playKnifeAttack() {
    this._playNoise(0.09, 'highpass', 1800, 0.065, 0);
    this._playTone(1250, 0.075, 'triangle', 0.045, 420, 0);
  }

  /** Satisfying stealth elimination strike + body takedown thump. */
  playElimination() {
    this._playNoise(0.11, 'bandpass', 1400, 0.075, 0);
    this._playTone(820, 0.08, 'sawtooth', 0.07, 190, 0);
    this._playTone(135, 0.17, 'triangle', 0.11, 42, 0.03);
  }

  /** Crystalline diamond pickup chime arpeggio. */
  playDiamond() {
    this._playTone(1046.5, 0.085, 'sine', 0.07, null, 0);
    this._playTone(1318.5, 0.095, 'sine', 0.07, null, 0.045);
    this._playTone(1567.98, 0.13, 'triangle', 0.08, null, 0.09);
    this._playTone(2093, 0.17, 'sine', 0.06, null, 0.14);
  }

  /** Enemy detection alert siren chirp. */
  playAlert() {
    this._playTone(620, 0.095, 'square', 0.06, 920, 0);
    this._playTone(920, 0.12, 'square', 0.06, 640, 0.105);
  }

  /** Player hit / bullet impact crunch. */
  playDamage() {
    this._playNoise(0.14, 'lowpass', 700, 0.08, 0);
    this._playTone(210, 0.18, 'sawtooth', 0.095, 62, 0);
    this._playTone(125, 0.23, 'square', 0.065, 45, 0.05);
  }

  /** Mission completed rising fanfare. */
  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._playTone(n, 0.21, 'triangle', 0.08, null, idx * 0.09);
    });
  }

  /** Campaign completed grand fanfare. */
  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._playTone(n, 0.26, 'triangle', 0.085, null, idx * 0.09);
    });
  }

  /** Mission failed descending motif. */
  playGameOver() {
    this._playTone(320, 0.22, 'sawtooth', 0.08, 190, 0);
    this._playTone(190, 0.35, 'sawtooth', 0.08, 82, 0.18);
  }

  /** Tactile UI button click. */
  playClick() {
    this._playTone(640, 0.035, 'sine', 0.045, 940, 0);
  }

  /** Shadow dash whoosh. */
  playDash() {
    this._playNoise(0.12, 'bandpass', 900, 0.05, 0);
    this._playTone(460, 0.13, 'sine', 0.05, 140, 0);
  }

  /** Soft denied / out-of-range feedback thud. */
  playDenied() {
    this._playTone(170, 0.075, 'triangle', 0.045, 110, 0);
  }

  startBackgroundMusic() {
    if (isServer || this._bgmActive) return;
    this._bgmActive = true;
    const bassPattern = [110, 0, 110, 130.81, 98, 0, 110, 146.83];
    const padPattern = [220, 0, 0, 261.63, 196, 0, 0, 293.66];

    this._bgmTimer = globalThis.setInterval(() => {
      if (this.muted || !this._bgmActive) return;
      const idx = this._bgmStep % bassPattern.length;
      const bass = bassPattern[idx];
      const pad = padPattern[idx];
      if (bass > 0) {
        this._playTone(bass, 0.26, 'triangle', 0.02, bass * 0.96, 0);
      }
      if (pad > 0) {
        this._playTone(pad, 0.38, 'sine', 0.014, null, 0.04);
      }
      this._bgmStep += 1;
    }, 340);
  }

  stopBackgroundMusic() {
    this._bgmActive = false;
    if (this._bgmTimer) {
      globalThis.clearInterval(this._bgmTimer);
      this._bgmTimer = 0;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }
}

export const soundEngine = new HunterSoundEngine();
