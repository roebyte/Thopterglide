(function () {
  window.TG = window.TG || {};
  const { CONFIG } = window.TG;

  // 4 clearly graduated Sandworm size tiers: bigger = rarer = much longer & faster ride!
  const WORM_TIERS = {
    tiny: {
      sizeTier: 'tiny',
      length: 130,
      bodyHeight: 24,
      rideDuration: 1.2,
      rideSpeed: 740,
      launchVy: -420,
      segCount: 8,
      label: 'JUNGWURM'
    },
    medium: {
      sizeTier: 'medium',
      length: 250,
      bodyHeight: 54,
      rideDuration: 2.3,
      rideSpeed: 920,
      launchVy: -540,
      segCount: 12,
      label: 'SANDWURM'
    },
    giant: {
      sizeTier: 'giant',
      length: 440,
      bodyHeight: 96,
      rideDuration: 4.0,
      rideSpeed: 1100,
      launchVy: -660,
      segCount: 15,
      label: 'GROSSER SHAI-HULUD'
    },
    colossal: {
      sizeTier: 'colossal',
      length: 920,
      bodyHeight: 205,
      rideDuration: 7.5,
      rideSpeed: 1360,
      launchVy: -820,
      segCount: 22,
      label: 'DER ALTE MANN'
    }
  };

  class EntityManager {
    constructor(terrain) {
      this.terrain = terrain;
      this.reset();
    }

    reset() {
      this.entities = [];
      this.nextId = 1;
      this.generatedChunkMax = -1;
      this.lastWormX = -9999;
      this.ensureGenerated(5600);
    }

    _id() {
      return this.nextId++;
    }

    _rand(seed) {
      const s = Math.sin(seed * 91.37 + this.terrain.seed * 143.21) * 43758.5453;
      return s - Math.floor(s);
    }

    ensureGenerated(targetX) {
      const neededChunk = Math.ceil(targetX / CONFIG.CHUNK_SIZE);
      while (this.generatedChunkMax < neededChunk) {
        this.generatedChunkMax += 1;
        this._populateChunk(this.generatedChunkMax);
      }
    }

    pruneBehind(minX) {
      this.entities = this.entities.filter((e) => {
        if (e.dead && !e.keepAfterUse) return false;
        const rightEdge =
          e.type === 'sandworm'
            ? e.x + e.length
            : e.type === 'heighliner'
              ? e.x + 320
              : e.x + 140;
        return rightEdge >= minX;
      });
    }

    spawnSandworm(x, forcedTier = null) {
      let tierName = forcedTier;
      if (!tierName) {
        const roll = Math.random();
        if (x > 4200 && roll < 0.06) {
          tierName = 'colossal';
        } else if (x > 2200 && roll < 0.22) {
          tierName = 'giant';
        } else if (roll < 0.70) {
          tierName = 'medium';
        } else {
          tierName = 'tiny';
        }
      }
      const tier = WORM_TIERS[tierName] || WORM_TIERS.medium;
      const groundY = this.terrain.getY(x);
      const worm = {
        id: this._id(),
        type: 'sandworm',
        sizeTier: tier.sizeTier,
        length: tier.length,
        bodyHeight: tier.bodyHeight,
        rideDuration: tier.rideDuration,
        rideSpeed: tier.rideSpeed,
        launchVy: tier.launchVy,
        segCount: tier.segCount,
        label: tier.label,
        x,
        y: groundY + tier.bodyHeight * 0.85,
        groundY,
        phase: Math.random() * Math.PI * 2,
        breach: 0,
        riding: false,
        triggered: false,
        dead: false,
        keepAfterUse: true
      };
      this.lastWormX = Math.max(this.lastWormX, x);
      this.entities.push(worm);
      return worm;
    }

    spawnWindCell(x, yOffset = 155) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'wind_cell',
        x,
        y: gy - yOffset,
        radius: 22,
        phase: Math.random() * Math.PI * 2,
        dead: false
      });
    }

    spawnJetstream(x, yOffset = 240) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'jetstream',
        x,
        y: gy - yOffset,
        width: 250,
        height: 74,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false
      });
    }

    spawnWeatherSat(x, yOffset = 820) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'weather_sat',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -36,
        radius: 34,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnBeneGesseritShip(x, yOffset = 1140) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'bg_ship',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -18,
        width: 126,
        height: 185,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnHeighliner(x, yOffset = 1620) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'heighliner',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -12,
        width: 440,
        height: 150,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        warped: false,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnHarvester(x) {
      const surf = this.terrain.getSurfaceType(x);
      const slope = this.terrain.getSlope(x);
      if (surf === 'quicksand' || Math.abs(slope) >= 0.24) return false;
      for (let i = 0; i < this.entities.length; i++) {
        const o = this.entities[i];
        if ((o.type === 'rock' || o.type === 'harvester') && Math.abs(o.x - x) < 300) {
          return false;
        }
      }
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'harvester',
        x,
        y: gy,
        width: 148,
        height: 72,
        vx: 26,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        bounceAnim: 0,
        dead: false,
        keepAfterUse: true
      });
      return true;
    }

    _spawnRock(x) {
      const surf = this.terrain.getSurfaceType(x);
      if (surf === 'drum_sand' || surf === 'spice_field') return;
      for (let i = 0; i < this.entities.length; i++) {
        if (this.entities[i].type === 'harvester' && Math.abs(this.entities[i].x - x) < 260) {
          return;
        }
      }
      const gy = this.terrain.getY(x);
      const r2 = this._rand(x * 0.13);
      this.entities.push({
        id: this._id(),
        type: 'rock',
        x,
        y: gy,
        width: 44 + r2 * 22,
        height: 44 + r2 * 34,
        dead: false
      });
    }

    _populateChunk(chunkIndex) {
      if (chunkIndex < 0) return;

      // Chunk 0 (0..2600px): welcoming open desert! (Drum sand at 580..810 + Spice Field at 1100..1480 + Jetstream!)
      if (chunkIndex === 0) {
        this.spawnWindCell(920, 170);
        this.spawnJetstream(1420, 230);
        const gX = 1880;
        this.entities.push({
          id: this._id(),
          type: 'geyser',
          x: gX,
          y: this.terrain.getY(gX),
          phase: 0,
          eruptTimer: 0,
          cooldown: 0,
          dead: false
        });
        return;
      }

      const startX = chunkIndex * CONFIG.CHUNK_SIZE;
      const isSpecial = this.terrain.isSpecialChunk(chunkIndex);

      // Chunk 1: early taste of Harvester bounce, Jetstream, and working Thumper-Worm!
      if (chunkIndex === 1) {
        this.spawnWindCell(startX + 440, 165);
        this.spawnHarvester(startX + 980);
        this.spawnJetstream(startX + 1480, 240);
        const tX = startX + 2050;
        this.entities.push({
          id: this._id(),
          type: 'thumper',
          x: tX,
          y: this.terrain.getY(tX),
          phase: 0,
          cooldown: 0,
          dead: false
        });
        this.spawnWeatherSat(startX + 1120, 820);
        this.spawnBeneGesseritShip(startX + 1780, 1140);
        this.spawnHeighliner(startX + 2260, 1620);
        return;
      }

      if (isSpecial) {
        // Exciting Special Zone with big worm odds, harvesters & jetstreams
        this.entities.push({
          id: this._id(),
          type: 'special_banner',
          x: startX + 80,
          y: 0,
          triggered: false,
          dead: false,
          keepAfterUse: true
        });
        if (Math.random() < 0.70 && startX + 1300 - this.lastWormX >= 1800) {
          this.spawnSandworm(startX + 1300);
        }

        const slots = 6;
        const slotW = CONFIG.CHUNK_SIZE / slots;
        for (let s = 0; s < slots; s++) {
          const seed = chunkIndex * 100 + s * 17;
          const r = this._rand(seed);
          const r2 = this._rand(seed + 11);
          const x = startX + s * slotW + 120 + r2 * (slotW - 200);
          const gy = this.terrain.getY(x);
          const surf = this.terrain.getSurfaceType(x);

          if (r < 0.22) {
            this.spawnJetstream(x, 200 + r2 * 160);
          } else if (r < 0.38) {
            if (!this.spawnHarvester(x)) {
              this.spawnWindCell(x, 165 + r2 * 85);
            }
          } else if (r < 0.56) {
            this.spawnWindCell(x, 155 + r2 * 95);
          } else if (r < 0.72) {
            this.entities.push({
              id: this._id(),
              type: 'geyser',
              x,
              y: gy,
              phase: r2 * 6,
              eruptTimer: 0,
              cooldown: 0,
              dead: false
            });
          } else if (r < 0.86 && surf !== 'drum_sand') {
            this.entities.push({
              id: this._id(),
              type: 'mine',
              x,
              y: gy,
              radius: 22,
              phase: r2 * 6,
              dead: false
            });
          } else {
            this.entities.push({
              id: this._id(),
              type: 'carryall',
              x,
              y: gy - 310 - r2 * 140,
              baseY: gy - 310 - r2 * 140,
              vx: -28 - r * 22,
              phase: seed,
              cooldown: 0,
              dead: false,
              keepAfterUse: true
            });
          }
        }
        this._populateOrbitalLayer(chunkIndex, startX);
        return;
      }

      // Normal chunks: flow-first Arrakis desert with fewer rocks, more worms, harvesters, and air boosts!
      const slots = 3;
      const slotW = CONFIG.CHUNK_SIZE / slots;
      for (let s = 0; s < slots; s++) {
        const seed = chunkIndex * 100 + s * 13;
        const r = this._rand(seed);
        const r2 = this._rand(seed + 7);
        const x = startX + s * slotW + 170 + r2 * (slotW - 310);
        const gy = this.terrain.getY(x);
        const surf = this.terrain.getSurfaceType(x);

        if (r < 0.08 && x > 2800) {
          this._spawnRock(x);
        } else if (r < 0.19 && surf !== 'quicksand' && x - this.lastWormX >= 1750) {
          this.spawnSandworm(x);
        } else if (r < 0.33) {
          if (!this.spawnHarvester(x)) {
            this.entities.push({
              id: this._id(),
              type: 'geyser',
              x,
              y: gy,
              phase: r2 * 6,
              eruptTimer: 0,
              cooldown: 0,
              dead: false
            });
          }
        } else if (r < 0.44) {
          this.entities.push({
            id: this._id(),
            type: 'thumper',
            x,
            y: gy,
            phase: r2 * 6,
            cooldown: 0,
            dead: false
          });
        } else if (r < 0.56) {
          this.entities.push({
            id: this._id(),
            type: 'geyser',
            x,
            y: gy,
            phase: r2 * 6,
            eruptTimer: 0,
            cooldown: 0,
            dead: false
          });
        } else if (r < 0.70) {
          this.entities.push({
            id: this._id(),
            type: 'thermal',
            x,
            y: gy,
            width: 124,
            height: 500,
            phase: r2 * 6,
            dead: false
          });
        } else if (r < 0.82) {
          this.spawnWindCell(x, 145 + r2 * 95);
        } else if (r < 0.90 && surf !== 'drum_sand' && surf !== 'spice_field') {
          this.entities.push({
            id: this._id(),
            type: 'mine',
            x,
            y: gy,
            radius: 22,
            phase: r2 * 6,
            dead: false
          });
        } else if (r < 0.96) {
          this.entities.push({
            id: this._id(),
            type: 'drone',
            x,
            y: gy - 120 - r2 * 115,
            baseY: gy - 120 - r2 * 115,
            phase: seed,
            radius: 22,
            dead: false
          });
        } else {
          this.entities.push({
            id: this._id(),
            type: 'shield_pickup',
            x,
            y: gy - 130 - r2 * 95,
            radius: 20,
            phase: r2 * 6,
            dead: false
          });
        }
      }

      // Dedicated mid/high-air boost layer (2 extra air encounters per chunk!)
      const airPositions = [
        startX + 700 + this._rand(chunkIndex * 29 + 1) * 450,
        startX + 1750 + this._rand(chunkIndex * 29 + 2) * 550
      ];
      for (let a = 0; a < airPositions.length; a++) {
        const ax = airPositions[a];
        const ar = this._rand(chunkIndex * 41 + a * 19);
        const ar2 = this._rand(chunkIndex * 53 + a * 23);
        const alt = 210 + ar2 * 230;
        if (ar < 0.55) {
          this.spawnJetstream(ax, alt);
        } else if (ar < 0.80) {
          const gy = this.terrain.getY(ax);
          this.entities.push({
            id: this._id(),
            type: 'carryall',
            x: ax,
            y: gy - Math.max(280, alt + 70),
            baseY: gy - Math.max(280, alt + 70),
            vx: -28 - ar * 18,
            phase: chunkIndex * 7 + a,
            cooldown: 0,
            dead: false,
            keepAfterUse: true
          });
        } else {
          this.spawnWindCell(ax, alt);
        }
      }

      // Stratosphere & Orbit layer for chunk >= 2
      this._populateOrbitalLayer(chunkIndex, startX);
    }

    _populateOrbitalLayer(chunkIndex, startX) {
      const satCount = this._rand(chunkIndex * 71 + 3) < 0.5 ? 2 : 1;
      for (let i = 0; i < satCount; i++) {
        const sx = startX + 420 + i * 1150 + this._rand(chunkIndex * 83 + i * 19) * 560;
        const salt = 720 + this._rand(chunkIndex * 97 + i * 11) * 320;
        this.spawnWeatherSat(sx, salt);
      }

      if (this._rand(chunkIndex * 103 + 7) < 0.85) {
        const bx = startX + 860 + this._rand(chunkIndex * 109 + 5) * 980;
        const balt = 1020 + this._rand(chunkIndex * 113 + 9) * 340;
        this.spawnBeneGesseritShip(bx, balt);
      }

      const hx = startX + 1220 + this._rand(chunkIndex * 127 + 13) * 920;
      const halt = 1520 + this._rand(chunkIndex * 131 + 17) * 300;
      this.spawnHeighliner(hx, halt);
    }

    update(dt, playerX) {
      for (let i = 0; i < this.entities.length; i++) {
        const e = this.entities[i];
        e.phase += dt;
        if (e.cooldown > 0) e.cooldown = Math.max(0, e.cooldown - dt);

        if (e.type === 'geyser' && e.eruptTimer > 0) {
          e.eruptTimer = Math.max(0, e.eruptTimer - dt);
        }

        if (e.type === 'harvester' && !e.dead) {
          e.x += e.vx * dt;
          e.y = this.terrain.getY(e.x);
          if (e.bounceAnim > 0) e.bounceAnim = Math.max(0, e.bounceAnim - dt);
        }

        if (e.type === 'carryall') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.4) * 14;
        }

        if (e.type === 'weather_sat') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.2) * 18;
        }

        if (e.type === 'bg_ship') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.85) * 16;
        }

        if (e.type === 'heighliner') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.45) * 12;
        }

        if (e.type === 'drone' && !e.dead) {
          e.y = e.baseY + Math.sin(e.phase * 2.6) * 22;
        }

        if (e.type === 'sandworm') {
          const dist = Math.abs(playerX - e.x);
          const triggerDist = e.sizeTier === 'colossal' ? 1250 : e.sizeTier === 'giant' ? 920 : 680;
          if (!e.riding) {
            const targetBreach = dist < triggerDist ? 1 : 0.28;
            e.breach += (targetBreach - e.breach) * Math.min(1, dt * 3.5);
            e.groundY = this.terrain.getY(e.x);
            e.y = e.groundY + e.bodyHeight * 0.65 - e.breach * (e.bodyHeight * 1.25);
          }
        }
      }
    }
  }

  window.TG.EntityManager = EntityManager;
})();
