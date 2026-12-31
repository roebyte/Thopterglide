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
      this.planetId = 'arrakis';
      this.stageEndX = null;
      this.reset('arrakis', null);
    }

    reset(planetId = 'arrakis', stageEndX = null) {
      this.planetId = planetId || 'arrakis';
      this.stageEndX = stageEndX;
      this.entities = [];
      this.nextId = 1;
      this.generatedChunkMax = -1;
      this.lastWormX = -9999;
      this.lastHeighlinerX = -99999;
      if (this.stageEndX !== null) {
        this.spawnReturnPortal(this.stageEndX);
      }
      this.ensureGenerated(5600);
    }

    resetFromX(startX, planetId = 'arrakis') {
      this.planetId = planetId || 'arrakis';
      this.stageEndX = null;
      this.entities = [];
      this.nextId = 1;
      this.generatedChunkMax = Math.max(-1, Math.floor(startX / CONFIG.CHUNK_SIZE) - 1);
      this.lastWormX = startX - 9999;
      this.lastHeighlinerX = startX - 2400;
      this.ensureGenerated(startX + 5600);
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
            : e.type === 'heighliner' ||
                e.type === 'return_portal' ||
                e.type === 'choam_freighter' ||
                e.type === 'sardaukar_drop' ||
                e.type === 'fold_rift'
              ? e.x + 360
              : e.x + 180;
        return rightEdge >= minX;
      });
    }

    spawnSandworm(x, forcedTier = null) {
      if (this.planetId !== 'arrakis') return null;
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

    spawnWeatherSat(x, yOffset = 1040) {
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

    spawnStormCloud(x, yOffset = 1280) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'storm_cloud',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -24,
        width: 170,
        height: 76,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnHarkonnenFrigate(x, yOffset = 2240) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'harkonnen_frigate',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -32,
        width: 210,
        height: 86,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnDefenseSat(x, yOffset = 3040) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'defense_sat',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -40,
        radius: 34,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnBeneGesseritShip(x, yOffset = 2160) {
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

    spawnHeighliner(x, yOffset = 3360) {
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

    spawnSpiceBalloon(x, yOffset = 1350) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'spice_balloon',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -16,
        radius: 42,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnSardaukarDrop(x, yOffset = 2550) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'sardaukar_drop',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -38,
        width: 196,
        height: 78,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnChoamFreighter(x, yOffset = 3800) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'choam_freighter',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -14,
        width: 280,
        height: 108,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnOrbitalDebris(x, yOffset = 3900) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'orbital_debris',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -28,
        radius: 36,
        rotSpeed: 0.9 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnFoldRift(x, yOffset = 5100) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'fold_rift',
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        vx: -10,
        width: 138,
        height: 192,
        phase: Math.random() * Math.PI * 2,
        cooldown: 0,
        dead: false,
        keepAfterUse: true
      });
    }

    spawnPlanetResource(x, yOffset, planetId) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'planet_resource',
        planetId: planetId || this.planetId,
        x,
        y: gy - yOffset,
        baseY: gy - yOffset,
        radius: 22,
        phase: Math.random() * Math.PI * 2,
        dead: false
      });
    }

    spawnWaterspout(x) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'waterspout',
        x,
        y: gy,
        width: 118,
        height: 560,
        phase: Math.random() * Math.PI * 2,
        dead: false
      });
    }

    spawnReef(x) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'reef',
        x,
        y: gy,
        width: 56,
        height: 54,
        dead: false
      });
    }

    spawnSteamVent(x) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'steam_vent',
        x,
        y: gy,
        width: 120,
        height: 580,
        phase: Math.random() * Math.PI * 2,
        dead: false
      });
    }

    spawnLavaThermal(x) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'lava_thermal',
        x,
        y: gy,
        width: 126,
        height: 620,
        phase: Math.random() * Math.PI * 2,
        dead: false
      });
    }

    spawnReturnPortal(x) {
      const gy = this.terrain.getY(x);
      this.entities.push({
        id: this._id(),
        type: 'return_portal',
        x,
        y: gy - 210,
        width: 240,
        height: 460,
        phase: 0,
        triggered: false,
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

      const startX = chunkIndex * CONFIG.CHUNK_SIZE;
      if (this.planetId !== 'arrakis') {
        this._populateBonusChunk(chunkIndex, startX);
        return;
      }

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

      const isSpecial = this.terrain.isSpecialChunk(chunkIndex);

      // Chunk 1: early taste of Harvester bounce, Jetstream, Thumper-Worm & tall orbital stack!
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
        this.spawnSpiceBalloon(startX + 780, 1180);
        this.spawnWeatherSat(startX + 1320, 1460);
        this.spawnStormCloud(startX + 1880, 1520);
        this.spawnBeneGesseritShip(startX + 1780, 2460);
        this.spawnHarkonnenFrigate(startX + 2280, 2680);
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

    _populateBonusChunk(chunkIndex, startX) {
      const endLimit = this.stageEndX !== null ? this.stageEndX - 380 : startX + CONFIG.CHUNK_SIZE;
      if (startX >= endLimit) return;

      const slots = 4;
      const slotW = CONFIG.CHUNK_SIZE / slots;
      for (let s = 0; s < slots; s++) {
        const seed = chunkIndex * 131 + s * 23;
        const r = this._rand(seed);
        const r2 = this._rand(seed + 11);
        const x = startX + s * slotW + 160 + r2 * (slotW - 280);
        if (x < 420 || x > endLimit) continue;

        // Generous resource trail arc on every slot!
        this.spawnPlanetResource(x + (r2 - 0.5) * 90, 110 + r * 240, this.planetId);

        if (this.planetId === 'caladan') {
          if (r < 0.34) {
            this.spawnWaterspout(x);
          } else if (r < 0.62) {
            this.spawnJetstream(x, 190 + r2 * 180);
          } else if (r < 0.84) {
            this.spawnReef(x);
          } else {
            this.entities.push({
              id: this._id(),
              type: 'shield_pickup',
              x,
              y: this.terrain.getY(x) - 180 - r2 * 110,
              radius: 20,
              phase: r2 * 6,
              dead: false
            });
          }
        } else if (this.planetId === 'giedi_prime') {
          if (r < 0.30) {
            this.spawnSteamVent(x);
          } else if (r < 0.52) {
            this.spawnHarkonnenFrigate(x, 240 + r2 * 180);
          } else if (r < 0.72) {
            this.spawnJetstream(x, 200 + r2 * 170);
          } else if (r < 0.88) {
            const gy = this.terrain.getY(x);
            this.entities.push({
              id: this._id(),
              type: 'drone',
              x,
              y: gy - 140 - r2 * 140,
              baseY: gy - 140 - r2 * 140,
              phase: seed,
              radius: 22,
              dead: false
            });
          } else {
            this.entities.push({
              id: this._id(),
              type: 'shield_pickup',
              x,
              y: this.terrain.getY(x) - 170 - r2 * 110,
              radius: 20,
              phase: r2 * 6,
              dead: false
            });
          }
        } else if (this.planetId === 'salusa_secundus') {
          if (r < 0.30) {
            this.spawnLavaThermal(x);
          } else if (r < 0.54) {
            this.spawnStormCloud(x, 230 + r2 * 210);
          } else if (r < 0.70) {
            this.spawnJetstream(x, 200 + r2 * 180);
          } else if (r < 0.84) {
            this._spawnRock(x);
          } else if (r < 0.92) {
            const gy = this.terrain.getY(x);
            this.entities.push({
              id: this._id(),
              type: 'drone',
              x,
              y: gy - 150 - r2 * 140,
              baseY: gy - 150 - r2 * 140,
              phase: seed,
              radius: 22,
              dead: false
            });
          } else {
            this.entities.push({
              id: this._id(),
              type: 'shield_pickup',
              x,
              y: this.terrain.getY(x) - 180 - r2 * 110,
              radius: 20,
              phase: r2 * 6,
              dead: false
            });
          }
        }
      }

      // Bonus high-line resource pickup for skillful aerial lines
      const highX = startX + CONFIG.CHUNK_SIZE * 0.52;
      if (highX > 480 && highX < endLimit) {
        this.spawnPlanetResource(highX, 340 + this._rand(chunkIndex * 43) * 140, this.planetId);
      }
    }

    _populateOrbitalLayer(chunkIndex, startX) {
      // Band 2 — Stratosphäre (980..1980 px ≈ 82–165 m): Spice Balloons, Weather Sats, High Jetstream & Storm Clouds
      const balloonCount = this._rand(chunkIndex * 63 + 5) < 0.55 ? 2 : 1;
      for (let b = 0; b < balloonCount; b++) {
        const bx = startX + 320 + b * 1180 + this._rand(chunkIndex * 69 + b * 17) * 520;
        const balt = 1040 + this._rand(chunkIndex * 71 + b * 11) * 680;
        this.spawnSpiceBalloon(bx, balt);
      }

      const satCount = this._rand(chunkIndex * 71 + 3) < 0.55 ? 2 : 1;
      for (let i = 0; i < satCount; i++) {
        const sx = startX + 420 + i * 1120 + this._rand(chunkIndex * 83 + i * 19) * 520;
        const salt = 1180 + this._rand(chunkIndex * 97 + i * 11) * 760;
        this.spawnWeatherSat(sx, salt);
      }
      this.spawnJetstream(startX + 1020 + this._rand(chunkIndex * 61 + 2) * 720, 1080 + this._rand(chunkIndex * 67 + 4) * 540);

      const cloudCount = this._rand(chunkIndex * 73 + 9) < 0.55 ? 2 : 1;
      for (let c = 0; c < cloudCount; c++) {
        const cx = startX + 540 + c * 1120 + this._rand(chunkIndex * 79 + c * 13) * 480;
        const calt = 1150 + this._rand(chunkIndex * 89 + c * 7) * 730;
        this.spawnStormCloud(cx, calt);
      }

      // Band 3 — Mesosphäre (2080..3180 px ≈ 173–265 m): Bene Gesserit Ships, Harkonnen Frigates & Sardaukar Cruisers
      if (this._rand(chunkIndex * 103 + 7) < 0.90) {
        const bx = startX + 760 + this._rand(chunkIndex * 109 + 5) * 980;
        const balt = 2160 + this._rand(chunkIndex * 113 + 9) * 820;
        this.spawnBeneGesseritShip(bx, balt);
      }
      const frigCount = this._rand(chunkIndex * 119 + 3) < 0.50 ? 2 : 1;
      for (let f = 0; f < frigCount; f++) {
        const fx = startX + 460 + f * 1220 + this._rand(chunkIndex * 121 + f * 17) * 560;
        const falt = 2180 + this._rand(chunkIndex * 123 + f * 11) * 860;
        this.spawnHarkonnenFrigate(fx, falt);
      }
      if (this._rand(chunkIndex * 125 + 11) < 0.75) {
        const sx = startX + 860 + this._rand(chunkIndex * 127 + 7) * 1100;
        const salt = 2360 + this._rand(chunkIndex * 129 + 13) * 800;
        this.spawnSardaukarDrop(sx, salt);
      }

      // Band 4 — Niederer Orbit (3280..4480 px ≈ 273–373 m): CHOAM Freighters, Orbital Debris & Defense Sats
      if (this._rand(chunkIndex * 131 + 3) < 0.85) {
        const fx = startX + 680 + this._rand(chunkIndex * 133 + 9) * 1180;
        const falt = 3360 + this._rand(chunkIndex * 135 + 5) * 960;
        this.spawnChoamFreighter(fx, falt);
      }
      const debCount = this._rand(chunkIndex * 139 + 5) < 0.55 ? 2 : 1;
      for (let d = 0; d < debCount; d++) {
        const dx = startX + 380 + d * 1180 + this._rand(chunkIndex * 141 + d * 13) * 560;
        const dalt = 3420 + this._rand(chunkIndex * 143 + d * 17) * 1000;
        this.spawnOrbitalDebris(dx, dalt);
      }
      this.spawnDefenseSat(startX + 760 + this._rand(chunkIndex * 145 + 9) * 1150, 3520 + this._rand(chunkIndex * 147 + 5) * 840);

      // Band 5 — Hoher Orbit (4580..5680 px ≈ 382–473 m): Fold Rifts, Sardaukar Patrols & Defense Sats
      if (this._rand(chunkIndex * 149 + 7) < 0.85) {
        const rx = startX + 620 + this._rand(chunkIndex * 151 + 11) * 1260;
        const ralt = 4660 + this._rand(chunkIndex * 153 + 3) * 900;
        this.spawnFoldRift(rx, ralt);
      }
      if (this._rand(chunkIndex * 155 + 5) < 0.60) {
        const sx = startX + 940 + this._rand(chunkIndex * 157 + 13) * 1080;
        const salt = 4760 + this._rand(chunkIndex * 159 + 9) * 680;
        this.spawnSardaukarDrop(sx, salt);
      }
      if (this._rand(chunkIndex * 161 + 3) < 0.65) {
        const dx = startX + 540 + this._rand(chunkIndex * 163 + 17) * 1320;
        const dalt = 4840 + this._rand(chunkIndex * 165 + 7) * 740;
        this.spawnDefenseSat(dx, dalt);
      }

      // Band 6 — Raumfaltungs-Gürtel (5780..6480 px ≈ 482–540 m): Deep Rifts, Debris & RARE Heighliners!
      if (this._rand(chunkIndex * 167 + 11) < 0.50) {
        const rx = startX + 760 + this._rand(chunkIndex * 169 + 3) * 1160;
        const ralt = 5780 + this._rand(chunkIndex * 171 + 9) * 480;
        this.spawnFoldRift(rx, ralt);
      }
      if (this._rand(chunkIndex * 173 + 5) < 0.65) {
        const dx = startX + 460 + this._rand(chunkIndex * 175 + 7) * 1420;
        const dalt = 5860 + this._rand(chunkIndex * 177 + 11) * 520;
        this.spawnOrbitalDebris(dx, dalt);
      }

      // Rare Heighliner spawn: never before chunk 4, >= 9200 px apart, 24% chance (guaranteed pity at >= 22000 px)
      const sinceLast = startX - this.lastHeighlinerX;
      if (chunkIndex >= 4 && sinceLast >= 9200 && (this._rand(chunkIndex * 137 + 19) < 0.24 || sinceLast >= 22000)) {
        const hx = startX + 1080 + this._rand(chunkIndex * 127 + 13) * 1100;
        const halt = 5820 + this._rand(chunkIndex * 131 + 17) * 620;
        this.spawnHeighliner(hx, halt);
        this.lastHeighlinerX = hx;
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

        if (e.type === 'harvester' && !e.dead) {
          e.x += e.vx * dt;
          e.y = this.terrain.getY(e.x);
          if (e.bounceAnim > 0) e.bounceAnim = Math.max(0, e.bounceAnim - dt);
        }

        if (e.type === 'carryall') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.4) * 14;
        }

        if (e.type === 'weather_sat' || e.type === 'defense_sat') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.2) * 18;
        }

        if (e.type === 'spice_balloon') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.9) * 20;
        }

        if (e.type === 'storm_cloud') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.0) * 12;
        }

        if (e.type === 'harkonnen_frigate' || e.type === 'sardaukar_drop') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.72) * 16;
        }

        if (e.type === 'choam_freighter') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.52) * 14;
        }

        if (e.type === 'orbital_debris') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 1.1) * 14;
        }

        if (e.type === 'fold_rift') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.8) * 16;
        }

        if (e.type === 'bg_ship') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.85) * 16;
        }

        if (e.type === 'heighliner') {
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase * 0.45) * 12;
        }

        if (e.type === 'planet_resource' && !e.dead) {
          e.y = e.baseY + Math.sin(e.phase * 2.8) * 12;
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
