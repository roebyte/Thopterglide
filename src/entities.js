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
        const rightEdge = e.type === 'sandworm' ? e.x + e.length : e.x + 140;
        return rightEdge >= minX;
      });
    }

    spawnSandworm(x, forcedTier = null) {
      let tierName = forcedTier;
      if (!tierName) {
        const roll = Math.random();
        if (x > 5400 && roll < 0.04) {
          tierName = 'colossal';
        } else if (x > 3000 && roll < 0.18) {
          tierName = 'giant';
        } else if (roll < 0.52) {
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

    _spawnRock(x) {
      if (this.terrain.getSurfaceType(x) === 'glass' || this.terrain.getSurfaceType(x) === 'spice_field') return;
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

      // Chunk 0 (0..2600px): clean open desert! (Glass ramp at 605..790 + Spice Field at 1100..1480)
      if (chunkIndex === 0) {
        this.spawnWindCell(920, 170);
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
        this._spawnRock(2380);
        return;
      }

      const startX = chunkIndex * CONFIG.CHUNK_SIZE;
      const isSpecial = this.terrain.isSpecialChunk(chunkIndex);

      // Chunk 1: sparse desert with real stakes (NO guaranteed worm!)
      if (chunkIndex === 1) {
        this.spawnWindCell(startX + 460, 165);
        const dX = startX + 1280;
        this.entities.push({
          id: this._id(),
          type: 'drone',
          x: dX,
          y: this.terrain.getY(dX) - 135,
          baseY: this.terrain.getY(dX) - 135,
          phase: 1.4,
          radius: 22,
          dead: false
        });
        const tX = startX + 2100;
        this.entities.push({
          id: this._id(),
          type: 'thumper',
          x: tX,
          y: this.terrain.getY(tX),
          phase: 0,
          cooldown: 0,
          dead: false
        });
        return;
      }

      if (isSpecial) {
        // Rare, exciting Special Zone (5 fun encounters)
        this.entities.push({
          id: this._id(),
          type: 'special_banner',
          x: startX + 80,
          y: 0,
          triggered: false,
          dead: false,
          keepAfterUse: true
        });
        // Small chance of a rare big worm in a Special Zone
        if (Math.random() < 0.35 && startX + 1300 - this.lastWormX >= 2800) {
          this.spawnSandworm(startX + 1300);
        }

        const slots = 5;
        const slotW = CONFIG.CHUNK_SIZE / slots;
        for (let s = 0; s < slots; s++) {
          const seed = chunkIndex * 100 + s * 17;
          const r = this._rand(seed);
          const r2 = this._rand(seed + 11);
          const x = startX + s * slotW + 140 + r2 * (slotW - 220);
          const gy = this.terrain.getY(x);
          const surf = this.terrain.getSurfaceType(x);

          if (r < 0.25) {
            this.spawnWindCell(x, 155 + r2 * 85);
          } else if (r < 0.44) {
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
          } else if (r < 0.62 && surf !== 'glass') {
            this.entities.push({
              id: this._id(),
              type: 'mine',
              x,
              y: gy,
              radius: 22,
              phase: r2 * 6,
              dead: false
            });
          } else if (r < 0.80) {
            this.entities.push({
              id: this._id(),
              type: 'carryall',
              x,
              y: gy - 320 - r2 * 130,
              baseY: gy - 320 - r2 * 130,
              vx: -28 - r * 22,
              phase: seed,
              cooldown: 0,
              dead: false,
              keepAfterUse: true
            });
          } else {
            this.entities.push({
              id: this._id(),
              type: 'drone',
              x,
              y: gy - 130 - r2 * 110,
              baseY: gy - 130 - r2 * 110,
              phase: seed,
              radius: 22,
              dead: false
            });
          }
        }
        return;
      }

      // Normal chunks: calm, spacious open desert (~900–1200px between encounters!)
      const slots = this._rand(chunkIndex * 37) > 0.45 ? 3 : 2;
      const slotW = CONFIG.CHUNK_SIZE / slots;
      for (let s = 0; s < slots; s++) {
        const seed = chunkIndex * 100 + s * 13;
        const r = this._rand(seed);
        const r2 = this._rand(seed + 7);
        const x = startX + s * slotW + 190 + r2 * (slotW - 340);
        const gy = this.terrain.getY(x);
        const surf = this.terrain.getSurfaceType(x);

        if (r < 0.18) {
          this._spawnRock(x);
        } else if (r < 0.33) {
          this.entities.push({
            id: this._id(),
            type: 'drone',
            x,
            y: gy - 115 - r2 * 115,
            baseY: gy - 115 - r2 * 115,
            phase: seed,
            radius: 22,
            dead: false
          });
        } else if (r < 0.52) {
          this.spawnWindCell(x, 145 + r2 * 85);
        } else if (r < 0.63) {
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
        } else if (r < 0.75) {
          this.entities.push({
            id: this._id(),
            type: 'thermal',
            x,
            y: gy,
            width: 118,
            height: 410,
            phase: r2 * 6,
            dead: false
          });
        } else if (r < 0.83 && surf !== 'glass' && surf !== 'spice_field') {
          this.entities.push({
            id: this._id(),
            type: 'mine',
            x,
            y: gy,
            radius: 22,
            phase: r2 * 6,
            dead: false
          });
        } else if (r < 0.89) {
          this.entities.push({
            id: this._id(),
            type: 'thumper',
            x,
            y: gy,
            phase: r2 * 6,
            cooldown: 0,
            dead: false
          });
        } else if (r < 0.94) {
          this.entities.push({
            id: this._id(),
            type: 'carryall',
            x,
            y: gy - 335 - r2 * 130,
            baseY: gy - 335 - r2 * 130,
            vx: -30 - r * 20,
            phase: seed,
            cooldown: 0,
            dead: false,
            keepAfterUse: true
          });
        } else if (r < 0.97) {
          this.entities.push({
            id: this._id(),
            type: 'shield_pickup',
            x,
            y: gy - 130 - r2 * 95,
            radius: 20,
            phase: r2 * 6,
            dead: false
          });
        } else if (surf === 'sand' && x - this.lastWormX >= 3400) {
          this.spawnSandworm(x);
        } else {
          this._spawnRock(x);
        }
      }
    }

    update(dt, playerX) {
      for (let i = 0; i < this.entities.length; i++) {
        const e = this.entities[i];
        e.phase += dt;
        if (e.cooldown > 0) e.cooldown = Math.max(0, e.cooldown - dt);

        if (e.type === 'geyser' && e.eruptTimer > 0) {
          e.eruptTimer = Math.max(0, e.eruptTimer - dt);
        }

        if (e.type === 'carryall') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.4) * 14;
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
