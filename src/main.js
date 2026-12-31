(function () {
  const { CONFIG, UPGRADES, CODEX, SKIN_RARITIES, SKINS, PACKS, MISSION_TEMPLATES, PLANETS, getUpgradeCost, Game, Renderer, Audio } = window.TG;

  const canvas = document.getElementById('game-canvas');
  const renderer = new Renderer(canvas);
  const elHud = document.getElementById('hud');

  // HUD elements
  const elDist = document.getElementById('hud-dist');
  const elBest = document.getElementById('hud-best');
  const elSpeed = document.getElementById('hud-speed');
  const elSpice = document.getElementById('hud-spice');
  const elSolari = document.getElementById('hud-solari');
  const elComboWrap = document.getElementById('hud-combo-wrap');
  const elCombo = document.getElementById('hud-combo');
  const elFlaps = document.getElementById('hud-flaps');
  const elHudDynamoFill = document.getElementById('hud-dynamo-fill');
  const elShieldWrap = document.getElementById('hud-shield-wrap');
  const elShields = document.getElementById('hud-shields');
  const elBiome = document.getElementById('hud-biome');
  const elStormGap = document.getElementById('hud-storm-gap');
  const elStormFill = document.getElementById('storm-fill');
  const elStormPlayerPin = document.getElementById('storm-player-pin');
  const elStormBestPin = document.getElementById('storm-best-pin');
  const elStormVignette = document.getElementById('storm-vignette');
  const elStormWarning = document.getElementById('storm-warning');
  const elDesktopRhythmPill = document.getElementById('desktop-rhythm-pill');
  const elDesktopRhythmMarker = document.getElementById('desktop-rhythm-marker');
  const elBuffTrance = document.getElementById('buff-trance');
  const elBuffWorm = document.getElementById('buff-worm');
  const elBuffCarryall = document.getElementById('buff-carryall');
  const elBuffSpecial = document.getElementById('buff-special');
  const elBuffAltitude = document.getElementById('buff-altitude');
  const elBuffDive = document.getElementById('buff-dive');

  // Touch controls
  const elTouchControls = document.getElementById('touch-controls');
  const elBtnTouchDive = document.getElementById('btn-touch-dive');
  const elBtnTouchFlap = document.getElementById('btn-touch-flap');
  const elTouchFlapMeta = document.getElementById('touch-flap-meta');
  const elTouchDynamoFill = document.getElementById('touch-dynamo-fill');
  const elTouchRhythmRing = document.getElementById('touch-rhythm-ring');

  // Overlay & buttons
  const elTitleOverlay = document.getElementById('title-overlay');
  const elPlanetSelector = document.getElementById('planet-selector');
  const elAimOverlay = document.getElementById('aim-overlay');
  const elGuideDive = document.getElementById('guide-dive');
  const elGuideFlap = document.getElementById('guide-flap');
  const elBtnStartFlight = document.getElementById('btn-start-flight');
  const elBtnStartFullscreen = document.getElementById('btn-start-fullscreen');
  const elBtnInstallApp = document.getElementById('btn-install-app');
  const elAimPrompt = document.getElementById('aim-prompt');
  const elAimStepBadge = document.getElementById('aim-step-badge');
  const elAimTitle = document.getElementById('aim-title');
  const elAimDesc = document.getElementById('aim-desc');
  const elBtnAimBack = document.getElementById('btn-aim-back');
  const elBtnAimAction = document.getElementById('btn-aim-action');
  const elRotateOverlay = document.getElementById('rotate-overlay');
  const elBtnRotateFullscreen = document.getElementById('btn-rotate-fullscreen');
  const elBtnMute = document.getElementById('btn-mute');
  const elBtnFullscreen = document.getElementById('btn-fullscreen');
  const elBtnRestartHud = document.getElementById('btn-restart-hud');
  const elBtnOpenHangar = document.getElementById('btn-open-hangar');
  const elBadgePackAvail = document.getElementById('badge-pack-avail');
  const elSkinCounter = document.getElementById('skin-counter');
  const elBtnOpenWorkshop = document.getElementById('btn-open-workshop');
  const elBadgeUpgradeAvail = document.getElementById('badge-upgrade-avail');
  const elBtnOpenCodex = document.getElementById('btn-open-codex');
  const elCodexCounter = document.getElementById('codex-counter');

  // Modals
  const elSummaryModal = document.getElementById('summary-modal');
  const elSummaryEyebrow = document.getElementById('summary-eyebrow');
  const elSummaryAltitudeNote = document.getElementById('summary-altitude-note');
  const elSummaryRecord = document.getElementById('summary-record-badge');
  const elSumDist = document.getElementById('sum-dist');
  const elSumBest = document.getElementById('sum-best');
  const elSumSpeed = document.getElementById('sum-speed');
  const elSumCombo = document.getElementById('sum-combo');
  const elSumSpiceRun = document.getElementById('sum-spice-run');
  const elSumSolariRun = document.getElementById('sum-solari-run');
  const elSumMissions = document.getElementById('summary-missions');
  const elSumWallet = document.getElementById('sum-wallet');
  const elSumUpgrades = document.getElementById('summary-upgrades');
  const elBtnPlayAgain = document.getElementById('btn-play-again');
  const elBtnSummaryHangar = document.getElementById('btn-summary-hangar');
  const elBadgeSummaryPack = document.getElementById('badge-summary-pack');
  const elBtnSummaryCodex = document.getElementById('btn-summary-codex');

  const elHangarModal = document.getElementById('hangar-modal');
  const elHangarWallet = document.getElementById('hangar-wallet');
  const elHangarSkinCount = document.getElementById('hangar-skin-count');
  const elHangarTabs = Array.from(document.querySelectorAll('.hangar-tab'));
  const elHangarTabPacks = document.getElementById('hangar-tab-packs');
  const elHangarTabSkins = document.getElementById('hangar-tab-skins');
  const elHangarTabMissions = document.getElementById('hangar-tab-missions');
  const elPacksView = document.getElementById('packs-view');
  const elPacksGrid = document.getElementById('packs-grid');
  const elPackRevealStage = document.getElementById('pack-reveal-stage');
  const elRevealTitle = document.getElementById('reveal-title');
  const elRevealSub = document.getElementById('reveal-sub');
  const elRevealCardsRow = document.getElementById('reveal-cards-row');
  const elRevealSummary = document.getElementById('reveal-summary');
  const elBtnRevealBack = document.getElementById('btn-reveal-back');
  const elBtnRevealAgain = document.getElementById('btn-reveal-again');
  const elSkinsGrid = document.getElementById('skins-grid');
  const elMissionsList = document.getElementById('missions-list');
  const elBtnCloseHangar = document.getElementById('btn-close-hangar');

  const elWorkshopModal = document.getElementById('workshop-modal');
  const elWorkshopWallet = document.getElementById('workshop-wallet');
  const elWorkshopUpgrades = document.getElementById('workshop-upgrades');
  const elBtnCloseWorkshop = document.getElementById('btn-close-workshop');
  const elBtnResetSave = document.getElementById('btn-reset-save');

  const elCodexModal = document.getElementById('codex-modal');
  const elCodexProgress = document.getElementById('codex-progress');
  const elCodexGrid = document.getElementById('codex-grid');
  const elBtnCloseCodex = document.getElementById('btn-close-codex');

  let lastOpenedPackId = 'sietch';
  let flipTimers = [];

  let anyModalOpen = () =>
    !elSummaryModal.classList.contains('hidden') ||
    !elHangarModal.classList.contains('hidden') ||
    !elWorkshopModal.classList.contains('hidden') ||
    !elCodexModal.classList.contains('hidden');

  function hasAffordableUpgrade(game) {
    return UPGRADES.some((u) => {
      const lv = game.getUpgradeLevel(u.id);
      return lv < u.maxLevel && game.save.spice >= getUpgradeCost(u.id, lv);
    });
  }

  function hasAffordablePack(game) {
    const cheapest = Math.min(...PACKS.map((p) => p.cost));
    return (game.save.solari || 0) >= cheapest;
  }

  function renderUpgradeCards(container, game) {
    container.innerHTML = '';
    UPGRADES.forEach((u) => {
      const lv = game.getUpgradeLevel(u.id);
      const isMax = lv >= u.maxLevel;
      const cost = getUpgradeCost(u.id, lv);
      const canBuy = !isMax && game.save.spice >= cost;

      const card = document.createElement('div');
      card.className = 'upgrade-card' + (canBuy ? ' affordable' : '');

      let pipsHtml = '';
      for (let i = 0; i < u.maxLevel; i++) {
        pipsHtml += `<span class="level-pip${i < lv ? ' filled' : ''}"></span>`;
      }

      card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <div>
              <div class="upgrade-title">${u.icon} ${u.name}</div>
              <div class="upgrade-desc">${u.desc}</div>
            </div>
          </div>
          <div class="upgrade-levels">${pipsHtml}</div>
        </div>
        <button class="upgrade-buy-btn${isMax ? ' maxed' : ''}" ${isMax || !canBuy ? 'disabled' : ''}>
          ${isMax ? '✓ MAX. STUFE' : `AUFRÜSTEN • ✦ ${cost}`}
        </button>
      `;

      const btn = card.querySelector('.upgrade-buy-btn');
      if (!isMax) {
        btn.addEventListener('click', () => {
          if (game.buyUpgrade(u.id)) {
            renderUpgradeCards(elSumUpgrades, game);
            renderUpgradeCards(elWorkshopUpgrades, game);
            updateUI('upgrade');
          }
        });
      }
      container.appendChild(card);
    });
  }

  function renderCodex(game) {
    const discovered = new Set(game.save.codex);
    elCodexProgress.textContent = `${discovered.size} / ${CODEX.length}`;
    elCodexCounter.textContent = `${discovered.size}/${CODEX.length}`;
    elCodexGrid.innerHTML = '';

    const catLabels = {
      boost: 'Boost',
      slide: 'Gleiten',
      special: 'Spezial',
      hazard: 'Gefahr'
    };

    CODEX.forEach((entry) => {
      const unlocked = discovered.has(entry.id);
      const item = document.createElement('div');
      item.className = 'codex-item' + (unlocked ? '' : ' locked');
      item.innerHTML = `
        <div class="codex-item-head">
          <span class="codex-icon">${unlocked ? entry.icon : '?'}</span>
          <span class="codex-cat ${entry.category}">${catLabels[entry.category] || ''}</span>
        </div>
        <div class="codex-name">${unlocked ? entry.name : 'Unbekannt'}</div>
        <div class="codex-desc">${unlocked ? entry.shortDesc : 'Begegne diesem Phänomen in der Wüste, um es freizuschalten.'}</div>
      `;
      elCodexGrid.appendChild(item);
    });
  }

  function clearFlipTimers() {
    flipTimers.forEach((id) => clearTimeout(id));
    flipTimers = [];
  }

  function switchHangarTab(tabName) {
    elHangarTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    elHangarTabPacks.classList.toggle('hidden', tabName !== 'packs');
    elHangarTabSkins.classList.toggle('hidden', tabName !== 'skins');
    elHangarTabMissions.classList.toggle('hidden', tabName !== 'missions');
    if (game) {
      if (tabName === 'packs') renderPacks(game);
      if (tabName === 'skins') renderSkins(game);
      if (tabName === 'missions') renderMissions(game);
    }
  }

  function renderPacks(game) {
    elPacksGrid.innerHTML = '';
    const solari = game.save.solari || 0;
    PACKS.forEach((pack) => {
      const canBuy = solari >= pack.cost;
      const card = document.createElement('div');
      card.className = 'pack-card' + (canBuy ? ' affordable' : '');
      card.style.setProperty('--pack-accent', pack.accent);
      const odds = pack.odds || {};
      card.innerHTML = `
        <div>
          <div class="pack-icon-wrap">${pack.icon}</div>
          <div class="pack-name">${pack.name}</div>
          <div class="pack-tagline">${pack.tagline}</div>
          <div class="pack-odds">
            <span class="odds-chip">Gew. ${Math.round((odds.common || 0) * 100)}%</span>
            <span class="odds-chip rare">Selten ${Math.round((odds.rare || 0) * 100)}%</span>
            <span class="odds-chip epic">Episch ${Math.round((odds.epic || 0) * 100)}%</span>
            <span class="odds-chip legendary">Leg. ${Math.round((odds.legendary || 0) * 100)}%</span>
          </div>
        </div>
        <button class="pack-buy-btn" type="button" ${canBuy ? '' : 'disabled'}>
          ${canBuy ? `ÖFFNEN • ◉ ${pack.cost}` : `BENÖTIGT ◉ ${pack.cost}`}
        </button>
      `;
      const btn = card.querySelector('.pack-buy-btn');
      btn.addEventListener('click', () => {
        Audio.unlock();
        const result = game.openPack(pack.id);
        if (result) {
          lastOpenedPackId = pack.id;
          showPackReveal(result, game);
        }
      });
      elPacksGrid.appendChild(card);
    });
  }

  function showPackReveal(result, game) {
    clearFlipTimers();
    elPacksView.classList.add('hidden');
    elPackRevealStage.classList.remove('hidden');
    elRevealTitle.textContent = `${result.pack.icon} ${result.pack.name} geöffnet!`;
    elRevealSub.textContent = 'Tippe auf eine Karte, um sie sofort umzudrehen.';
    elRevealCardsRow.innerHTML = '';
    elRevealSummary.classList.add('hidden');

    const canBuyAgain = (game.save.solari || 0) >= result.pack.cost;
    elBtnRevealAgain.disabled = !canBuyAgain;
    elBtnRevealAgain.textContent = canBuyAgain
      ? `Nochmal öffnen (◉ ${result.pack.cost})`
      : `Zu wenig Solari (◉ ${result.pack.cost})`;

    const updateEquipButtons = () => {
      elRevealCardsRow.querySelectorAll('.reveal-equip-btn').forEach((btn) => {
        const sid = btn.dataset.skinId;
        const equipped = game.save.equippedSkin === sid;
        btn.classList.toggle('equipped', equipped);
        btn.textContent = equipped ? '✓ AUSGERÜSTET' : 'AUSRÜSTEN';
        btn.disabled = equipped;
      });
    };

    const cardEls = [];
    result.cards.forEach((c, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'flip-card';

      const statusLabel =
        c.status === 'new'
          ? 'NEU!'
          : c.status === 'foil'
            ? `★ FOIL! +${c.refund} ◉`
            : `DUPLIKAT +${c.refund} ◉`;
      const isEquipped = game.save.equippedSkin === c.skin.id;

      wrap.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-card-face flip-card-back">
            <div class="flip-card-back-emblem">${result.pack.icon}</div>
            <div class="flip-card-back-label">THOPTER</div>
          </div>
          <div class="flip-card-face flip-card-front rarity-${c.skin.rarity}${c.isFoil ? ' is-foil' : ''}">
            <span class="card-status-badge ${c.status}">${statusLabel}</span>
            <canvas class="reveal-skin-canvas"></canvas>
            <div>
              <div class="reveal-skin-name">${c.skin.name}</div>
              <div class="reveal-skin-meta">
                <span style="color:${c.rarityInfo.color}">${c.rarityInfo.label}</span>
                <span>${c.skin.house}</span>
              </div>
            </div>
            <button class="reveal-equip-btn${isEquipped ? ' equipped' : ''}" type="button" data-skin-id="${c.skin.id}" ${isEquipped ? 'disabled' : ''}>
              ${isEquipped ? '✓ AUSGERÜSTET' : 'AUSRÜSTEN'}
            </button>
          </div>
        </div>
      `;

      const previewCanvas = wrap.querySelector('.reveal-skin-canvas');
      Renderer.drawSkinPreview(previewCanvas, c.skin, c.isFoil, false);

      const equipBtn = wrap.querySelector('.reveal-equip-btn');
      equipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (game.equipSkin(c.skin.id)) {
          updateEquipButtons();
          renderSkins(game);
        }
      });

      const flipCard = () => {
        if (!wrap.classList.contains('flipped')) {
          wrap.classList.add('flipped');
          Audio.playCardFlip();
        }
      };
      wrap.addEventListener('click', flipCard);
      elRevealCardsRow.appendChild(wrap);
      cardEls.push(flipCard);

      const tId = setTimeout(flipCard, 240 + idx * 320);
      flipTimers.push(tId);
    });

    const newCount = result.cards.filter((c) => c.status === 'new').length;
    const foilCount = result.cards.filter((c) => c.status === 'foil').length;
    const parts = [];
    if (newCount > 0) parts.push(`${newCount}× neu freigeschaltet`);
    if (foilCount > 0) parts.push(`${foilCount}× Foil-Upgrade`);
    if (result.totalRefund > 0) parts.push(`+◉ ${result.totalRefund} erstattet`);
    if (parts.length > 0) {
      elRevealSummary.textContent = parts.join(' • ');
      elRevealSummary.classList.remove('hidden');
    }

    renderPacks(game);
    renderSkins(game);
  }

  function renderSkins(game) {
    elSkinsGrid.innerHTML = '';
    const ownedSet = new Set(game.save.ownedSkins || ['classic']);
    const countText = `${ownedSet.size}/${SKINS.length}`;
    if (elSkinCounter) elSkinCounter.textContent = countText;
    if (elHangarSkinCount) elHangarSkinCount.textContent = countText;

    SKINS.forEach((skin) => {
      const owned = ownedSet.has(skin.id);
      const isFoil = owned && game.isSkinFoil(skin.id);
      const equipped = owned && game.save.equippedSkin === skin.id;
      const rInfo = SKIN_RARITIES[skin.rarity] || SKIN_RARITIES.common;

      const card = document.createElement('div');
      card.className =
        'skin-card rarity-' + skin.rarity + (owned ? ' owned' : ' locked') + (isFoil ? ' is-foil' : '') + (equipped ? ' equipped' : '');

      card.innerHTML = `
        <div>
          <canvas class="skin-preview-canvas"></canvas>
          <div class="skin-card-head" style="margin-top:6px;">
            <span class="rarity-pill" style="color:${rInfo.color}">${rInfo.label}</span>
            ${isFoil ? '<span class="foil-badge">★ FOIL</span>' : ''}
          </div>
          <div class="skin-name">${owned ? skin.name : 'Unbekannter Skin'}</div>
          <div class="skin-house">${owned ? skin.house : 'Aus Karten-Packs'}</div>
          <div class="skin-desc">${owned ? skin.desc : 'Öffne Packs im Hangar, um diesen Ornithopter-Skin zu entdecken.'}</div>
        </div>
        <button class="skin-equip-btn${equipped ? ' equipped' : ''}" type="button" ${!owned || equipped ? 'disabled' : ''}>
          ${equipped ? '✓ AKTIV' : owned ? 'AUSRÜSTEN' : '🔒 IN PACKS'}
        </button>
      `;

      const preview = card.querySelector('.skin-preview-canvas');
      Renderer.drawSkinPreview(preview, skin, isFoil, !owned);

      if (owned && !equipped) {
        card.querySelector('.skin-equip-btn').addEventListener('click', () => {
          if (game.equipSkin(skin.id)) {
            renderSkins(game);
          }
        });
      }
      elSkinsGrid.appendChild(card);
    });
  }

  function renderMissions(game) {
    elMissionsList.innerHTML = '';
    const missions = Array.isArray(game.save.missions) ? game.save.missions : [];
    missions.forEach((m) => {
      const tpl = MISSION_TEMPLATES.find((t) => t.id === m.id);
      if (!tpl) return;
      const pct = Math.max(0, Math.min(100, Math.round((m.progress / tpl.target) * 100)));
      const unit = tpl.unit ? ` ${tpl.unit}` : '';
      const card = document.createElement('div');
      card.className = 'mission-card' + (m.completed ? ' done' : '');
      card.innerHTML = `
        <div class="mission-row">
          <span class="mission-title">${tpl.icon} ${tpl.label}</span>
          <span class="mission-reward-pill">${m.completed ? '✓ ' : '+'}◉ ${tpl.reward}</span>
        </div>
        <div class="mission-progress-track">
          <div class="mission-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="mission-meta">
          <span>${m.completed ? 'Erledigt! Nächster Flug bringt eine neue Mission.' : 'In einem einzelnen Flug abschließen'}</span>
          <strong>${Math.min(tpl.target, m.progress)} / ${tpl.target}${unit}</strong>
        </div>
      `;
      elMissionsList.appendChild(card);
    });
  }

  function renderSummaryMissions(game) {
    if (!elSumMissions) return;
    elSumMissions.innerHTML = '';
    const missions = Array.isArray(game.save.missions) ? game.save.missions : [];
    missions.forEach((m) => {
      const tpl = MISSION_TEMPLATES.find((t) => t.id === m.id);
      if (!tpl) return;
      const pct = Math.max(0, Math.min(100, Math.round((m.progress / tpl.target) * 100)));
      const chip = document.createElement('div');
      chip.className = 'sum-mission-chip' + (m.completed ? ' done' : '');
      chip.innerHTML = `
        <div class="sum-mission-top">
          <span>${tpl.icon} ${tpl.shortLabel}</span>
          <span class="sum-mission-reward">${m.completed ? '✓ ' : ''}◉${tpl.reward}</span>
        </div>
        <div class="sum-mission-bar"><div class="sum-mission-fill" style="width:${pct}%"></div></div>
      `;
      elSumMissions.appendChild(chip);
    });
  }

  function openHangar(tab = 'packs') {
    clearFlipTimers();
    elPacksView.classList.remove('hidden');
    elPackRevealStage.classList.add('hidden');
    switchHangarTab(tab);
    elHangarModal.classList.remove('hidden');
    updateUI('modal');
  }

  function closeHangar() {
    clearFlipTimers();
    elHangarModal.classList.add('hidden');
    updateUI('modal');
  }

  function renderPlanetSelector(game) {
    if (!elPlanetSelector) return;
    elPlanetSelector.innerHTML = '';
    const unlocked = new Set(game.save.unlockedPlanets || ['arrakis']);
    const selected = game.save.selectedPlanet || 'arrakis';
    PLANETS.forEach((planet) => {
      const isUnlocked = unlocked.has(planet.id);
      const isActive = planet.id === selected;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'planet-chip' + (isActive ? ' active' : '') + (isUnlocked ? '' : ' locked');
      btn.style.setProperty('--planet-accent', planet.accent);
      btn.disabled = !isUnlocked;
      btn.title = isUnlocked ? planet.subtitle : `Durch Gilden-Highliner im Orbit freischalten`;
      btn.innerHTML = isUnlocked
        ? `<span>${planet.icon}</span><span>${planet.shortName}</span>`
        : `<span>🔒</span><span>${planet.shortName}</span>`;
      if (isUnlocked) {
        btn.addEventListener('click', () => {
          Audio.unlock();
          if (game.selectPlanet(planet.id)) {
            renderPlanetSelector(game);
          }
        });
      }
      elPlanetSelector.appendChild(btn);
    });
  }

  let isTouch =
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0;
  let isPortraitBlocked = false;
  let deferredInstallPrompt = null;

  const isStandaloneApp = () =>
    Boolean(
      (typeof window.matchMedia === 'function' &&
        (window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: standalone)').matches)) ||
        window.navigator.standalone === true
    );

  function applyTouchMode() {
    document.body.classList.toggle('is-touch', isTouch);
    if (elGuideDive) {
      elGuideDive.innerHTML = isTouch
        ? '<strong>⬇ Links halten</strong><span>Nase neigen (Sturzflug)</span>'
        : '<strong>RMB / ↓ / S</strong><span>Nase neigen (Sturzflug)</span>';
    }
    if (elGuideFlap) {
      elGuideFlap.innerHTML = isTouch
        ? '<strong>🪽 Rechts tippen</strong><span>Not-Flügelschlag</span>'
        : '<strong>LMB / Leertaste</strong><span>Abschuss &amp; Flügelschlag</span>';
    }
  }
  applyTouchMode();

  function enableTouchMode() {
    if (!isTouch) {
      isTouch = true;
      applyTouchMode();
      updateOrientationGate();
    }
  }

  let game = null;
  const activeDivePointers = new Set();
  let diveKeyHeld = false;

  function syncDivingState() {
    const diving = !isPortraitBlocked && (activeDivePointers.size > 0 || diveKeyHeld);
    if (game) game.setDiving(diving);
    if (elBtnTouchDive) elBtnTouchDive.classList.toggle('is-active', diving);
  }

  function clearAllDives() {
    activeDivePointers.clear();
    diveKeyHeld = false;
    syncDivingState();
  }

  const fsSupported = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);

  function updateFullscreenButtons() {
    const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (elBtnFullscreen) {
      elBtnFullscreen.classList.toggle('hidden', !fsSupported);
      elBtnFullscreen.textContent = inFs ? '✕' : '⛶';
      elBtnFullscreen.setAttribute('aria-label', inFs ? 'Vollbild beenden' : 'Vollbild');
    }
    if (elBtnStartFullscreen) {
      elBtnStartFullscreen.classList.toggle('hidden', !fsSupported || inFs || isStandaloneApp());
    }
    if (elBtnRotateFullscreen) {
      elBtnRotateFullscreen.classList.toggle('hidden', !fsSupported);
    }
  }

  function enterLandscapeFullscreen() {
    const root = document.documentElement;
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return;
    Promise.resolve(req.call(root))
      .then(() => {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
      })
      .catch(() => {});
  }

  function updateOrientationGate() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobileWidth = Math.min(vw, vh) <= 920;
    const nextBlocked = (isTouch || isMobileWidth) && vh > vw;
    if (nextBlocked !== isPortraitBlocked) {
      isPortraitBlocked = nextBlocked;
      if (isPortraitBlocked) {
        clearAllDives();
      }
    }
    if (elRotateOverlay) {
      elRotateOverlay.classList.toggle('hidden', !isPortraitBlocked);
    }
    if (game) {
      game.setPaused(isPortraitBlocked);
    }
    updateFullscreenButtons();
  }

  function updateUI(reason) {
    if (!game) return;
    // Mute icon
    elBtnMute.textContent = game.save.muted ? '🔇' : '🔊';

    // Top stats
    const distRounded = Math.round(game.distance);
    const bestShown = Math.max(game.save.bestDistance, distRounded);
    const spdKmh = Math.round(Math.hypot(game.player.vx, game.player.vy) * CONFIG.SPEED_TO_KMH);
    elDist.textContent = `${distRounded} m`;
    elBest.textContent = `${Math.round(bestShown)} m`;
    elSpeed.textContent = `${spdKmh} km/h`;
    elSpice.textContent = `✦ ${game.save.spice}`;
    if (elSolari) elSolari.textContent = `◉ ${game.save.solari || 0}`;
    elSumWallet.textContent = `✦ ${game.save.spice}`;
    elWorkshopWallet.textContent = `✦ ${game.save.spice}`;
    if (elHangarWallet) elHangarWallet.textContent = `◉ ${game.save.solari || 0}`;

    // Combo
    if (game.combo > 1 && game.state !== 'summary') {
      elComboWrap.classList.remove('hidden');
      elCombo.textContent = `x${game.combo}`;
    } else {
      elComboWrap.classList.add('hidden');
    }

    // Flap pips + continuous Kinetic Dynamo bar
    let flapHtml = '';
    for (let i = 0; i < game.maxFlaps; i++) {
      flapHtml += `<span class="pip pip-flap${i < game.flapsRemaining ? '' : ' empty'}"></span>`;
    }
    elFlaps.innerHTML = flapHtml;

    const dynamoPct = Math.max(0, Math.min(100, Math.round((game.flapDynamo || 0) * 100)));
    if (elHudDynamoFill) elHudDynamoFill.style.width = `${dynamoPct}%`;
    if (elTouchDynamoFill) elTouchDynamoFill.style.width = `${dynamoPct}%`;

    // Shield pips
    if (game.shieldCharges > 0) {
      elShieldWrap.classList.remove('hidden');
      let shHtml = '';
      for (let i = 0; i < game.shieldCharges; i++) {
        shHtml += `<span class="pip pip-shield"></span>`;
      }
      elShields.innerHTML = shHtml;
    } else {
      elShieldWrap.classList.add('hidden');
    }

    // Biome & Storm bar
    const biome = game.terrain.getBiome(game.distance);
    const activePlanet = game.getCurrentPlanet ? game.getCurrentPlanet() : PLANETS[0];
    elBiome.textContent = `${activePlanet.icon} ${biome.name}`;
    const stormGapMeters = Math.max(0, Math.round((game.player.x - game.stormX) / CONFIG.PIXELS_PER_METER));
    const isReady = game.state === 'ready';
    const isAiming = game.state === 'aim_angle' || game.state === 'aim_power';
    const isPreFlight = isReady || isAiming;
    elStormGap.textContent = isPreFlight ? 'Bereit' : game.state === 'warp' ? 'WARP...' : `Sturm: ${stormGapMeters} m`;

    const barMax = Math.max(1200, bestShown * 1.15, game.distance * 1.12);
    const stormPct = Math.max(0, Math.min(100, ((game.stormX / CONFIG.PIXELS_PER_METER) / barMax) * 100));
    const playerPct = Math.max(0, Math.min(100, (game.distance / barMax) * 100));
    elStormFill.style.width = `${Math.max(stormPct, 0)}%`;
    elStormPlayerPin.style.left = `${playerPct}%`;

    if (game.save.bestDistance > 10) {
      elStormBestPin.style.display = 'block';
      elStormBestPin.style.left = `${Math.min(100, (game.save.bestDistance / barMax) * 100)}%`;
    } else {
      elStormBestPin.style.display = 'none';
    }

    // Storm vignette & warning
    if (!isPreFlight && game.state !== 'summary' && game.state !== 'warp' && game.altitudePx <= 600 && stormGapMeters < 48) {
      const intensity = Math.max(0, Math.min(1, 1 - stormGapMeters / 48));
      elStormVignette.style.opacity = String(intensity * 0.9);
      elStormWarning.classList.remove('hidden');
    } else {
      elStormVignette.style.opacity = '0';
      elStormWarning.classList.add('hidden');
    }

    // Active buffs
    elBuffTrance.classList.toggle('hidden', game.spiceTranceTimer <= 0 || game.state === 'warp');
    elBuffWorm.classList.toggle('hidden', game.state !== 'worm_ride');
    elBuffCarryall.classList.toggle('hidden', game.state !== 'carryall_swing');
    elBuffSpecial.classList.toggle('hidden', !game.inSpecialZone || isPreFlight || game.state === 'summary' || game.state === 'warp');
    if (elBuffAltitude) {
      const showAlt = game.state === 'flying' && (game.altitudeMeters || 0) >= 55;
      elBuffAltitude.classList.toggle('hidden', !showAlt);
      if (showAlt) {
        const isOrbit = game.altitudeMeters >= 125;
        elBuffAltitude.classList.toggle('is-orbit', isOrbit);
        elBuffAltitude.textContent = isOrbit
          ? `✦ ORBIT • ${game.altitudeMeters} m`
          : `🌌 STRATOSPHÄRE • ${game.altitudeMeters} m`;
      }
    }
    elBuffDive.classList.toggle('hidden', !(game.isDiving && game.state === 'flying'));

    // Rhythm Timing Ring state (active when flying with 0 flaps)
    const inSweetspot = game.rhythmActive && game.rhythmPhase >= 0.68 && game.rhythmPhase <= 0.98;
    const rhythmScale = 1.24 - (game.rhythmPhase || 0) * 0.24;
    if (elDesktopRhythmPill) {
      const showDesktopRhythm = !isTouch && game.rhythmActive && game.state === 'flying' && !anyModalOpen() && !isPortraitBlocked;
      elDesktopRhythmPill.classList.toggle('hidden', !showDesktopRhythm);
      elDesktopRhythmPill.classList.toggle('in-sweetspot', inSweetspot);
      if (elDesktopRhythmMarker) {
        elDesktopRhythmMarker.style.left = `${Math.max(0, Math.min(100, (game.rhythmPhase || 0) * 100))}%`;
      }
    }

    // Touch controls visibility & state
    const showTouch =
      isTouch &&
      !isPortraitBlocked &&
      !anyModalOpen() &&
      (game.state === 'flying' || game.state === 'launching');
    elTouchControls.classList.toggle('hidden', !showTouch);
    elBtnTouchDive.classList.toggle('is-active', game.isDiving);
    elBtnTouchFlap.classList.toggle('is-depleted', game.flapsRemaining <= 0);
    elBtnTouchFlap.classList.toggle('is-rhythm', game.rhythmActive && game.state === 'flying');
    elBtnTouchFlap.classList.toggle('in-sweetspot', inSweetspot);
    elBtnTouchFlap.classList.toggle('is-rhythm-hit', game.rhythmFeedbackTimer > 0 && game.rhythmFeedbackType === 'hit');
    elBtnTouchFlap.classList.toggle('is-rhythm-miss', game.rhythmFeedbackTimer > 0 && game.rhythmFeedbackType === 'miss');
    if (elTouchRhythmRing) {
      elTouchRhythmRing.style.setProperty('--rhythm-scale', rhythmScale.toFixed(3));
    }

    if (game.rhythmActive && game.state === 'flying') {
      elTouchFlapMeta.textContent = inSweetspot ? '⚡ JETZT TIPPEN!' : '⚡ TAKT TREFFEN!';
    } else if (game.flapsRemaining === 0 && game.rhythmCooldown > 0 && game.state === 'flying') {
      elTouchFlapMeta.textContent = '⏳ LADEN...';
    } else {
      elTouchFlapMeta.textContent = `${game.flapsRemaining} / ${game.maxFlaps}`;
    }

    // Dedicated start screen vs bottom aiming bar
    elTitleOverlay.classList.toggle('hidden', !isReady);
    elAimOverlay.classList.toggle('hidden', !isAiming);
    if (game.state === 'aim_angle') {
      elAimStepBadge.textContent = '1 / 2';
      elAimTitle.textContent = 'WINKEL EINSTELLEN';
      elAimDesc.innerHTML = isTouch
        ? 'Tippen, um den Abschusswinkel zu fixieren'
        : 'Klick oder <kbd>LEERTASTE</kbd>, um den Abschusswinkel zu fixieren';
      elBtnAimBack.classList.add('hidden');
      elBtnAimAction.textContent = '🎯 FIXIEREN';
    } else if (game.state === 'aim_power') {
      elAimStepBadge.textContent = '2 / 2';
      elAimTitle.textContent = 'SCHUBKRAFT WÄHLEN';
      elAimDesc.innerHTML = isTouch
        ? 'Tippen in der goldenen <strong>PERF!</strong>-Zone!'
        : 'Treffe die goldene <strong>PERF!</strong>-Zone • <kbd>ESC</kbd> zurück';
      elBtnAimBack.classList.remove('hidden');
      elBtnAimAction.textContent = '🔥 ZÜNDEN!';
    } else {
      elBtnAimBack.classList.add('hidden');
    }

    // Upgrade & Pack indicator badges + counters
    const packAvail = hasAffordablePack(game);
    const ownedSkinCount = Array.isArray(game.save.ownedSkins) ? game.save.ownedSkins.length : 1;
    if (elBadgePackAvail) elBadgePackAvail.classList.toggle('hidden', !packAvail);
    if (elBadgeSummaryPack) elBadgeSummaryPack.classList.toggle('hidden', !packAvail);
    if (elSkinCounter) elSkinCounter.textContent = `${ownedSkinCount}/${SKINS.length}`;
    if (elHangarSkinCount) elHangarSkinCount.textContent = `${ownedSkinCount}/${SKINS.length}`;
    elBadgeUpgradeAvail.classList.toggle('hidden', !hasAffordableUpgrade(game));
    elCodexCounter.textContent = `${game.save.codex.length}/${CODEX.length}`;

    if (reason === 'summary') {
      const endLabels = {
        rock: 'AM BASALT-FELS ZERSCHELLT',
        harvester: 'AM SPICE-HARVESTER ZERSCHELLT',
        drone: 'VON HARKONNEN-DROHNE ABGESCHOSSEN',
        quicksand: 'IM TREIBSAND VERSUNKEN',
        stalled: 'IM DÜNENSAND LIEGEN GEBLIEBEN',
        storm: 'VOM STURM VERSCHLUCKT'
      };
      elSummaryEyebrow.textContent = endLabels[game.endReason] || 'VOM STURM VERSCHLUCKT';
      elSummaryRecord.classList.toggle('hidden', !game.isNewRecord);
      if (elSummaryAltitudeNote) {
        const altNote = `Max. Höhe: ${game.maxAltitudeMeters || 0} m`;
        elSummaryAltitudeNote.textContent =
          game.warpsThisRun > 0
            ? `${altNote} • ${game.warpsThisRun}× Highliner-Warp`
            : altNote;
      }
      elSumDist.textContent = `${Math.round(game.distance)} m`;
      elSumBest.textContent = `${Math.round(game.save.bestDistance)} m`;
      elSumSpeed.textContent = `${Math.round(game.maxSpeedKmh)} km/h`;
      elSumCombo.textContent = `x${game.bestCombo}`;
      elSumSpiceRun.textContent = `+${game.spiceThisRun} ✦`;
      if (elSumSolariRun) elSumSolariRun.textContent = `+${game.solariThisRun || 0} ◉`;
      renderSummaryMissions(game);
      renderUpgradeCards(elSumUpgrades, game);
      elSummaryModal.classList.remove('hidden');
      elTouchControls.classList.add('hidden');
    } else if (reason === 'reset') {
      elSummaryModal.classList.add('hidden');
      renderUpgradeCards(elWorkshopUpgrades, game);
      renderCodex(game);
      renderPacks(game);
      renderSkins(game);
      renderMissions(game);
      renderPlanetSelector(game);
    } else if (reason === 'planet' || reason === 'warp') {
      renderPlanetSelector(game);
    }
  }

  // Viewport & orientation sync
  function handleResize() {
    const size = renderer.resize();
    if (game) {
      game.setViewport(size.width, size.height);
    }
    if (elHud) {
      const rect = elHud.getBoundingClientRect();
      renderer.hudClearY = Math.round(rect.bottom + 8);
    }
    updateOrientationGate();
    if (game) {
      updateUI('resize');
    }
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    handleResize();
    setTimeout(handleResize, 120);
    setTimeout(handleResize, 300);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleResize);
  }

  // Fullscreen & landscape lock controls
  updateFullscreenButtons();
  if (fsSupported) {
    elBtnFullscreen.addEventListener('click', () => {
      const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      if (inFs) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
      } else {
        enterLandscapeFullscreen();
      }
    });
    elBtnStartFullscreen.addEventListener('click', enterLandscapeFullscreen);
    elBtnRotateFullscreen.addEventListener('click', enterLandscapeFullscreen);
    document.addEventListener('fullscreenchange', () => {
      updateFullscreenButtons();
      handleResize();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      updateFullscreenButtons();
      handleResize();
    });
  }

  // Android PWA install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandaloneApp() && elBtnInstallApp) {
      elBtnInstallApp.classList.remove('hidden');
    }
  });
  if (elBtnInstallApp) {
    elBtnInstallApp.addEventListener('click', () => {
      if (!deferredInstallPrompt) return;
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      promptEvent.prompt();
      Promise.resolve(promptEvent.userChoice)
        .then((choice) => {
          if (choice && choice.outcome === 'accepted') {
            elBtnInstallApp.classList.add('hidden');
          }
        })
        .catch(() => {});
    });
  }
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (elBtnInstallApp) elBtnInstallApp.classList.add('hidden');
    updateFullscreenButtons();
  });

  // Register Service Worker for offline / installable PWA support
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Start screen button
  elBtnStartFlight.addEventListener('click', () => {
    if (isPortraitBlocked) return;
    game.startAiming();
  });

  // Event wiring
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    if (anyModalOpen() || isPortraitBlocked || game.state === 'ready') return;
    if (e.pointerType === 'touch') {
      enableTouchMode();
      // Ignore top chrome/HUD band so swiping down Android status bar never triggers an accidental lock/flap
      const topSafeY = Math.max(54, renderer.hudClearY);
      if (e.clientY < topSafeY) return;
      e.preventDefault();
      Audio.unlock();
      if (game.state === 'aim_angle' || game.state === 'aim_power') {
        game.handleAction();
      } else if (game.state === 'flying' || game.state === 'launching') {
        if (e.clientX < window.innerWidth * 0.5) {
          activeDivePointers.add(e.pointerId);
          syncDivingState();
        } else {
          game.handleAction();
        }
      }
      return;
    }
    if (e.button === 2) {
      activeDivePointers.add(e.pointerId);
      syncDivingState();
      return;
    }
    if (e.button === 0) {
      game.handleAction();
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (activeDivePointers.delete(e.pointerId)) {
      syncDivingState();
    } else if (e.button === 2) {
      syncDivingState();
    }
  });

  window.addEventListener('pointercancel', (e) => {
    if (activeDivePointers.delete(e.pointerId)) {
      syncDivingState();
    }
  });

  window.addEventListener('blur', clearAllDives);

  // Touch buttons
  elBtnTouchDive.addEventListener('pointerdown', (e) => {
    enableTouchMode();
    if (isPortraitBlocked) return;
    e.preventDefault();
    e.stopPropagation();
    Audio.unlock();
    activeDivePointers.add(e.pointerId);
    if (elBtnTouchDive.setPointerCapture) {
      try { elBtnTouchDive.setPointerCapture(e.pointerId); } catch {}
    }
    syncDivingState();
  });

  const endTouchDive = (e) => {
    if (activeDivePointers.delete(e.pointerId)) {
      syncDivingState();
    }
  };
  elBtnTouchDive.addEventListener('pointerup', endTouchDive);
  elBtnTouchDive.addEventListener('pointercancel', endTouchDive);
  elBtnTouchDive.addEventListener('lostpointercapture', endTouchDive);

  elBtnTouchFlap.addEventListener('pointerdown', (e) => {
    enableTouchMode();
    if (isPortraitBlocked) return;
    e.preventDefault();
    e.stopPropagation();
    Audio.unlock();
    game.handleAction();
  });

  // Aim prompt tap, back button, and dedicated touch action trigger
  elBtnAimBack.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
  elBtnAimBack.addEventListener('click', (e) => {
    e.stopPropagation();
    game.handleCancel();
  });
  elAimPrompt.addEventListener('pointerdown', (e) => {
    if (isPortraitBlocked) return;
    if (e.target === elBtnAimBack || elBtnAimBack.contains(e.target)) return;
    if (e.pointerType === 'touch') enableTouchMode();
    e.preventDefault();
    Audio.unlock();
    game.handleAction();
  });
  elBtnAimAction.addEventListener('pointerdown', (e) => {
    if (isPortraitBlocked) return;
    if (e.pointerType === 'touch') enableTouchMode();
    e.preventDefault();
    e.stopPropagation();
    Audio.unlock();
    game.handleAction();
  });

  const isDiveKey = (code) =>
    code === 'ArrowDown' || code === 'KeyS' || code === 'ShiftLeft' || code === 'ShiftRight';

  window.addEventListener('keydown', (e) => {
    if (isPortraitBlocked) return;
    if (isDiveKey(e.code)) {
      if (!anyModalOpen()) {
        e.preventDefault();
        diveKeyHeld = true;
        syncDivingState();
      }
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (anyModalOpen()) {
        if (!elSummaryModal.classList.contains('hidden') && e.code === 'Enter') {
          e.preventDefault();
          game.resetRun(true);
        }
        return;
      }
      e.preventDefault();
      if (game.state === 'ready') {
        game.startAiming();
      } else {
        game.handleAction();
      }
    } else if (e.code === 'Escape') {
      if (!elCodexModal.classList.contains('hidden')) {
        elCodexModal.classList.add('hidden');
        updateUI('modal');
      } else if (!elHangarModal.classList.contains('hidden')) {
        closeHangar();
      } else if (!elWorkshopModal.classList.contains('hidden')) {
        elWorkshopModal.classList.add('hidden');
        updateUI('modal');
      } else {
        game.handleCancel();
      }
    } else if (e.code === 'KeyR') {
      elWorkshopModal.classList.add('hidden');
      elCodexModal.classList.add('hidden');
      closeHangar();
      clearAllDives();
      game.resetRun(true);
    } else if (e.code === 'KeyM') {
      game.toggleMute();
    } else if (e.code === 'KeyU' && (game.state === 'ready' || game.state === 'aim_angle' || game.state === 'aim_power')) {
      renderUpgradeCards(elWorkshopUpgrades, game);
      elWorkshopModal.classList.remove('hidden');
      updateUI('modal');
    } else if (e.code === 'KeyP' && (game.state === 'ready' || game.state === 'summary' || game.state === 'aim_angle' || game.state === 'aim_power')) {
      openHangar('packs');
    } else if (e.code === 'KeyK') {
      renderCodex(game);
      elCodexModal.classList.remove('hidden');
      updateUI('modal');
    }
  });

  window.addEventListener('keyup', (e) => {
    if (isDiveKey(e.code)) {
      diveKeyHeld = false;
      syncDivingState();
    }
  });

  elBtnMute.addEventListener('click', () => game.toggleMute());
  elBtnRestartHud.addEventListener('click', () => {
    elWorkshopModal.classList.add('hidden');
    elCodexModal.classList.add('hidden');
    closeHangar();
    clearAllDives();
    game.resetRun(true);
  });

  // Hangar (Packs, Skins & Missions)
  elBtnOpenHangar.addEventListener('click', () => openHangar('packs'));
  elBtnSummaryHangar.addEventListener('click', () => openHangar('packs'));
  elBtnCloseHangar.addEventListener('click', closeHangar);
  elHangarModal.addEventListener('click', (e) => {
    if (e.target === elHangarModal) closeHangar();
  });
  elHangarTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      clearFlipTimers();
      if (btn.dataset.tab === 'packs') {
        elPacksView.classList.remove('hidden');
        elPackRevealStage.classList.add('hidden');
      }
      switchHangarTab(btn.dataset.tab);
    });
  });
  elBtnRevealBack.addEventListener('click', () => {
    clearFlipTimers();
    elPackRevealStage.classList.add('hidden');
    elPacksView.classList.remove('hidden');
    renderPacks(game);
  });
  elBtnRevealAgain.addEventListener('click', () => {
    Audio.unlock();
    const res = game.openPack(lastOpenedPackId);
    if (res) showPackReveal(res, game);
  });

  elBtnOpenWorkshop.addEventListener('click', () => {
    renderUpgradeCards(elWorkshopUpgrades, game);
    elWorkshopModal.classList.remove('hidden');
    updateUI('modal');
  });
  elBtnCloseWorkshop.addEventListener('click', () => {
    elWorkshopModal.classList.add('hidden');
    updateUI('modal');
  });
  elWorkshopModal.addEventListener('click', (e) => {
    if (e.target === elWorkshopModal) {
      elWorkshopModal.classList.add('hidden');
      updateUI('modal');
    }
  });
  elBtnResetSave.addEventListener('click', () => {
    if (window.confirm('Wirklich deinen gesamten Spielstand (Spice, Solari, Skins, Planeten, Upgrades, Bestmarke & Kodex) zurücksetzen?')) {
      game.resetSave();
      renderUpgradeCards(elWorkshopUpgrades, game);
      renderUpgradeCards(elSumUpgrades, game);
      renderCodex(game);
      renderPacks(game);
      renderSkins(game);
      renderMissions(game);
      renderPlanetSelector(game);
      updateUI('reset');
    }
  });

  elBtnOpenCodex.addEventListener('click', () => {
    renderCodex(game);
    elCodexModal.classList.remove('hidden');
    updateUI('modal');
  });
  elBtnSummaryCodex.addEventListener('click', () => {
    renderCodex(game);
    elCodexModal.classList.remove('hidden');
    updateUI('modal');
  });
  elBtnCloseCodex.addEventListener('click', () => {
    elCodexModal.classList.add('hidden');
    updateUI('modal');
  });
  elCodexModal.addEventListener('click', (e) => {
    if (e.target === elCodexModal) {
      elCodexModal.classList.add('hidden');
      updateUI('modal');
    }
  });

  elBtnPlayAgain.addEventListener('click', () => {
    elSummaryModal.classList.add('hidden');
    clearAllDives();
    game.resetRun(true);
  });

  // Main animation loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = (now - lastTime) * 0.001;
    lastTime = now;
    game.update(dt);
    renderer.render(game, game.time);
    requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearAllDives();
      Audio.suspend();
    } else {
      lastTime = performance.now();
      Audio.resume();
    }
  });

  game = new Game(updateUI);
  handleResize();
  updateUI('reset');
  requestAnimationFrame(loop);
})();
