/**
 * INK SLASH — Dual-Canvas Particle System
 * 1. Ambient layer: softly drifting ink blossoms, maple leaves, snow, or golden fireflies.
 * 2. FX layer: ink splatters, title-stamp dust ring, vanish petal bursts, embers, gold leaf, & thunder bolts.
 */

export class ParticleEngine {
  constructor(ambientCanvas, fxCanvas) {
    this.ambientCanvas = ambientCanvas;
    this.fxCanvas = fxCanvas;
    this.aCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
    this.fCtx = fxCanvas ? fxCanvas.getContext('2d') : null;

    this.atmosphere = 'blossoms';
    this.vfx = 'ink';
    this.ambientItems = [];
    this.fxItems = [];
    this.bolts = [];

    this._running = false;
    this._raf = null;
    this._lastTime = 0;

    this.resize();
    this._seedAmbient();
    window.addEventListener('resize', () => this.resize());
    this.start();
  }

  setAtmosphere(id) {
    if (this.atmosphere === id) return;
    this.atmosphere = id || 'blossoms';
    this._seedAmbient();
  }

  setVfx(id) {
    this.vfx = id || 'ink';
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.ambientCanvas) {
      const rect = this.ambientCanvas.getBoundingClientRect();
      this.aW = Math.max(1, rect.width);
      this.aH = Math.max(1, rect.height);
      this.ambientCanvas.width = Math.round(this.aW * dpr);
      this.ambientCanvas.height = Math.round(this.aH * dpr);
      this.aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.fxCanvas) {
      const rect = this.fxCanvas.getBoundingClientRect();
      this.fW = Math.max(1, rect.width);
      this.fH = Math.max(1, rect.height);
      this.fxCanvas.width = Math.round(this.fW * dpr);
      this.fxCanvas.height = Math.round(this.fH * dpr);
      this.fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  _seedAmbient() {
    const count = this.atmosphere === 'snow' ? 38 : this.atmosphere === 'fireflies' ? 24 : 20;
    this.ambientItems = [];
    for (let i = 0; i < count; i++) {
      this.ambientItems.push(this._makeAmbientParticle(true));
    }
  }

  _makeAmbientParticle(randomY = false) {
    const w = this.aW || 900;
    const h = this.aH || 640;
    const isFirefly = this.atmosphere === 'fireflies';
    const isSnow = this.atmosphere === 'snow';
    const isMaple = this.atmosphere === 'maple';

    let color = Math.random() < 0.55 ? 'rgba(26,26,29,0.22)' : 'rgba(217,124,140,0.45)';
    if (isMaple) color = Math.random() < 0.6 ? 'rgba(201,42,53,0.48)' : 'rgba(217,119,6,0.48)';
    if (isSnow) color = 'rgba(255,255,255,0.82)';
    if (isFirefly) color = Math.random() < 0.5 ? 'rgba(245,158,11,0.75)' : 'rgba(254,240,138,0.88)';

    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : (isFirefly ? h + 20 : -20),
      vx: isFirefly ? (Math.random() - 0.5) * 18 : 12 + Math.random() * 20,
      vy: isFirefly ? -(12 + Math.random() * 18) : (isSnow ? 24 + Math.random() * 34 : 16 + Math.random() * 24),
      size: isSnow ? 2.2 + Math.random() * 3.2 : isFirefly ? 2.2 + Math.random() * 2.5 : 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.2,
      swayPhase: Math.random() * Math.PI * 2,
      color,
      alpha: isFirefly ? 0.25 + Math.random() * 0.7 : 0.65 + Math.random() * 0.35
    };
  }

  /** Convert board normalized coords (0..1) into FX canvas coordinates */
  _boardToFx(nx, ny) {
    // fx-canvas is inset: -18%, so 136% width; board spans [0.18/1.36 .. 1.18/1.36]
    const pad = 0.18 / 1.36;
    const span = 1 / 1.36;
    return {
      x: (pad + nx * span) * this.fW,
      y: (pad + ny * span) * this.fH
    };
  }

  /** Cell center in normalized board coords */
  cellCenter(index) {
    const col = index % 3;
    const row = Math.floor(index / 3);
    return { nx: (col + 0.5) / 3, ny: (row + 0.5) / 3 };
  }

