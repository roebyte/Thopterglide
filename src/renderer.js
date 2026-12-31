(function () {
  window.TG = window.TG || {};
  const { CONFIG, rgb } = window.TG;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = 1;
      this.hudClearY = 62;
      this.stars = [];
      for (let i = 0; i < 95; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.52,
          r: 0.7 + Math.random() * 1.6,
          tw: Math.random() * Math.PI * 2
        });
      }
      this.resize();
    }

    resize() {
      const vv = window.visualViewport;
      const width = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
      const height = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = width;
      this.height = height;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      return { width: this.width, height: this.height };
    }

    render(game, time) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const distMeters = Math.max(0, game.player.x / CONFIG.PIXELS_PER_METER);
      const biome = game.terrain.getBiome(distMeters);
      const planet = game.getCurrentPlanet ? game.getCurrentPlanet() : window.TG.PLANETS[0];
      const altitudeMeters =
        game.altitudeMeters !== undefined
          ? game.altitudeMeters
          : Math.max(0, Math.round((game.terrain.getY(game.player.x) - game.player.y) / CONFIG.PIXELS_PER_METER));

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Sky, stars, planet sun/eclipse, atmospheric limb & twin Arrakis moons
      this._drawSky(ctx, w, h, biome, game.camera, time, planet, altitudeMeters);

      // 2. Parallax ridges & distant world props (drops away as you climb into space!)
      this._drawParallax(ctx, w, h, biome, game.camera, time, altitudeMeters);

      // 3. Ambient desert wind streaks
      this._drawWindStreaks(ctx, w, h, game.player, time);

      // Camera transform + screen shake
      const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 2 : 0;
      const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 2 : 0;
      const cam = game.camera;
      const zoom = cam.zoom;

      ctx.save();
      ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
      ctx.scale(zoom, zoom);
      ctx.translate(-cam.x, -cam.y);

      const viewLeft = cam.x - (w * 0.55) / zoom;
      const viewRight = cam.x + (w * 0.55) / zoom;
      const viewBottom = cam.y + (h * 0.65) / zoom;

      // 4. Entities behind dunes (thermals, geyser plumes, sandworms peeking out)
      this._drawEntities(ctx, game, viewLeft, viewRight, time, 'back');

      // 5. Dune terrain & surface zones
      this._drawTerrain(ctx, game.terrain, biome, viewLeft, viewRight, viewBottom, time);

      // 6. Launch cliff platform prop
      if (viewLeft < 180) {
        this._drawLaunchRamp(ctx, game.terrain, time);
      }

      // 7. Personal best flag marker
      if (game.save.bestDistance > 15) {
        const bx = game.save.bestDistance * CONFIG.PIXELS_PER_METER;
        if (bx >= viewLeft - 80 && bx <= viewRight + 80) {
          this._drawBestFlag(ctx, bx, game.terrain.getY(bx), game.save.bestDistance, time);
        }
      }

      // 7b. Playful non-colliding desert signposts every ~220m
      this._drawSignposts(ctx, game.terrain, viewLeft, viewRight);

      // 8. Foreground entities (thumpers, mines, rings, rocks, drones, carryalls, shields, satellites, ships, Heighliner)
      this._drawEntities(ctx, game, viewLeft, viewRight, time, 'front');

      // 9. Maker-hook tether lines during worm ride or grapple beam during carryall swing
      if (game.state === 'worm_ride' && game.activeWorm) {
        this._drawWormTethers(ctx, game.player, game.activeWorm, time);
      } else if (game.state === 'carryall_swing' && game.activeCarryall) {
        this._drawCarryallTether(ctx, game.player, game.activeCarryall, time);
      }

      // 10. Ornithopter
      this._drawThopter(ctx, game.player, game, time);

      // 11. World-space aiming gauge (when aiming)
      if (game.state === 'aim_angle' || game.state === 'aim_power') {
        this._drawAimGauge(ctx, game, time);
      }

      // 12. Particles & floating callouts
      game.particles.render(ctx);

      // 13. The Coriolis Sandstorm Wall (Arrakis only — Bonus Worlds have no pursuing storm)
      if (!game.inBonusStage) {
        this._drawStormWall(ctx, game.stormX, viewLeft, viewBottom, cam.y - (h * 0.7) / zoom, time);
      }

      ctx.restore();

      // 14. Off-screen high-altitude indicator
      const screenPlayerY = (game.player.y - cam.y) * zoom + h * 0.5;
      if (screenPlayerY < 26 && game.state !== 'summary' && game.state !== 'warp') {
        const badgeY = Math.max(54, Math.min(h * 0.35, this.hudClearY));
        const screenPlayerX = Math.max(54, Math.min(w - 54, (game.player.x - cam.x) * zoom + w * 0.5));
        ctx.save();
        ctx.fillStyle = 'rgba(22, 13, 8, 0.85)';
        ctx.strokeStyle = '#ffd37a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(screenPlayerX - 42, badgeY, 84, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd37a';
        ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`▲ ${altitudeMeters} m`, screenPlayerX, badgeY + 14);
        ctx.restore();
      }

      // 14b. Orbital Heighliner Beacon when flying high on Arrakis and a rare Heighliner is ahead above view
      if (altitudeMeters >= 300 && !game.inBonusStage && game.state === 'flying') {
        let bestH = null;
        const ents = game.entities.entities;
        for (let i = 0; i < ents.length; i++) {
          const e = ents[i];
          if (e.type === 'heighliner' && !e.warped && e.x > game.player.x - 120 && e.x < game.player.x + 4400) {
            if (!bestH || e.x < bestH.x) bestH = e;
          }
        }
        if (bestH) {
          const hScreenY = (bestH.y - cam.y) * zoom + h * 0.5;
          const rawX = (bestH.x - cam.x) * zoom + w * 0.5;
          if (hScreenY < 45 || rawX > w - 40) {
            const distPx = bestH.x - game.player.x;
            const distM = Math.max(0, Math.round(distPx / window.TG.CONFIG.PIXELS_PER_METER));
            const hScreenX = Math.max(92, Math.min(w - 92, rawX));
            const by = Math.max(54, this.hudClearY + 2);
            const label = rawX > w - 40 && distM > 20 ? `🌌 HIGHLINER ${distM} m ↗` : '🌌 HIGHLINER ↑';
            ctx.save();
            ctx.fillStyle = 'rgba(12, 22, 42, 0.88)';
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.roundRect(hScreenX - 84, by, 168, 26, 13);
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#a5f3fc';
            ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, hScreenX, by + 13);
            ctx.restore();
          }
        }
      }

      // 14c. Right-edge Return Portal beacon when approaching the end of a Bonus Stage
      if (game.inBonusStage && game.state === 'flying') {
        const ents = game.entities.entities;
        let portal = null;
        for (let i = 0; i < ents.length; i++) {
          if (ents[i].type === 'return_portal' && !ents[i].triggered) {
            portal = ents[i];
            break;
          }
        }
        if (portal) {
          const distPx = portal.x - game.player.x;
          if (distPx > 60 && distPx < 2200) {
            const pScreenX = (portal.x - cam.x) * zoom + w * 0.5;
            if (pScreenX > w - 40) {
              const distM = Math.max(1, Math.round(distPx / window.TG.CONFIG.PIXELS_PER_METER));
              const bx = w - 84;
              const by = Math.max(66, Math.min(h - 90, h * 0.42));
              ctx.save();
              ctx.fillStyle = 'rgba(12, 22, 42, 0.88)';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2;
              ctx.shadowColor = '#22d3ee';
              ctx.shadowBlur = 10;
              ctx.beginPath();
              ctx.roundRect(bx - 64, by - 14, 128, 28, 14);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(`🏜 PORTAL ${distM} m →`, bx, by);
              ctx.restore();
            }
          }
        }
      }

      // 15. Subtle high-speed edge lines
      const spd = Math.hypot(game.player.vx, game.player.vy);
      if (spd > 780 && game.state !== 'summary' && game.state !== 'warp') {
        this._drawSpeedLines(ctx, w, h, Math.min(1, (spd - 780) / 550), time);
      }

      // 16. Spice trance golden-violet aura overlay
      if (game.spiceTranceTimer > 0 && game.state !== 'warp') {
        const alpha = Math.min(0.24, game.spiceTranceTimer * 0.14);
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        grad.addColorStop(1, `rgba(168, 85, 247, ${alpha})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // 17. Full-screen Guild Spacefold Warp tunnel
      if (game.state === 'warp') {
        this._drawWarpOverlay(ctx, w, h, game, time);
      }

      ctx.restore();
    }

    _drawSky(ctx, w, h, biome, cam, time, planet, altitudeMeters = 0) {
      const spaceT = Math.max(0, Math.min(1, (altitudeMeters - 70) / 240));
      const deepSpaceT = Math.max(0, Math.min(1, (altitudeMeters - 310) / 200));
      const lerpC = (a, b, t) => [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
      ];
      const topC = lerpC(biome.skyTop, [3, 5, 16], spaceT);
      const midC = lerpC(biome.skyMid, [8, 12, 36], spaceT);
      const botC = lerpC(biome.skyBottom, [18, 28, 62], spaceT);

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, rgb(topC));
      grad.addColorStop(0.56, rgb(midC));
      grad.addColorStop(1, rgb(botC));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Cosmic Spacefold nebula bands above 310m (High Orbit & Spacefold Belt!)
      if (deepSpaceT > 0.02) {
        ctx.save();
        ctx.globalAlpha = deepSpaceT * 0.42;
        const neb1 = ctx.createRadialGradient(w * 0.28, h * 0.26, 20, w * 0.28, h * 0.26, Math.max(w * 0.48, 360));
        neb1.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
        neb1.addColorStop(0.5, 'rgba(139, 92, 246, 0.25)');
        neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, w, h);

        const neb2 = ctx.createRadialGradient(w * 0.72, h * 0.38, 16, w * 0.72, h * 0.38, Math.max(w * 0.42, 320));
        neb2.addColorStop(0, 'rgba(192, 132, 252, 0.48)');
        neb2.addColorStop(0.55, 'rgba(56, 189, 248, 0.18)');
        neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Stars (grow intense in deeper biomes and across full sky in Stratosphere/Orbit!)
      const starAlpha = Math.max(biome.stars, spaceT * 0.98);
      if (starAlpha > 0.02) {
        ctx.save();
        for (let i = 0; i < this.stars.length; i++) {
          const s = this.stars[i];
          const twinkle = 0.65 + 0.35 * Math.sin(time * 1.9 + s.tw);
          ctx.globalAlpha = starAlpha * twinkle;
          ctx.fillStyle = i % 7 === 0 && spaceT > 0.25 ? '#bae6fd' : i % 11 === 0 && deepSpaceT > 0.2 ? '#f0abfc' : '#fff6e0';
          ctx.beginPath();
          const sy = spaceT > 0.2 ? (s.y / 0.52) * h * 0.92 : s.y * h;
          ctx.arc(s.x * w, sy, s.r * (1 + spaceT * 0.35 + deepSpaceT * 0.25), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Planetary atmospheric limb glow along the lower horizon when ascending into Orbit
      if (spaceT > 0.25) {
        const limbAlpha = (spaceT - 0.25) / 0.75;
        const atmo = (planet && planet.atmosphereColor) || [255, 178, 92];
        ctx.save();
        const limbR = Math.max(w * 1.15, 920);
        const cx = w * 0.5;
        const cy = h + limbR * 0.84;
        const lg = ctx.createRadialGradient(cx, cy, limbR * 0.92, cx, cy, limbR * 1.07);
        lg.addColorStop(0, rgb(atmo, 0.5 * limbAlpha));
        lg.addColorStop(0.55, rgb(atmo, 0.2 * limbAlpha));
        lg.addColorStop(1, rgb(atmo, 0));
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(cx, cy, limbR * 1.07, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Planet-specific sun / Black Sun eclipse
      const sunStyle = (planet && planet.sunStyle) || 'desert';
      const sunX = w * 0.74 - ((cam.x * 0.004) % 90);
      const sunY = h * 0.24;
      const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 210);
      if (sunStyle === 'eclipse') {
        halo.addColorStop(0, 'rgba(248, 113, 113, 0.82)');
        halo.addColorStop(0.28, 'rgba(255, 232, 224, 0.34)');
        halo.addColorStop(0.55, 'rgba(185, 28, 28, 0.14)');
        halo.addColorStop(1, 'rgba(185, 28, 28, 0)');
      } else {
        halo.addColorStop(0, rgb(biome.sunGlow, 0.58));
        halo.addColorStop(0.45, rgb(biome.sunGlow, 0.16));
        halo.addColorStop(1, rgb(biome.sunGlow, 0));
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 210, 0, Math.PI * 2);
      ctx.fill();

      if (sunStyle === 'eclipse') {
        // Giedi Prime's iconic Black Sun with fiery pale-crimson eclipse corona
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.9)';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 22;
        ctx.fillStyle = '#09070b';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = rgb(biome.sunColor, 0.95);
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunStyle === 'crimson' ? 60 : 54, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twin moons (Arrakis) or lone planet moon (Caladan / Salusa) — grow brighter in High Orbit!
      const moonVis = Math.max(biome.moonAlpha, deepSpaceT * 0.92);
      if (moonVis > 0.04) {
        ctx.save();
        ctx.globalAlpha = moonVis;
        const mScale = 1 + deepSpaceT * 0.35;
        ctx.fillStyle = sunStyle === 'ocean' ? '#e0f2fe' : sunStyle === 'crimson' ? '#fca5a5' : '#f5e4cb';
        ctx.beginPath();
        ctx.arc(w * 0.22, h * 0.17, 26 * mScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgb(topC, 0.55);
        ctx.beginPath();
        ctx.arc(w * 0.22 + 9 * mScale, h * 0.17 - 4 * mScale, 23 * mScale, 0, Math.PI * 2);
        ctx.fill();

        if (sunStyle === 'desert') {
          ctx.fillStyle = '#e7d0b8';
          ctx.beginPath();
          ctx.arc(w * 0.29, h * 0.23, 12 * mScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Wispy clouds fade out smoothly in Stratosphere/Orbit
      const cloudAlpha = 0.16 * (1 - spaceT);
      if (cloudAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = rgb(biome.crest, cloudAlpha);
        for (let i = 0; i < 4; i++) {
          const cw = 150 + (i % 3) * 55;
          const ch = 16 + (i % 2) * 8;
          const cx = ((w + 260) - (((time * (6 + i * 2) + cam.x * 0.03 + i * 370) % (w + 360)))) - 80;
          const cy = h * (0.14 + (i % 3) * 0.085);
          ctx.beginPath();
          ctx.ellipse(cx, cy, cw * 0.5, ch, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - cw * 0.22, cy + 5, cw * 0.3, ch * 0.72, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + cw * 0.24, cy + 4, cw * 0.28, ch * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawParallax(ctx, w, h, biome, cam, time, altitudeMeters = 0) {
      const horizonDrop = Math.max(0, Math.min(h * 0.55, (altitudeMeters - 30) * 2.2));
      const layers = [
        { factor: 0.06, baseY: h * 0.62 + horizonDrop, amp: 52, freq: 0.0024, color: biome.ridge1, mesa: true },
        { factor: 0.14, baseY: h * 0.70 + horizonDrop * 1.15, amp: 44, freq: 0.0038, color: biome.ridge2, mesa: false },
        { factor: 0.24, baseY: h * 0.78 + horizonDrop * 1.3, amp: 34, freq: 0.0056, color: biome.ridge3, mesa: false }
      ];

      layers.forEach((layer, idx) => {
        if (layer.baseY - layer.amp - 65 > h) return;
        ctx.fillStyle = rgb(layer.color);
        ctx.beginPath();
        ctx.moveTo(0, h);
        const scroll = cam.x * layer.factor;
        const step = 28;
        for (let sx = 0; sx <= w + step; sx += step) {
          const wx = sx + scroll;
          let y = layer.baseY + Math.sin(wx * layer.freq + idx * 2) * layer.amp + Math.cos(wx * layer.freq * 2.1) * (layer.amp * 0.38);
          if (layer.mesa) {
            // Flat-topped rocky mesas
            const ridge = Math.sin(wx * 0.0014 + 0.7);
            if (ridge > 0.58) y -= 58;
            else if (ridge > 0.42) y -= (ridge - 0.42) / 0.16 * 58;
          }
          ctx.lineTo(sx, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Distant Sietch rock fortress towers with tiny warm lit windows
        if (idx === 0) {
          const sx = ((680 - scroll * 0.5) % (w + 520) + (w + 520)) % (w + 520) - 200;
          const sy = layer.baseY + Math.sin((sx + scroll) * layer.freq) * layer.amp;
          ctx.save();
          ctx.fillStyle = rgb(layer.color);
          ctx.fillRect(sx - 26, sy - 64, 18, 68);
          ctx.fillRect(sx - 8, sy - 86, 22, 90);
          ctx.fillRect(sx + 14, sy - 50, 14, 54);
          ctx.fillStyle = 'rgba(255, 220, 130, 0.65)';
          for (let wy = 0; wy < 3; wy++) {
            ctx.fillRect(sx - 1 + (wy % 2) * 5, sy - 74 + wy * 16, 4, 5);
          }
          ctx.fillRect(sx - 19, sy - 50, 4, 4);
          ctx.restore();
        }

        // Distant tiny Harvester plume on middle ridge
        if (idx === 1) {
          const hx = ((1100 - scroll * 0.75) % (w + 400) + (w + 400)) % (w + 400) - 200;
          const hy = layer.baseY + Math.sin((hx + scroll) * layer.freq + 2) * layer.amp;
          ctx.save();
          ctx.fillStyle = rgb(biome.crest, 0.25);
          for (let p = 0; p < 4; p++) {
            const drift = Math.sin(time * 0.8 + p) * 6;
            ctx.beginPath();
            ctx.arc(hx - p * 12 + drift, hy - 6 - p * 8, 7 + p * 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      });
    }

    _drawWindStreaks(ctx, w, h, player, time) {
      const speedFactor = Math.max(0.35, Math.min(2.2, Math.abs(player.vx) / 420));
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 188, 0.16)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const len = 65 + (i % 4) * 35;
        const speed = (140 + (i % 5) * 45) * speedFactor;
        const x = w - (((time * speed + i * 213) % (w + len * 2)) - len);
        const y = ((i * 89 + 40) % (h * 0.78));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y - 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSpeedLines(ctx, w, h, intensity, time) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 238, 200, ${0.28 * intensity})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const y = ((i * 107 + Math.floor(time * 60) * 19) % h);
        const len = 80 + (i % 3) * 70;
        const x = i % 2 === 0 ? w - len - ((time * 900 + i * 90) % 140) : ((time * 750 + i * 70) % 120);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTerrain(ctx, terrain, biome, viewLeft, viewRight, viewBottom, time) {
      const startX = Math.floor(viewLeft / 16) * 16 - 16;
      const endX = Math.ceil(viewRight / 16) * 16 + 16;
      const step = 16;

      // Main sand polygon gradient
      const grad = ctx.createLinearGradient(0, -160, 0, viewBottom);
      grad.addColorStop(0, rgb(biome.sandTop));
      grad.addColorStop(0.45, rgb(biome.sandMid));
      grad.addColorStop(1, rgb(biome.sandDeep));

      ctx.beginPath();
      ctx.moveTo(startX, viewBottom);
      for (let x = startX; x <= endX; x += step) {
        ctx.lineTo(x, terrain.getY(x));
      }
      ctx.lineTo(endX, viewBottom);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Secondary dune shadow contour slightly below crest
      ctx.beginPath();
      for (let x = startX; x <= endX; x += step) {
        const y = terrain.getY(x) + 14 + Math.sin(x * 0.015) * 4;
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgb(biome.sandDeep, 0.25);
      ctx.lineWidth = 10;
      ctx.stroke();

      // Sunlit dune crest highlight
      ctx.beginPath();
      for (let x = startX; x <= endX; x += step) {
        const y = terrain.getY(x);
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgb(biome.crest, 0.9);
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Special terrain zones: Glass Ramp, Spice Field & Quicksand
      const zones = terrain.getZonesInRange(startX, endX);
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (z.type === 'spice_field') {
          ctx.save();
          // Rich cinnamon-violet Melange deposit blended along the dune surface
          ctx.beginPath();
          for (let x = z.x1; x <= z.x2; x += 10) {
            const y = terrain.getY(x) + 1;
            if (x === z.x1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(139, 92, 246, 0.62)';
          ctx.lineWidth = 22;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 8;
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 12;
          ctx.stroke();

          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Crystalline glints & rising violet-gold Spice motes right off the sand
          ctx.shadowBlur = 6;
          for (let gx = z.x1 + 22; gx < z.x2 - 18; gx += 32) {
            const gy = terrain.getY(gx);
            const lift = ((time * 24 + gx * 0.7) % 28);
            const alpha = Math.sin((lift / 28) * Math.PI);
            ctx.fillStyle = gx % 64 < 32 ? `rgba(233, 213, 255, ${alpha * 0.85})` : `rgba(253, 230, 138, ${alpha * 0.8})`;
            ctx.beginPath();
            ctx.arc(gx + Math.sin(time * 2 + gx) * 5, gy - 4 - lift, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (z.type === 'drum_sand') {
          ctx.save();
          ctx.beginPath();
          for (let x = z.x1; x <= z.x2; x += 8) {
            const y = terrain.getY(x);
            if (x === z.x1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 12;
          ctx.stroke();

          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 8;
          ctx.stroke();

          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.6;
          ctx.stroke();

          // Animated concentric seismic bass-wave arcs along the drum sand
          ctx.shadowBlur = 0;
          for (let gx = z.x1 + 26; gx < z.x2 - 20; gx += 46) {
            const gy = terrain.getY(gx);
            const wave = (time * 2.2 + gx * 0.013) % 1;
            const r = 8 + wave * 26;
            ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - wave) * 0.78})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(gx, gy - 2, r, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();
          }
          ctx.restore();
        } else if (z.type === 'quicksand') {
          ctx.save();
          ctx.beginPath();
          for (let x = z.x1; x <= z.x2; x += 8) {
            const y = terrain.getY(x);
            if (x === z.x1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 5;
          ctx.stroke();

          // Bubbling ripples
          for (let bx = z.x1 + 20; bx < z.x2 - 20; bx += 30) {
            const by = terrain.getY(bx) + 3;
            const r = 3 + ((time * 9 + bx) % 7);
            ctx.strokeStyle = `rgba(253, 230, 138, ${Math.max(0, 1 - r / 10) * 0.6})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(bx, by, r * 1.6, r * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (z.type === 'oil_slick') {
          ctx.save();
          ctx.beginPath();
          for (let x = z.x1; x <= z.x2; x += 8) {
            const y = terrain.getY(x) + 1;
            if (x === z.x1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 7;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.stroke();

          // Glossy sliding sheen streaks along oil ramp
          ctx.shadowBlur = 0;
          for (let gx = z.x1 + 24; gx < z.x2 - 22; gx += 44) {
            const shift = ((time * 110 + gx) % Math.max(40, z.x2 - z.x1));
            const sx = z.x1 + shift;
            const sy = terrain.getY(sx) - 2;
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 16, terrain.getY(sx + 16) - 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (z.type === 'lava_fissure') {
          ctx.save();
          ctx.beginPath();
          for (let x = z.x1; x <= z.x2; x += 8) {
            const y = terrain.getY(x) + 1;
            if (x === z.x1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 20;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = '#ea580c';
          ctx.lineWidth = 10;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 16;
          ctx.stroke();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Rising glowing magma embers
          ctx.shadowBlur = 8;
          for (let gx = z.x1 + 18; gx < z.x2 - 16; gx += 28) {
            const gy = terrain.getY(gx);
            const lift = ((time * 38 + gx * 0.9) % 44);
            const alpha = Math.sin((lift / 44) * Math.PI);
            ctx.fillStyle = gx % 56 < 28 ? `rgba(253, 224, 71, ${alpha * 0.9})` : `rgba(251, 146, 60, ${alpha * 0.9})`;
            ctx.beginPath();
            ctx.arc(gx + Math.sin(time * 3 + gx) * 6, gy - 4 - lift, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (terrain.planetId === 'caladan') {
        // Animated turquoise ocean whitecaps & deep wave shimmer
        ctx.save();
        ctx.beginPath();
        for (let x = startX; x <= endX; x += 12) {
          const y = terrain.getY(x) + Math.sin(time * 2.6 + x * 0.04) * 2.2;
          if (x === startX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.88)';
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        const firstWave = Math.floor(startX / 96) * 96;
        for (let rx = firstWave; rx <= endX; rx += 96) {
          const ry = terrain.getY(rx) + 28 + ((Math.abs(rx * 11) % 34));
          const drift = Math.sin(time * 1.9 + rx * 0.02) * 14;
          ctx.beginPath();
          ctx.moveTo(rx + drift, ry);
          ctx.quadraticCurveTo(rx + drift + 22, ry - 6, rx + drift + 44, ry + 1);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Subtle foreground sand/ash ripple lines & pebbles for tactile richness
        ctx.save();
        ctx.strokeStyle = rgb(biome.sandDeep, 0.16);
        ctx.lineWidth = 2;
        const firstRip = Math.floor(startX / 120) * 120;
        for (let rx = firstRip; rx <= endX; rx += 120) {
          const ry = terrain.getY(rx) + 42 + ((Math.abs(rx * 13) % 45));
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.quadraticCurveTo(rx + 26, ry - 4, rx + 54, ry + 1);
          ctx.stroke();

          // Tiny pebble
          ctx.fillStyle = rgb(biome.sandDeep, 0.3);
          ctx.beginPath();
          ctx.ellipse(rx + 74, terrain.getY(rx + 74) + 26, 4.5, 2.2, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawLaunchRamp(ctx, terrain, time) {
      const y = terrain.getY(0);
      ctx.save();
      // Basalt outpost ledge beneath launch perch
      ctx.fillStyle = '#3f281b';
      ctx.beginPath();
      ctx.moveTo(-120, y + 60);
      ctx.lineTo(-95, y);
      ctx.lineTo(82, y);
      ctx.lineTo(105, y + 20);
      ctx.lineTo(80, y + 75);
      ctx.closePath();
      ctx.fill();

      // Metallic launch rail
      ctx.fillStyle = '#78716c';
      ctx.fillRect(-46, y - 5, 118, 7);

      // Beacon light pole
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-62, y);
      ctx.lineTo(-62, y - 56);
      ctx.stroke();

      const blink = 0.45 + 0.55 * Math.sin(time * 5);
      ctx.fillStyle = `rgba(251, 191, 36, ${blink})`;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(-62, y - 58, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBestFlag(ctx, x, y, distMeters, time) {
      ctx.save();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 78);
      ctx.stroke();

      const wave = Math.sin(time * 5) * 6;
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(x, y - 78);
      ctx.quadraticCurveTo(x + 26, y - 72 + wave, x + 52, y - 64 - wave * 0.4);
      ctx.lineTo(x, y - 50);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BEST ${Math.round(distMeters)}m`, x + 2, y - 88);
      ctx.restore();
    }

    _drawSignposts(ctx, terrain, viewLeft, viewRight) {
      const labels = [
        'ARRAKEEN →',
        'ACHTUNG WÜRMER!',
        'KEIN PARKEN!',
        'SPICE VORAUS!',
        'VORSICHT: DÜNE',
        'GRATIS-TURBO →'
      ];
      const interval = 2640; // ~220m
      const firstIdx = Math.max(1, Math.floor(viewLeft / interval));
      const lastIdx = Math.ceil(viewRight / interval);
      for (let idx = firstIdx; idx <= lastIdx; idx++) {
        const x = idx * interval;
        const y = terrain.getY(x);
        const text = labels[(idx - 1) % labels.length];
        const tilt = (idx % 2 === 0 ? 1 : -1) * 0.08;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        // Wooden post
        ctx.fillStyle = '#5c3d28';
        ctx.fillRect(-3, -54, 6, 62);
        // Painted desert sign board
        ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
        const tw = Math.max(76, ctx.measureText(text).width + 16);
        ctx.fillStyle = '#925e34';
        ctx.strokeStyle = '#3d2412';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5, -62, tw, 22, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, -51);
        ctx.restore();
      }
    }

    _drawEntities(ctx, game, viewLeft, viewRight, time, layer) {
      const ents = game.entities.entities;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        const margin =
          e.type === 'sandworm'
            ? e.length * 0.75 + 220
            : e.type === 'heighliner' ||
                e.type === 'return_portal' ||
                e.type === 'harkonnen_frigate' ||
                e.type === 'choam_freighter' ||
                e.type === 'sardaukar_drop' ||
                e.type === 'fold_rift'
              ? 380
              : 280;
        if (e.x < viewLeft - margin || e.x > viewRight + margin) continue;

        if (layer === 'back') {
          if (e.type === 'thermal') this._drawThermal(ctx, e, time);
          else if (e.type === 'jetstream') this._drawJetstream(ctx, e, time);
          else if (e.type === 'geyser') this._drawGeyser(ctx, e, time);
          else if (e.type === 'sandworm') this._drawSandworm(ctx, e, time);
          else if (e.type === 'waterspout') this._drawWaterspout(ctx, e, time);
          else if (e.type === 'steam_vent') this._drawSteamVent(ctx, e, time);
          else if (e.type === 'lava_thermal') this._drawLavaThermal(ctx, e, time);
          else if (e.type === 'return_portal') this._drawReturnPortal(ctx, e, time);
          else if (e.type === 'fold_rift' && !e.dead) this._drawFoldRift(ctx, e, time);
        } else {
          if (e.type === 'thumper') this._drawThumper(ctx, e, time);
          else if (e.type === 'harvester' && !e.dead) this._drawHarvester(ctx, e, time);
          else if (e.type === 'wind_cell' && !e.dead) this._drawWindCell(ctx, e, time);
          else if (e.type === 'mine' && !e.dead) this._drawMine(ctx, e, time);
          else if (e.type === 'rock' && !e.dead) this._drawRock(ctx, e);
          else if (e.type === 'reef' && !e.dead) this._drawReef(ctx, e, time);
          else if (e.type === 'drone' && !e.dead) this._drawDrone(ctx, e, time);
          else if (e.type === 'carryall') this._drawCarryall(ctx, e, time);
          else if (e.type === 'shield_pickup' && !e.dead) this._drawShieldPickup(ctx, e, time);
          else if (e.type === 'planet_resource' && !e.dead) this._drawPlanetResource(ctx, e, time);
          else if (e.type === 'weather_sat' && !e.dead) this._drawWeatherSat(ctx, e, time);
          else if (e.type === 'spice_balloon' && !e.dead) this._drawSpiceBalloon(ctx, e, time);
          else if (e.type === 'storm_cloud' && !e.dead) this._drawStormCloud(ctx, e, time);
          else if (e.type === 'bg_ship' && !e.dead) this._drawBeneGesseritShip(ctx, e, time);
          else if (e.type === 'harkonnen_frigate' && !e.dead) this._drawHarkonnenFrigate(ctx, e, time);
          else if (e.type === 'sardaukar_drop' && !e.dead) this._drawSardaukarDrop(ctx, e, time);
          else if (e.type === 'choam_freighter' && !e.dead) this._drawChoamFreighter(ctx, e, time);
          else if (e.type === 'orbital_debris' && !e.dead) this._drawOrbitalDebris(ctx, e, time);
          else if (e.type === 'defense_sat' && !e.dead) this._drawDefenseSat(ctx, e, time);
          else if (e.type === 'heighliner' && !e.dead) this._drawHeighliner(ctx, e, time);
        }
      }
    }

    _drawSpiceBalloon(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Soft warm amber-violet spice glow
      const glow = ctx.createRadialGradient(0, -10, 10, 0, -10, 68);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      glow.addColorStop(0.55, 'rgba(168, 85, 247, 0.22)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -10, 68, 0, Math.PI * 2);
      ctx.fill();

      // Suspension cables to gondola
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.lineTo(-12, 34);
      ctx.moveTo(22, 16);
      ctx.lineTo(12, 34);
      ctx.stroke();

      // Collector gondola
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, 32, 32, 16, 5);
      ctx.fill();
      ctx.stroke();

      // Pulsing spice beacon inside gondola
      const pulse = 0.65 + Math.sin(time * 6 + e.phase) * 0.35;
      ctx.fillStyle = `rgba(192, 132, 252, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 40, 5, 0, Math.PI * 2);
      ctx.fill();

      // Dirigible balloon gasbag
      const bagGrad = ctx.createLinearGradient(0, -48, 0, 18);
      bagGrad.addColorStop(0, '#fde047');
      bagGrad.addColorStop(0.5, '#d97706');
      bagGrad.addColorStop(1, '#6b21a8');
      ctx.fillStyle = bagGrad;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -14, 46, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vertical seam ribs
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -14, 22, 31, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Upward boost chevron hint
      const liftY = -56 - ((time * 24) % 10);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, liftY + 6);
      ctx.lineTo(0, liftY - 2);
      ctx.lineTo(10, liftY + 6);
      ctx.stroke();

      ctx.restore();
    }

    _drawSardaukarDrop(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Thruster flare on right (flies left)
      const flare = 0.82 + Math.sin(time * 22 + e.phase) * 0.25;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.beginPath();
      ctx.moveTo(hw - 10, -8);
      ctx.lineTo(hw + 36 * flare, 0);
      ctx.lineTo(hw - 10, 8);
      ctx.closePath();
      ctx.fill();

      // Sleek razor-edged ivory/titanium Imperial hull
      const hullGrad = ctx.createLinearGradient(0, -hh, 0, hh);
      hullGrad.addColorStop(0, '#f8fafc');
      hullGrad.addColorStop(0.55, '#94a3b8');
      hullGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-hw, 2);
      ctx.lineTo(-hw + 44, -hh + 10);
      ctx.lineTo(hw - 20, -hh + 10);
      ctx.lineTo(hw, -12);
      ctx.lineTo(hw - 18, hh - 8);
      ctx.lineTo(-hw + 30, hh - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bright golden-amber top bounce deck strip!
      ctx.strokeStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-hw + 44, -hh + 9);
      ctx.lineTo(hw - 22, -hh + 9);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Crimson ventral danger thrusters / cannons
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      for (let tx = -hw + 52; tx <= hw - 42; tx += 42) {
        ctx.beginPath();
        ctx.arc(tx, hh - 9, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Imperial gold chevron stripe
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.lineTo(24, -8);
      ctx.lineTo(14, 8);
      ctx.lineTo(-22, 8);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawChoamFreighter(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Glowing cyan-gold orbital slipstream aura
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, hw * 1.05);
      aura.addColorStop(0, 'rgba(234, 179, 8, 0.28)');
      aura.addColorStop(0.55, 'rgba(34, 211, 238, 0.20)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 1.1, hh * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Massive bronze-gold armored cargo hull
      const hull = ctx.createLinearGradient(0, -hh, 0, hh);
      hull.addColorStop(0, '#fde047');
      hull.addColorStop(0.35, '#a16207');
      hull.addColorStop(0.85, '#422006');
      hull.addColorStop(1, '#1c1917');
      ctx.fillStyle = hull;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh + 12, e.width, e.height - 24, 16);
      ctx.fill();
      ctx.stroke();

      // Cargo bay pods along side
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.6;
      for (let bx = -hw + 26; bx <= hw - 64; bx += 54) {
        ctx.beginPath();
        ctx.roundRect(bx, -hh + 26, 40, e.height - 52, 6);
        ctx.fill();
        ctx.stroke();
      }

      // Twin slipstream boost rings pulsing on top/bottom edges
      const pulse = (time * 1.6 + e.phase) % 1;
      ctx.strokeStyle = `rgba(103, 232, 249, ${(1 - pulse) * 0.78})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * (0.45 + pulse * 0.35), hh * (0.7 + pulse * 0.55), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Forward bridge glow
      ctx.fillStyle = '#67e8f9';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fillRect(-hw + 8, -12, 12, 24);
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    _drawOrbitalDebris(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Pulsing orange-red hazard ring
      const pulse = 0.75 + Math.sin(time * 5 + e.phase) * 0.25;
      ctx.strokeStyle = `rgba(248, 113, 113, ${pulse * 0.52})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(time * (e.rotSpeed || 1.1) + e.phase);
      // Twisted metallic hull shard
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, -10);
      ctx.lineTo(-4, -30);
      ctx.lineTo(26, -12);
      ctx.lineTo(18, 20);
      ctx.lineTo(-14, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Broken solar panel strut
      ctx.fillStyle = '#0c4a6e';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-40, -5, 22, 10);
      ctx.strokeRect(-40, -5, 22, 10);

      // Glowing hot warning ember core
      ctx.fillStyle = '#fb923c';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(4, 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    _drawFoldRift(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Swirling cyan-violet-gold Holtzman spacefold vortex
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, hh * 0.96);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.94)');
      grad.addColorStop(0.28, 'rgba(34, 211, 238, 0.72)');
      grad.addColorStop(0.62, 'rgba(139, 92, 246, 0.42)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 1.15, hh * 1.02, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning dimensional rings
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.rotate(time * (1.2 + r * 0.65) * (r % 2 === 0 ? 1 : -1) + e.phase);
        ctx.strokeStyle = r === 0 ? '#67e8f9' : r === 1 ? '#e879f9' : '#fde047';
        ctx.lineWidth = r === 0 ? 3.4 : 2.2;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 0, hw * (0.48 + r * 0.16), hh * (0.34 + r * 0.2), 0, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    _drawStormCloud(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Ambient storm aura
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, hw * 1.15);
      aura.addColorStop(0, 'rgba(30, 41, 59, 0.72)');
      aura.addColorStop(0.65, 'rgba(245, 158, 11, 0.16)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 1.18, hh * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered dark indigo thunderhead lobes
      const lobes = [
        [-hw * 0.52, 6, 36],
        [-hw * 0.22, -10, 44],
        [hw * 0.12, -14, 46],
        [hw * 0.48, 4, 34],
        [0, 12, 38]
      ];
      ctx.fillStyle = '#1e293b';
      for (let i = 0; i < lobes.length; i++) {
        ctx.beginPath();
        ctx.arc(lobes[i][0], lobes[i][1], lobes[i][2], 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#334155';
      for (let i = 0; i < lobes.length - 1; i++) {
        ctx.beginPath();
        ctx.arc(lobes[i][0], lobes[i][1] - 6, lobes[i][2] * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flashing amber-yellow lightning arcs across belly
      const flash = Math.sin(time * 9 + e.phase * 3);
      if (flash > -0.15) {
        ctx.strokeStyle = flash > 0.55 ? '#fef08a' : '#f59e0b';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
        ctx.lineWidth = flash > 0.55 ? 3.2 : 2.1;
        for (let b = -1; b <= 1; b++) {
          const bx = b * 36 + Math.sin(time * 12 + b) * 6;
          ctx.beginPath();
          ctx.moveTo(bx, hh * 0.25);
          ctx.lineTo(bx - 10, hh * 0.65);
          ctx.lineTo(bx + 8, hh * 0.92);
          ctx.lineTo(bx - 6, hh * 1.42);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }

    _drawHarkonnenFrigate(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Engine thruster plumes on right (flying left)
      const flare = 0.8 + Math.sin(time * 18 + e.phase) * 0.25;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
      ctx.beginPath();
      ctx.moveTo(hw - 12, -10);
      ctx.lineTo(hw + 34 * flare, 0);
      ctx.lineTo(hw - 12, 10);
      ctx.closePath();
      ctx.fill();

      // Heavy angular charcoal armored hull
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-hw, 6);
      ctx.lineTo(-hw + 32, -hh + 14);
      ctx.lineTo(hw - 26, -hh + 14);
      ctx.lineTo(hw, -10);
      ctx.lineTo(hw - 16, hh - 8);
      ctx.lineTo(-hw + 24, hh - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top safe bounce deck highlight (clear amber-gold visual affordance!)
      ctx.strokeStyle = '#fbbf24';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-hw + 34, -hh + 12);
      ctx.lineTo(hw - 28, -hh + 12);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Underside crimson danger turrets & glow ports
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      for (let tx = -hw + 48; tx <= hw - 44; tx += 44) {
        ctx.beginPath();
        ctx.arc(tx, hh - 10, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Tiny cockpit slit + Harkonnen crimson chevron
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-hw + 26, -6, 22, 6);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-10, -10, 48, 18);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.lineTo(22, -1);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawDefenseSat(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Sweeping crimson EMP warning pulse
      const pulse = (time * 1.9 + e.phase) % 1;
      ctx.strokeStyle = `rgba(248, 113, 113, ${(1 - pulse) * 0.7})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + pulse * 50, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dark-steel blades
      ctx.save();
      ctx.rotate(time * 1.2 + e.phase);
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(-6, -18);
        ctx.lineTo(0, -44);
        ctx.lineTo(6, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Armored core + glaring crimson laser eye
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(-2, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    _drawPlanetResource(ctx, e, time) {
      const pid = e.planetId || 'caladan';
      const color = pid === 'caladan' ? '#38bdf8' : pid === 'giedi_prime' ? '#f87171' : '#fbbf24';
      const glow = pid === 'caladan' ? '#0ea5e9' : pid === 'giedi_prime' ? '#dc2626' : '#f97316';
      ctx.save();
      ctx.translate(e.x, e.y);

      const pulse = 0.88 + Math.sin(time * 5 + e.phase) * 0.14;
      const rad = ctx.createRadialGradient(0, 0, 4, 0, 0, 34 * pulse);
      rad.addColorStop(0, `${color}aa`);
      rad.addColorStop(1, `${color}00`);
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;

      if (pid === 'caladan') {
        // Luminous Water-Crystal droplet
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.quadraticCurveTo(15, 0, 0, 18);
        ctx.quadraticCurveTo(-15, 0, 0, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pid === 'giedi_prime') {
        // Obsidian-Crimson Harkonnen Ore hex
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#f87171';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + time * 1.4;
          const x = Math.cos(a) * 15;
          const y = Math.sin(a) * 15;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Molten Imperial Seal triangle-diamond
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(15, 0);
        ctx.lineTo(0, 18);
        ctx.lineTo(-15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.restore();
    }

    _drawUpdraftColumn(ctx, e, time, colorTop, colorBase, label) {
      ctx.save();
      const hw = e.width * 0.5;
      const grad = ctx.createLinearGradient(e.x, e.y, e.x, e.y - e.height);
      grad.addColorStop(0, colorBase);
      grad.addColorStop(0.55, colorTop);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(e.x - hw, e.y - e.height, e.width, e.height);

      // Rising ribbons
      ctx.strokeStyle = label;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const lift = ((time * 280 + i * (e.height * 0.25)) % e.height);
        const y = e.y - lift;
        const alpha = Math.sin((lift / e.height) * Math.PI);
        const wave = Math.sin(time * 5 + i * 1.7 + lift * 0.02) * (hw * 0.45);
        ctx.globalAlpha = Math.max(0.1, alpha * 0.75);
        ctx.beginPath();
        ctx.moveTo(e.x + wave - 12, y + 18);
        ctx.lineTo(e.x - wave * 0.6, y - 22);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawWaterspout(ctx, e, time) {
      this._drawUpdraftColumn(ctx, e, time, 'rgba(56, 189, 248, 0.26)', 'rgba(186, 230, 253, 0.55)', 'rgba(224, 242, 254, 0.9)');
    }

    _drawSteamVent(ctx, e, time) {
      this._drawUpdraftColumn(ctx, e, time, 'rgba(148, 163, 184, 0.24)', 'rgba(226, 232, 240, 0.52)', 'rgba(241, 245, 249, 0.85)');
    }

    _drawLavaThermal(ctx, e, time) {
      this._drawUpdraftColumn(ctx, e, time, 'rgba(249, 115, 22, 0.28)', 'rgba(253, 224, 71, 0.56)', 'rgba(254, 240, 138, 0.9)');
    }

    _drawReef(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);
      const hw = e.width * 0.5;
      // Jagged coastal reef crag
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw, 8);
      ctx.lineTo(-hw * 0.65, -e.height * 0.68);
      ctx.lineTo(-hw * 0.15, -e.height);
      ctx.lineTo(hw * 0.35, -e.height * 0.72);
      ctx.lineTo(hw * 0.8, -e.height * 0.32);
      ctx.lineTo(hw, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White foam collar where waves slap the reef
      const foam = 0.75 + Math.sin(time * 4 + e.x * 0.03) * 0.25;
      ctx.strokeStyle = `rgba(186, 230, 253, ${foam})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hw - 8, 2);
      ctx.quadraticCurveTo(0, -8 * foam, hw + 8, 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawReturnPortal(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.42;
      const hh = e.height * 0.5;

      // Swirling golden-cyan Spacefold vortex column
      const vortex = ctx.createRadialGradient(0, 0, 18, 0, 0, hh * 0.95);
      vortex.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      vortex.addColorStop(0.32, 'rgba(34, 211, 238, 0.72)');
      vortex.addColorStop(0.68, 'rgba(139, 92, 246, 0.36)');
      vortex.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 1.1, hh * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();

      // Guild metallic ring gate frame
      ctx.strokeStyle = '#67e8f9';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.62, hh * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.46, hh * 0.76, Math.sin(time * 2) * 0.04, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Crisp beacon label overhead
      ctx.fillStyle = 'rgba(12, 22, 42, 0.88)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-108, -hh - 48, 216, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏜 RÜCKKEHR NACH ARRAKIS', 0, -hh - 31);

      ctx.restore();
    }

    _drawWeatherSat(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Pulsing turquoise telemetry rings
      const pulse = (time * 1.4) % 1;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + pulse * 42, 0, Math.PI * 2);
      ctx.stroke();

      // Solar panel wings
      ctx.save();
      ctx.rotate(Math.sin(time * 0.8 + e.phase) * 0.08);
      ctx.fillStyle = '#0c4a6e';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-60, -9, 38, 18);
      ctx.strokeRect(-60, -9, 38, 18);
      ctx.fillRect(22, -9, 38, 18);
      ctx.strokeRect(22, -9, 38, 18);

      // Panel grid ribs
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
      ctx.lineWidth = 1;
      for (let gx = -50; gx <= -32; gx += 9) {
        ctx.beginPath();
        ctx.moveTo(gx, -9);
        ctx.lineTo(gx, 9);
        ctx.stroke();
      }
      for (let gx = 32; gx <= 50; gx += 9) {
        ctx.beginPath();
        ctx.moveTo(gx, -9);
        ctx.lineTo(gx, 9);
        ctx.stroke();
      }

      // Metallic satellite core
      const cg = ctx.createLinearGradient(0, -18, 0, 18);
      cg.addColorStop(0, '#f8fafc');
      cg.addColorStop(0.5, '#64748b');
      cg.addColorStop(1, '#1e293b');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -16, 44, 32, 8);
      ctx.fill();
      ctx.stroke();

      // Glowing turquoise Fremen sensor eye
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Top rotating dish antenna
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, -28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -29, 10, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -33, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    _drawBeneGesseritShip(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Shimmering downward Suspensor-Beam cone
      const beamG = ctx.createLinearGradient(0, 48, 0, 210);
      beamG.addColorStop(0, 'rgba(192, 132, 252, 0.36)');
      beamG.addColorStop(0.6, 'rgba(168, 85, 247, 0.14)');
      beamG.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(-26, 56);
      ctx.lineTo(26, 56);
      ctx.lineTo(86, 215);
      ctx.lineTo(-86, 215);
      ctx.closePath();
      ctx.fill();

      // Orbiting mystical energy rings
      ctx.strokeStyle = `rgba(232, 121, 249, ${0.42 + Math.sin(time * 3) * 0.18})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 12, 68, 16, Math.sin(time * 0.9) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + Math.cos(time * 2.5) * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(0, -18, 52, 11, -Math.sin(time * 0.7) * 0.06, 0, Math.PI * 2);
      ctx.stroke();

      // Iconic dark obsidian-violet monolith / obelisk vessel
      const mg = ctx.createLinearGradient(-40, 0, 40, 0);
      mg.addColorStop(0, '#1e1033');
      mg.addColorStop(0.45, '#4c1d95');
      mg.addColorStop(0.7, '#2e1065');
      mg.addColorStop(1, '#0f071c');
      ctx.fillStyle = mg;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.lineTo(36, -34);
      ctx.lineTo(44, 52);
      ctx.lineTo(0, 82);
      ctx.lineTo(-44, 52);
      ctx.lineTo(-36, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Glowing amethyst-gold Bene Gesserit geometric eye & rune seam
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(0, 62);
      ctx.stroke();

      ctx.fillStyle = '#fdf4ff';
      ctx.shadowColor = '#e879f9';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-18, -10);
      ctx.quadraticCurveTo(0, -24, 18, -10);
      ctx.quadraticCurveTo(0, 4, -18, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#581c87';
      ctx.beginPath();
      ctx.arc(0, -10, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -10, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    _drawHeighliner(ctx, e, time) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Outer colossal hull halo
      const halo = ctx.createRadialGradient(0, 0, 40, 0, 0, hw * 1.12);
      halo.addColorStop(0, e.warped ? 'rgba(148, 163, 184, 0.14)' : 'rgba(34, 211, 238, 0.28)');
      halo.addColorStop(0.6, e.warped ? 'rgba(0,0,0,0)' : 'rgba(139, 92, 246, 0.16)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 1.16, hh * 1.55, 0, 0, Math.PI * 2);
      ctx.fill();

      // Monumental Guild Cylinder Shell (ribbed titanium-slate)
      const hg = ctx.createLinearGradient(0, -hh, 0, hh);
      hg.addColorStop(0, '#475569');
      hg.addColorStop(0.28, '#1e293b');
      hg.addColorStop(0.75, '#0f172a');
      hg.addColorStop(1, '#334155');
      ctx.fillStyle = hg;
      ctx.strokeStyle = e.warped ? '#64748b' : '#fde047';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, e.width, e.height, 44);
      ctx.fill();
      ctx.stroke();

      // Ribbed armor bands
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.2)';
      ctx.lineWidth = 3;
      for (let rx = -hw + 52; rx < hw - 40; rx += 54) {
        if (Math.abs(rx) < 92) continue;
        ctx.beginPath();
        ctx.moveTo(rx, -hh + 6);
        ctx.lineTo(rx, hh - 6);
        ctx.stroke();
      }

      // Glowing amber-gold Guild command lights along flanks
      ctx.fillStyle = e.warped ? '#475569' : '#fbbf24';
      for (let lx = -hw + 32; lx <= hw - 32; lx += 38) {
        if (Math.abs(lx) < 100) continue;
        ctx.fillRect(lx - 10, -hh + 14, 20, 4);
        ctx.fillRect(lx - 10, hh - 18, 20, 4);
      }

      // Central swirling Spacefold Portal Bay
      const pR = 58 + Math.sin(time * 4) * 3;
      ctx.save();
      const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, pR);
      if (e.warped) {
        pg.addColorStop(0, '#1e293b');
        pg.addColorStop(1, '#020617');
      } else {
        pg.addColorStop(0, '#ecfeff');
        pg.addColorStop(0.28, '#22d3ee');
        pg.addColorStop(0.62, '#8b5cf6');
        pg.addColorStop(1, '#0c0a24');
      }
      ctx.fillStyle = pg;
      ctx.shadowColor = e.warped ? '#334155' : '#22d3ee';
      ctx.shadowBlur = e.warped ? 0 : 28;
      ctx.beginPath();
      ctx.ellipse(0, 0, pR * 1.45, pR * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Swirling golden-cyan fold rings inside portal
      if (!e.warped) {
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 3; i++) {
          const rot = time * (1.8 + i * 0.6) + i * 2.1;
          ctx.beginPath();
          ctx.ellipse(0, 0, pR * (0.45 + i * 0.32), pR * (0.28 + i * 0.18), Math.sin(rot) * 0.35, rot, rot + Math.PI * 1.25);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Clear floating label above the Heighliner
      if (!e.warped) {
        ctx.save();
        ctx.fillStyle = 'rgba(8, 16, 36, 0.85)';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-92, -hh - 36, 184, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a5f3fc';
        ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🌌 HIGHLINER WARP', 0, -hh - 23);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawWarpOverlay(ctx, w, h, game, time) {
      const progress = 1 - Math.max(0, Math.min(1, game.warpTimer / (game.warpDuration || 1.65)));
      const fadeIn = Math.min(1, progress * 3.5);
      const target = game.warpTargetPlanet;

      ctx.save();
      // Deep cosmic indigo-black veil
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, `rgba(18, 12, 48, ${0.86 * fadeIn})`);
      bg.addColorStop(0.55, `rgba(6, 10, 28, ${0.95 * fadeIn})`);
      bg.addColorStop(1, `rgba(2, 4, 12, ${0.98 * fadeIn})`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Converging radial hyperspace star streaks
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.62;
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2 + time * 0.35;
        const speed = ((progress * 2.2 + i * 0.13) % 1);
        const r1 = 35 + speed * maxR * 0.8;
        const r2 = r1 + 45 + speed * 140;
        ctx.strokeStyle =
          i % 3 === 0 ? 'rgba(103, 232, 249, 0.75)' : i % 3 === 1 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 1.5 + speed * 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }

      // Expanding Spacefold rings
      for (let r = 0; r < 3; r++) {
        const rp = (progress * 2.1 + r * 0.33) % 1;
        ctx.strokeStyle = r === 0 ? `rgba(34, 211, 238, ${1 - rp})` : r === 1 ? `rgba(192, 132, 252, ${1 - rp})` : `rgba(253, 224, 71, ${1 - rp})`;
        ctx.lineWidth = 5 * (1 - rp) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + rp * Math.min(w, h) * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Centered crisp Spacefold typography
      const returning = game.warpMode === 'to_arrakis';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = returning ? '#fde047' : '#67e8f9';
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(returning ? 'BONUS-LEVEL GEMEISTERT!' : 'RAUMFALTUNG — BONUS-LEVEL', cx, cy - 28);

      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = returning ? '#f59e0b' : '#22d3ee';
      ctx.shadowBlur = 22;
      const label = returning
        ? '🏜 RÜCKKEHR NACH ARRAKIS'
        : target
          ? `${target.icon} ${target.name.toUpperCase()} (${target.stageLength || 750} m)`
          : 'BONUS-WELT';
      ctx.font = `900 ${Math.min(38, Math.max(22, Math.round(w * 0.04)))}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(label, cx, cy + 12);
      ctx.shadowBlur = 0;

      const sub = returning
        ? game.bonusStageRewardSummary || 'Volle Flügel & Schild aufgefüllt!'
        : target && target.subtitle
          ? target.subtitle
          : '';
      if (sub) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(sub, cx, cy + 48);
      }

      ctx.restore();
    }

    _drawJetstream(ctx, e, time) {
      ctx.save();
      const hw = e.width * 0.5;
      const hh = e.height * 0.5;

      // Sleek horizontal cyan-gold wind tunnel band
      const grad = ctx.createLinearGradient(e.x - hw, e.y, e.x + hw, e.y);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.22, 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(0.55, 'rgba(125, 211, 252, 0.30)');
      grad.addColorStop(0.84, 'rgba(253, 230, 138, 0.24)');
      grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(e.x - hw, e.y - hh, e.width, e.height, hh);
      ctx.fill();

      // Streaming edge slip-lines
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x - hw + 18, e.y - hh + 8);
      ctx.lineTo(e.x + hw - 18, e.y - hh + 8);
      ctx.moveTo(e.x - hw + 18, e.y + hh - 8);
      ctx.lineTo(e.x + hw - 18, e.y + hh - 8);
      ctx.stroke();

      // Animated streaming chevron arrows (>>>)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < 4; i++) {
        const prog = (time * 1.45 + i * 0.25) % 1;
        const cx = e.x - hw + 30 + prog * (e.width - 60);
        const alpha = Math.sin(prog * Math.PI);
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(224, 242, 254, ${alpha * 0.85})`
          : `rgba(254, 240, 138, ${alpha * 0.82})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - 12, e.y - 16);
        ctx.lineTo(cx + 8, e.y);
        ctx.lineTo(cx - 12, e.y + 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHarvester(ctx, e, time) {
      ctx.save();
      const hw = e.width * 0.5;
      const h = e.height;
      const squash = e.bounceAnim > 0 ? Math.sin((e.bounceAnim / 0.45) * Math.PI) * 9 : 0;

      ctx.translate(e.x, e.y);
      ctx.scale(1 + squash * 0.008, 1 - squash * 0.012);

      // Trailing ochre-violet spice harvest plume behind the harvester
      for (let i = 0; i < 4; i++) {
        const drift = ((time * 42 + i * 26) % 90);
        const alpha = (1 - drift / 90) * 0.45;
        ctx.fillStyle = i % 2 === 0 ? `rgba(192, 132, 252, ${alpha})` : `rgba(245, 158, 11, ${alpha})`;
        ctx.beginPath();
        ctx.arc(-hw - 12 - drift, -18 - drift * 0.16, 12 + drift * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(20, 10, 4, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 4, hw + 10, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Massive armored tracked treads (danger from side!)
      ctx.fillStyle = '#29221c';
      ctx.strokeStyle = '#574c42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-hw + 4, -22, e.width - 8, 22, 10);
      ctx.fill();
      ctx.stroke();

      // Spinning drive wheels inside treads
      for (let i = -3; i <= 3; i++) {
        const wx = i * 19;
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.arc(wx, -11, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a8a29e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wx, -11);
        ctx.lineTo(wx + Math.cos(time * 5 + i) * 5, -11 + Math.sin(time * 5 + i) * 5);
        ctx.stroke();
      }

      // Heavy sloped industrial bronze-steel hull
      const hullGrad = ctx.createLinearGradient(0, -h, 0, -20);
      hullGrad.addColorStop(0, '#a88966');
      hullGrad.addColorStop(0.55, '#6b533b');
      hullGrad.addColorStop(1, '#3b2c1e');
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = '#1f160e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 8, -20);
      ctx.lineTo(-hw + 14, -h + 16);
      ctx.lineTo(-hw + 30, -h + 6);
      ctx.lineTo(hw - 26, -h + 6);
      ctx.lineTo(hw + 2, -h + 24);
      ctx.lineTo(hw - 2, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front amber warning stripes (visual cue: don't ram the side!)
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(hw - 12, -46, 10, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(hw - 12, -37, 10, 5);

      // Cockpit bridge window at right front
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(hw - 36, -h + 14, 18, 10);

      // Twin exhaust stacks on top
      ctx.fillStyle = '#44403c';
      ctx.fillRect(-38, -h - 4, 14, 12);
      ctx.fillRect(-16, -h - 4, 14, 12);

      // Glowing orange-gold TOP BOUNCE DECK (clear affordance: jump from above!)
      const pulse = 0.65 + 0.35 * Math.sin(time * 6);
      ctx.save();
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.75 + pulse * 0.25})`;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.55 + pulse * 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-hw + 26, -h - 2, e.width - 56, 10, 5);
      ctx.fill();
      ctx.stroke();

      // Animated upward bounce chevron above deck
      const liftY = -h - 16 - ((time * 28) % 12);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.85 - ((time * 28) % 12) / 14})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, liftY + 6);
      ctx.lineTo(0, liftY - 3);
      ctx.lineTo(12, liftY + 6);
      ctx.stroke();
      ctx.restore();

      // Blinking amber roof beacon
      const beacon = Math.sin(time * 9) > 0;
      ctx.fillStyle = beacon ? '#fef08a' : '#b45309';
      ctx.beginPath();
      ctx.arc(hw - 48, -h + 2, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawThermal(ctx, e, time) {
      ctx.save();
      const grad = ctx.createLinearGradient(e.x, e.y, e.x, e.y - e.height);
      grad.addColorStop(0, 'rgba(255, 232, 170, 0.24)');
      grad.addColorStop(0.55, 'rgba(255, 240, 200, 0.14)');
      grad.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(e.x - e.width * 0.5, e.y - e.height, e.width, e.height);

      // Animated rising air ribbons
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const rx = e.x - e.width * 0.32 + i * (e.width * 0.22);
        const offset = ((time * 150 + i * 95) % e.height);
        const ry = e.y - offset;
        const alpha = Math.sin((offset / e.height) * Math.PI);
        ctx.globalAlpha = alpha * 0.65;
        ctx.beginPath();
        ctx.moveTo(rx + Math.sin(time * 3 + i) * 6, ry + 24);
        ctx.quadraticCurveTo(rx - Math.sin(time * 3 + i) * 8, ry, rx + Math.sin(time * 3 + i) * 5, ry - 26);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawGeyser(ctx, e, time) {
      ctx.save();
      // Glowing violet-gold fissure on the sand
      const glow = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, 48);
      glow.addColorStop(0, 'rgba(192, 132, 252, 0.85)');
      glow.addColorStop(0.5, 'rgba(168, 85, 247, 0.35)');
      glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, 48, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rising preview mist or full eruption plume
      const eruptBoost = e.eruptTimer > 0 ? 1 + (e.eruptTimer / 0.9) * 2.8 : 0.65 + Math.sin(time * 4 + e.phase) * 0.2;
      const plumeH = 92 * eruptBoost;
      const plumeW = e.eruptTimer > 0 ? 34 : 20;
      const pGrad = ctx.createLinearGradient(e.x, e.y, e.x, e.y - plumeH);
      pGrad.addColorStop(0, 'rgba(233, 213, 255, 0.85)');
      pGrad.addColorStop(0.45, 'rgba(168, 85, 247, 0.55)');
      pGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(e.x - 14, e.y + 2);
      ctx.lineTo(e.x - plumeW, e.y - plumeH);
      ctx.lineTo(e.x + plumeW, e.y - plumeH);
      ctx.lineTo(e.x + 14, e.y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawSandworm(ctx, e, time) {
      ctx.save();
      const segCount = e.segCount || 12;
      const segSpacing = e.length / segCount;
      const isColossal = e.sizeTier === 'colossal';
      const isGrand = isColossal || e.sizeTier === 'giant';
      const headX = e.x + e.length * 0.44;
      const headWiggle = Math.sin(time * (isColossal ? 2.8 : isGrand ? 3.8 : 5.2)) * (isColossal ? 12 : isGrand ? 7 : 5);

      // Ground dust disturbance & bow wave ahead of the RIGHT-facing mouth
      ctx.fillStyle = isGrand ? 'rgba(235, 186, 114, 0.45)' : 'rgba(235, 186, 114, 0.35)';
      for (let i = 0; i < (isColossal ? 7 : isGrand ? 5 : 4); i++) {
        const dx = headX + 18 - i * (e.length * 0.22) + Math.sin(time * 6 + i) * 6;
        ctx.beginPath();
        ctx.ellipse(dx, e.groundY + 5, e.bodyHeight * (i === 0 ? 0.72 : 0.48), e.bodyHeight * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw segmented body from tail (LEFT) to head (RIGHT)
      for (let i = segCount - 1; i >= 0; i--) {
        const t = i / (segCount - 1);
        const sx = headX - i * segSpacing * 0.88;
        const arch = Math.sin((1 - t) * Math.PI) * (e.bodyHeight * 0.52) * e.breach;
        const wiggle = Math.sin(time * (isColossal ? 2.8 : isGrand ? 3.8 : 5.2) + i * 0.65) * (isColossal ? 12 : isGrand ? 7 : 5);
        const sy = e.y - arch + wiggle + t * (e.bodyHeight * 0.44);
        const rad = e.bodyHeight * (0.46 + (1 - t) * 0.16);

        const sg = ctx.createRadialGradient(sx + rad * 0.18, sy - rad * 0.35, 4, sx, sy, rad * 1.25);
        if (isGrand) {
          sg.addColorStop(0, '#d8aa6a');
          sg.addColorStop(0.5, '#7c4d24');
          sg.addColorStop(1, '#2b1608');
        } else {
          sg.addColorStop(0, '#c89558');
          sg.addColorStop(0.55, '#8c5a30');
          sg.addColorStop(1, '#432712');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();

        // Armor ring seam (facing right)
        ctx.strokeStyle = 'rgba(54, 28, 12, 0.7)';
        ctx.lineWidth = isColossal ? 6 : isGrand ? 4 : 3;
        ctx.beginPath();
        ctx.arc(sx, sy, rad * 0.92, Math.PI * 0.25, Math.PI * 1.75);
        ctx.stroke();

        // Dorsal ridge highlight on rideable back segments
        if (i >= 1 && i <= Math.floor(segCount * 0.68)) {
          ctx.fillStyle = isGrand ? 'rgba(254, 240, 138, 0.52)' : 'rgba(255, 214, 145, 0.45)';
          ctx.beginPath();
          ctx.ellipse(sx, sy - rad * 0.7, rad * 0.54, isColossal ? 12 : isGrand ? 7 : 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Open iconic circular maw with inward teeth on the RIGHT front head!
      const hx = headX + 8;
      const hy = e.y + headWiggle;
      const mr = e.bodyHeight * 0.62;
      ctx.fillStyle = '#5c361a';
      ctx.beginPath();
      ctx.ellipse(hx, hy, mr * 0.74, mr, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Glowing deep throat gradient
      const mGrad = ctx.createRadialGradient(hx + 2, hy, 2, hx + 2, hy, mr * 0.85);
      mGrad.addColorStop(0, '#140401');
      mGrad.addColorStop(0.65, '#3b1106');
      mGrad.addColorStop(1, '#7c3416');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.ellipse(hx + 3, hy, mr * 0.55, mr * 0.82, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Inward amber baleen/crysknife teeth
      const toothCount = isColossal ? 18 : isGrand ? 13 : 10;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = isColossal ? 4 : isGrand ? 3 : 2.2;
      for (let a = 0; a < toothCount; a++) {
        const ang = (a / toothCount) * Math.PI * 2;
        const tx = hx + 3 + Math.cos(ang) * mr * 0.55;
        const ty = hy + Math.sin(ang) * mr * 0.82;
        const ix = hx + 3 + Math.cos(ang) * mr * 0.24;
        const iy = hy + Math.sin(ang) * mr * 0.34;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(ix, iy);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawThumper(ctx, e, time) {
      const pump = Math.abs(Math.sin(time * 5.5 + e.phase));
      const pistonY = e.y - 34 - pump * 16;
      ctx.save();
      // Base stake
      ctx.fillStyle = '#57534e';
      ctx.fillRect(e.x - 10, e.y - 36, 20, 42);
      // Expanding seismic pulse ring
      const pulse = (time * 1.4 + e.phase) % 1;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - pulse) * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, 18 + pulse * 52, 6 + pulse * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Piston rod & amber cap
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(e.x - 4, pistonY, 8, 22);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(e.x - 16, pistonY - 12, 32, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawWindCell(ctx, e, time) {
      ctx.save();
      const bob = Math.sin(time * 4.2 + e.phase) * 6;
      const y = e.y + bob;
      ctx.translate(e.x, y);

      // Soft emerald aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      aura.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
      aura.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // 3 rotating wind-turbine vanes
      ctx.save();
      ctx.rotate(time * 4.4 + e.phase);
      ctx.strokeStyle = '#6ee7b7';
      ctx.fillStyle = 'rgba(167, 243, 208, 0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -15, 5, 11, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Central brass-emerald capacitor core
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny bolt icon
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(2, -6);
      ctx.lineTo(-4, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-2, 6);
      ctx.lineTo(4, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawMine(ctx, e, time) {
      ctx.save();
      const blink = 0.5 + 0.5 * Math.sin(time * 9 + e.phase);
      // Warning glow
      ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + blink * 0.25})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 10, 34, 0, Math.PI * 2);
      ctx.fill();

      // Metal dome
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, 19, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Blinking crimson core
      ctx.fillStyle = `rgba(255, 70, 70, ${0.45 + blink * 0.55})`;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 11, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawRock(ctx, e) {
      ctx.save();
      const hw = e.width * 0.5;
      ctx.fillStyle = '#2d241f';
      ctx.beginPath();
      ctx.moveTo(e.x - hw, e.y + 8);
      ctx.lineTo(e.x - hw * 0.65, e.y - e.height * 0.62);
      ctx.lineTo(e.x - 4, e.y - e.height);
      ctx.lineTo(e.x + hw * 0.45, e.y - e.height * 0.72);
      ctx.lineTo(e.x + hw, e.y + 8);
      ctx.closePath();
      ctx.fill();

      // Sunlit rock facet
      ctx.fillStyle = '#5c4636';
      ctx.beginPath();
      ctx.moveTo(e.x - 4, e.y - e.height);
      ctx.lineTo(e.x + hw * 0.45, e.y - e.height * 0.72);
      ctx.lineTo(e.x + hw, e.y + 8);
      ctx.lineTo(e.x + 2, e.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawDrone(ctx, e, time) {
      ctx.save();
      // Red scanner cone below
      const coneGrad = ctx.createLinearGradient(e.x, e.y, e.x, e.y + 78);
      coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
      coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(e.x - 6, e.y + 10);
      ctx.lineTo(e.x - 32, e.y + 78);
      ctx.lineTo(e.x + 32, e.y + 78);
      ctx.lineTo(e.x + 6, e.y + 10);
      ctx.closePath();
      ctx.fill();

      // Metallic Harkonnen sphere
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotor blades hint
      const rSpan = 28 + Math.sin(time * 38) * 6;
      ctx.strokeStyle = 'rgba(209, 213, 219, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x - rSpan, e.y - e.radius - 4);
      ctx.lineTo(e.x + rSpan, e.y - e.radius - 4);
      ctx.stroke();

      // Crimson eye
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(e.x - 7, e.y + 1, 6, 0, Math.PI * 2);
      ctx.fill();

      // Subtle stomp hint chevron above
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
      ctx.lineWidth = 2;
      const bounce = Math.sin(time * 6) * 3;
      ctx.beginPath();
      ctx.moveTo(e.x - 7, e.y - e.radius - 18 + bounce);
      ctx.lineTo(e.x, e.y - e.radius - 11 + bounce);
      ctx.lineTo(e.x + 7, e.y - e.radius - 18 + bounce);
      ctx.stroke();
      ctx.restore();
    }

    _drawCarryall(ctx, e, time) {
      ctx.save();
      // Tractor / grapple beam underneath
      const beamGrad = ctx.createLinearGradient(e.x, e.y + 20, e.x, e.y + 135);
      beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(e.x - 24, e.y + 20);
      ctx.lineTo(e.x - 58, e.y + 135);
      ctx.lineTo(e.x + 58, e.y + 135);
      ctx.lineTo(e.x + 24, e.y + 20);
      ctx.closePath();
      ctx.fill();

      // Heavy industrial fuselage
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(e.x - 68, e.y - 18, 136, 36, 14);
      ctx.fill();
      ctx.stroke();

      // Swept top wing bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(e.x - 52, e.y - 30, 104, 12);

      // Glowing engine jets
      const flick = 0.65 + 0.35 * Math.sin(time * 24);
      ctx.fillStyle = `rgba(56, 189, 248, ${flick})`;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(e.x + 68, e.y + 2, 12 * flick, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.x - 38, e.y + 4, 5, 0, Math.PI * 2);
      ctx.arc(e.x + 12, e.y + 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawShieldPickup(ctx, e, time) {
      ctx.save();
      const y = e.y + Math.sin(time * 4 + e.phase) * 6;
      ctx.translate(e.x, y);
      ctx.rotate(time * 1.1);
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawWormTethers(ctx, player, worm, time) {
      ctx.save();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = worm.sizeTier === 'colossal' ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(player.x + 12, player.y + 4);
      ctx.lineTo(worm.x + worm.length * 0.34, worm.y - worm.bodyHeight * 0.42 + Math.sin(time * 12) * 3);
      ctx.moveTo(player.x - 4, player.y + 5);
      ctx.lineTo(worm.x + worm.length * 0.16, worm.y - worm.bodyHeight * 0.56 + Math.cos(time * 12) * 3);
      ctx.stroke();
      ctx.restore();
    }

    _drawCarryallTether(ctx, player, carryall) {
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(carryall.x, carryall.y + 18);
      ctx.lineTo(player.x, player.y - 6);
      ctx.stroke();
      ctx.restore();
    }

    _drawThopter(ctx, p, game, time) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      const skin = game.getEquippedSkin ? game.getEquippedSkin() : window.TG.SKINS[0];
      const isFoil = game.isSkinFoil ? game.isSkinFoil(skin.id) : false;
      const speed = Math.hypot(p.vx, p.vy);
      const diveFold = p.diveLerp || 0;
      const wingFreq = p.flapAnim > 0 ? 52 : p.onGround ? 10 : Math.min(38, 18 + speed * 0.018);
      const wingAmp = (p.flapAnim > 0 ? 1.1 : p.onGround ? 0.14 : 0.72) * (1 - diveFold * 0.72);
      const w1 = Math.sin(time * wingFreq) * wingAmp;
      const w2 = Math.sin(time * wingFreq + 1.55) * wingAmp;

      // Aerodynamic slipstream lines while Nose-Diving in mid-air
      if (game.isDiving && game.state === 'flying' && !p.onGround) {
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -13);
        ctx.lineTo(-56 - Math.random() * 14, -13);
        ctx.moveTo(-8, 10);
        ctx.lineTo(-48 - Math.random() * 14, 10);
        ctx.stroke();
        ctx.restore();
      }

      Renderer.drawThopterBody(ctx, skin, {
        time,
        w1,
        w2,
        diveFold,
        isFoil,
        showFlame: game.state === 'launching' || game.launchFlameTimer > 0,
        bellyHot: p.onGround && speed > 140,
        spiceTrance: game.spiceTranceTimer > 0
      });

      // Holtzman Shield bubble if active
      if (game.shieldCharges > 0 && game.state !== 'crashed') {
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.7 + Math.sin(time * 8) * 0.25})`;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Dramatic crash sparks when wrecked
      if (game.state === 'crashed' && game.endReason !== 'quicksand') {
        ctx.save();
        ctx.strokeStyle = Math.sin(time * 40) > 0 ? '#fef08a' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(4, -8);
        ctx.lineTo(14 + Math.random() * 8, -18 - Math.random() * 8);
        ctx.moveTo(-6, 4);
        ctx.lineTo(-18 - Math.random() * 8, -6 - Math.random() * 8);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    static drawThopterBody(ctx, skin, state = {}) {
      const pal = (skin && skin.palette) || window.TG.SKINS[0].palette;
      const time = state.time || 0;
      const w1 = state.w1 !== undefined ? state.w1 : 0.28;
      const w2 = state.w2 !== undefined ? state.w2 : -0.18;
      const diveFold = state.diveFold || 0;
      const isFoil = Boolean(state.isFoil);

      // Launch / boost thruster flame
      if (state.showFlame) {
        const fl = 28 + Math.random() * 24;
        const fg = ctx.createLinearGradient(-16, 0, -16 - fl, 0);
        fg.addColorStop(0, pal.flameStops[0]);
        fg.addColorStop(0.4, pal.flameStops[1]);
        fg.addColorStop(1, pal.flameStops[2]);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-16, -6);
        ctx.lineTo(-16 - fl, 0);
        ctx.lineTo(-16, 6);
        ctx.closePath();
        ctx.fill();
      }

      // Optional subtle skin aura or Foil / Spice trance glow
      if (state.spiceTrance) {
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 22;
      } else if (isFoil) {
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 16;
      } else if (pal.accentGlow) {
        ctx.shadowColor = pal.accentGlow;
        ctx.shadowBlur = 14;
      }

      // Back pair of articulated dragonfly wings (veined translucent blades)
      ctx.save();
      ctx.translate(-3, -4);
      ctx.rotate(-0.6 + w2 * 0.7 + diveFold * 0.52);
      ctx.fillStyle = pal.backWingFill;
      ctx.strokeStyle = pal.backWingStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-20, -4, 24, 5.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.backWingVein;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(-42, -7);
      ctx.stroke();
      ctx.restore();

      // Tail boom with small stabilizer fin
      ctx.fillStyle = pal.tailFill;
      ctx.strokeStyle = pal.tailStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, -3);
      ctx.lineTo(-34, -1);
      ctx.lineTo(-40, -9);
      ctx.lineTo(-32, 3);
      ctx.lineTo(-10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sleek armored fuselage (slides directly on its polished belly!)
      const bodyGrad = ctx.createLinearGradient(0, -10, 0, 10);
      bodyGrad.addColorStop(0, pal.hullStops[0]);
      bodyGrad.addColorStop(0.5, pal.hullStops[1]);
      bodyGrad.addColorStop(1, pal.hullStops[2]);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.quadraticCurveTo(-4, -12, 14, -6);
      ctx.lineTo(28, 1);
      ctx.quadraticCurveTo(16, 10, -12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.hullStroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Foil animated sheen across the hull
      if (isFoil) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-16, -2);
        ctx.quadraticCurveTo(-4, -12, 14, -6);
        ctx.lineTo(28, 1);
        ctx.quadraticCurveTo(16, 10, -12, 8);
        ctx.closePath();
        ctx.clip();
        const shimmerX = ((time * 42) % 90) - 45;
        const sg = ctx.createLinearGradient(shimmerX - 10, -12, shimmerX + 10, 12);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(254, 249, 195, 0.55)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-20, -14, 52, 28);
        ctx.restore();
      }

      // Polished belly-slide plate with warm friction glow when sliding
      ctx.save();
      if (state.bellyHot) {
        ctx.shadowColor = pal.bellyGlow;
        ctx.shadowBlur = 12;
      }
      ctx.strokeStyle = state.bellyHot ? pal.bellyHot : pal.bellyColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, 7.5);
      ctx.quadraticCurveTo(6, 10.5, 25, 2.5);
      ctx.stroke();
      ctx.restore();

      // Riveted fuselage seam detail
      ctx.strokeStyle = 'rgba(30, 20, 12, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(-2, 7);
      ctx.moveTo(6, -6);
      ctx.lineTo(7, 8);
      ctx.stroke();

      // Glowing glass cockpit canopy
      const canopyGrad = ctx.createLinearGradient(4, -9, 20, 2);
      canopyGrad.addColorStop(0, pal.canopyStops[0]);
      canopyGrad.addColorStop(0.45, pal.canopyStops[1]);
      canopyGrad.addColorStop(1, pal.canopyStops[2]);
      ctx.fillStyle = canopyGrad;
      ctx.beginPath();
      ctx.moveTo(2, -7);
      ctx.quadraticCurveTo(14, -7, 23, 0);
      ctx.lineTo(8, 2);
      ctx.closePath();
      ctx.fill();

      // Tiny pilot helmet silhouette & goggles inside cockpit
      ctx.fillStyle = pal.helmetColor;
      ctx.beginPath();
      ctx.arc(10, -3.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.gogglesColor;
      ctx.fillRect(11.5, -4.6, 2.6, 1.8);

      // Front pair of articulating dragonfly wings (veined)
      ctx.save();
      ctx.translate(2, -5);
      ctx.rotate(-0.45 + w1 * 0.8 + diveFold * 0.5);
      ctx.fillStyle = pal.frontWingFill;
      ctx.strokeStyle = pal.frontWingStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-18, -5, 29, 6.2, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.frontWingVein;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.lineTo(-44, -8);
      ctx.moveTo(-12, -1);
      ctx.lineTo(-16, -9);
      ctx.moveTo(-26, -3);
      ctx.lineTo(-29, -9);
      ctx.stroke();
      ctx.restore();

      // Small golden star glint on Foil skins
      if (isFoil) {
        ctx.save();
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#fef9c3';
        const gx = 18;
        const gy = -8;
        const s = 3.6 + Math.sin(time * 6) * 0.8;
        ctx.beginPath();
        ctx.moveTo(gx, gy - s);
        ctx.lineTo(gx + s * 0.35, gy - s * 0.35);
        ctx.lineTo(gx + s, gy);
        ctx.lineTo(gx + s * 0.35, gy + s * 0.35);
        ctx.lineTo(gx, gy + s);
        ctx.lineTo(gx - s * 0.35, gy + s * 0.35);
        ctx.lineTo(gx - s, gy);
        ctx.lineTo(gx - s * 0.35, gy - s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    static drawSkinPreview(canvas, skin, isFoil = false, locked = false) {
      if (!canvas) return;
      const w = 240;
      const h = 120;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rarities = window.TG.SKIN_RARITIES || {};
      const rInfo = rarities[skin && skin.rarity] || { color: '#e8a849' };

      // Stylized Arrakis dusk backdrop tinted subtly by rarity
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (locked) {
        sky.addColorStop(0, '#17110d');
        sky.addColorStop(1, '#261a14');
      } else {
        sky.addColorStop(0, '#1a110d');
        sky.addColorStop(0.55, '#3b2113');
        sky.addColorStop(1, '#1d120a');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft radial glow behind the Thopter
      const glow = ctx.createRadialGradient(w * 0.52, h * 0.48, 8, w * 0.52, h * 0.48, 88);
      glow.addColorStop(0, locked ? 'rgba(255,255,255,0.06)' : `${rInfo.color}38`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle dune ridge silhouette
      ctx.fillStyle = locked ? '#120c08' : '#2a180d';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.8);
      ctx.quadraticCurveTo(w * 0.3, h * 0.68, w * 0.62, h * 0.82);
      ctx.quadraticCurveTo(w * 0.85, h * 0.9, w, h * 0.78);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(w * 0.55, h * 0.49);
      ctx.rotate(-0.14);
      ctx.scale(1.85, 1.85);
      if (locked) {
        ctx.filter = 'brightness(0.18) contrast(1.4)';
      }
      Renderer.drawThopterBody(ctx, skin, {
        time: 0.6,
        w1: 0.3,
        w2: -0.2,
        diveFold: 0,
        isFoil: !locked && isFoil,
        showFlame: !locked,
        bellyHot: false,
        spiceTrance: false
      });
      ctx.restore();

      if (locked) {
        ctx.fillStyle = 'rgba(246, 227, 197, 0.78)';
        ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', w * 0.5, h * 0.5);
      }
    }

    static drawCardArt(canvas, card, isFoil = false, locked = false) {
      if (!canvas || !card) return;
      const w = 220;
      const h = 132;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const stops = Array.isArray(card.bgStops) ? card.bgStops : ['#1e293b', '#0f172a'];
      const accent = card.accent || '#fde047';

      // Rich themed gradient backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (locked) {
        bg.addColorStop(0, '#141114');
        bg.addColorStop(1, '#201916');
      } else {
        bg.addColorStop(0, stops[0]);
        bg.addColorStop(1, stops[1]);
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle starfield / spice motes
      if (!locked) {
        ctx.fillStyle = 'rgba(255, 250, 235, 0.38)';
        for (let i = 0; i < 14; i++) {
          const sx = ((i * 53 + card.name.length * 17) % (w - 16)) + 8;
          const sy = ((i * 29 + card.name.charCodeAt(0) * 7) % (h * 0.65)) + 6;
          ctx.beginPath();
          ctx.arc(sx, sy, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Stylized concentric geometric Dune seal & halo
      const cx = w * 0.5;
      const cy = h * 0.48;
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 62);
      glow.addColorStop(0, locked ? 'rgba(255,255,255,0.06)' : `${accent}66`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = locked ? 'rgba(255,255,255,0.12)' : `${accent}99`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Horizon dune silhouette at bottom
      ctx.fillStyle = locked ? 'rgba(0,0,0,0.45)' : 'rgba(10, 6, 4, 0.36)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.quadraticCurveTo(w * 0.28, h * 0.66, w * 0.58, h * 0.80);
      ctx.quadraticCurveTo(w * 0.84, h * 0.90, w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Metallic corner filigree
      ctx.strokeStyle = locked ? 'rgba(255,255,255,0.14)' : `${accent}bb`;
      ctx.lineWidth = 2;
      const m = 8;
      const len = 14;
      const corners = [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1]
      ];
      corners.forEach(([x, y, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * len);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * len, y);
        ctx.stroke();
      });

      // Center emblem icon
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (locked) {
        ctx.fillStyle = 'rgba(246, 227, 197, 0.55)';
        ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('?', cx, cy);
      } else {
        ctx.font = '50px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.shadowColor = accent;
        ctx.shadowBlur = isFoil ? 18 : 10;
        ctx.fillText(card.icon || '✦', cx, cy + 2);
        ctx.shadowBlur = 0;

        if (isFoil) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
          ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('✦', w - 20, 20);
          ctx.fillText('✦', 20, h - 18);
        }
      }
    }

    _drawAimGauge(ctx, game, time) {
      const p = game.player;
      const rad = (game.aimAngleDeg * Math.PI) / 180;
      const radius = 120;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Sweeping angle arc
      ctx.strokeStyle = 'rgba(246, 227, 197, 0.3)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, -(CONFIG.MAX_ANGLE_DEG * Math.PI) / 180, -(CONFIG.MIN_ANGLE_DEG * Math.PI) / 180);
      ctx.stroke();

      // Aim vector line
      const vx = Math.cos(-rad) * radius;
      const vy = Math.sin(-rad) * radius;
      ctx.strokeStyle = game.state === 'aim_angle' ? '#ffd37a' : '#34d399';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(28 * Math.cos(-rad), 28 * Math.sin(-rad));
      ctx.lineTo(vx, vy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Aim arrowhead
      ctx.fillStyle = game.state === 'aim_angle' ? '#ffd37a' : '#34d399';
      ctx.beginPath();
      ctx.arc(vx, vy, 7, 0, Math.PI * 2);
      ctx.fill();

      // Angle label
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = 'rgba(20,10,4,0.9)';
      ctx.lineWidth = 4;
      const degText = `${Math.round(game.aimAngleDeg)}°`;
      ctx.strokeText(degText, vx + 14, vy - 10);
      ctx.fillText(degText, vx + 14, vy - 10);

      // Trajectory preview dots (using estimated speed)
      const estPower = game.state === 'aim_power' ? game.aimPower : 0.72;
      const estSpeed = game.getLaunchSpeed(estPower);
      const pvX = Math.cos(-rad) * estSpeed;
      const pvY = Math.sin(-rad) * estSpeed;
      for (let i = 1; i <= 7; i++) {
        const dt = i * 0.085;
        const dx = pvX * dt;
        const dy = pvY * dt + 0.5 * CONFIG.GRAVITY * dt * dt;
        ctx.fillStyle = `rgba(255, 224, 150, ${0.82 - i * 0.1})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 4.5 - i * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vertical Power Gauge when locking power
      if (game.state === 'aim_power') {
        const barX = -78;
        const barY = -98;
        const barW = 20;
        const barH = 148;
        const perfStart = game.getPerfectThreshold();

        ctx.fillStyle = 'rgba(20, 12, 8, 0.85)';
        ctx.strokeStyle = 'rgba(232, 168, 73, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 8);
        ctx.fill();
        ctx.stroke();

        // Highlighted golden perfect zone at top
        const perfH = barH * (1 - perfStart);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.fillRect(barX + 2, barY + 2, barW - 4, perfH);

        // Live fill
        const fillH = Math.max(0, Math.min(1, game.aimPower)) * (barH - 4);
        const isPerf = game.aimPower >= perfStart;
        const pGrad = ctx.createLinearGradient(0, barY + barH, 0, barY);
        pGrad.addColorStop(0, '#dc2626');
        pGrad.addColorStop(0.55, '#f59e0b');
        pGrad.addColorStop(1, isPerf ? '#fef08a' : '#fbbf24');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.roundRect(barX + 3, barY + barH - 2 - fillH, barW - 6, fillH, 5);
        ctx.fill();

        // PERF! label
        ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = isPerf ? '#fef08a' : '#fde68a';
        ctx.strokeText('PERF!', barX - 7, barY + 12);
        ctx.fillText('PERF!', barX - 7, barY + 12);

        const pct = `${Math.round(game.aimPower * 100)}%`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.strokeText(pct, barX + barW * 0.5, barY + barH + 16);
        ctx.fillText(pct, barX + barW * 0.5, barY + barH + 16);
      }

      ctx.restore();
    }

    _drawStormWall(ctx, stormX, viewLeft, viewBottom, viewTop, time) {
      if (stormX < viewLeft - 240) return;

      ctx.save();
      const leftEdge = Math.min(viewLeft - 200, stormX - 900);
      const wallGrad = ctx.createLinearGradient(leftEdge, 0, stormX + 120, 0);
      wallGrad.addColorStop(0, 'rgba(38, 12, 6, 0.98)');
      wallGrad.addColorStop(0.65, 'rgba(138, 42, 16, 0.94)');
      wallGrad.addColorStop(0.88, 'rgba(208, 92, 28, 0.72)');
      wallGrad.addColorStop(1, 'rgba(244, 152, 64, 0)');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(leftEdge, viewTop - 300, stormX + 120 - leftEdge, viewBottom - viewTop + 600);

      // Billowing layered vortex puffs along storm front
      const puffCount = 16;
      const span = viewBottom - viewTop + 500;
      for (let i = 0; i < puffCount; i++) {
        const py = viewTop - 220 + (i / puffCount) * span;
        const drift = Math.sin(time * 2.8 + i * 1.3) * 48;
        const rad = 85 + (i % 4) * 32;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 72, 22, 0.58)' : 'rgba(232, 124, 46, 0.42)';
        ctx.beginPath();
        ctx.arc(stormX - 18 + drift, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crackling static desert lightning inside the storm wall
      if (Math.sin(time * 7.3) > 0.62) {
        ctx.strokeStyle = 'rgba(255, 240, 175, 0.85)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        let lx = stormX - 45 + Math.sin(time * 31) * 35;
        let ly = viewTop - 100;
        ctx.moveTo(lx, ly);
        for (let s = 0; s < 8; s++) {
          lx += (Math.random() - 0.5) * 48;
          ly += 95;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.TG.Renderer = Renderer;
})();
