(function () {
  window.TG = window.TG || {};

  const { CONFIG, BIOMES } = window.TG;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  class Terrain {
    constructor(seed = 1) {
      this.planetId = 'arrakis';
      this.reset(seed);
    }

    setPlanet(planetId) {
      const planet = window.TG.getPlanetById ? window.TG.getPlanetById(planetId) : null;
      this.planetId = planet ? planet.id : 'arrakis';
    }

    reset(seed = Math.random() * 10000) {
      this.seed = seed;
      this.phase1 = (seed * 0.317) % (Math.PI * 2);
      this.phase2 = (seed * 0.713) % (Math.PI * 2);
      this.phase3 = (seed * 1.191) % (Math.PI * 2);
      this.zones = []; // { type: 'drum_sand' | 'quicksand' | 'spice_field' | 'oil_slick' | 'lava_fissure', x1, x2 }
      this.generatedChunkMax = -1;
      // Pre-generate opening chunks
      this.ensureGenerated(4800);
    }

    resetFromX(startX, newSeed = false) {
      if (newSeed) {
        this.seed = Math.random() * 10000;
        this.phase1 = (this.seed * 0.317) % (Math.PI * 2);
        this.phase2 = (this.seed * 0.713) % (Math.PI * 2);
        this.phase3 = (this.seed * 1.191) % (Math.PI * 2);
      }
      this.zones = [];
      this.generatedChunkMax = Math.max(-1, Math.floor(startX / CONFIG.CHUNK_SIZE) - 1);
      this.ensureGenerated(startX + 4800);
    }

    _hash(n) {
      const s = Math.sin(n * 127.1 + this.seed * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    }

    /**
     * World coordinates: y increases downward.
     * Launch perch at x = 0 sits elevated at y ≈ -155 (Arrakis only).
     */
    getY(x) {
      if (this.planetId === 'caladan') {
        return (
          24 +
          Math.sin(x * 0.0052 + this.phase1) * 44 +
          Math.cos(x * 0.011 + this.phase2) * 18
        );
      }
      if (this.planetId === 'giedi_prime') {
        return (
          20 +
          Math.sin(x * 0.0048 + this.phase1) * 82 +
          Math.cos(x * 0.0105 + this.phase2) * 38 +
          Math.sin(x * 0.0022 - this.phase3) * 42
        );
      }
      if (this.planetId === 'salusa_secundus') {
        return (
          22 +
          Math.sin(x * 0.0050 + this.phase1) * 88 +
          Math.cos(x * 0.012 - this.phase2) * 40 +
          Math.sin(x * 0.0024 + this.phase3) * 46
        );
      }

      // Base procedural rolling Arrakis dunes
      const env = 0.78 + 0.34 * Math.sin(x * 0.00055 + this.phase3);
      const base =
        18 +
        Math.sin(x * 0.0044 + this.phase1) * 74 * env +
        Math.cos(x * 0.0091 + this.phase2) * 34 +
        Math.sin(x * 0.0021 - this.phase2) * 52;

      if (x < 980) {
        // Curated launch cliff & sweeping first downhill ramp
        let launchY;
        if (x < 75) {
          launchY = -155;
        } else if (x < 560) {
          const t = smoothstep((x - 75) / 485);
          launchY = lerp(-155, 86, t);
        } else {
          // Rising up into a juicy launch crest around x = 760..860
          const t = smoothstep((x - 560) / 240);
          launchY = lerp(86, -44, t);
        }

        if (x <= 720) return launchY;
        const blend = smoothstep((x - 720) / 260);
        return lerp(launchY, base, blend);
      }

      return base;
    }

    getSlope(x) {
      const e = 4;
      return (this.getY(x + e) - this.getY(x - e)) / (2 * e);
    }

    // Positive curvature in screen coords means concave bowl; negative means crest/peak
    getCurvature(x) {
      const e = 12;
      return (this.getY(x + e) - 2 * this.getY(x) + this.getY(x - e)) / (e * e);
    }

    ensureGenerated(targetX) {
      const chunkSize = CONFIG.CHUNK_SIZE;
      const neededChunk = Math.ceil(targetX / chunkSize);
      while (this.generatedChunkMax < neededChunk) {
        this.generatedChunkMax += 1;
        this._generateChunkZones(this.generatedChunkMax);
      }
    }

    isSpecialChunk(chunkIndex) {
      return this.planetId === 'arrakis' && (chunkIndex === 5 || (chunkIndex > 5 && (chunkIndex - 5) % CONFIG.SPECIAL_ZONE_INTERVAL === 0));
    }

    _generateChunkZones(chunkIndex) {
      if (chunkIndex < 0) return;
      const startX = chunkIndex * CONFIG.CHUNK_SIZE;
      const endX = startX + CONFIG.CHUNK_SIZE;

      // Caladan: pure ocean water (handled by getSurfaceType returning 'water')
      if (this.planetId === 'caladan') return;

      // Giedi Prime: oil slick speed ramps only (no Spice / Drum Sand!)
      if (this.planetId === 'giedi_prime') {
        let oilPlaced = 0;
        for (let x = startX + 200; x < endX - 240; x += 120) {
          const s = this.getSlope(x);
          const r = this._hash(x * 0.019 + chunkIndex * 4.3);
          if (oilPlaced < 3 && s > -0.25 && s < 0.42 && r > 0.42) {
            const half = 110 + this._hash(x + 13) * 60;
            const z = { type: 'oil_slick', x1: x - half, x2: x + half };
            if (!this._overlaps(z)) {
              this.zones.push(z);
              oilPlaced++;
            }
          }
        }
        return;
      }

      // Salusa Secundus: glowing volcanic lava fissures only (no Spice / Drum Sand!)
      if (this.planetId === 'salusa_secundus') {
        let lavaPlaced = 0;
        for (let x = startX + 240; x < endX - 260; x += 140) {
          const y = this.getY(x);
          const r = this._hash(x * 0.021 + chunkIndex * 5.1);
          if (lavaPlaced < 2 && y > 30 && r > 0.46) {
            const half = 95 + this._hash(x + 27) * 55;
            const z = { type: 'lava_fissure', x1: x - half, x2: x + half };
            if (!this._overlaps(z)) {
              this.zones.push(z);
              lavaPlaced++;
            }
          }
        }
        return;
      }

      // Arrakis ONLY: welcoming drum sand strip + authentic surface Spice Field in Chunk 0!
      if (chunkIndex === 0) {
        this.zones.push({ type: 'drum_sand', x1: 580, x2: 810 });
        this.zones.push({ type: 'spice_field', x1: 1100, x2: 1480 });
        return;
      }

      const isSpecial = this.isSpecialChunk(chunkIndex);
      const step = 80;
      let drumPlaced = 0;
      let sandPlaced = 0;
      let spicePlaced = 0;
      const maxSpice = 2;
      const maxDrum = 2;

      for (let x = startX + 160; x < endX - 260; x += step) {
        const s = this.getSlope(x);
        const r = this._hash(x * 0.017 + chunkIndex * 3.1);
        const y = this.getY(x);

        // Authentic Spice Fields lying directly on the Arrakis dune surface
        if (Math.abs(s) < 0.28 && spicePlaced < maxSpice && r > 0.34 && r < 0.66) {
          const half = 140 + this._hash(x + 19) * 85;
          const z = { type: 'spice_field', x1: x - half, x2: x + half };
          if (!this._overlaps(z)) {
            this.zones.push(z);
            spicePlaced++;
            continue;
          }
        }

        // Canonical Dune Trommelsand (Drum Sand) accelerator on rolling slopes
        if (s < 0.28 && s > -0.35 && drumPlaced < maxDrum && r >= 0.66) {
          const half = 90 + this._hash(x + 9) * 50;
          const z = { type: 'drum_sand', x1: x - half, x2: x + half };
          if (!this._overlaps(z)) {
            this.zones.push(z);
            drumPlaced++;
            continue;
          }
        }

        // Quicksand trap in flat-ish valley bottoms (rarer & fairer)
        if (!isSpecial && y > 44 && Math.abs(s) < 0.09 && sandPlaced < 1 && r < 0.22 && x > 2200) {
          const half = 72 + this._hash(x + 31) * 44;
          const z = { type: 'quicksand', x1: x - half, x2: x + half };
          if (!this._overlaps(z)) {
            this.zones.push(z);
            sandPlaced++;
          }
        }
      }
    }

    _overlaps(z) {
      for (let i = 0; i < this.zones.length; i++) {
        const o = this.zones[i];
        if (z.x1 < o.x2 + 90 && z.x2 > o.x1 - 90) return true;
      }
      return false;
    }

    pruneBehind(minX) {
      while (this.zones.length > 0 && this.zones[0].x2 < minX) {
        this.zones.shift();
      }
      this.zones = this.zones.filter((z) => z.x2 >= minX);
    }

    getSurfaceType(x) {
      if (this.planetId === 'caladan') return 'water';
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (x >= z.x1 && x <= z.x2) return z.type;
      }
      return 'sand';
    }

    getZonesInRange(x1, x2) {
      const out = [];
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (z.x2 >= x1 && z.x1 <= x2) out.push(z);
      }
      return out;
    }

    getBiome(distMeters) {
      const d = Math.max(0, distMeters);
      const planet = window.TG.getPlanetById ? window.TG.getPlanetById(this.planetId) : null;
      const list = planet && Array.isArray(planet.biomes) && planet.biomes.length > 0 ? planet.biomes : BIOMES;
      let a = list[0];
      let b = list[list.length - 1];

      for (let i = 0; i < list.length - 1; i++) {
        if (d >= list[i].at && d <= list[i + 1].at) {
          a = list[i];
          b = list[i + 1];
          break;
        }
      }
      if (d >= list[list.length - 1].at) {
        a = list[list.length - 1];
        b = a;
      }

      const span = b.at - a.at;
      const t = span > 0 ? smoothstep((d - a.at) / span) : 0;

      return {
        planetId: planet ? planet.id : 'arrakis',
        planetName: planet ? planet.name : 'Arrakis',
        name: t < 0.5 ? a.name : b.name,
        skyTop: lerpColor(a.skyTop, b.skyTop, t),
        skyMid: lerpColor(a.skyMid, b.skyMid, t),
        skyBottom: lerpColor(a.skyBottom, b.skyBottom, t),
        sunColor: lerpColor(a.sunColor, b.sunColor, t),
        sunGlow: lerpColor(a.sunGlow, b.sunGlow, t),
        ridge1: lerpColor(a.ridge1, b.ridge1, t),
        ridge2: lerpColor(a.ridge2, b.ridge2, t),
        ridge3: lerpColor(a.ridge3, b.ridge3, t),
        sandTop: lerpColor(a.sandTop, b.sandTop, t),
        sandMid: lerpColor(a.sandMid, b.sandMid, t),
        sandDeep: lerpColor(a.sandDeep, b.sandDeep, t),
        crest: lerpColor(a.crest, b.crest, t),
        stars: lerp(a.stars, b.stars, t),
        moonAlpha: lerp(a.moonAlpha, b.moonAlpha, t)
      };
    }
  }

  window.TG.Terrain = Terrain;
  window.TG.rgb = (c, a = 1) =>
    a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
})();
