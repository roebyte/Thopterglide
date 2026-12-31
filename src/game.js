(function () {
  window.TG = window.TG || {};
  const { CONFIG, Audio, Terrain, Particles, EntityManager } = window.TG;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  class Game {
    constructor(onUIUpdate) {
      this.onUIUpdate = onUIUpdate || (() => {});
      this.save = window.TG.loadSave();
      Audio.setMuted(this.save.muted);

      this.terrain = new Terrain(Date.now() * 0.001);
      this.particles = new Particles();
      this.entities = new EntityManager(this.terrain);

      this.time = 0;
      this.hitStop = 0;
      this.shake = 0;
      this.paused = false;
      const vv = typeof window !== 'undefined' ? window.visualViewport : null;
      this.viewWidth = Math.max(1, Math.round(vv ? vv.width : (typeof window !== 'undefined' ? window.innerWidth : 1280)));
      this.viewHeight = Math.max(1, Math.round(vv ? vv.height : (typeof window !== 'undefined' ? window.innerHeight : 720)));
      this.camera = { x: 220, y: -120, zoom: 0.92 };
      this.resetRun(false, 'ready');
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
      if (this.paused) {
        this.isDiving = false;
      }
    }

    setViewport(width, height) {
      this.viewWidth = Math.max(1, Math.round(width || 1280));
      this.viewHeight = Math.max(1, Math.round(height || 720));
      if (this.state === 'ready' || this.state === 'aim_angle' || this.state === 'aim_power') {
        const t = this._getCameraTargets();
        this.camera.x = t.x;
        this.camera.y = t.y;
        this.camera.zoom = t.zoom;
      }
    }

    _vibrate(pattern) {
      if (!this.save.muted && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(pattern);
        } catch {
          // Ignore unsupported / blocked vibration
        }
      }
    }

    getUpgradeLevel(id) {
      return Number(this.save.upgrades[id]) || 0;
    }

    getLaunchSpeed(powerNorm) {
      const lv = this.getUpgradeLevel('booster');
      const minSpd = CONFIG.BASE_LAUNCH_MIN + lv * 35;
      const maxSpd = CONFIG.BASE_LAUNCH_MAX + lv * 95;
      return minSpd + (maxSpd - minSpd) * clamp(powerNorm, 0, 1);
    }

    getPerfectThreshold() {
      const lv = this.getUpgradeLevel('booster');
      return Math.max(0.76, 0.90 - lv * 0.025);
    }

    resetRun(newSeed = true, initialState = 'aim_angle') {
      this.currentPlanetId = 'arrakis';
      this.terrain.setPlanet('arrakis');
      if (newSeed) {
        this.terrain.reset(Math.random() * 10000);
      } else {
        this.terrain.reset(this.terrain.seed);
      }
      this.particles.reset();
      this.entities.reset('arrakis', null);

      const startY = this.terrain.getY(CONFIG.LAUNCH_X) - 18;
      this.state = initialState; // ready | aim_angle | aim_power | launching | flying | worm_ride | carryall_swing | warp | engulfed | summary
      this.aimPhase = 0;
      this.aimAngleDeg = 32;
      this.aimPower = 0.25;
      this.powerDir = 1;

      this.player = {
        x: CONFIG.LAUNCH_X,
        y: startY,
        vx: 0,
        vy: 0,
        angle: -0.22,
        onGround: true,
        wasOnGround: true,
        lastSlope: 0,
        flapAnim: 0,
        diveLerp: 0,
        stallTimer: 0
      };

      this.isDiving = false;

      this.stormX = CONFIG.STORM_START_X;
      this.elapsed = 0;
      this.launchFlameTimer = 0;
      this.spiceTranceTimer = 0;
      this.hitStop = 0;
      this.shake = 0;
      this.engulfTimer = 0;
      this.crashTimer = 0;
      this.endReason = 'storm';
      this.quicksandTimer = 0;
      this.waterSinkTimer = 0;

      // Active ride, Orbital & Bonus Stage state
      this.activeWorm = null;
      this.wormRideTimer = 0;
      this.activeCarryall = null;
      this.carryallTimer = 0;
      this.altitudePx = 0;
      this.altitudeMeters = 0;
      this.maxAltitudeMeters = 0;
      this.atmosphereLayer = 'troposphere'; // troposphere | stratosphere | upper_stratosphere | orbit
      this.warpsThisRun = 0;
      this.warpTimer = 0;
      this.warpDuration = 1.65;
      this.warpTargetPlanet = null;
      this.warpMode = 'to_bonus'; // to_bonus | to_arrakis
      this.inBonusStage = false;
      this.bonusStageLength = 0;
      this.bonusStagePerfect = true;
      this.bonusStageRewardSummary = '';
      this.bonusResourcesThisRun = { caladan: 0, giedi: 0, salusa: 0 };
      this.arrakisResume = null;

      // Rotate out any completed missions before starting a fresh run
      let missionsChanged = false;
      const keepMissions = [];
      const excludeIds = [];
      const keepStats = [];
      if (Array.isArray(this.save.missions)) {
        this.save.missions.forEach((m) => {
          if (!m) return;
          if (m.completed) {
            excludeIds.push(m.id);
            missionsChanged = true;
          } else {
            m.progress = 0;
            keepMissions.push(m);
            const tpl = window.TG.MISSION_TEMPLATES.find((t) => t.id === m.id);
            if (tpl) keepStats.push(tpl.stat);
            excludeIds.push(m.id);
          }
        });
      }
      if (keepMissions.length < 3) {
        const fresh = window.TG.generateMissions(3 - keepMissions.length, excludeIds, keepStats);
        fresh.forEach((fm) => keepMissions.push(fm));
        missionsChanged = true;
      }
      if (missionsChanged) {
        this.save.missions = keepMissions;
        window.TG.persistSave(this.save);
      }

      // Run stats
      this.distance = 0;
      this.maxSpeedKmh = 0;
      this.spiceThisRun = 0;
      this.solariThisRun = 0;
      this.nextSolariMilestone = 250;
      this.completedMissionsThisRun = [];
      this.runStats = {
        distance: 0,
        perfectDives: 0,
        worms: 0,
        harvesters: 0,
        jetstreams: 0,
        drumSand: 0,
        spiceRun: 0,
        bestCombo: 1,
        maxAltitude: 0,
        orbitalHits: 0,
        warps: 0,
        stagesCleared: 0
      };
      this.combo = 1;
      this.comboTimer = 0;
      this.bestCombo = 1;
      this.interactionsHit = 0;
      this.isNewRecord = false;
      this.announcedRecord = false;
      this.lastZoneType = 'sand';
      this.dustTimer = 0;
      this.spiceFieldTickTimer = 0;
      this.spiceFieldPopupCount = 0;
      this.inSpecialZone = false;

      // Charges from upgrades & Ground-Duty + Escalating-Cost Kinetic Dynamo (no infinite minigame!)
      this.maxFlaps = 1 + this.getUpgradeLevel('flaps');
      this.flapsRemaining = this.maxFlaps;
      this.flapDynamo = 0;
      this.dynamoRefillsThisRun = 0;
      this.maxDynamoRefills = 4;
      this.shieldCharges = this.getUpgradeLevel('shield');

      const camTarget = this._getCameraTargets();
      this.camera.x = camTarget.x;
      this.camera.y = camTarget.y;
      this.camera.zoom = camTarget.zoom;

      this.onUIUpdate('reset');
    }

    getEquippedSkin() {
      return window.TG.getSkinById(this.save.equippedSkin);
    }

    isSkinFoil(skinId) {
      return Array.isArray(this.save.foilSkins) && this.save.foilSkins.includes(skinId);
    }

    equipSkin(skinId) {
      if (!this.save.ownedSkins.includes(skinId)) return false;
      this.save.equippedSkin = skinId;
      window.TG.persistSave(this.save);
      Audio.playLock();
      this._vibrate(10);
      this.onUIUpdate('skin');
      return true;
    }

    getCurrentPlanet() {
      return window.TG.getPlanetById(this.currentPlanetId || this.save.selectedPlanet || 'arrakis');
    }

    selectPlanet(planetId) {
      if (!Array.isArray(this.save.unlockedPlanets) || !this.save.unlockedPlanets.includes(planetId)) {
        return false;
      }
      this.save.selectedPlanet = planetId;
      window.TG.persistSave(this.save);
      if (this.state === 'ready' || this.state === 'aim_angle' || this.state === 'aim_power') {
        this.currentPlanetId = planetId;
        this.terrain.setPlanet(planetId);
      }
      Audio.playLock();
      this._vibrate(10);
      this.onUIUpdate('planet');
      return true;
    }

    _awardSolari(amount, announceText = null) {
      const planet = this.getCurrentPlanet();
      const gained = Math.max(1, Math.round(amount * (planet.solariMult || 1)));
      this.solariThisRun += gained;
      this.save.solari += gained;
      if (announceText) {
        this.particles.spawnCallout(this.player.x, this.player.y - 68, announceText, '#fde047', 1.05, 1.4);
      }
    }

    _recordRunStat(stat, value, isAbsolute = false) {
      if (!this.runStats) return;
      if (isAbsolute) {
        if (value > (this.runStats[stat] || 0)) {
          this.runStats[stat] = value;
        }
      } else {
        this.runStats[stat] = (this.runStats[stat] || 0) + value;
      }
      this._checkMissions();
    }

    _checkMissions() {
      if (!Array.isArray(this.save.missions)) return;
      const templates = window.TG.MISSION_TEMPLATES;
      let changed = false;

      for (let i = 0; i < this.save.missions.length; i++) {
        const m = this.save.missions[i];
        if (!m || m.completed) continue;
        const tpl = templates.find((t) => t.id === m.id);
        if (!tpl) continue;

        const val = Math.min(tpl.target, Math.floor(this.runStats[tpl.stat] || 0));
        if (val > m.progress) {
          m.progress = val;
        }
        if (val >= tpl.target) {
          m.completed = true;
          this.save.completedMissions = (this.save.completedMissions || 0) + 1;
          this.completedMissionsThisRun.push(tpl);
          this._awardSolari(tpl.reward);
          Audio.playMissionComplete();
          this._vibrate([14, 18, 26]);
          this.particles.spawnRing(this.player.x, this.player.y, 16, 118, '#facc15', 0.5, 5);
          this.particles.spawnCallout(
            this.player.x,
            this.player.y - 78,
            `🎯 MISSION: ${tpl.shortLabel} (+${tpl.reward} ◉)`,
            '#fef08a',
            1.1,
            1.8
          );
          changed = true;
        }
      }

      if (changed) {
        window.TG.persistSave(this.save);
        this.onUIUpdate('mission');
      }
    }

    isCardOwned(cardId) {
      return Array.isArray(this.save.ownedCards) && this.save.ownedCards.includes(cardId);
    }

    isCardFoil(cardId) {
      return Array.isArray(this.save.foilCards) && this.save.foilCards.includes(cardId);
    }

    getSetProgress(setId) {
      const set = window.TG.CARD_SETS.find((s) => s.id === setId);
      if (!set) return { owned: 0, foil: 0, total: 0, completed: false, skinUnlocked: false };
      const setCards = window.TG.CARDS.filter((c) => c.setId === setId);
      const owned = setCards.filter((c) => this.isCardOwned(c.id)).length;
      const foil = setCards.filter((c) => this.isCardFoil(c.id)).length;
      const total = setCards.length;
      const skinUnlocked = Array.isArray(this.save.ownedSkins) && this.save.ownedSkins.includes(set.rewardSkinId);
      return { owned, foil, total, completed: total > 0 && owned >= total, skinUnlocked };
    }

    canAffordPack(packId) {
      const pack = window.TG.PACKS.find((p) => p.id === packId);
      if (!pack) return false;
      const cur = pack.currency || 'solari';
      if (cur === 'solari') {
        return (this.save.solari || 0) >= pack.cost;
      }
      return ((this.save.resources && this.save.resources[cur]) || 0) >= pack.cost;
    }

    _pickByOdds(odds, order, fallback) {
      const roll = Math.random();
      let acc = 0;
      for (let i = 0; i < order.length; i++) {
        const key = order[i];
        acc += odds[key] || 0;
        if (roll <= acc) return key;
      }
      return fallback;
    }

    _rollDirectSkin(pack) {
      const directOrder = ['rare', 'epic', 'legendary', 'mythic'];
      const rarity = this._pickByOdds(pack.directSkinOdds || { rare: 0.5, epic: 0.3, legendary: 0.15, mythic: 0.05 }, directOrder, 'rare');
      if (pack.preferredDirectSkin && Math.random() < 0.55) {
        const pref = window.TG.SKINS.find((s) => s.id === pack.preferredDirectSkin && s.unlockType === 'direct');
        if (pref && !this.save.ownedSkins.includes(pref.id)) {
          return pref;
        }
      }
      const pool = window.TG.SKINS.filter((s) => s.unlockType === 'direct' && s.rarity === rarity);
      if (pool.length > 0) return pick(pool);
      const anyDirect = window.TG.SKINS.filter((s) => s.unlockType === 'direct');
      return anyDirect.length > 0 ? pick(anyDirect) : window.TG.SKINS[0];
    }

    _rollCardByRarity(rarity, focusSets = null) {
      const useFocus = Array.isArray(focusSets) && focusSets.length > 0 && Math.random() < 0.72;
      let pool = window.TG.CARDS.filter((c) => c.rarity === rarity && (!useFocus || focusSets.includes(c.setId)));
      if (pool.length === 0) {
        pool = window.TG.CARDS.filter((c) => c.rarity === rarity);
      }
      if (pool.length === 0) {
        pool = window.TG.CARDS;
      }
      // Slight duplicate protection: 1 reroll if drawn card is already owned
      let chosen = pick(pool);
      if (this.isCardOwned(chosen.id) && pool.length > 1) {
        const unowned = pool.filter((c) => !this.isCardOwned(c.id));
        if (unowned.length > 0) chosen = pick(unowned);
      }
      return chosen;
    }

    _checkSetCompletions() {
      const unlockedSets = [];
      let setBonusSolari = 0;
      window.TG.CARD_SETS.forEach((set) => {
        const prog = this.getSetProgress(set.id);
        if (!prog.completed) return;
        const skin = window.TG.getSkinById(set.rewardSkinId);
        if (!skin) return;
        let upgradedFoil = false;
        if (!this.save.ownedSkins.includes(skin.id)) {
          this.save.ownedSkins.push(skin.id);
          this.save.solari = (this.save.solari || 0) + 40;
          setBonusSolari += 40;
          if (prog.foil >= prog.total && !this.save.foilSkins.includes(skin.id)) {
            this.save.foilSkins.push(skin.id);
            upgradedFoil = true;
          }
          unlockedSets.push({ set, skin, bonusSolari: 40, isFoil: upgradedFoil });
        } else if (prog.foil >= prog.total && !this.save.foilSkins.includes(skin.id)) {
          this.save.foilSkins.push(skin.id);
          unlockedSets.push({ set, skin, bonusSolari: 0, isFoil: true });
        }
      });
      return { unlockedSets, setBonusSolari };
    }

    openPack(packId) {
      const pack = window.TG.PACKS.find((p) => p.id === packId);
      if (!pack || !this.canAffordPack(packId)) return null;

      if (!Array.isArray(this.save.ownedCards)) this.save.ownedCards = [];
      if (!Array.isArray(this.save.foilCards)) this.save.foilCards = [];

      const cur = pack.currency || 'solari';
      if (cur === 'solari') {
        this.save.solari -= pack.cost;
      } else {
        this.save.resources[cur] -= pack.cost;
      }

      const rarityOrder = ['common', 'rare', 'epic', 'legendary', 'mythic'];
      const cardOrder = ['common', 'rare', 'epic', 'legendary'];
      const rarityIdx = (r) => rarityOrder.indexOf(r);

      const drawnRarities = [];
      for (let i = 0; i < pack.cardCount; i++) {
        drawnRarities.push(this._pickByOdds(pack.odds, cardOrder, 'common'));
      }

      // Enforce guaranteed minimum rarity for premium / planet packs
      if (pack.guarantee) {
        const minIdx = rarityIdx(pack.guarantee);
        const hasMet = drawnRarities.some((r) => rarityIdx(r) >= minIdx);
        if (!hasMet) {
          drawnRarities[drawnRarities.length - 1] = pack.guarantee;
        }
      }

      // Chance for final slot to become a Direct-Drop Chase Skin!
      const directSkinSlot = Math.random() < (pack.directSkinChance || 0) ? pack.cardCount - 1 : -1;

      const cards = [];
      let totalRefund = 0;
      let bestRarity = 'common';

      for (let i = 0; i < pack.cardCount; i++) {
        if (i === directSkinSlot) {
          const skin = this._rollDirectSkin(pack);
          const rarity = skin.rarity;
          if (rarityIdx(rarity) > rarityIdx(bestRarity)) bestRarity = rarity;
          const rarityInfo = window.TG.SKIN_RARITIES[rarity] || window.TG.SKIN_RARITIES.rare;
          let status = 'new';
          let refund = 0;

          if (!this.save.ownedSkins.includes(skin.id)) {
            this.save.ownedSkins.push(skin.id);
            status = 'new';
            refund = 0;
          } else if (!this.save.foilSkins.includes(skin.id)) {
            this.save.foilSkins.push(skin.id);
            status = 'foil';
            refund = Math.round(rarityInfo.refund * 0.5);
          } else {
            status = 'duplicate';
            refund = Math.round(rarityInfo.refund * 1.25);
          }
          totalRefund += refund;
          cards.push({
            entryType: 'skin',
            skin,
            rarityInfo,
            status,
            refund,
            isFoil: status === 'foil' || this.isSkinFoil(skin.id)
          });
        } else {
          const rarity = drawnRarities[i];
          const card = this._rollCardByRarity(rarity, pack.focusSets);
          const actualRarity = card.rarity || rarity;
          if (rarityIdx(actualRarity) > rarityIdx(bestRarity)) bestRarity = actualRarity;
          const rarityInfo = window.TG.SKIN_RARITIES[actualRarity] || window.TG.SKIN_RARITIES.common;
          let status = 'new';
          let refund = 0;

          if (!this.save.ownedCards.includes(card.id)) {
            this.save.ownedCards.push(card.id);
            status = 'new';
            refund = 0;
          } else if (!this.save.foilCards.includes(card.id)) {
            this.save.foilCards.push(card.id);
            status = 'foil';
            refund = Math.round(rarityInfo.refund * 0.45);
          } else {
            status = 'duplicate';
            refund = Math.round(rarityInfo.refund * 1.1);
          }
          totalRefund += refund;
          cards.push({
            entryType: 'card',
            card,
            rarityInfo,
            status,
            refund,
            isFoil: status === 'foil' || this.isCardFoil(card.id)
          });
        }
      }

      if (totalRefund > 0) {
        this.save.solari += totalRefund;
      }

      // Check if any 4-card Dune set was just completed!
      const { unlockedSets, setBonusSolari } = this._checkSetCompletions();
      if (unlockedSets.length > 0 && rarityIdx(bestRarity) < rarityIdx('epic')) {
        bestRarity = 'epic';
      }

      window.TG.persistSave(this.save);
      Audio.playPackOpen(bestRarity);
      this._vibrate(
        bestRarity === 'mythic'
          ? [24, 16, 30, 16, 40, 16, 52]
          : bestRarity === 'legendary' || unlockedSets.length > 0
            ? [22, 18, 28, 18, 36]
            : [16, 20]
      );
      this.onUIUpdate('pack');

      return { pack, cards, unlockedSets, setBonusSolari, totalRefund, bestRarity };
    }

    getDynamoRequirement() {
      const reqs = [1.0, 1.45, 2.0, 2.65];
      return reqs[this.dynamoRefillsThisRun] || Infinity;
    }

    _addDynamoCharge(amount, sourceX = this.player.x, sourceY = this.player.y) {
      if (amount <= 0) return;
      if (this.dynamoRefillsThisRun >= this.maxDynamoRefills) {
        this.flapDynamo = 0;
        if (amount >= 0.9) {
          this.player.vx += 75;
          this.player.vy = Math.min(this.player.vy, -120);
          this.particles.spawnCallout(sourceX, sourceY - 38, '⚡ DYNAMO-LIMIT! +TEMPO', '#6ee7b7', 0.95, 1.1);
        }
        return;
      }
      this.flapDynamo += amount;
      while (this.dynamoRefillsThisRun < this.maxDynamoRefills && this.flapDynamo >= this.getDynamoRequirement()) {
        const req = this.getDynamoRequirement();
        this.flapDynamo -= req;
        if (this.flapsRemaining < this.maxFlaps) {
          this.flapsRemaining += 1;
          this.dynamoRefillsThisRun += 1;
          Audio.playNewRecord();
          this._vibrate(18);
          this.particles.spawnRing(this.player.x, this.player.y, 12, 85, '#34d399', 0.42, 4);
          this.particles.spawnCallout(
            sourceX,
            sourceY - 38,
            `⚡ FLÜGEL AUFGELADEN! (${this.dynamoRefillsThisRun}/${this.maxDynamoRefills})`,
            '#6ee7b7',
            1.08,
            1.35
          );
        } else {
          this.player.vx += 115;
          this.player.vy = Math.min(this.player.vy, -165);
          if (!this.inBonusStage) this._awardSpice(4);
          Audio.playSpiceCollect(this.combo + 3);
          this.particles.spawnCallout(sourceX, sourceY - 38, '⚡ DYNAMO-ÜBERLADUNG! +TEMPO', '#6ee7b7', 1.02, 1.2);
          break;
        }
      }
    }

    discover(codexId) {
      if (!codexId) return;
      if (!this.save.codex.includes(codexId)) {
        this.save.codex.push(codexId);
        window.TG.persistSave(this.save);
        const entry = window.TG.CODEX.find((c) => c.id === codexId);
        if (entry) {
          this.particles.spawnCallout(this.player.x, this.player.y - 68, `KODEX: ${entry.name.toUpperCase()}`, entry.color, 0.85, 1.5);
        }
        this.onUIUpdate('codex');
      }
    }

    buyUpgrade(id) {
      const u = window.TG.UPGRADES.find((item) => item.id === id);
      if (!u) return false;
      const lv = this.getUpgradeLevel(id);
      if (lv >= u.maxLevel) return false;
      const cost = window.TG.getUpgradeCost(id, lv);
      if (this.save.spice < cost) return false;

      this.save.spice -= cost;
      this.save.upgrades[id] = lv + 1;
      window.TG.persistSave(this.save);
      Audio.playSpiceCollect(lv + 3);

      // Reflect immediately if still on the launch cliff
      if (this.state === 'ready' || this.state === 'aim_angle' || this.state === 'aim_power') {
        this.maxFlaps = 1 + this.getUpgradeLevel('flaps');
        this.flapsRemaining = this.maxFlaps;
        this.shieldCharges = this.getUpgradeLevel('shield');
      }
      this.onUIUpdate('upgrade');
      return true;
    }

    resetSave() {
      this.save = window.TG.defaultSave();
      window.TG.persistSave(this.save);
      Audio.setMuted(this.save.muted);
      this.resetRun(true, 'ready');
    }

    toggleMute() {
      this.save.muted = !this.save.muted;
      Audio.setMuted(this.save.muted);
      window.TG.persistSave(this.save);
      this.onUIUpdate('mute');
    }

    startAiming() {
      if (this.state !== 'ready') return;
      Audio.unlock();
      this.state = 'aim_angle';
      this.aimPhase = 0;
      Audio.playLock();
      this._vibrate(10);
      this.onUIUpdate('state');
    }

    handleAction() {
      Audio.unlock();
      if (this.state === 'aim_angle') {
        this.state = 'aim_power';
        this.aimPower = 0.2;
        this.powerDir = 1;
        Audio.playLock();
        this._vibrate(10);
        this.onUIUpdate('state');
        return;
      }

      if (this.state === 'aim_power') {
        this._launch();
        return;
      }

      // Clutch mid-air OR ground-escape wing flap (even inside quicksand!)
      if ((this.state === 'flying' || this.state === 'launching') && this.flapsRemaining > 0) {
        const wingsLv = this.getUpgradeLevel('wings');
        this.flapsRemaining -= 1;
        this.player.vy = Math.min(this.player.vy - (245 + wingsLv * 12), -(310 + wingsLv * 14));
        this.player.vx = Math.max(this.player.vx + 95 + wingsLv * 6, 340);
        this.player.onGround = false;
        this.player.stallTimer = 0;
        this.quicksandTimer = 0;
        this.player.flapAnim = 0.45;
        Audio.playWingFlap();
        this._vibrate(14);
        this.particles.spawnRing(this.player.x, this.player.y + 8, 10, 56, '#fde68a', 0.3, 3);
        this.particles.burstSparks(this.player.x, this.player.y + 10, '#fde68a', 10);
        this.particles.spawnCallout(this.player.x, this.player.y - 34, 'NOT-FLÜGELSCHLAG!', '#fde68a', 0.92);
        this.onUIUpdate('hud');
      }
    }

    setDiving(active) {
      this.isDiving = Boolean(active);
    }

    handleCancel() {
      if (this.state === 'aim_power') {
        this.state = 'aim_angle';
        this.onUIUpdate('state');
      }
    }

    _launch() {
      const perfThreshold = this.getPerfectThreshold();
      const isPerfect = this.aimPower >= perfThreshold;
      const mult = isPerfect ? 1.25 : 1.0;
      const speed = this.getLaunchSpeed(this.aimPower) * mult;
      const rad = (this.aimAngleDeg * Math.PI) / 180;

      this.player.vx = Math.cos(rad) * speed;
      this.player.vy = -Math.sin(rad) * speed;
      this.player.onGround = false;
      this.player.wasOnGround = false;
      this.player.angle = -rad;
      this.state = 'flying';
      this.launchFlameTimer = isPerfect ? 0.9 : 0.48;
      this.elapsed = 0;

      Audio.playLaunch(isPerfect);
      this._vibrate(isPerfect ? [18, 20, 28] : 20);
      this.particles.burstSand(this.player.x - 10, this.player.y + 12, 24, -1, 290);
      if (isPerfect) {
        this.hitStop = 0.055;
        this.shake = 12;
        this.particles.spawnRing(this.player.x, this.player.y, 14, 130, '#fef08a', 0.5, 6);
        this.particles.spawnCallout(this.player.x + 25, this.player.y - 54, pick(['PERFEKTE ZÜNDUNG! +25%', 'VOLLGAS, BABY! +25%', 'TURBO-SCHUBS! +25%']), '#fef08a', 1.2, 1.5);
        this._awardSpice(4);
        this._awardSolari(6);
      } else {
        this.shake = 6;
        this.particles.spawnCallout(this.player.x + 20, this.player.y - 46, pick(['UND LOS!', 'HUIIIII!', 'FESTHALTEN!']), '#ffd37a', 1.0, 1.0);
      }
      this.onUIUpdate('state');
    }

    _bumpCombo(extraSpice = 0) {
      this.combo = this.comboTimer > 0 ? Math.min(12, this.combo + 1) : 1;
      this.comboTimer = CONFIG.COMBO_WINDOW;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.interactionsHit += 1;
      this._recordRunStat('bestCombo', this.bestCombo, true);
      if (extraSpice > 0 && !this.inBonusStage) {
        this._awardSpice(extraSpice * (1 + Math.min(4, this.combo - 1) * 0.12));
      }
    }

    _triggerCrash(reason, text, color = '#fca5a5') {
      if (this.state === 'crashed' || this.state === 'engulfed' || this.state === 'summary') return;
      this.isDiving = false;
      this.state = 'crashed';
      this.endReason = reason;
      this.crashTimer = 0.85;
      this.combo = 1;
      this.comboTimer = 0;
      this.shake = reason === 'quicksand' || reason === 'ocean' ? 9 : 18;
      this.hitStop = reason === 'quicksand' || reason === 'ocean' ? 0 : 0.06;
      this._vibrate([25, 20, 40]);
      if (reason === 'quicksand' || reason === 'ocean') {
        Audio.playBounce(0.7);
        this.particles.burstSand(this.player.x, this.player.y + 10, 22, 0, 140);
      } else {
        Audio.playExplosion();
        this.particles.burstExplosion(this.player.x, this.player.y, 28);
      }
      this.particles.spawnCallout(this.player.x, this.player.y - 54, text, color, 1.2, 1.35);
      this.onUIUpdate('hud');
    }

    _awardSpice(amount) {
      if (this.inBonusStage) return;
      const gained = Math.max(1, Math.round(amount));
      this.spiceThisRun += gained;
      this.save.spice += gained;
      this._recordRunStat('spiceRun', this.spiceThisRun, true);
    }

    update(rawDt) {
      if (this.paused) {
        Audio.updateContinuous(0, false, 99, false);
        return;
      }

      const dt = Math.min(0.033, Math.max(0.001, rawDt));
      this.time += dt;

      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
      if (this.hitStop > 0) {
        this.hitStop -= dt;
        this.particles.update(dt * 0.35);
        return;
      }

      if (this.state === 'warp') {
        this.warpTimer -= dt;
        this.particles.update(dt);
        Audio.updateContinuous(1050, false, 99, false);
        if (this.warpTimer <= 0) {
          this._completePlanetWarp();
        } else {
          this.onUIUpdate('hud');
        }
        return;
      }

      if (this.state === 'ready') {
        this.player.angle = -0.22 + Math.sin(this.time * 1.6) * 0.04;
        this._updateCamera(dt);
        this.particles.update(dt);
        Audio.updateContinuous(0, false, 40, false);
        return;
      }

      if (this.state === 'aim_angle') {
        this.aimPhase += dt * CONFIG.AIM_ANGLE_SPEED;
        const norm = 0.5 + 0.5 * Math.sin(this.aimPhase);
        this.aimAngleDeg = CONFIG.MIN_ANGLE_DEG + norm * (CONFIG.MAX_ANGLE_DEG - CONFIG.MIN_ANGLE_DEG);
        this.player.angle = -(this.aimAngleDeg * Math.PI) / 180 * 0.55;
        this._updateCamera(dt);
        this.particles.update(dt);
        Audio.updateContinuous(0, false, 40, false);
        return;
      }

      if (this.state === 'aim_power') {
        this.aimPower += this.powerDir * CONFIG.AIM_POWER_SPEED * dt;
        if (this.aimPower >= 1) {
          this.aimPower = 1;
          this.powerDir = -1;
          Audio.playAimTick(true);
        } else if (this.aimPower <= 0.18) {
          this.aimPower = 0.18;
          this.powerDir = 1;
          Audio.playAimTick(false);
        }
        this._updateCamera(dt);
        this.particles.update(dt);
        Audio.updateContinuous(0, false, 40, false);
        return;
      }

      if (this.state === 'summary') {
        this.particles.update(dt);
        Audio.updateContinuous(0, false, 0, false);
        return;
      }

      if (this.state === 'crashed') {
        this.crashTimer -= dt;
        if (this.endReason === 'quicksand' || this.endReason === 'ocean') {
          this.player.vx *= 0.82;
          this.player.vy = 28;
          this.player.y += this.player.vy * dt;
          this.particles.spawnDustTrail(
            this.player.x,
            this.player.y,
            0,
            -25,
            this.endReason === 'ocean' ? '#38bdf8' : '#b45309'
          );
        } else {
          this.player.vx *= 0.88;
          this.player.vy += 320 * dt;
          this.player.x += this.player.vx * dt;
          const gy = this.terrain.getY(this.player.x) - 10;
          if (this.player.y < gy) {
            this.player.y += this.player.vy * dt;
            this.player.angle += dt * 5.2;
          } else {
            this.player.y = gy;
            this.player.vy = 0;
          }
          if (Math.random() < 0.65) {
            this.particles.spawnDustTrail(this.player.x, this.player.y - 4, -20, -45, 'rgba(60,40,30,0.65)');
          }
        }
        this.particles.update(dt);
        this._updateCamera(dt);
        if (this.crashTimer <= 0) {
          this._finishRun();
        }
        return;
      }

      if (this.state === 'engulfed') {
        this.engulfTimer -= dt;
        this.stormX += 420 * dt;
        this.player.vx *= 0.92;
        this.player.vy *= 0.92;
        this.player.angle += dt * 4;
        this.particles.spawnDustTrail(this.player.x, this.player.y, -240, -60, '#d97706');
        this.particles.update(dt);
        this._updateCamera(dt);
        if (this.engulfTimer <= 0) {
          this._finishRun();
        }
        return;
      }

      // Active run timers
      this.elapsed += dt;
      if (this.launchFlameTimer > 0) this.launchFlameTimer = Math.max(0, this.launchFlameTimer - dt);
      if (this.spiceTranceTimer > 0) this.spiceTranceTimer = Math.max(0, this.spiceTranceTimer - dt);
      if (this.spiceFieldTickTimer > 0) this.spiceFieldTickTimer = Math.max(0, this.spiceFieldTickTimer - dt);
      if (this.player.flapAnim > 0) this.player.flapAnim = Math.max(0, this.player.flapAnim - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }
      const curChunk = Math.max(0, Math.floor(this.player.x / CONFIG.CHUNK_SIZE));
      this.inSpecialZone = this.terrain.isSpecialChunk(curChunk);

      // Ensure procedural world extends ahead
      this.terrain.ensureGenerated(this.player.x + 2800);
      this.entities.ensureGenerated(this.player.x + 2800);
      this.entities.update(dt, this.player.x);

      // Update active flight/ride state
      if (this.state === 'worm_ride') {
        this._updateWormRide(dt);
      } else if (this.state === 'carryall_swing') {
        this._updateCarryallSwing(dt);
      } else {
        this._updateFlightPhysics(dt);
        this._checkEntityCollisions();
      }

      // Track distance (Arrakis vs finite Bonus Stage), altitude, atmosphere layers, record & Solari milestones
      this.altitudePx = Math.max(0, this.terrain.getY(this.player.x) - this.player.y);
      this.altitudeMeters = Math.round(this.altitudePx / CONFIG.PIXELS_PER_METER);
      if (this.altitudeMeters > this.maxAltitudeMeters) {
        this.maxAltitudeMeters = this.altitudeMeters;
      }
      this._recordRunStat('maxAltitude', this.altitudeMeters, true);

      if (this.inBonusStage) {
        this.bonusStageDistMeters = clamp(
          Math.round(this.player.x / CONFIG.PIXELS_PER_METER),
          0,
          this.bonusStageLength
        );
      } else {
        const curDist = Math.max(0, this.player.x / CONFIG.PIXELS_PER_METER);
        if (curDist > this.distance) this.distance = curDist;
        this._recordRunStat('distance', Math.floor(this.distance), true);
        while (this.distance >= this.nextSolariMilestone) {
          this._awardSolari(10, `◉ +10 SOLARI (${this.nextSolariMilestone} m)`);
          Audio.playSolariCollect();
          this.nextSolariMilestone += 250;
        }
        if (this.save.bestDistance > 20 && this.distance > this.save.bestDistance && !this.announcedRecord) {
          this.announcedRecord = true;
          this.isNewRecord = true;
          Audio.playNewRecord();
          this.particles.spawnCallout(this.player.x, this.player.y - 62, '★ NEUE BESTMARKE! ★', '#fef08a', 1.25, 1.8);
        }
      }

      const nextLayer =
        this.altitudeMeters >= 480
          ? 'spacefold'
          : this.altitudeMeters >= 380
            ? 'high_orbit'
            : this.altitudeMeters >= 270
              ? 'low_orbit'
              : this.altitudeMeters >= 170
                ? 'mesosphere'
                : this.altitudeMeters >= 80
                  ? 'stratosphere'
                  : 'troposphere';
      if (nextLayer !== this.atmosphereLayer) {
        const layerRank = {
          troposphere: 0,
          stratosphere: 1,
          mesosphere: 2,
          low_orbit: 3,
          high_orbit: 4,
          spacefold: 5
        };
        const prevRank = layerRank[this.atmosphereLayer] ?? 0;
        const nextRank = layerRank[nextLayer] ?? 0;
        this.atmosphereLayer = nextLayer;
        if (!this.inBonusStage && nextRank > prevRank) {
          if (nextLayer === 'spacefold') {
            this.particles.spawnRing(this.player.x, this.player.y, 18, 152, '#22d3ee', 0.6, 5);
            this.particles.spawnCallout(this.player.x, this.player.y - 54, '✦ RAUMFALTUNGS-GÜRTEL! SELTENE HIGHLINER!', '#67e8f9', 1.24, 1.9);
            Audio.playNewRecord();
          } else if (nextLayer === 'high_orbit') {
            this.particles.spawnRing(this.player.x, this.player.y, 16, 134, '#c084fc', 0.5, 4);
            this.particles.spawnCallout(this.player.x, this.player.y - 52, '🌙 HOHER ORBIT! RAUMFALTUNGS-RISSE VORAUS!', '#c084fc', 1.15, 1.7);
            Audio.playSolariCollect();
          } else if (nextLayer === 'low_orbit') {
            this.particles.spawnCallout(this.player.x, this.player.y - 52, '🛰 NIEDERER ORBIT! CHOAM-FRACHTER & TRÜMMER', '#67e8f9', 1.12, 1.7);
            Audio.playSolariCollect();
          } else if (nextLayer === 'mesosphere') {
            this.particles.spawnCallout(this.player.x, this.player.y - 50, '⚔ MESOSPHÄRE! FREGATTEN, SARDAUKAR & BG-SCHIFFE', '#f0abfc', 1.08, 1.6);
            Audio.playSolariCollect();
          } else if (nextLayer === 'stratosphere') {
            this.particles.spawnCallout(this.player.x, this.player.y - 48, '🌌 STRATOSPHÄRE ERREICHT!', '#a5b4fc', 1.08, 1.5);
            Audio.playSolariCollect();
          }
        }
      }

      const spdKmh = Math.hypot(this.player.vx, this.player.vy) * CONFIG.SPEED_TO_KMH;
      if (spdKmh > this.maxSpeedKmh) this.maxSpeedKmh = spdKmh;

      // Advance the Coriolis sandstorm (Arrakis only — Bonus Worlds have no pursuing storm!)
      if (!this.inBonusStage) {
        this._updateStorm(dt);
      }

      // Prune old entities far behind player/storm
      const pruneX = this.inBonusStage ? this.player.x - 1600 : this.stormX - 900;
      this.terrain.pruneBehind(pruneX);
      this.entities.pruneBehind(pruneX);

      // Trail particles (surface dust + equipped skin & Foil flair)
      const skin = this.getEquippedSkin();
      const isFoil = this.isSkinFoil(skin.id);
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        if (this.spiceTranceTimer > 0) {
          this.particles.spawnDustTrail(this.player.x - 18, this.player.y, -this.player.vx, -this.player.vy, '#c084fc');
          this.dustTimer = 0.03;
        } else if (this.player.onGround && Math.abs(this.player.vx) > 90) {
          const surf = this.terrain.getSurfaceType(this.player.x);
          const col =
            surf === 'drum_sand'
              ? '#fbbf24'
              : surf === 'spice_field'
                ? '#c084fc'
                : surf === 'quicksand'
                  ? '#92400e'
                  : surf === 'water'
                    ? '#7dd3fc'
                    : surf === 'oil_slick'
                      ? '#38bdf8'
                      : surf === 'lava_fissure'
                        ? '#fb923c'
                        : '#f3cb8f';
          this.particles.spawnDustTrail(this.player.x - 10, this.player.y + 10, -this.player.vx, -40, col);
          if (Math.abs(this.player.vx) > 260 && Math.random() < 0.45) {
            this.particles.spawn({
              x: this.player.x - 4,
              y: this.player.y + 11,
              vx: -this.player.vx * 0.35 - Math.random() * 80,
              vy: -55 - Math.random() * 90,
              size: 2.2,
              endSize: 0.4,
              color: surf === 'drum_sand' ? '#fef08a' : '#fde047',
              life: 0.22,
              gravity: 340,
              glow: true
            });
          }
          this.dustTimer = 0.025;
        } else if (skin.trail && skin.trail !== 'none') {
          if (skin.trail === 'smuggler') {
            this.particles.spawnDustTrail(this.player.x - 24, this.player.y, -50, -18, 'rgba(95,75,60,0.52)');
            if (Math.random() < 0.45) {
              this.particles.spawn({
                x: this.player.x - 22,
                y: this.player.y + (Math.random() - 0.5) * 8,
                vx: -this.player.vx * 0.25 - Math.random() * 50,
                vy: -20 + (Math.random() - 0.5) * 70,
                size: 2.3,
                endSize: 0.4,
                color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
                life: 0.26,
                gravity: 200,
                glow: true
              });
            }
            this.dustTimer = 0.05;
          } else {
            const trailColors = {
              ibad: ['#38bdf8', '#93c5fd'],
              atreides: ['#34d399', '#fde047'],
              ocean: ['#22d3ee', '#5eead4', '#bae6fd'],
              harkonnen: ['#ef4444', '#fca5a5'],
              eclipse: ['#f8fafc', '#f87171', '#94a3b8'],
              sardaukar: ['#f8fafc', '#fde047'],
              bene_gesserit: ['#c084fc', '#f0abfc'],
              navigator: ['#22d3ee', '#fbbf24'],
              kwisatz: ['#fef08a', '#f472b6', '#38bdf8'],
              worm_avatar: ['#fb923c', '#c084fc', '#fde047']
            }[skin.trail] || ['#fde047'];
            const col = pick(trailColors);
            const isMythic = skin.rarity === 'mythic';
            const isLeg = skin.rarity === 'legendary';
            this.particles.spawn({
              x: this.player.x - 24,
              y: this.player.y + (Math.random() - 0.5) * (isMythic ? 14 : 10),
              vx: -this.player.vx * 0.16 - Math.random() * 40,
              vy: (Math.random() - 0.5) * (isMythic ? 42 : 32),
              size: isMythic ? 3.8 : isLeg ? 3.2 : 2.4,
              endSize: 0.3,
              color: col,
              life: isMythic ? 0.44 : isLeg ? 0.38 : 0.26,
              gravity: -15,
              glow: true
            });
            this.dustTimer = isMythic ? 0.028 : isLeg ? 0.035 : 0.052;
          }
        } else if (Math.random() < 0.4) {
          // Subtle damaged-engine smoke puff
          this.particles.spawnDustTrail(this.player.x - 24, this.player.y, -40, -15, 'rgba(120,100,85,0.45)');
          this.dustTimer = 0.06;
        }
      }

      if (isFoil && Math.random() < 0.22) {
        this.particles.spawn({
          x: this.player.x + (Math.random() - 0.5) * 36,
          y: this.player.y + (Math.random() - 0.5) * 18,
          vx: -this.player.vx * 0.1,
          vy: -25 - Math.random() * 35,
          size: 2.6,
          endSize: 0.2,
          color: Math.random() < 0.6 ? '#fef08a' : '#f8fafc',
          life: 0.32,
          gravity: -10,
          glow: true
        });
      }

      this.particles.update(dt);
      this._updateCamera(dt);

      const stormDistMeters = Math.max(0, (this.player.x - this.stormX) / CONFIG.PIXELS_PER_METER);
      Audio.updateContinuous(Math.hypot(this.player.vx, this.player.vy), this.player.onGround, stormDistMeters, true);
      this.onUIUpdate('hud');
    }

    _updateFlightPhysics(dt) {
      const p = this.player;
      const wingsLv = this.getUpgradeLevel('wings');
      const skidsLv = this.getUpgradeLevel('skids');
      const planet = this.getCurrentPlanet();
      const steps = 2;
      const sdt = dt / steps;

      const diving = this.isDiving && this.state === 'flying';
      p.diveLerp += ((diving ? 1 : 0) - p.diveLerp) * Math.min(1, dt * 12);

      for (let s = 0; s < steps; s++) {
        const altPx = Math.max(0, this.terrain.getY(p.x) - p.y);
        const stratT = clamp((altPx - 900) / 1200, 0, 1);
        const mesoT = clamp((altPx - 2100) / 1400, 0, 1);
        const orbitT = clamp((altPx - 3500) / 1600, 0, 1);
        const deepT = clamp((altPx - 5100) / 1200, 0, 1);
        const gravScale =
          (planet.gravityMult || 1) *
          Math.max(0.20, 1 - stratT * 0.22 - mesoT * 0.20 - orbitT * 0.22 - deepT * 0.16) *
          (this.spiceTranceTimer > 0 ? 0.58 : 1.0);
        let ax = 0;
        let ay = CONFIG.GRAVITY * gravScale;

        // Aerodynamic glide lift (suppressed sharply while Nose-Diving!)
        if (!p.onGround && p.vx > 140) {
          const liftBonus = 1 + wingsLv * 0.16;
          const glideFactor = p.vy > 0 ? 0.24 : 0.07;
          const diveSuppress = diving ? 0.15 : 1.0;
          ay -= Math.min(315 * liftBonus, p.vx * glideFactor * liftBonus) * diveSuppress;
          if (p.vy > 40 && !diving) {
            ax += Math.min(135, p.vy * 0.13 * (1 + wingsLv * 0.1));
          }
        }

        // Skill-based Nose-Dive / Sturzflug acceleration in mid-air
        if (diving && !p.onGround) {
          ay += 860;
          ax += 65;
        }

        const dragReduction =
          (planet.dragMult || 1) *
          (1 - wingsLv * 0.065) *
          Math.max(0.18, 1 - stratT * 0.20 - mesoT * 0.20 - orbitT * 0.22 - deepT * 0.16);
        ax -= p.vx * Math.abs(p.vx) * CONFIG.AIR_DRAG_X * Math.max(0.18, dragReduction);
        ay -= p.vy * Math.abs(p.vy) * CONFIG.AIR_DRAG_Y * Math.max(0.18, dragReduction);

        p.vx += ax * sdt;
        p.vy += ay * sdt;
        // Clamp extreme velocities safely (expanded for 540m+ Spacefold Belt climbs!)
        p.vx = clamp(p.vx, -180, 2400);
        p.vy = clamp(p.vy, -1850, 1280);

        p.x += p.vx * sdt;
        p.y += p.vy * sdt;

        const gy = this.terrain.getY(p.x);
        const slope = this.terrain.getSlope(p.x);
        const surf = this.terrain.getSurfaceType(p.x);
        const clearance = 11; // Belly-sliding directly on the armored hull!
        p.wasOnGround = p.onGround;

        // Salusa Secundus: low warm updraft above glowing lava fissures
        if (surf === 'lava_fissure' && gy - p.y > 14 && gy - p.y < 145) {
          p.vy = Math.max(-620, p.vy - 560 * sdt);
          p.vx += 85 * sdt;
        }

        // Authentic surface Spice Field harvesting (Arrakis only!)
        if (!this.inBonusStage && surf === 'spice_field' && gy - p.y <= 54 && this.spiceFieldTickTimer <= 0 && s === 0) {
          this.spiceFieldTickTimer = 0.14;
          this.discover('spice_field');
          const harvestAmt = Math.round(2 * (1 + Math.min(4, this.combo - 1) * 0.1));
          this._awardSpice(harvestAmt);
          this.particles.burstSpice(p.x, gy - 4, 6);
          this.spiceFieldPopupCount = (this.spiceFieldPopupCount + 1) % 3;
          if (this.spiceFieldPopupCount === 1) {
            Audio.playSpiceCollect(this.combo);
            this.particles.spawnCallout(p.x, p.y - 36, `+${harvestAmt} SPICE`, '#e9d5ff', 0.86, 0.85);
          }
        }

        if (p.y >= gy - clearance) {
          p.y = gy - clearance;
          const len = Math.hypot(1, slope);
          const tx = 1 / len;
          const ty = slope / len;
          const upNx = slope / len;
          const upNy = -1 / len;

          const vn = p.vx * upNx + p.vy * upNy;
          const vt = p.vx * tx + p.vy * ty;

          // Angle-sensitive landing physics (forgiving & flow-friendly!)
          if (!p.wasOnGround && vn < -140) {
            const speedIn = Math.hypot(p.vx, p.vy);
            const slammingUphill = slope < -0.10 && vn < -210;
            const steepBellyFlop = slope < 0.02 && Math.abs(vn) > Math.max(270, Math.abs(vt) * 0.85);
            const badLanding = surf !== 'drum_sand' && surf !== 'water' && surf !== 'oil_slick' && surf !== 'lava_fissure' && (slammingUphill || steepBellyFlop);

            if (surf === 'lava_fissure') {
              if (this.shieldCharges > 0) {
                this.shieldCharges -= 1;
                p.vx = Math.max(p.vx + 160, 620);
                p.vy = -520;
                p.onGround = false;
                this.shake = 10;
                Audio.playShieldRicochet();
                this.particles.burstSparks(p.x, gy - 4, '#38bdf8', 20);
                this.particles.spawnCallout(p.x, p.y - 40, '🛡 SCHILD ÜBER DER LAVA!', '#67e8f9', 1.05);
              } else if (speedIn > 520 && slope >= -0.05) {
                p.vx = Math.max(p.vx, 580);
                p.vy = -420;
                p.onGround = false;
                this.shake = 9;
                Audio.playBounce(0.9);
                this.particles.burstSparks(p.x, gy - 4, '#fb923c', 18);
                this.particles.spawnCallout(p.x, p.y - 42, '🔥 HEISS! ÜBER LAVA GESPRUNGEN!', '#fdba74', 1.0);
              } else {
                this._triggerCrash('lava', '🔥 IN DIE LAVA GESTÜRZT!', '#fb923c');
                return;
              }
            } else if (surf === 'water' && speedIn > 240) {
              // Caladan Water-Skimming! Bounce gracefully off ocean waves!
              const skipBoost = Math.max(vt * 0.96, speedIn * 0.86);
              p.vx = Math.max(280, tx * skipBoost + 55);
              p.vy = Math.min(-210, -Math.max(180, Math.abs(vn) * 0.56));
              p.onGround = false;
              this._bumpCombo(0);
              Audio.playBounce(Math.min(0.95, Math.abs(vn) / 480));
              this.particles.spawnRing(p.x, gy, 10, 74, '#7dd3fc', 0.34, 3);
              this.particles.burstSparks(p.x, gy - 2, '#bae6fd', 12);
              if (this.lastZoneType !== 'water') {
                this.particles.spawnCallout(p.x, p.y - 36, pick(['🌊 WATER-SKIMMING!', '💧 WELLEN-HÜPFER!']), '#7dd3fc', 0.98);
              }
              this._addDynamoCharge(0.24, p.x, p.y);
            } else if (badLanding) {
              // Sand plow! Gentler penalty so runs keep momentum
              const plowKeep = surf === 'quicksand' ? 0.28 : slammingUphill ? 0.62 : 0.74;
              const newVt = Math.max(0, vt * plowKeep);
              p.vx = tx * newVt;
              p.vy = ty * newVt;
              p.onGround = true;
              this.combo = 1;
              this.comboTimer = 0;
              this.shake = 7;
              Audio.playRockHit();
              this.particles.burstSand(p.x + 8, gy, 16, -1, 185);
              this.particles.spawnCallout(
                p.x,
                p.y - 38,
                pick(['BAUCHKLATSCHER!', 'AUTSCH! FLACHER ANFLIEGEN!', 'KURZ GEBREMST!']),
                '#fca5a5',
                0.96
              );
              if (surf === 'quicksand') {
                this.discover('quicksand');
              }
            } else if (surf === 'drum_sand') {
              this.discover('drum_sand');
              this._recordRunStat('drumSand', 1);
              this._bumpCombo(2);
              const launchVt = Math.max(vt * 1.15, speedIn * 0.88);
              p.vx = Math.max(220, tx * launchVt + 115);
              p.vy = Math.min(-140, ty * launchVt - Math.abs(vn) * 0.24);
              p.onGround = false;
              Audio.playThumper();
              this._vibrate(14);
              this.particles.burstSand(p.x, gy, 14, -1, 210);
              this.particles.spawnRing(p.x, gy, 10, 95, '#fbbf24', 0.36, 4);
              this.particles.spawnCallout(p.x, p.y - 36, pick(['🥁 TROMMELSAND-TURBO!', 'BUMM-BUMM! SCHUB!']), '#fde047', 1.04);
              this._addDynamoCharge(0.28, p.x, p.y);
              if (!this.inBonusStage && Math.random() < 0.65 && p.x - this.entities.lastWormX >= 1500) {
                const wormX = p.x + clamp(p.vx * 1.45, 820, 1420);
                this.entities.spawnSandworm(wormX);
              }
            } else if (surf === 'oil_slick') {
              const newVt = Math.max(vt * 1.12, speedIn * 0.96) + 95;
              p.vx = tx * newVt;
              p.vy = ty * newVt;
              p.onGround = true;
              this._bumpCombo(0);
              Audio.playRampLaunch();
              this.particles.burstSparks(p.x, gy - 2, '#38bdf8', 12);
              this.particles.spawnCallout(p.x, p.y - 36, '🛢 ÖL-TURBO! RUTSCHBAHN!', '#7dd3fc', 1.0);
              this._addDynamoCharge(0.25, p.x, p.y);
            } else if (diving && slope >= 0.06 && surf !== 'quicksand') {
              // Skillful Dive-Landing onto a downhill slope! Massive momentum conversion + Dynamo boost!
              const newVt = vt * 0.98 + Math.abs(vn) * 0.52;
              p.vx = tx * newVt;
              p.vy = ty * newVt;
              p.onGround = true;
              this._bumpCombo(1);
              this._awardSolari(5);
              this._recordRunStat('perfectDives', 1);
              this.shake = 6;
              Audio.playRampLaunch();
              this.particles.burstSparks(p.x, gy - 2, '#fde047', 12);
              this.particles.spawnCallout(p.x, p.y - 38, pick(['⚡ PERFEKTER STURZFLUG! +5 ◉', '⚡ DÜNEN-TURBO! +5 ◉', '⚡ SAUBERE LANDUNG! +5 ◉']), '#fef08a', 1.02);
              this._addDynamoCharge(0.45, p.x, p.y);
            } else {
              // Good smooth downhill / grazing belly-slide!
              const retain = surf === 'quicksand' ? 0.5 : surf === 'water' ? 0.72 : 0.96;
              const newVt = vt * retain + (slope > 0.05 ? Math.abs(vn) * 0.28 : 0);
              p.vx = tx * newVt;
              p.vy = ty * newVt;
              p.onGround = true;
              Audio.playBounce(Math.min(1.0, Math.abs(vn) / 520));
              this.particles.burstSand(p.x, gy, 9, -1, 140);
              if (surf === 'quicksand') {
                this.discover('quicksand');
                this.particles.spawnCallout(p.x, p.y - 34, pick(['IGITT, TREIBSAND!', 'BLUBBER-SAND!']), '#d97706', 0.92);
              }
            }
          } else {
            // Belly-surfing!
            p.onGround = true;
            let slideVt = vt;

            // Stronger downhill acceleration boost (plus extra Tiny-Wings press boost when holding dive!)
            const downhillBonus = 1 + skidsLv * 0.14;
            slideVt += slope * 640 * downhillBonus * sdt;
            if (diving && slope > 0.04) {
              slideVt += slope * 360 * sdt;
            }

            // Surface friction (planet-specific!)
            if (surf === 'drum_sand') {
              this.discover('drum_sand');
              slideVt += 210 * sdt;
              this._addDynamoCharge(0.35 * sdt, p.x, p.y);
              if (this.lastZoneType !== 'drum_sand') {
                this._recordRunStat('drumSand', 1);
                this._bumpCombo(2);
                this._addDynamoCharge(0.28, p.x, p.y);
                Audio.playThumper();
                this._vibrate(14);
                this.particles.spawnRing(p.x, gy, 10, 96, '#fbbf24', 0.36, 4);
                this.particles.spawnCallout(p.x, p.y - 38, pick(['🥁 TROMMELSAND-TURBO!', 'WUMMS! DÜNE BEBT!']), '#fde047', 1.0);
                if (!this.inBonusStage && Math.random() < 0.65 && p.x - this.entities.lastWormX >= 1500) {
                  const wormX = p.x + clamp(p.vx * 1.45, 820, 1420);
                  this.entities.spawnSandworm(wormX);
                }
              }
            } else if (surf === 'spice_field') {
              slideVt += 110 * sdt; // Smooth cinnamon-spice cushion glide!
              if (this.lastZoneType !== 'spice_field') {
                this._bumpCombo(2);
                this.particles.spawnCallout(p.x, p.y - 38, pick(['SPICE-ERNTE!', 'OHH, ZIMT-DUFT!']), '#e9d5ff', 0.95);
              }
            } else if (surf === 'oil_slick') {
              slideVt += 290 * sdt;
              this._addDynamoCharge(0.30 * sdt, p.x, p.y);
              if (this.lastZoneType !== 'oil_slick') {
                this._bumpCombo(0);
                this.particles.spawnCallout(p.x, p.y - 38, '🛢 ÖL-RAMPE! VOLLGAS!', '#7dd3fc', 0.98);
              }
            } else if (surf === 'lava_fissure') {
              if (this.shieldCharges > 0) {
                this.shieldCharges -= 1;
                p.vy = -520;
                p.vx = Math.max(p.vx + 150, 560);
                p.onGround = false;
                Audio.playShieldRicochet();
                this.particles.spawnCallout(p.x, p.y - 40, '🛡 SCHILD ÜBER DER LAVA!', '#67e8f9', 1.05);
              } else {
                this._triggerCrash('lava', '🔥 IN DIE LAVA GESTÜRZT!', '#fb923c');
                return;
              }
            } else if (surf === 'water') {
              slideVt *= Math.pow(0.45, sdt * (1 - skidsLv * 0.08));
              if (slideVt > 260) {
                this._addDynamoCharge(0.18 * sdt, p.x, p.y);
              }
            } else if (surf === 'quicksand') {
              this.discover('quicksand');
              const resistance = 1 - skidsLv * 0.08;
              slideVt *= Math.pow(0.08, sdt * resistance);
              if (this.lastZoneType !== 'quicksand') {
                this.particles.spawnCallout(p.x, p.y - 38, pick(['IGITT, TREIBSAND!', 'STECKT FEST?!']), '#f59e0b', 0.9);
              }
            } else {
              slideVt *= Math.pow(0.84, sdt * (1 - skidsLv * 0.08));
            }

            // Kinetic Dune-Dynamo charges steadily while belly-sliding fast on solid ground!
            if (slideVt > 260 && surf !== 'quicksand' && surf !== 'water' && surf !== 'lava_fissure') {
              this._addDynamoCharge((diving && slope > 0.04 ? 0.30 : 0.16) * sdt, p.x, p.y);
            }

            p.vx = tx * slideVt;
            p.vy = ty * slideVt;

            // Ramp launch off dune/wave crest
            const curv = this.terrain.getCurvature(p.x);
            const crestLaunch =
              (p.lastSlope < -0.10 && slope > p.lastSlope + 0.07 && slideVt > 330) ||
              (curv > 0.0020 && slope < -0.11 && slideVt > 380);

            if (crestLaunch) {
              const rampMult = (surf === 'drum_sand' || surf === 'oil_slick' ? 1.28 : 1.08) + skidsLv * 0.05;
              p.vy = Math.min(p.vy - 180 * rampMult, -270 * rampMult);
              p.vx = p.vx * (surf === 'drum_sand' || surf === 'oil_slick' ? 1.12 : 1.03);
              p.onGround = false;
              p.y = gy - clearance - 4;
              Audio.playRampLaunch();
              this._bumpCombo(surf === 'oil_slick' ? 0 : 2);
              this.particles.burstSand(p.x, gy, 16, -1, 240);
              this.particles.spawnCallout(
                p.x,
                p.y - 44,
                surf === 'drum_sand'
                  ? pick(['🥁 TROMMELSAND-RAMPE!!', 'ABHEBEN!'])
                  : surf === 'oil_slick'
                    ? '🛢 ÖL-KATAPULT!!'
                    : pick(['DÜNEN-RAMPE!', 'SCHWUNG-SPRUNG!']),
                surf === 'drum_sand' ? '#fde047' : surf === 'oil_slick' ? '#7dd3fc' : '#ffd37a',
                surf === 'drum_sand' || surf === 'oil_slick' ? 1.12 : 0.98
              );
            }
          }
          this.lastZoneType = surf;
        } else {
          p.onGround = false;
          this.lastZoneType = 'air';
        }
        p.lastSlope = slope;
      }

      // Smooth nose angle following velocity vector (steeper while Nose-Diving!)
      const diveBias = diving && !p.onGround ? 0.24 : 0;
      const targetAngle = Math.atan2(p.vy, Math.max(80, p.vx)) + diveBias;
      const clampedTarget = clamp(targetAngle, -0.78, diving ? 0.85 : 0.72);
      p.angle += (clampedTarget - p.angle) * Math.min(1, dt * (diving ? 13 : 9));

      // Sleek wind-streak sparks while diving fast in air
      if (diving && !p.onGround && Math.hypot(p.vx, p.vy) > 360 && Math.random() < 0.55) {
        this.particles.spawn({
          x: p.x - 8,
          y: p.y - 4 + (Math.random() - 0.5) * 14,
          vx: -p.vx * 0.28,
          vy: -p.vy * 0.15,
          size: 2.2,
          endSize: 0.4,
          color: '#fef08a',
          life: 0.18,
          gravity: 0,
          glow: true
        });
      }

      // Check quicksand sink, ocean sink, or stalling out!
      const totalSpd = Math.hypot(p.vx, p.vy);
      const curSurf = this.terrain.getSurfaceType(p.x);
      if (p.onGround && curSurf === 'quicksand' && totalSpd < 48) {
        this.quicksandTimer += dt;
        if (this.quicksandTimer > 0.90) {
          this._triggerCrash('quicksand', '🌀 IM TREIBSAND VERSUNKEN!', '#f59e0b');
          return;
        }
      } else {
        this.quicksandTimer = Math.max(0, this.quicksandTimer - dt * 2);
      }

      if (p.onGround && curSurf === 'water' && totalSpd < 165) {
        this.waterSinkTimer += dt;
        if (this.waterSinkTimer > 0.95) {
          this._triggerCrash('ocean', '🌊 IM OZEAN VERSUNKEN!', '#38bdf8');
          return;
        }
      } else {
        this.waterSinkTimer = Math.max(0, this.waterSinkTimer - dt * 2);
      }

      if (p.onGround && totalSpd < 36) {
        p.stallTimer += dt;
        if (p.stallTimer > 1.55) {
          if (this.inBonusStage) {
            this._triggerCrash(curSurf === 'water' ? 'ocean' : 'stalled', pick(['LIEGEN GEBLIEBEN!', 'SPRIT ALLE!']), '#fca5a5');
            return;
          }
          this.state = 'engulfed';
          this.endReason = 'stalled';
          this.engulfTimer = 0.85;
          this.shake = 12;
          Audio.playEngulfed();
          this.particles.spawnCallout(p.x, p.y - 54, pick(['LIEGEN GEBLIEBEN!', 'SPRIT ALLE!']), '#fca5a5', 1.18, 1.3);
        }
      } else {
        p.stallTimer = Math.max(0, p.stallTimer - dt * 2);
      }
    }

    _updateWormRide(dt) {
      const w = this.activeWorm;
      if (!w) {
        this.state = 'flying';
        return;
      }
      this.wormRideTimer -= dt;
      const speed = (w.rideSpeed || 980) + this.getUpgradeLevel('skids') * 30;
      w.x += speed * dt;
      const gy = this.terrain.getY(w.x);
      w.groundY = gy;
      w.y = gy - w.bodyHeight * 0.45 + Math.sin(this.time * (w.sizeTier === 'colossal' ? 5.5 : 9)) * (w.sizeTier === 'colossal' ? 22 : 12);

      // Ride cleanly atop the right-facing worm's upper back!
      this.player.x = w.x + w.length * 0.08;
      this.player.y = w.y - w.bodyHeight * 0.92;
      this.player.vx = speed;
      this.player.vy = -10;
      this.player.angle = -0.1 + Math.sin(this.time * 8) * 0.06;
      this.player.onGround = false;

      if (Math.random() < (w.sizeTier === 'colossal' ? 0.95 : 0.7)) {
        // Sand bow-wave surging ahead of the RIGHT-facing mouth
        this.particles.burstSand(w.x + w.length * 0.44, gy, w.sizeTier === 'colossal' ? 6 : 3, 1, w.sizeTier === 'colossal' ? 290 : 190);
      }

      // Smash rocks, drones, mines & Spice Harvesters in the worm's path!
      const smashRadius = Math.max(95, w.length * 0.52);
      const ents = this.entities.entities;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        if (e.dead) continue;
        if ((e.type === 'rock' || e.type === 'drone' || e.type === 'mine' || e.type === 'harvester') && Math.abs(e.x - w.x) < smashRadius) {
          e.dead = true;
          this.particles.burstExplosion(e.x, e.y - 16, e.type === 'harvester' ? 28 : 16);
          this._bumpCombo(e.type === 'harvester' ? 5 : 2);
          if (e.type === 'harvester') {
            this._awardSpice(12);
            this.particles.spawnCallout(e.x, e.y - 72, '🪱 SHAI-HULUD FRISST HARVESTER!!', '#fde047', 1.24, 1.5);
          }
          this.shake = w.sizeTier === 'colossal' ? 14 : 9;
        }
      }

      if (this.wormRideTimer <= 0) {
        // Breach skyward and catapult the Thopter!
        w.riding = false;
        w.triggered = true;
        this.activeWorm = null;
        this.state = 'flying';
        this.player.vx = speed * 1.1;
        this.player.vy = w.launchVy || -610;
        this.launchFlameTimer = 0.5;
        this.shake = w.sizeTier === 'colossal' ? 20 : 14;
        Audio.playWormRoar();
        this.particles.burstSand(w.x + w.length * 0.2, gy, w.sizeTier === 'colossal' ? 42 : 30, 0.4, 340);
        this.particles.spawnRing(this.player.x, this.player.y, 16, w.sizeTier === 'colossal' ? 190 : 130, '#fbbf24', 0.48, 5);
        this.particles.spawnCallout(
          this.player.x,
          this.player.y - 54,
          w.sizeTier === 'colossal' ? '👑 LEGENDÄRER ABWURF!!' : pick(['WURM-KATAPULT!', 'DANKE, WURM-TAXI!']),
          '#fef08a',
          w.sizeTier === 'colossal' ? 1.32 : 1.2,
          1.5
        );
      }
    }

    _updateCarryallSwing(dt) {
      const c = this.activeCarryall;
      if (!c) {
        this.state = 'flying';
        return;
      }
      this.carryallTimer -= dt;
      // Pull Thopter smoothly beneath carryall while accelerating forward
      const targetX = c.x;
      const targetY = c.y + 68;
      this.player.x += (targetX - this.player.x) * Math.min(1, dt * 16) + 460 * dt;
      c.x = this.player.x;
      this.player.y += (targetY - this.player.y) * Math.min(1, dt * 12);
      this.player.vx = 1040;
      this.player.vy = -45;
      this.player.angle = -0.18;

      if (this.carryallTimer <= 0) {
        c.cooldown = 3.0;
        this.activeCarryall = null;
        this.state = 'flying';
        this.player.vx = 1160;
        this.player.vy = -380;
        this.launchFlameTimer = 0.6;
        this.shake = 10;
        Audio.playCarryall();
        this.particles.burstSparks(this.player.x, this.player.y, '#7dd3fc', 18);
        this.particles.spawnCallout(this.player.x, this.player.y - 46, 'CARRYALL-SCHLEUDER!', '#7dd3fc', 1.18, 1.35);
      }
    }

    _checkEntityCollisions() {
      const p = this.player;
      const ents = this.entities.entities;

      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        if (e.dead || e.cooldown > 0) continue;

        if (e.type === 'special_banner' && !e.triggered && p.x >= e.x) {
          e.triggered = true;
          this.particles.spawnCallout(p.x, p.y - 68, '⚡ SPEZIAL-ZONE: DÜNEN-CHAOS! ⚡', '#fde047', 1.24, 1.8);
          this.shake = 8;
        } else if (e.type === 'wind_cell') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 30) {
            e.dead = true;
            this.discover('wind_cell');
            this._bumpCombo(2);
            if (!this.inBonusStage) this._awardSpice(3);
            p.vx = Math.max(p.vx + 135, 520);
            p.vy = Math.min(p.vy, -160);
            Audio.playSpiceCollect(this.combo);
            this.particles.burstSparks(e.x, e.y, '#34d399', 14);
            this.particles.spawnCallout(
              e.x,
              e.y - 32,
              this.inBonusStage ? '💨 WINDZELLE! +TEMPO' : '💨 WINDZELLE! +TEMPO +3 ✦',
              '#6ee7b7',
              0.96
            );
          }
        } else if (e.type === 'jetstream') {
          if (Math.abs(p.x - e.x) < e.width * 0.52 && Math.abs(p.y - e.y) < e.height * 0.62) {
            e.cooldown = 1.2;
            this.discover('jetstream');
            this._recordRunStat('jetstreams', 1);
            this._bumpCombo(3);
            p.vx = Math.max(p.vx + 260, 840);
            p.vy = Math.min(p.vy, -150);
            p.onGround = false;
            this.launchFlameTimer = 0.55;
            this.shake = 7;
            Audio.playCarryall();
            this._vibrate(18);
            this.particles.burstSparks(p.x, p.y, '#38bdf8', 18);
            this.particles.spawnCallout(p.x, p.y - 42, pick(['💨 JETSTREAM-TURBO!', '💨 CORIOLIS-SCHUB!']), '#7dd3fc', 1.15);
          }
        } else if (e.type === 'harvester') {
          if (Math.abs(p.x - e.x) < e.width * 0.5 + 14 && p.y > e.y - e.height - 16 && p.y < e.y + 12) {
            const topBounce = p.vy >= -50 && p.y <= e.y - e.height * 0.45;
            if (topBounce) {
              e.cooldown = 1.1;
              e.bounceAnim = 0.45;
              this.discover('harvester');
              this._bumpCombo(6);
              this._awardSpice(8);
              this._awardSolari(12);
              this._recordRunStat('harvesters', 1);
              p.vy = Math.min(p.vy - 340, -680);
              p.vx = Math.max(p.vx + 180, 680);
              p.onGround = false;
              this.shake = 13;
              Audio.playRampLaunch();
              Audio.playExplosion();
              this._vibrate([18, 16, 26]);
              this.particles.burstSparks(e.x, e.y - e.height, '#fbbf24', 24);
              this.particles.spawnRing(e.x, e.y - e.height, 14, 130, '#f97316', 0.45, 5);
              this.particles.spawnCallout(e.x, e.y - e.height - 46, '🚜 HARVESTER-BOUNCE! +1 FLÜGEL! +12 ◉', '#fef08a', 1.2, 1.45);
              this._addDynamoCharge(1.0, e.x, e.y - e.height);
            } else if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              e.cooldown = 1.0;
              this.discover('harvester');
              this._bumpCombo(3);
              p.vy = -520;
              p.vx = Math.max(p.vx + 140, 560);
              p.onGround = false;
              this.shake = 10;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y - 36, '#38bdf8', 24);
              this.particles.spawnCallout(e.x, e.y - e.height - 32, '🛡 SCHILD PRALLT AM HARVESTER AB!', '#67e8f9', 1.08);
            } else {
              this.discover('harvester');
              this._triggerCrash('harvester', pick(['💥 AM HARVESTER ZERSCHELLT!', '💥 HARVESTER WAR STÄRKER!']), '#fca5a5');
              return;
            }
          }
        } else if (e.type === 'geyser') {
          if (Math.abs(p.x - e.x) < 44 && p.y > e.y - 125 && p.y < e.y + 30) {
            e.cooldown = 1.4;
            e.eruptTimer = 0.95;
            this.discover('geyser');
            this._bumpCombo(3);
            this.spiceTranceTimer = CONFIG.SPICE_TRANCE_DURATION;
            p.vy = Math.min(p.vy - 240, -560);
            p.vx = Math.max(p.vx + 70, 440);
            p.onGround = false;
            this.shake = 10;
            Audio.playSpiceCollect(this.combo + 2);
            Audio.playRampLaunch();
            this.particles.burstSpice(e.x, e.y - 24, 28);
            this.particles.spawnRing(e.x, e.y - 20, 12, 110, '#c084fc', 0.45, 5);
            this.particles.spawnCallout(e.x, e.y - 68, pick(['SPICE-NIESER! HATSCHI!', 'GEWÜRZ-RAKETE!']), '#e9d5ff', 1.15);
          }
        } else if (e.type === 'thumper') {
          if (Math.abs(p.x - e.x) < 48 && p.y > e.y - 76 && p.y < e.y + 24) {
            e.cooldown = 2.0;
            this.discover('thumper');
            this._bumpCombo(3);
            p.vy = -560;
            p.vx = Math.max(p.vx + 95, 500);
            p.onGround = false;
            this.shake = 11;
            Audio.playThumper();
            this.particles.spawnRing(e.x, e.y - 10, 14, 140, '#fbbf24', 0.48, 6);
            // Fix: place summoned Sandworm dynamically inside the calculated landing zone!
            if (Math.random() < 0.80 && e.x - this.entities.lastWormX >= 1400) {
              const flightTime = (2 * Math.abs(p.vy)) / CONFIG.GRAVITY;
              const landingX = p.x + clamp(p.vx * flightTime * 0.88, 920, 1520);
              this.particles.spawnCallout(e.x, e.y - 62, pick(['KLOPFER-BOING! WURM VORAUS!', 'BUMM-BUMM! TAXI BESTELLT!']), '#fde68a', 1.1);
              this.entities.spawnSandworm(landingX);
            } else {
              this.particles.spawnCallout(e.x, e.y - 62, 'KLOPFER-BOING!', '#fde68a', 1.06);
            }
          }
        } else if (e.type === 'thermal') {
          if (Math.abs(p.x - e.x) < e.width * 0.56 && p.y > e.y - e.height && p.y < e.y + 10) {
            if (!e.discoveredOnce) {
              e.discoveredOnce = true;
              this.discover('thermal');
              this._bumpCombo(2);
              this.particles.spawnCallout(p.x, p.y - 34, pick(['OHH, WARME LUFT!', 'THERMIK-FAHRSTUHL!']), '#fef3c7', 0.96);
            }
            p.vy = Math.max(-580, p.vy - 1080 * 0.016);
            p.vx += 240 * 0.016;
          }
        } else if (e.type === 'mine') {
          const d = Math.hypot(p.x - e.x, p.y - (e.y - 8));
          if (d < e.radius + 26) {
            e.dead = true;
            this.discover('mine');
            this._bumpCombo(3);
            p.vy = -560;
            p.vx = Math.max(p.vx + 210, 620);
            p.onGround = false;
            this.hitStop = 0.04;
            this.shake = 15;
            Audio.playExplosion();
            this.particles.burstExplosion(e.x, e.y - 10, 32);
            this.particles.spawnCallout(e.x, e.y - 58, pick(['RUMMS! DANKE, HARKONNEN!', 'GRATIS-KATAPULT!']), '#fca5a5', 1.16);
          }
        } else if (e.type === 'shield_pickup') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 26) {
            e.dead = true;
            this.discover('shield_pickup');
            this._bumpCombo(2);
            this.shieldCharges = Math.min(3, this.shieldCharges + 1);
            Audio.playShieldRicochet();
            this.particles.burstSparks(e.x, e.y, '#22d3ee', 20);
            this.particles.spawnCallout(e.x, e.y - 40, 'HOLTZMAN-SCHILD! BRRR!', '#67e8f9', 1.05);
            // Shields attract Shai-Hulud ahead in the landing zone
            if (Math.random() < 0.40 && e.x - this.entities.lastWormX >= 1800) {
              this.entities.spawnSandworm(e.x + 920);
            }
          }
        } else if (e.type === 'carryall') {
          if (Math.abs(p.x - e.x) < 62 && p.y > e.y - 20 && p.y < e.y + 138) {
            this.discover('carryall');
            this._bumpCombo(4);
            this.activeCarryall = e;
            this.carryallTimer = CONFIG.CARRYALL_HOOK_DURATION;
            this.state = 'carryall_swing';
            Audio.playCarryall();
            this.particles.spawnRing(e.x, e.y + 42, 12, 84, '#38bdf8', 0.35, 4);
            this.particles.spawnCallout(e.x, e.y - 36, pick(['MITFAHRGELEGENHEIT!', 'EINGEHAKT!']), '#7dd3fc', 1.08);
            return;
          }
        } else if (e.type === 'sandworm' && !e.triggered) {
          // Right-facing worm: open mouth is on the RIGHT side!
          const mouthX = e.x + e.length * 0.44;
          const mouthY = e.y;
          const mouthRadius = e.bodyHeight * 0.78;
          if (Math.hypot(p.x - mouthX, p.y - mouthY) < mouthRadius) {
            e.triggered = true;
            e.cooldown = 2.0;
            this.discover('sandworm');
            if (e.sizeTier === 'colossal') this.discover('colossal_worm');
            const wormSolari = e.sizeTier === 'colossal' ? 40 : 15;
            this._awardSolari(wormSolari);
            this._recordRunStat('worms', 1);
            this._bumpCombo(e.sizeTier === 'colossal' ? 12 : 4);
            p.vx = Math.max(p.vx + (e.sizeTier === 'colossal' ? 420 : 290), e.sizeTier === 'colossal' ? 1120 : 860);
            p.vy = e.sizeTier === 'colossal' ? -720 : -610;
            p.onGround = false;
            this.hitStop = 0.05;
            this.shake = 16;
            Audio.playWormRoar();
            this._addDynamoCharge(1.0, mouthX, mouthY);
            this.particles.burstSand(mouthX, mouthY, 28, 1, 360);
            this.particles.spawnCallout(
              mouthX,
              mouthY - e.bodyHeight - 24,
              `${pick(['WURM-RÜLPSER!! +BOOST', 'IGITT, BLECH! AUSGESPUCKT!'])} +${wormSolari} ◉`,
              '#fef08a',
              1.24
            );
          } else if (
            p.x > e.x - e.length * 0.50 &&
            p.x < e.x + e.length * 0.42 &&
            p.y > e.y - e.bodyHeight * 1.65 &&
            p.y < e.y + e.bodyHeight * 0.55
          ) {
            // Worm ride! (plus instant +1 Flap Dynamo refill & Solari reward!)
            e.riding = true;
            this.activeWorm = e;
            this.wormRideTimer = e.rideDuration || CONFIG.WORM_RIDE_DURATION;
            this.state = 'worm_ride';
            this.discover('sandworm');
            const wormSolari = e.sizeTier === 'colossal' ? 40 : 15;
            this._awardSolari(wormSolari);
            this._recordRunStat('worms', 1);
            this._addDynamoCharge(1.0, p.x, p.y);
            if (e.sizeTier === 'colossal') {
              this.discover('colossal_worm');
              this._bumpCombo(15);
              this.shake = 18;
              this.particles.spawnCallout(p.x, p.y - 64, `👑 DER ALTE MANN DER WÜSTE!! +${wormSolari} ◉`, '#fde047', 1.38, 2.1);
            } else {
              this._bumpCombo(e.sizeTier === 'tiny' ? 3 : 5);
              this.shake = 11;
              const txt = e.sizeTier === 'tiny' ? pick(['MINI-WURM-SURFEN!', 'NIEDLICHER BRUDI!']) : pick(['YEEHAW! WURM-TAXI!', 'SHAI-HULUD EXPRESS!']);
              this.particles.spawnCallout(p.x, p.y - 54, `${txt} +${wormSolari} ◉`, '#fef08a', 1.2, 1.4);
            }
            Audio.playWormRoar();
            this._vibrate(30);
            this.particles.burstSand(e.x + e.length * 0.35, e.groundY, 24, 1, 260);
            return;
          }
        } else if (e.type === 'rock') {
          if (Math.abs(p.x - e.x) < e.width * 0.5 + 12 && p.y > e.y - e.height - 6 && p.y < e.y + 10) {
            e.dead = true;
            this.discover('rock');
            if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              this._bumpCombo(3);
              p.vx = Math.max(p.vx + 120, 520);
              p.vy = -400;
              this.shake = 9;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y - 24, '#38bdf8', 24);
              this.particles.spawnCallout(e.x, e.y - 54, '🛡 SCHILD RETTET DICH!', '#67e8f9', 1.1);
            } else {
              this._triggerCrash('rock', pick(['💥 AM FELS ZERSCHELLT!', '💥 TOTALSCHADEN AM BASALT!']), '#fca5a5');
              return;
            }
          }
        } else if (e.type === 'drone') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 20) {
            e.dead = true;
            this.discover('drone');
            const stompedFromAbove = p.vy > 10 && p.y < e.y - 4;
            if (stompedFromAbove || this.shieldCharges > 0) {
              if (!stompedFromAbove && this.shieldCharges > 0) {
                this.shieldCharges -= 1;
                Audio.playShieldRicochet();
              } else {
                Audio.playExplosion();
              }
              this._bumpCombo(4);
              p.vy = -490;
              p.vx = Math.max(p.vx + 120, 480);
              this.shake = 10;
              this.particles.burstExplosion(e.x, e.y, 22);
              this.particles.spawnCallout(
                e.x,
                e.y - 44,
                stompedFromAbove ? pick(['BLECHBÜCHSE PLATT!', 'BONK! DROHNE WEG!']) : '🛡 SCHILD-KONTER!',
                stompedFromAbove ? '#fde68a' : '#67e8f9',
                1.1
              );
            } else {
              // Heavy EMP shock brake instead of instant death!
              p.vx *= 0.36;
              p.vy = Math.min(p.vy, -90);
              this.combo = 1;
              this.comboTimer = 0;
              this.shake = 12;
              Audio.playRockHit();
              this.particles.burstSparks(e.x, e.y, '#ef4444', 20);
              this.particles.spawnCallout(e.x, e.y - 44, pick(['⚡ EMP-SCHOCK! GEBREMST!', '⚡ BRZZZT! TEMPO WEG!']), '#fca5a5', 1.05);
            }
          }
        } else if (e.type === 'weather_sat') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 34) {
            e.cooldown = 1.6;
            this.discover('weather_sat');
            this._bumpCombo(4);
            this._awardSpice(6);
            this._awardSolari(12);
            this._recordRunStat('orbitalHits', 1);
            p.vx = Math.max(p.vx + 280, 960);
            p.vy = Math.min(p.vy - 380, -880);
            p.onGround = false;
            this.launchFlameTimer = 0.72;
            this.shake = 10;
            Audio.playSatelliteBoost();
            this._vibrate([16, 14, 22]);
            this.particles.spawnRing(e.x, e.y, 12, 120, '#38bdf8', 0.45, 5);
            this.particles.burstSparks(e.x, e.y, '#7dd3fc', 22);
            this.particles.spawnCallout(e.x, e.y - 46, '🛰 WETTERSATELLIT! +50% DYNAMO!', '#7dd3fc', 1.16, 1.5);
            this._addDynamoCharge(0.5, e.x, e.y);
          }
        } else if (e.type === 'spice_balloon') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 34) {
            e.cooldown = 1.6;
            this.discover('spice_balloon');
            this._bumpCombo(3);
            this._awardSpice(8);
            this._awardSolari(8);
            this._recordRunStat('orbitalHits', 1);
            p.vx = Math.max(p.vx + 220, 840);
            p.vy = Math.min(p.vy - 340, -780);
            p.onGround = false;
            this.launchFlameTimer = 0.65;
            this.shake = 8;
            Audio.playRampLaunch();
            this._vibrate([14, 12, 18]);
            this.particles.spawnRing(e.x, e.y, 14, 118, '#fbbf24', 0.45, 5);
            this.particles.burstSparks(e.x, e.y, '#fde047', 20);
            this.particles.spawnCallout(e.x, e.y - 54, '🎈 CHOAM-BALLON! +8 ✦ +8 ◉', '#fde68a', 1.14, 1.5);
          }
        } else if (e.type === 'storm_cloud') {
          if (Math.abs(p.x - e.x) < e.width * 0.48 && Math.abs(p.y - e.y) < e.height * 0.56) {
            e.cooldown = 1.4;
            this.discover('storm_cloud');
            if (this.inBonusStage) this.bonusStagePerfect = false;
            if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              p.vx = Math.max(p.vx + 120, 720);
              p.vy = Math.min(p.vy - 240, -560);
              this.shake = 9;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y, '#38bdf8', 22);
              this.particles.spawnCallout(e.x, e.y - 48, '🛡 SCHILD FÄNGT BLITZ AB!', '#67e8f9', 1.08);
            } else {
              p.vx *= 0.62;
              p.vy = Math.max(p.vy + 220, 260);
              this.combo = 1;
              this.comboTimer = 0;
              this.shake = 13;
              Audio.playRockHit();
              this.particles.burstSparks(e.x, e.y, '#f59e0b', 22);
              this.particles.spawnCallout(e.x, e.y - 48, '⛈ BLITZSCHOCK! TEMPO WEG!', '#fde047', 1.12);
            }
          }
        } else if (e.type === 'harkonnen_frigate') {
          if (Math.abs(p.x - e.x) < e.width * 0.50 && Math.abs(p.y - e.y) < e.height * 0.58) {
            const topBounce = p.vy >= -60 && p.y <= e.y - e.height * 0.18;
            this.discover('harkonnen_frigate');
            if (topBounce) {
              e.cooldown = 1.3;
              this._bumpCombo(5);
              this._awardSolari(18);
              this._recordRunStat('orbitalHits', 1);
              p.vy = Math.min(p.vy - 380, -820);
              p.vx = Math.max(p.vx + 220, 960);
              p.onGround = false;
              this.launchFlameTimer = 0.75;
              this.shake = 13;
              Audio.playRampLaunch();
              Audio.playExplosion();
              this._vibrate([18, 16, 26]);
              this.particles.spawnRing(e.x, e.y - e.height * 0.4, 14, 136, '#ef4444', 0.45, 5);
              this.particles.burstSparks(e.x, e.y - e.height * 0.4, '#fde047', 24);
              this.particles.spawnCallout(e.x, e.y - e.height * 0.7, '🛸 FREGATTEN-KATAPULT! +18 ◉', '#fef08a', 1.2, 1.5);
            } else if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              e.cooldown = 1.2;
              if (this.inBonusStage) this.bonusStagePerfect = false;
              p.vy = -560;
              p.vx = Math.max(p.vx + 160, 740);
              p.onGround = false;
              this.shake = 11;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y, '#38bdf8', 24);
              this.particles.spawnCallout(e.x, e.y - 52, '🛡 SCHILD PRALLT AN FREGATTE AB!', '#67e8f9', 1.08);
            } else {
              this._triggerCrash('frigate', '💥 VON HARKONNEN-FREGATTE ZERSTÖRT!', '#fca5a5');
              return;
            }
          }
        } else if (e.type === 'sardaukar_drop') {
          if (Math.abs(p.x - e.x) < e.width * 0.50 && Math.abs(p.y - e.y) < e.height * 0.58) {
            const topBounce = p.vy >= -60 && p.y <= e.y - e.height * 0.18;
            this.discover('sardaukar_drop');
            if (topBounce) {
              e.cooldown = 1.3;
              this._bumpCombo(6);
              this._awardSolari(22);
              this._recordRunStat('orbitalHits', 1);
              p.vy = Math.min(p.vy - 420, -1020);
              p.vx = Math.max(p.vx + 260, 1080);
              p.onGround = false;
              this.launchFlameTimer = 0.8;
              this.shake = 14;
              Audio.playRampLaunch();
              Audio.playExplosion();
              this._vibrate([18, 16, 26]);
              this.particles.spawnRing(e.x, e.y - e.height * 0.4, 14, 146, '#f8fafc', 0.46, 5);
              this.particles.burstSparks(e.x, e.y - e.height * 0.4, '#fde047', 26);
              this.particles.spawnCallout(e.x, e.y - e.height * 0.72, '⚔ SARDAUKAR-KATAPULT! +22 ◉', '#fef08a', 1.22, 1.6);
            } else if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              e.cooldown = 1.2;
              if (this.inBonusStage) this.bonusStagePerfect = false;
              p.vy = -660;
              p.vx = Math.max(p.vx + 180, 860);
              p.onGround = false;
              this.shake = 12;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y, '#38bdf8', 24);
              this.particles.spawnCallout(e.x, e.y - 52, '🛡 SCHILD PRALLT AM SARDAUKAR AB!', '#67e8f9', 1.08);
            } else {
              this._triggerCrash('sardaukar', '💥 VOM SARDAUKAR-KREUZER ZERSTÖRT!', '#fca5a5');
              return;
            }
          }
        } else if (e.type === 'choam_freighter') {
          if (Math.abs(p.x - e.x) < e.width * 0.56 && Math.abs(p.y - e.y) < e.height * 0.68) {
            e.cooldown = 1.8;
            this.discover('choam_freighter');
            this._bumpCombo(5);
            this._awardSpice(15);
            this._awardSolari(18);
            this._recordRunStat('orbitalHits', 1);
            p.vx = Math.max(p.vx + 320, 1220);
            p.vy = Math.min(p.vy - 400, -960);
            p.onGround = false;
            this.launchFlameTimer = 0.8;
            this.shake = 12;
            Audio.playSatelliteBoost();
            this._vibrate([18, 16, 26]);
            this.particles.spawnRing(e.x, e.y, 18, 158, '#eab308', 0.55, 6);
            this.particles.burstSparks(e.x, e.y, '#67e8f9', 26);
            this.particles.spawnCallout(e.x, e.y - 62, '🚢 CHOAM-FRACHTER! +15 ✦ +18 ◉ +50% DYNAMO!', '#fde047', 1.2, 1.7);
            this._addDynamoCharge(0.5, e.x, e.y);
          }
        } else if (e.type === 'orbital_debris') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 28) {
            e.cooldown = 1.3;
            this.discover('orbital_debris');
            if (this.inBonusStage) this.bonusStagePerfect = false;
            if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              this._awardSolari(10);
              p.vx = Math.max(p.vx + 160, 960);
              p.vy = Math.min(p.vy - 240, -560);
              this.shake = 10;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y, '#38bdf8', 22);
              this.particles.spawnCallout(e.x, e.y - 46, '🛡 TRÜMMER DURCHBROCHEN! +10 ◉', '#67e8f9', 1.1);
            } else {
              p.vx *= 0.56;
              p.vy = Math.max(p.vy + 260, 320);
              this.combo = 1;
              this.comboTimer = 0;
              this.shake = 13;
              Audio.playRockHit();
              this.particles.burstSparks(e.x, e.y, '#fb923c', 22);
              this.particles.spawnCallout(e.x, e.y - 48, '☄ TRÜMMER-TREFFER! ABGEDRÄNGT!', '#fca5a5', 1.12);
            }
          }
        } else if (e.type === 'defense_sat') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 30) {
            e.cooldown = 1.4;
            this.discover('defense_sat');
            if (this.inBonusStage) this.bonusStagePerfect = false;
            if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              p.vx = Math.max(p.vx + 180, 920);
              p.vy = -660;
              this.shake = 10;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y, '#38bdf8', 22);
              this.particles.spawnCallout(e.x, e.y - 46, '🛡 EMP ABGEWEHRT! KURS ORBIT!', '#67e8f9', 1.12);
            } else {
              p.vx *= 0.52;
              p.vy = Math.max(p.vy + 340, 420);
              this.combo = 1;
              this.comboTimer = 0;
              this.shake = 14;
              Audio.playRockHit();
              this.particles.burstSparks(e.x, e.y, '#f87171', 26);
              this.particles.spawnCallout(e.x, e.y - 48, '🔴 EMP-STOSS! ABGESTÜRZT!', '#fca5a5', 1.18);
            }
          }
        } else if (e.type === 'bg_ship') {
          if (Math.abs(p.x - e.x) < e.width * 0.72 && Math.abs(p.y - e.y) < e.height * 0.72) {
            e.cooldown = 2.0;
            this.discover('bg_ship');
            this._bumpCombo(5);
            this._awardSpice(10);
            this._awardSolari(20);
            this._recordRunStat('orbitalHits', 1);
            this.spiceTranceTimer = Math.max(this.spiceTranceTimer, 3.5);
            p.vx = Math.max(p.vx + 360, 1180);
            p.vy = -1040;
            p.onGround = false;
            this.launchFlameTimer = 0.85;
            this.shake = 12;
            Audio.playBeneGesserit();
            this._vibrate([20, 18, 28]);
            this.particles.spawnRing(e.x, e.y, 18, 160, '#c084fc', 0.55, 6);
            this.particles.burstSparks(e.x, e.y, '#e879f9', 26);
            this.particles.spawnCallout(e.x, e.y - 68, '👁 BENE-GESSERIT-SCHUB! KURS ORBIT!', '#f0abfc', 1.22, 1.7);
          }
        } else if (e.type === 'fold_rift') {
          if (Math.abs(p.x - e.x) < e.width * 0.64 && Math.abs(p.y - e.y) < e.height * 0.64) {
            e.cooldown = 2.0;
            this.discover('fold_rift');
            this._bumpCombo(6);
            this._awardSolari(25);
            this._recordRunStat('orbitalHits', 1);
            this.spiceTranceTimer = Math.max(this.spiceTranceTimer, 3.6);
            p.vx = Math.max(p.vx + 360, 1340);
            p.vy = -980;
            p.onGround = false;
            this.launchFlameTimer = 0.9;
            this.shake = 13;
            Audio.playBeneGesserit();
            this._vibrate([20, 18, 28, 18, 34]);
            this.particles.spawnRing(e.x, e.y, 18, 178, '#22d3ee', 0.58, 6);
            this.particles.burstSparks(e.x, e.y, '#67e8f9', 28);
            this.particles.spawnCallout(e.x, e.y - 70, '🔮 RAUMFALTUNGS-RISS! +25 ◉ KURS HIGHLINER!', '#67e8f9', 1.24, 1.8);
          }
        } else if (e.type === 'planet_resource') {
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < e.radius + 32) {
            e.dead = true;
            const planet = window.TG.getPlanetById(e.planetId || this.currentPlanetId);
            const resKey = planet.resourceKey;
            if (resKey) {
              this.save.resources[resKey] = (this.save.resources[resKey] || 0) + 1;
              this.bonusResourcesThisRun[resKey] = (this.bonusResourcesThisRun[resKey] || 0) + 1;
              window.TG.persistSave(this.save);
            }
            this._bumpCombo(0);
            this._awardSolari(6);
            Audio.playSolariCollect();
            this._vibrate(12);
            this.particles.burstSparks(e.x, e.y, planet.accent || '#fde047', 16);
            this.particles.spawnCallout(e.x, e.y - 34, `${planet.resourceIcon || '✦'} +1 ${planet.resourceName || 'RESSOURCE'}`, planet.accent || '#fde047', 0.98);
          }
        } else if (e.type === 'waterspout' || e.type === 'steam_vent' || e.type === 'lava_thermal') {
          if (Math.abs(p.x - e.x) < e.width * 0.56 && p.y > e.y - e.height && p.y < e.y + 10) {
            if (!e.discoveredOnce) {
              e.discoveredOnce = true;
              this._bumpCombo(0);
              const label =
                e.type === 'waterspout'
                  ? '🌊 WASSERHOSE! AUFWIND!'
                  : e.type === 'steam_vent'
                    ? '💨 DAMPFSCHLOT! SCHUB!'
                    : '🌋 LAVA-THERMIK! HOCH!';
              const col = e.type === 'waterspout' ? '#7dd3fc' : e.type === 'steam_vent' ? '#cbd5e1' : '#fb923c';
              this.particles.spawnCallout(p.x, p.y - 38, label, col, 1.0);
              Audio.playCarryall();
            }
            p.vy = Math.max(-680, p.vy - 1220 * 0.016);
            p.vx += 260 * 0.016;
          }
        } else if (e.type === 'reef') {
          if (Math.abs(p.x - e.x) < e.width * 0.5 + 12 && p.y > e.y - e.height - 6 && p.y < e.y + 10) {
            e.dead = true;
            if (this.shieldCharges > 0) {
              this.shieldCharges -= 1;
              this.bonusStagePerfect = false;
              p.vx = Math.max(p.vx + 120, 540);
              p.vy = -440;
              this.shake = 9;
              Audio.playShieldRicochet();
              this.particles.burstSparks(e.x, e.y - 24, '#38bdf8', 22);
              this.particles.spawnCallout(e.x, e.y - 54, '🛡 SCHILD ÜBER DEM RIFF!', '#67e8f9', 1.08);
            } else {
              this._triggerCrash('reef', '💥 AM RIFF ZERSCHELLT!', '#fca5a5');
              return;
            }
          }
        } else if (e.type === 'return_portal' && !e.triggered) {
          if (p.x >= e.x - 45) {
            this._startReturnToArrakis(e);
            return;
          }
        } else if (e.type === 'heighliner' && !e.warped && !this.inBonusStage) {
          if (Math.abs(p.x - e.x) < e.width * 0.42 && Math.abs(p.y - e.y) < e.height * 0.65) {
            this._startPlanetWarp(e);
            return;
          }
        }
      }
    }

    _startPlanetWarp(heighliner) {
      const bonusOrder = ['caladan', 'giedi_prime', 'salusa_secundus'];
      const nextId = bonusOrder[this.warpsThisRun % bonusOrder.length];
      const nextPlanet = window.TG.getPlanetById(nextId);

      heighliner.warped = true;
      this.discover('heighliner');
      if (nextPlanet.codexId) this.discover(nextPlanet.codexId);
      if (!this.save.unlockedPlanets.includes(nextPlanet.id)) {
        this.save.unlockedPlanets.push(nextPlanet.id);
      }

      // Snapshot Arrakis position so completing the Bonus Stage resumes right where we left off!
      this.arrakisResume = {
        x: Math.max(CONFIG.LAUNCH_X + 260, this.player.x),
        distance: this.distance,
        stormX: this.stormX
      };

      this.warpsThisRun += 1;
      this.save.totalWarps = (this.save.totalWarps || 0) + 1;
      this._awardSpice(25);
      this._awardSolari(50);
      this._recordRunStat('warps', 1);
      window.TG.persistSave(this.save);

      this.state = 'warp';
      this.warpMode = 'to_bonus';
      this.warpTimer = 1.65;
      this.warpDuration = 1.65;
      this.warpTargetPlanet = nextPlanet;
      this.bonusStageRewardSummary = '';
      this.isDiving = false;
      this.shake = 16;
      Audio.playSpacefoldWarp();
      this._vibrate([25, 20, 35, 20, 50]);
      this.onUIUpdate('warp');
    }

    _startReturnToArrakis(portal) {
      portal.triggered = true;
      const bonusPlanet = this.getCurrentPlanet();
      const resKey = bonusPlanet.resourceKey;
      const bonusRes = this.bonusStagePerfect ? 3 : 2;
      const bonusSolari = this.bonusStagePerfect ? 65 : 40;

      if (resKey) {
        this.save.resources[resKey] = (this.save.resources[resKey] || 0) + bonusRes;
        this.bonusResourcesThisRun[resKey] = (this.bonusResourcesThisRun[resKey] || 0) + bonusRes;
        this.save.stagesCleared[resKey] = (this.save.stagesCleared[resKey] || 0) + 1;
      }
      this._awardSolari(bonusSolari);
      this._recordRunStat('stagesCleared', 1);
      this.bonusStageRewardSummary = `+${bonusRes} ${bonusPlanet.resourceIcon || ''}  •  +${bonusSolari} ◉${this.bonusStagePerfect ? '  •  PERFEKT!' : ''}`;
      window.TG.persistSave(this.save);

      this.state = 'warp';
      this.warpMode = 'to_arrakis';
      this.warpTimer = 1.55;
      this.warpDuration = 1.55;
      this.warpTargetPlanet = window.TG.getPlanetById('arrakis');
      this.isDiving = false;
      this.shake = 16;
      Audio.playSpacefoldWarp();
      this._vibrate([25, 20, 35, 20, 50]);
      this.onUIUpdate('warp');
    }

    _completePlanetWarp() {
      const p = this.player;

      if (this.warpMode === 'to_arrakis') {
        const resume = this.arrakisResume || { x: CONFIG.LAUNCH_X + 600, distance: this.distance, stormX: -400 };
        this.currentPlanetId = 'arrakis';
        this.inBonusStage = false;
        this.bonusStageLength = 0;
        this.bonusStageDistMeters = 0;
        this.terrain.setPlanet('arrakis');
        this.terrain.resetFromX(resume.x, false);
        this.entities.resetFromX(resume.x, 'arrakis');

        p.x = resume.x;
        p.y = this.terrain.getY(resume.x) - 520;
        p.vx = 1120;
        p.vy = -120;
        p.angle = -0.1;
        p.onGround = false;
        p.wasOnGround = false;
        p.stallTimer = 0;
        this.quicksandTimer = 0;
        this.waterSinkTimer = 0;
        this.distance = Math.max(this.distance, resume.distance || 0);
        this.stormX = p.x - 1800;

        // Big reward for clearing a finite Bonus Stage: full flaps + 2 Dynamo refills back + shield!
        this.flapsRemaining = this.maxFlaps;
        this.dynamoRefillsThisRun = Math.max(0, this.dynamoRefillsThisRun - 2);
        this.flapDynamo = 0;
        this.shieldCharges = Math.min(4, this.shieldCharges + 1);
        this.launchFlameTimer = 1.0;
        this.spiceTranceTimer = 2.6;

        // Clear immediate hazards ahead of re-entry zone
        const ents = this.entities.entities;
        for (let i = 0; i < ents.length; i++) {
          const e = ents[i];
          if ((e.type === 'rock' || e.type === 'harvester' || e.type === 'drone') && e.x > p.x - 160 && e.x < p.x + 950) {
            e.dead = true;
          }
        }

        this.state = 'flying';
        this.warpTargetPlanet = null;
        this.particles.spawnRing(p.x, p.y, 18, 220, '#e8a849', 0.65, 6);
        this.particles.burstSparks(p.x, p.y, '#fde047', 30);
        this.particles.spawnCallout(p.x, p.y - 58, '🏜 ZURÜCK AUF ARRAKIS! +FLÜGEL +SCHILD!', '#fef08a', 1.26, 2.2);
        this.onUIUpdate('planet');
        return;
      }

      // Entering a finite Bonus Stage!
      const target = this.warpTargetPlanet || window.TG.getPlanetById('caladan');
      const stageLen = target.stageLength || 750;
      const stageEndX = stageLen * CONFIG.PIXELS_PER_METER;
      this.currentPlanetId = target.id;
      this.inBonusStage = true;
      this.bonusStageLength = stageLen;
      this.bonusStageDistMeters = 0;
      this.bonusStagePerfect = true;

      this.terrain.setPlanet(target.id);
      this.terrain.reset(Math.random() * 10000);
      this.entities.reset(target.id, stageEndX);

      p.x = 140;
      p.y = this.terrain.getY(140) - 420;
      p.vx = 980;
      p.vy = -80;
      p.angle = -0.08;
      p.onGround = false;
      p.wasOnGround = false;
      p.stallTimer = 0;
      this.quicksandTimer = 0;
      this.waterSinkTimer = 0;
      this.launchFlameTimer = 0.9;
      this.spiceTranceTimer = 1.6;
      this.flapsRemaining = this.maxFlaps;
      this.shieldCharges = Math.min(4, this.shieldCharges + 1);
      this.stormX = -9999;

      this.state = 'flying';
      this.warpTargetPlanet = null;
      this.particles.spawnRing(p.x, p.y, 18, 220, target.accent || '#22d3ee', 0.65, 6);
      this.particles.burstSparks(p.x, p.y, target.accent || '#67e8f9', 30);
      this.particles.spawnCallout(p.x, p.y - 58, `${target.icon} BONUS-LEVEL: ${target.name.toUpperCase()} (${stageLen} m)!`, '#fef08a', 1.24, 2.2);
      this.onUIUpdate('planet');
    }

    _updateStorm(dt) {
      const p = this.player;
      const playerSpeed = Math.hypot(p.vx, p.vy);
      const isRiding = this.state === 'worm_ride' || this.state === 'carryall_swing';
      const inHighAlt = this.altitudePx > 600;

      // Cozy storm pacing: stays calm while gliding smoothly or flying in Stratosphere/Orbit!
      let stormSpeed;
      if (inHighAlt) {
        stormSpeed = CONFIG.STORM_BASE_SPEED;
      } else if (!isRiding && (playerSpeed < 220 || (p.onGround && p.vx < 180) || p.stallTimer > 0.2)) {
        stormSpeed = 240 + (220 - Math.min(220, playerSpeed)) * 1.5;
        if (p.stallTimer > 0.7) stormSpeed = Math.max(stormSpeed, 560);
      } else {
        stormSpeed = CONFIG.STORM_BASE_SPEED + Math.min(90, this.elapsed * 2.2);
      }

      this.stormX += stormSpeed * dt;

      // Calm rubber-banding: never chases too far off-screen, never punishes fast/high players
      const gap = p.x - this.stormX;
      if (gap > 1900) {
        this.stormX = p.x - 1900;
      } else if (inHighAlt && gap < 560) {
        this.stormX = p.x - 560;
      } else if (gap < 420 && (p.vx > 240 || isRiding) && this.elapsed > 1.2) {
        this.stormX = p.x - 420;
      }

      // Caught by the Coriolis storm!
      if (!inHighAlt && this.stormX >= p.x - 16) {
        this.state = 'engulfed';
        this.endReason = 'storm';
        this.engulfTimer = 0.85;
        this.shake = 18;
        Audio.playEngulfed();
        this.particles.spawnCallout(p.x, p.y - 54, pick(['SAND IN DEN SCHUHEN!', 'VOM STURM VERWEHT!']), '#fca5a5', 1.2, 1.2);
      }
    }

    _finishRun() {
      this.isDiving = false;
      this.state = 'summary';
      this.save.totalRuns += 1;
      const finalDist = Math.round(this.distance);
      if (finalDist > this.save.bestDistance) {
        this.save.bestDistance = finalDist;
        this.isNewRecord = true;
      }
      if (this.maxAltitudeMeters > (this.save.bestAltitude || 0)) {
        this.save.bestAltitude = this.maxAltitudeMeters;
      }
      // Modest distance-based bonus Spice & Solari for multi-run progression
      const bonusSpice = Math.floor(finalDist * 0.03);
      if (bonusSpice > 0) this._awardSpice(bonusSpice);
      const bonusSolari = Math.floor(finalDist * 0.04);
      if (bonusSolari > 0) this._awardSolari(bonusSolari);
      window.TG.persistSave(this.save);
      this.onUIUpdate('summary');
    }

    _getCameraTargets() {
      const p = this.player;
      const gy = this.terrain.getY(p.x);
      const altitude = Math.max(0, gy - p.y);
      const ridingColossal = this.state === 'worm_ride' && this.activeWorm && this.activeWorm.sizeTier === 'colossal';
      const ridingGiant = this.state === 'worm_ride' && this.activeWorm && this.activeWorm.sizeTier === 'giant';
      const isPreFlight = this.state === 'ready' || this.state === 'aim_angle' || this.state === 'aim_power';

      const vw = this.viewWidth || 1280;
      const vh = this.viewHeight || 720;
      const isPortrait = vh > vw;

      const baseTargetZoom = ridingColossal
        ? 0.38
        : ridingGiant
          ? 0.62
          : isPreFlight
            ? 0.88
            : clamp(1.0 - altitude * 0.00014 - Math.max(0, Math.hypot(p.vx, p.vy) - 520) * 0.00010, 0.40, 0.98);

      const viewportScale = isPortrait
        ? clamp(vw / 820, 0.44, 0.88)
        : Math.min(clamp(vh / 580, 0.56, 1.0), clamp(vw / 1060, 0.56, 1.0));

      const targetZoom = Math.max(0.26, baseTargetZoom * viewportScale);
      const halfWorldW = (vw * 0.5) / targetZoom;

      let leadX;
      let targetY;
      if (isPreFlight) {
        const maxAimLead = Math.max(20, halfWorldW - 155);
        if (!isPortrait && vh <= 520) {
          leadX = clamp(160, 20, maxAimLead);
          targetY = gy - 110;
        } else if (isPortrait) {
          leadX = clamp(120, 20, maxAimLead);
          targetY = gy - 140;
        } else {
          leadX = clamp(140, 20, maxAimLead);
          targetY = gy - 165;
        }
      } else {
        const rawLeadX = clamp(p.vx * 0.28 + 165, 130, 340);
        leadX = Math.min(rawLeadX, halfWorldW * (isPortrait ? 0.52 : 0.48));
        if (altitude > 520) {
          const blendDown = 1 - clamp((altitude - 420) / 380, 0, 1);
          targetY = Math.min(gy - 110, p.y - 18 + Math.max(0, 75 * blendDown));
        } else {
          targetY = Math.min(gy - 110, p.y - 25 + Math.min(90, altitude * 0.18));
        }
      }

      return {
        x: p.x + leadX,
        y: targetY,
        zoom: targetZoom,
        ridingBig: ridingColossal || ridingGiant
      };
    }

    _updateCamera(dt) {
      const target = this._getCameraTargets();
      const k = Math.min(1, dt * 6.5);
      this.camera.x += (target.x - this.camera.x) * k;
      this.camera.y += (target.y - this.camera.y) * k;
      this.camera.zoom += (target.zoom - this.camera.zoom) * Math.min(1, dt * (target.ridingBig ? 2.4 : 4.2));
    }
  }

  window.TG.Game = Game;
})();
