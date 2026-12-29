(function () {
  window.TG = window.TG || {};

  class ParticleSystem {
    constructor() {
      this.reset();
    }

    reset() {
      this.particles = [];
      this.rings = [];
      this.callouts = [];
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.vx *= 1 - p.drag * dt;
        p.vy *= 1 - p.drag * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.spin) p.rot += p.spin * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        const progress = 1 - r.life / r.maxLife;
        r.radius = r.startRadius + (r.endRadius - r.startRadius) * (1 - Math.pow(1 - progress, 2.5));
      }

      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.callouts.splice(i, 1);
          continue;
        }
        c.y += c.vy * dt;
        c.vy *= Math.pow(0.25, dt);
      }
    }

    spawn(opts) {
      if (this.particles.length > 420) return;
      this.particles.push({
        x: opts.x,
        y: opts.y,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        size: opts.size || 4,
        endSize: opts.endSize !== undefined ? opts.endSize : 1,
        color: opts.color || '#f6e3c5',
        life: opts.life || 0.5,
        maxLife: opts.life || 0.5,
        gravity: opts.gravity !== undefined ? opts.gravity : 260,
        drag: opts.drag !== undefined ? opts.drag : 1.2,
        shape: opts.shape || 'circle',
        rot: opts.rot || 0,
        spin: opts.spin || 0,
        glow: Boolean(opts.glow)
      });
    }

    spawnRing(x, y, startRadius, endRadius, color, life = 0.42, lineWidth = 4) {
      this.rings.push({
        x,
        y,
        radius: startRadius,
        startRadius,
        endRadius,
        color,
        life,
        maxLife: life,
        lineWidth
      });
    }

    spawnCallout(x, y, text, color = '#ffd37a', scale = 1, duration = 1.25) {
      this.callouts.push({
        x,
        y,
        text,
        color,
        scale,
        life: duration,
        maxLife: duration,
        vy: -88
      });
    }

    burstSand(x, y, count = 14, dirX = -1, speed = 220) {
      const palette = ['#f5c985', '#dfa258', '#c6823b', '#ffe2b0'];
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * (0.15 + Math.random() * 0.72);
        const spd = speed * (0.4 + Math.random() * 0.85);
        this.spawn({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(ang) * spd * (dirX >= 0 ? 1 : -1) * 0.65 + dirX * 45,
          vy: Math.sin(ang) * spd - 40,
          size: 2.5 + Math.random() * 4.5,
          endSize: 0.5,
          color: palette[i % palette.length],
          life: 0.35 + Math.random() * 0.4,
          gravity: 480,
          drag: 1.5
        });
      }
    }

    burstSpice(x, y, count = 18) {
      const palette = ['#d8b4fe', '#a855f7', '#fbbf24', '#f5d0fe'];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        this.spawn({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 3 + Math.random() * 4,
          endSize: 0.5,
          color: palette[i % palette.length],
          life: 0.45 + Math.random() * 0.45,
          gravity: 60,
          drag: 2.2,
          glow: true
        });
      }
    }

    burstExplosion(x, y, count = 28) {
      this.spawnRing(x, y, 12, 118, '#fb923c', 0.42, 6);
      this.spawnRing(x, y, 6, 78, '#fef08a', 0.28, 4);
      const palette = ['#fef08a', '#fb923c', '#ef4444', '#7c2d12', '#d6d3d1'];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 340;
        this.spawn({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 4 + Math.random() * 7,
          endSize: 1,
          color: palette[i % palette.length],
          life: 0.35 + Math.random() * 0.45,
          gravity: 240,
          drag: 2.4,
          glow: i < count * 0.6
        });
      }
    }

    burstSparks(x, y, color = '#38bdf8', count = 16) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 110 + Math.random() * 240;
        this.spawn({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.random() * 3,
          endSize: 0.4,
          color,
          life: 0.28 + Math.random() * 0.32,
          gravity: 160,
          drag: 2.8,
          shape: 'diamond',
          rot: ang,
          spin: 8,
          glow: true
        });
      }
    }

    spawnDustTrail(x, y, vx, vy, color = '#f3cb8f') {
      this.spawn({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: vx * 0.15 + (Math.random() - 0.5) * 35,
        vy: vy * 0.12 - Math.random() * 25,
        size: 3 + Math.random() * 4,
        endSize: 9 + Math.random() * 5,
        color,
        life: 0.35 + Math.random() * 0.25,
        gravity: -25,
        drag: 2.1
      });
    }

    render(ctx) {
      // Shockwave rings
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        const alpha = Math.max(0, r.life / r.maxLife);
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = r.lineWidth * alpha;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const t = 1 - p.life / p.maxLife;
        const alpha = Math.max(0, 1 - t * t);
        const sz = p.size + (p.endSize - p.size) * t;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.glow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = p.color;
        if (p.shape === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.65, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, sz), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating arcade callouts
      for (let i = 0; i < this.callouts.length; i++) {
        const c = this.callouts[i];
        const progress = 1 - c.life / c.maxLife;
        const alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
        const pop = progress < 0.14 ? 0.65 + (progress / 0.14) * 0.5 : progress < 0.25 ? 1.15 - ((progress - 0.14) / 0.11) * 0.15 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${Math.round(20 * c.scale * pop)}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.92)';
        ctx.lineJoin = 'round';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }
    }
  }

  window.TG.Particles = ParticleSystem;
})();
