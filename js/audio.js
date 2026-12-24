/**
 * INK SLASH — Web Audio API Synthesis Engine
 * Zero external MP3s. Supports 3 buyable Taiko & Sound Packs:
 *   - 'dojo'    (Classic Dojo)
 *   - 'thunder' (Thunder Shrine)
 *   - 'bamboo'  (Bamboo Flute)
 */

export class InkAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.pack = 'dojo';
    this.noiseBuffer = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this._buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  setPack(packId) {
    this.pack = packId || 'dojo';
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  _ready() {
    if (this.muted) return null;
    const ctx = this.ctx || this.unlock();
    if (!ctx || ctx.state === 'suspended') return null;
    return ctx;
  }

  /** Soft filtered white-noise sweep (thick washi paper sliding open) */
  playUnroll() {
    const ctx = this._ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.34);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.62);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.66);
  }

  /** Crisp, short dry-brush scratch / katana whoosh */
  playBrushStroke(player = 'X', isSecond = false) {
    const ctx = this._ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';

    let baseFreq = player === 'X' ? (isSecond ? 2100 : 1750) : 980;
    let endFreq = player === 'X' ? 420 : 620;
    let duration = player === 'X' ? 0.12 : 0.22;

    if (this.pack === 'thunder') {
      baseFreq *= 1.35;
      duration *= 1.15;
    } else if (this.pack === 'bamboo') {
      baseFreq *= 0.85;
      duration *= 1.1;
    }

    filter.Q.setValueAtTime(this.pack === 'thunder' ? 2.4 : 1.8, now);
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(player === 'X' ? 0.16 : 0.13, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);

    // Extra harmonic character per sound pack
    if (this.pack === 'thunder' && player === 'X' && !isSecond) {
      // Metallic katana ring
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.055, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(og).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (this.pack === 'bamboo') {
      // Pentatonic wooden flute ping
      const scale = player === 'X' ? [523.25, 587.33, 659.25] : [392.0, 440.0, 493.88];
      const freq = scale[(isSecond ? 1 : 0) + Math.floor(Math.random() * 2)] || scale[0];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.001, now);
      og.gain.linearRampToValueAtTime(0.06, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(og).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (player === 'O') {
      // Subtle warm wooden seal thump for O
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.14, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(og).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  /** Deep taiko-style low drum thud (title stamp / win impact) */
  playTaikoImpact(intensity = 1) {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const startHz = this.pack === 'thunder' ? 128 : this.pack === 'bamboo' ? 165 : 142;
    const endHz = this.pack === 'thunder' ? 36 : this.pack === 'bamboo' ? 54 : 44;
    const decay = this.pack === 'thunder' ? 0.65 : 0.48;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + decay * 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.45, 0.34 * intensity), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + decay);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + decay + 0.04);

    // Crisp wooden bachi rim slap
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.Q.setValueAtTime(2.2, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.18 * intensity, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      slap.connect(bp).connect(sg).connect(ctx.destination);
      slap.start(now);
      slap.stop(now + 0.09);
    }

    // Extra gong harmonic on Thunder Shrine win
    if (this.pack === 'thunder' && intensity >= 1) {
      const gong = ctx.createOscillator();
      gong.type = 'triangle';
      gong.frequency.setValueAtTime(196, now + 0.02);
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.09, now + 0.02);
      gg.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      gong.connect(gg).connect(ctx.destination);
      gong.start(now + 0.02);
      gong.stop(now + 0.88);
    }
  }

  /** Light airy chime as oldest vanish mark fades away */
  playVanish() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = this.pack === 'thunder' ? [587.33, 880] : [783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.28);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** Crisp ink-wash sweep on rematch */
  playReset() {
    const ctx = this._ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.38);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.45);
  }

  /** Coin chime on purchasing / earning Koban */
  playCoin() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [987.77, 1318.51];
    freqs.forEach((f, i) => {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** Wooden hanko stamp thump when equipping cosmetic */
  playEquipStamp() {
    this.playTaikoImpact(0.45);
  }

  /** Subtle victory fanfare */
  playVictoryFanfare(isWin = true) {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTaikoImpact(isWin ? 1.1 : 0.7);
    const notes = isWin ? [392.0, 523.25, 659.25] : [329.63, 293.66];
    notes.forEach((f, i) => {
      const t = now + 0.08 + i * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