  /** Radial ink-dust puff when the huge INK SLASH title stamps down */
  burstStampDust() {
    this.resize();
    const { x, y } = this._boardToFx(0.5, 0.5);
    const count = 34;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
      const spd = 95 + Math.random() * 210;
      this.fxItems.push({
        type: 'dust',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 7,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.38,
        color: i % 5 === 0 ? '#c92a35' : '#1a1a1d',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5
      });
    }
  }

  /** Flick 4-6+ droplets / themed VFX on mark placement */
  burstPlacement(cellIndex, playerColor, player = 'X') {
    this.resize();
    const { nx, ny } = this.cellCenter(cellIndex);
    const { x, y } = this._boardToFx(nx, ny);

    const isX = player === 'X';
    const baseCount = this.vfx === 'petals' ? 14 : this.vfx === 'goldleaf' ? 14 : this.vfx === 'embers' ? 16 : isX ? 9 : 8;

    for (let i = 0; i < baseCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (isX ? 85 : 55) + Math.random() * 145;
      let type = 'drop';
      let color = playerColor;
      let size = 2.6 + Math.random() * 4.5;

      if (this.vfx === 'petals') {
        type = 'petal';
        color = Math.random() < 0.7 ? '#f472b6' : '#fbcfe8';
        size = 5 + Math.random() * 5;
      } else if (this.vfx === 'goldleaf') {
        type = 'flake';
        color = Math.random() < 0.6 ? '#d97706' : '#fde047';
        size = 3.5 + Math.random() * 4.5;
      } else if (this.vfx === 'embers') {
        type = 'ember';
        color = Math.random() < 0.5 ? '#ef4444' : '#f59e0b';
        size = 2.5 + Math.random() * 4;
      } else if (this.vfx === 'lightning') {
        type = 'spark';
        color = Math.random() < 0.5 ? '#818cf8' : '#1a1a1d';
        size = 2 + Math.random() * 3.5;
      }

      this.fxItems.push({
        type,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (type === 'ember' ? 40 : 12),
        size,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.38,
        color,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9
      });
    }

    if (this.vfx === 'lightning') {
      this._spawnLightning(x, y, 2, playerColor);
    }
  }

  /** Puff of ink petals when oldest mark vanishes in 3-Mark Vanish mode */
  burstVanish(cellIndex, color = '#1a1a1d') {
    this.resize();
    const { nx, ny } = this.cellCenter(cellIndex);
    const { x, y } = this._boardToFx(nx, ny);
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.fxItems.push({
        type: 'petal',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 36,
        size: 4 + Math.random() * 5.5,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        color: i % 3 === 0 ? color : 'rgba(26,26,29,0.55)',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6
      });
    }
  }

  /** Dramatic burst on Victory across the three winning squares */
  burstVictory(combo, winnerColor) {
    this.resize();
    combo.forEach((cellIdx) => {
      const { nx, ny } = this.cellCenter(cellIdx);
      const { x, y } = this._boardToFx(nx, ny);
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 220;
        let type = 'petal';
        let color = i % 3 === 0 ? winnerColor : '#1a1a1d';
        if (this.vfx === 'goldleaf') {
          type = 'flake';
          color = i % 2 === 0 ? '#f59e0b' : '#fef08a';
        } else if (this.vfx === 'petals') {
          color = i % 2 === 0 ? '#f472b6' : '#fbcfe8';
        } else if (this.vfx === 'embers') {
          type = 'ember';
          color = i % 2 === 0 ? '#ef4444' : '#f97316';
        } else if (this.vfx === 'lightning') {
          type = 'spark';
          color = i % 2 === 0 ? '#6366f1' : '#e0e7ff';
        }
        this.fxItems.push({
          type,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 4 + Math.random() * 6,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.65,
          color,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8
        });
      }
      if (this.vfx === 'lightning') {
        this._spawnLightning(x, y, 3, winnerColor);
      }
    });
  }

  _spawnLightning(cx, cy, count, color) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const len = 48 + Math.random() * 64;
      const pts = [{ x: cx, y: cy }];
      const segs = 5;
      for (let s = 1; s <= segs; s++) {
        const t = s / segs;
        const jx = (Math.random() - 0.5) * 20;
        const jy = (Math.random() - 0.5) * 20;
        pts.push({
          x: cx + Math.cos(ang) * len * t + jx,
          y: cy + Math.sin(ang) * len * t + jy
        });
      }
      this.bolts.push({ pts, life: 0, maxLife: 0.22, color: i % 2 === 0 ? '#6366f1' : color });
    }
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    const tick = (now) => {
      if (!this._running) return;
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;
      this._drawAmbient(dt, now * 0.001);
      this._drawFx(dt);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _drawAmbient(dt, elapsed) {
    if (!this.aCtx) return;
    const ctx = this.aCtx;
    ctx.clearRect(0, 0, this.aW, this.aH);

    for (let i = 0; i < this.ambientItems.length; i++) {
      const p = this.ambientItems[i];
      p.x += (p.vx + Math.sin(elapsed * 1.4 + p.swayPhase) * 14) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.x > this.aW + 30) p.x = -24;
      if (p.x < -30) p.x = this.aW + 24;
      if (this.atmosphere === 'fireflies') {
        if (p.y < -25) Object.assign(p, this._makeAmbientParticle(false));
      } else if (p.y > this.aH + 25) {
        Object.assign(p, this._makeAmbientParticle(false));
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (this.atmosphere === 'snow') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.atmosphere === 'fireflies') {
        const pulse = 0.55 + Math.sin(elapsed * 3.5 + p.swayPhase) * 0.45;
        ctx.globalAlpha = pulse;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.atmosphere === 'maple') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.4, -p.size * 0.2);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(p.size * 0.3, p.size * 0.35);
        ctx.lineTo(0, p.size * 0.9);
        ctx.lineTo(-p.size * 0.3, p.size * 0.35);
        ctx.lineTo(-p.size, 0);
        ctx.lineTo(-p.size * 0.4, -p.size * 0.2);
        ctx.closePath();
        ctx.fill();
      } else {
        // Ink Blossom petal
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFx(dt) {
    if (!this.fCtx) return;
    const ctx = this.fCtx;
    ctx.clearRect(0, 0, this.fW, this.fH);

    // Particles
    for (let i = this.fxItems.length - 1; i >= 0; i--) {
      const p = this.fxItems[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxItems.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      if (p.type !== 'ember') p.vy += 120 * dt;
      else p.vy -= 40 * dt;
      p.rot += p.vrot * dt;

      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.type === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * (1 - t * 0.2), p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'flake') {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.8, p.size * (1 - t * 0.45)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Lightning bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bolts.splice(i, 1);
        continue;
      }
      const alpha = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      b.pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }
  }
}
