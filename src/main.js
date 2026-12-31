(function () {
  const { CONFIG, UPGRADES, CODEX, SKIN_RARITIES, SKINS, CARD_SETS, CARDS, PACKS, MISSION_TEMPLATES, PLANETS, getUpgradeCost, getCardSetById, getSkinById, Game, Renderer, Audio } = window.TG;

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

  // Overlay & buttons
  const elTitleOverlay = document.getElementById('title-overlay');
  const elResourceBar = document.getElementById('resource-bar');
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
  const elHangarResBar = document.getElementById('hangar-res-bar');
  const elHangarCardCount = document.getElementById('hangar-card-count');
  const elHangarSkinCount = document.getElementById('hangar-skin-count');
  const elHangarTabs = Array.from(document.querySelectorAll('.hangar-tab'));
  const elHangarTabPacks = document.getElementById('hangar-tab-packs');
  const elHangarTabCollection = document.getElementById('hangar-tab-collection');
  const elHangarTabSkins = document.getElementById('hangar-tab-skins');
  const elHangarTabMissions = document.getElementById('hangar-tab-missions');
  const elCollectionSets = document.getElementById('collection-sets');
  const elPacksView = document.getElementById('packs-view');
  const elSolariPacksGrid = document.getElementById('solari-packs-grid');
  const elPlanetPacksGrid = document.getElementById('planet-packs-grid');
  const elPackRevealStage = document.getElementById('pack-reveal-stage');
  const elRevealTitle = document.getElementById('reveal-title');
  const elRevealSub = document.getElementById('reveal-sub');
  const elRevealCardsRow = document.getElementById('reveal-cards-row');
  const elRevealSetUnlock = document.getElementById('reveal-set-unlock');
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
    return PACKS.some((p) => (typeof game.canAffordPack === 'function' ? game.canAffordPack(p.id) : (game.save.solari || 0) >= p.cost));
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

  function renderHangarResources(game) {
    if (!elHangarResBar) return;
    const res = (game.save && game.save.resources) || { caladan: 0, giedi: 0, salusa: 0 };
    const items = [
      { key: 'caladan', icon: '💧', accent: '#38bdf8' },
      { key: 'giedi', icon: '⬢', accent: '#f87171' },
      { key: 'salusa', icon: '🜂', accent: '#fb923c' }
    ];
    elHangarResBar.innerHTML = items
      .map((i) => `<span class="hangar-res-chip" style="--res-accent:${i.accent}">${i.icon} <strong>${res[i.key] || 0}</strong></span>`)
      .join('');
    if (elHangarCardCount) {
      const ownedCards = Array.isArray(game.save.ownedCards) ? game.save.ownedCards.length : 0;
      elHangarCardCount.textContent = `${ownedCards}/${CARDS.length}`;
    }
  }

  function switchHangarTab(tabName) {
    elHangarTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    elHangarTabPacks.classList.toggle('hidden', tabName !== 'packs');
    if (elHangarTabCollection) elHangarTabCollection.classList.toggle('hidden', tabName !== 'collection');
    elHangarTabSkins.classList.toggle('hidden', tabName !== 'skins');
    elHangarTabMissions.classList.toggle('hidden', tabName !== 'missions');
    if (game) {
      renderHangarResources(game);
      if (tabName === 'packs') renderPacks(game);
      if (tabName === 'collection') renderCollection(game);
      if (tabName === 'skins') renderSkins(game);
      if (tabName === 'missions') renderMissions(game);
    }
  }

  function _buildPackCard(pack, game) {
    const canBuy = game.canAffordPack(pack.id);
    const cur = pack.currency || 'solari';
    const curIcon = pack.currencyIcon || '◉';
    const isPlanet = cur !== 'solari';
    const card = document.createElement('div');
    card.className = 'pack-card' + (isPlanet ? ' planet-pack' : '') + (canBuy ? ' affordable' : '');
    card.style.setProperty('--pack-accent', pack.accent);
    const odds = pack.odds || {};
    const dOdds = pack.directSkinOdds || {};
    const directPct = Math.round((pack.directSkinChance || 0) * 100);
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
        ${
          directPct > 0
            ? `<div class="pack-direct-tag">⚡ ${directPct}% Direkt-Skin (✦ ${Math.round((dOdds.mythic || 0) * 100)}% Mythisch)</div>`
            : ''
        }
      </div>
      <button class="pack-buy-btn currency-${cur}" type="button" ${canBuy ? '' : 'disabled'}>
        ${canBuy ? `ÖFFNEN • ${curIcon} ${pack.cost}` : `BENÖTIGT ${curIcon} ${pack.cost}`}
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
    return card;
  }

  function renderPacks(game) {
    renderHangarResources(game);
    if (elSolariPacksGrid) {
      elSolariPacksGrid.innerHTML = '';
      PACKS.filter((p) => (p.currency || 'solari') === 'solari').forEach((pack) => {
        elSolariPacksGrid.appendChild(_buildPackCard(pack, game));
      });
    }
    if (elPlanetPacksGrid) {
      elPlanetPacksGrid.innerHTML = '';
      PACKS.filter((p) => (p.currency || 'solari') !== 'solari').forEach((pack) => {
        elPlanetPacksGrid.appendChild(_buildPackCard(pack, game));
      });
    }
  }

  function showPackReveal(result, game) {
    clearFlipTimers();
    renderHangarResources(game);
    elPacksView.classList.add('hidden');
    elPackRevealStage.classList.remove('hidden');
    elRevealTitle.textContent = `${result.pack.icon} ${result.pack.name} geöffnet!`;
    elRevealSub.textContent = 'Tippe auf eine Karte, um sie sofort umzudrehen.';
    elRevealCardsRow.innerHTML = '';
    if (elRevealSetUnlock) {
      elRevealSetUnlock.innerHTML = '';
      elRevealSetUnlock.classList.add('hidden');
    }
    elRevealSummary.classList.add('hidden');

    const curIcon = result.pack.currencyIcon || '◉';
    const canBuyAgain = game.canAffordPack(result.pack.id);
    elBtnRevealAgain.disabled = !canBuyAgain;
    elBtnRevealAgain.textContent = canBuyAgain
      ? `Nochmal öffnen (${curIcon} ${result.pack.cost})`
      : `Zu wenig ${curIcon} (${curIcon} ${result.pack.cost})`;

    const updateEquipButtons = () => {
      elPackRevealStage.querySelectorAll('.reveal-equip-btn').forEach((btn) => {
        const sid = btn.dataset.skinId;
        const equipped = game.save.equippedSkin === sid;
        btn.classList.toggle('equipped', equipped);
        btn.textContent = equipped ? '✓ AUSGERÜSTET' : 'AUSRÜSTEN';
        btn.disabled = equipped;
      });
    };

    result.cards.forEach((entry, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'flip-card';

      if (entry.entryType === 'skin') {
        const skin = entry.skin;
        const isMythic = skin.rarity === 'mythic';
        const statusLabel =
          entry.status === 'new'
            ? isMythic
              ? '✦ MYTHISCHER SKIN!'
              : '⚡ DIREKT-SKIN!'
            : entry.status === 'foil'
              ? `★ FOIL! +${entry.refund} ◉`
              : `DUPLIKAT +${entry.refund} ◉`;
        const isEquipped = game.save.equippedSkin === skin.id;

        wrap.innerHTML = `
          <div class="flip-card-inner">
            <div class="flip-card-face flip-card-back">
              <div class="flip-card-back-emblem">${result.pack.icon}</div>
              <div class="flip-card-back-label">DIREKT-DROP</div>
            </div>
            <div class="flip-card-face flip-card-front rarity-${skin.rarity}${entry.isFoil ? ' is-foil' : ''}">
              <span class="card-status-badge ${entry.status === 'new' ? 'direct-skin' : entry.status}">${statusLabel}</span>
              <canvas class="reveal-skin-canvas"></canvas>
              <div>
                <div class="reveal-skin-name">${skin.name}</div>
                <div class="reveal-skin-meta">
                  <span style="color:${entry.rarityInfo.color}">${entry.rarityInfo.label}</span>
                  <span>${skin.house}</span>
                </div>
              </div>
              <button class="reveal-equip-btn${isEquipped ? ' equipped' : ''}" type="button" data-skin-id="${skin.id}" ${isEquipped ? 'disabled' : ''}>
                ${isEquipped ? '✓ AUSGERÜSTET' : 'AUSRÜSTEN'}
              </button>
            </div>
          </div>
        `;
        const previewCanvas = wrap.querySelector('.reveal-skin-canvas');
        Renderer.drawSkinPreview(previewCanvas, skin, entry.isFoil, false);

        const equipBtn = wrap.querySelector('.reveal-equip-btn');
        equipBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (game.equipSkin(skin.id)) {
            updateEquipButtons();
            renderSkins(game);
            renderCollection(game);
          }
        });
      } else {
        const c = entry.card;
        const set = getCardSetById(c.setId);
        const prog = set ? game.getSetProgress(set.id) : { owned: 0, total: 4 };
        const statusLabel =
          entry.status === 'new'
            ? 'NEU!'
            : entry.status === 'foil'
              ? `★ FOIL! +${entry.refund} ◉`
              : `DUPLIKAT +${entry.refund} ◉`;

        wrap.innerHTML = `
          <div class="flip-card-inner">
            <div class="flip-card-face flip-card-back">
              <div class="flip-card-back-emblem">${result.pack.icon}</div>
              <div class="flip-card-back-label">DUNE-KARTE</div>
            </div>
            <div class="flip-card-face flip-card-front rarity-${c.rarity}${entry.isFoil ? ' is-foil' : ''}">
              <span class="card-status-badge ${entry.status}">${statusLabel}</span>
              <canvas class="reveal-card-canvas"></canvas>
              <div>
                <div class="reveal-skin-name">${c.name}</div>
                <div class="reveal-skin-meta">
                  <span style="color:${entry.rarityInfo.color}">${entry.rarityInfo.label}</span>
                  <span>${c.kind}</span>
                </div>
              </div>
              <div class="reveal-card-kind">${set ? `${set.icon} ${set.name} • ${prog.owned}/${prog.total}` : c.kind}</div>
            </div>
          </div>
        `;
        const artCanvas = wrap.querySelector('.reveal-card-canvas');
        Renderer.drawCardArt(artCanvas, c, entry.isFoil, false);
      }

      const flipCard = () => {
        if (!wrap.classList.contains('flipped')) {
          wrap.classList.add('flipped');
          Audio.playCardFlip();
        }
      };
      wrap.addEventListener('click', flipCard);
      elRevealCardsRow.appendChild(wrap);

      const tId = setTimeout(flipCard, 200 + idx * 240);
      flipTimers.push(tId);
    });

    // Show Set-Completion Skin unlock celebration banner!
    if (elRevealSetUnlock && Array.isArray(result.unlockedSets) && result.unlockedSets.length > 0) {
      result.unlockedSets.forEach((u) => {
        const isEquipped = game.save.equippedSkin === u.skin.id;
        const banner = document.createElement('div');
        banner.className = 'reveal-set-banner';
        banner.innerHTML = `
          <div class="reveal-set-banner-text">
            <strong>🎉 SET KOMPLETT: ${u.set.icon} ${u.set.name}!</strong>
            <span>Skin freigeschaltet: <b>${u.skin.name}</b>${u.isFoil ? ' ★ FOIL' : ''}${u.bonusSolari > 0 ? ` • +${u.bonusSolari} ◉` : ''}</span>
          </div>
          <button class="reveal-equip-btn${isEquipped ? ' equipped' : ''}" type="button" data-skin-id="${u.skin.id}" ${isEquipped ? 'disabled' : ''}>
            ${isEquipped ? '✓ AUSGERÜSTET' : 'AUSRÜSTEN'}
          </button>
        `;
        const bBtn = banner.querySelector('.reveal-equip-btn');
        bBtn.addEventListener('click', () => {
          if (game.equipSkin(u.skin.id)) {
            updateEquipButtons();
            renderSkins(game);
            renderCollection(game);
          }
        });
        elRevealSetUnlock.appendChild(banner);
      });
      elRevealSetUnlock.classList.remove('hidden');
    }

    const newCount = result.cards.filter((c) => c.status === 'new').length;
    const foilCount = result.cards.filter((c) => c.status === 'foil').length;
    const parts = [];
    if (newCount > 0) parts.push(`${newCount}× neu`);
    if (foilCount > 0) parts.push(`${foilCount}× Foil-Upgrade`);
    if (result.setBonusSolari > 0) parts.push(`+${result.setBonusSolari} ◉ Set-Bonus`);
    if (result.totalRefund > 0) parts.push(`+◉ ${result.totalRefund} erstattet`);
    if (parts.length > 0) {
      elRevealSummary.textContent = parts.join(' • ');
      elRevealSummary.classList.remove('hidden');
    }

    renderPacks(game);
    renderCollection(game);
    renderSkins(game);
  }

  function renderCollection(game) {
    if (!elCollectionSets) return;
    elCollectionSets.innerHTML = '';
    const ownedCards = Array.isArray(game.save.ownedCards) ? game.save.ownedCards.length : 0;
    if (elHangarCardCount) elHangarCardCount.textContent = `${ownedCards}/${CARDS.length}`;

    CARD_SETS.forEach((set) => {
      const prog = game.getSetProgress(set.id);
      const rewardSkin = getSkinById(set.rewardSkinId);
      const pct = prog.total > 0 ? Math.round((prog.owned / prog.total) * 100) : 0;
      const isEquipped = rewardSkin && game.save.equippedSkin === rewardSkin.id;

      const block = document.createElement('div');
      block.className = 'set-block' + (prog.completed ? ' completed' : '');
      block.style.setProperty('--set-accent', set.accent);

      block.innerHTML = `
        <div class="set-block-head">
          <div class="set-block-title">
            <span class="set-icon">${set.icon}</span>
            <div>
              <strong>${set.name}</strong>
              <span class="set-progress-text">${prog.owned}/${prog.total} Karten${prog.foil > 0 ? ` • ${prog.foil}★` : ''}${prog.completed ? ' • ✓ KOMPLETT!' : ''}</span>
              <div class="set-progress-track"><div class="set-progress-fill" style="width:${pct}%"></div></div>
            </div>
          </div>
          <div class="set-reward-chip">
            <canvas class="set-reward-canvas"></canvas>
            <div>
              <div style="font-weight:900;font-size:10.5px;">${rewardSkin ? rewardSkin.name : ''}</div>
              <div style="font-size:9.5px;color:var(--muted);">${prog.skinUnlocked ? 'Freigeschaltet!' : 'Belohnung bei 4/4 (+40 ◉)'}</div>
            </div>
            ${
              prog.skinUnlocked && rewardSkin
                ? `<button class="skin-equip-btn${isEquipped ? ' equipped' : ''}" type="button" data-skin-id="${rewardSkin.id}" ${isEquipped ? 'disabled' : ''}>${isEquipped ? '✓ AKTIV' : 'AUSRÜSTEN'}</button>`
                : ''
            }
          </div>
        </div>
        <div class="set-cards-row"></div>
      `;

      const rewardCanvas = block.querySelector('.set-reward-canvas');
      if (rewardSkin) {
        Renderer.drawSkinPreview(rewardCanvas, rewardSkin, game.isSkinFoil(rewardSkin.id), !prog.skinUnlocked);
      }
      const eqBtn = block.querySelector('.skin-equip-btn');
      if (eqBtn && rewardSkin && !isEquipped) {
        eqBtn.addEventListener('click', () => {
          if (game.equipSkin(rewardSkin.id)) {
            renderCollection(game);
            renderSkins(game);
          }
        });
      }

      const row = block.querySelector('.set-cards-row');
      CARDS.filter((c) => c.setId === set.id).forEach((card) => {
        const owned = game.isCardOwned(card.id);
        const isFoil = owned && game.isCardFoil(card.id);
        const rInfo = SKIN_RARITIES[card.rarity] || SKIN_RARITIES.common;
        const el = document.createElement('div');
        el.className = 'album-card rarity-' + card.rarity + (owned ? ' owned' : ' locked') + (isFoil ? ' is-foil' : '');
        el.innerHTML = `
          <canvas class="album-card-canvas"></canvas>
          <div class="album-card-meta">
            <span style="color:${rInfo.color}">${rInfo.label}</span>
            <span>${isFoil ? '★ ' : ''}${card.kind}</span>
          </div>
          <div class="album-card-name" title="${owned ? card.name : 'Unbekannte Karte'}">${owned ? card.name : '???'}</div>
          <div class="album-card-quote">${owned ? `„${card.quote}“` : 'In Packs entdecken'}</div>
        `;
        Renderer.drawCardArt(el.querySelector('.album-card-canvas'), card, isFoil, !owned);
        row.appendChild(el);
      });

      elCollectionSets.appendChild(block);
    });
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
      const set = skin.setId ? getCardSetById(skin.setId) : null;
      const setProg = set ? game.getSetProgress(set.id) : null;

      let unlockHint = 'Starter-Thopter';
      let lockBtnLabel = '🔒 GESPERRT';
      if (skin.unlockType === 'set' && set && setProg) {
        unlockHint = `📖 Set: ${set.name} (${setProg.owned}/${setProg.total})`;
        lockBtnLabel = `📖 SET ${setProg.owned}/${setProg.total}`;
      } else if (skin.unlockType === 'direct') {
        unlockHint =
          skin.rarity === 'mythic'
            ? '✦ Sehr seltener Mythisch-Direkt-Drop!'
            : `⚡ Direkt-Drop in Packs (${rInfo.label})`;
        lockBtnLabel = skin.rarity === 'mythic' ? '✦ MYTHISCH' : '⚡ DIREKT-DROP';
      }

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
          <div class="skin-name">${owned ? skin.name : skin.unlockType === 'direct' ? 'Geheimer Direkt-Skin' : skin.name}</div>
          <div class="skin-house">${skin.house}</div>
          ${owned ? `<div class="skin-desc">${skin.desc}</div>` : `<div class="skin-unlock-hint${skin.rarity === 'mythic' ? ' mythic' : ''}">${unlockHint}</div>`}
        </div>
        <button class="skin-equip-btn${equipped ? ' equipped' : ''}" type="button" ${!owned || equipped ? 'disabled' : ''}>
          ${equipped ? '✓ AKTIV' : owned ? 'AUSRÜSTEN' : lockBtnLabel}
        </button>
      `;

      const preview = card.querySelector('.skin-preview-canvas');
      Renderer.drawSkinPreview(preview, skin, isFoil, !owned);

      if (owned && !equipped) {
        card.querySelector('.skin-equip-btn').addEventListener('click', () => {
          if (game.equipSkin(skin.id)) {
            renderSkins(game);
            renderCollection(game);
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

  function renderResourceBar(game) {
    if (!elResourceBar) return;
    const res = (game.save && game.save.resources) || { caladan: 0, giedi: 0, salusa: 0 };
    const items = [
      { key: 'caladan', icon: '💧', label: 'Wasser-Kristalle (Caladan-Bonuswelt)', accent: '#38bdf8' },
      { key: 'giedi', icon: '⬢', label: 'Harkonnen-Erz (Giedi-Prime-Bonuswelt)', accent: '#f87171' },
      { key: 'salusa', icon: '🜂', label: 'Imperiale Siegel (Salusa-Bonuswelt)', accent: '#fb923c' }
    ];
    elResourceBar.innerHTML = items
      .map(
        (item) =>
          `<span class="resource-pill" style="--res-accent:${item.accent}" title="${item.label}"><span>${item.icon}</span><strong>${res[item.key] || 0}</strong></span>`
      )
      .join('');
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

    const dynamoReq = typeof game.getDynamoRequirement === 'function' ? game.getDynamoRequirement() : 1.0;
    const dynamoPct = Number.isFinite(dynamoReq)
      ? Math.max(0, Math.min(100, Math.round(((game.flapDynamo || 0) / dynamoReq) * 100)))
      : 0;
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

    // Biome & Storm bar (or finite Bonus Stage progress toward Return Portal!)
    const biome = game.terrain.getBiome(game.distance);
    const activePlanet = game.getCurrentPlanet ? game.getCurrentPlanet() : PLANETS[0];
    const isReady = game.state === 'ready';
    const isAiming = game.state === 'aim_angle' || game.state === 'aim_power';
    const isPreFlight = isReady || isAiming;
    const stormGapMeters = Math.max(0, Math.round((game.player.x - game.stormX) / CONFIG.PIXELS_PER_METER));

    if (game.inBonusStage && game.bonusStageLength > 0) {
      const stageDist = Math.max(0, Math.min(game.bonusStageLength, game.bonusStageDistMeters || 0));
      const stagePct = Math.max(0, Math.min(100, (stageDist / game.bonusStageLength) * 100));
      elBiome.textContent = `${activePlanet.icon} ${activePlanet.name} (BONUS)`;
      elStormGap.textContent = game.state === 'warp' ? 'WARP...' : `Ziel: ${stageDist}/${game.bonusStageLength} m`;
      elStormFill.style.width = `${stagePct}%`;
      elStormPlayerPin.style.left = `${stagePct}%`;
      elStormBestPin.style.display = 'none';
      elStormVignette.style.opacity = '0';
      elStormWarning.classList.add('hidden');
    } else {
      elBiome.textContent = `${activePlanet.icon} ${biome.name}`;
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

      // Storm vignette & warning (Arrakis only)
      if (!isPreFlight && game.state !== 'summary' && game.state !== 'warp' && game.altitudePx <= 600 && stormGapMeters < 48) {
        const intensity = Math.max(0, Math.min(1, 1 - stormGapMeters / 48));
        elStormVignette.style.opacity = String(intensity * 0.9);
        elStormWarning.classList.remove('hidden');
      } else {
        elStormVignette.style.opacity = '0';
        elStormWarning.classList.add('hidden');
      }
    }

    // Active buffs
    elBuffTrance.classList.toggle('hidden', game.spiceTranceTimer <= 0 || game.state === 'warp');
    elBuffWorm.classList.toggle('hidden', game.state !== 'worm_ride');
    elBuffCarryall.classList.toggle('hidden', game.state !== 'carryall_swing');
    elBuffSpecial.classList.toggle('hidden', !game.inSpecialZone || game.inBonusStage || isPreFlight || game.state === 'summary' || game.state === 'warp');
    if (elBuffAltitude) {
      const alt = game.altitudeMeters || 0;
      const showAlt = game.state === 'flying' && !game.inBonusStage && alt >= 80;
      elBuffAltitude.classList.toggle('hidden', !showAlt);
      if (showAlt) {
        const isSpacefold = alt >= 480;
        const isHighOrbit = !isSpacefold && alt >= 380;
        const isLowOrbit = !isSpacefold && !isHighOrbit && alt >= 270;
        const isMeso = !isSpacefold && !isHighOrbit && !isLowOrbit && alt >= 170;
        elBuffAltitude.classList.toggle('is-orbit', isSpacefold);
        elBuffAltitude.classList.toggle('is-high-orbit', isHighOrbit);
        elBuffAltitude.classList.toggle('is-low-orbit', isLowOrbit);
        elBuffAltitude.classList.toggle('is-upper', isMeso);
        elBuffAltitude.textContent = isSpacefold
          ? `✦ RAUMFALTUNGS-GÜRTEL • ${alt} m`
          : isHighOrbit
            ? `🌙 HOHER ORBIT • ${alt} m`
            : isLowOrbit
              ? `🛰 NIEDERER ORBIT • ${alt} m`
              : isMeso
                ? `⚔ MESOSPHÄRE • ${alt} m`
                : `🌌 STRATOSPHÄRE • ${alt} m`;
      }
    }
    elBuffDive.classList.toggle('hidden', !(game.isDiving && game.state === 'flying'));

    // Touch controls visibility & state (Ground-Duty Dynamo — no Takt-Impuls)
    const showTouch =
      isTouch &&
      !isPortraitBlocked &&
      !anyModalOpen() &&
      (game.state === 'flying' || game.state === 'launching');
    elTouchControls.classList.toggle('hidden', !showTouch);
    elBtnTouchDive.classList.toggle('is-active', game.isDiving);
    elBtnTouchFlap.classList.toggle('is-depleted', game.flapsRemaining <= 0);

    if (game.flapsRemaining === 0 && game.state === 'flying') {
      elTouchFlapMeta.textContent =
        game.dynamoRefillsThisRun < game.maxDynamoRefills
          ? `AM BODEN LADEN (${game.dynamoRefillsThisRun}/${game.maxDynamoRefills})`
          : `LEER (${game.maxDynamoRefills}/${game.maxDynamoRefills})`;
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
    if (elHangarCardCount) {
      const ownedCardsCount = Array.isArray(game.save.ownedCards) ? game.save.ownedCards.length : 0;
      elHangarCardCount.textContent = `${ownedCardsCount}/${CARDS.length}`;
    }
    elBadgeUpgradeAvail.classList.toggle('hidden', !hasAffordableUpgrade(game));
    elCodexCounter.textContent = `${game.save.codex.length}/${CODEX.length}`;

    if (reason === 'summary') {
      const endLabels = {
        rock: 'AM BASALT-FELS ZERSCHELLT',
        harvester: 'AM SPICE-HARVESTER ZERSCHELLT',
        drone: 'VON HARKONNEN-DROHNE ABGESCHOSSEN',
        frigate: '💥 VON EINER HARKONNEN-FREGATTE ZERSTÖRT!',
        sardaukar: '💥 VOM SARDAUKAR-KREUZER ZERSTÖRT!',
        ocean: '🌊 IM OZEAN VON CALADAN VERSUNKEN!',
        reef: '💥 AN EINEM RIFF ZERSCHELLT!',
        lava: '🔥 IN EINER LAVA-SPALTE AUF SALUSA VERGLÜHT!',
        quicksand: 'IM TREIBSAND VERSUNKEN',
        stalled: 'IM DÜNENSAND LIEGEN GEBLIEBEN',
        storm: 'VOM STURM VERSCHLUCKT'
      };
      elSummaryEyebrow.textContent = endLabels[game.endReason] || 'VOM STURM VERSCHLUCKT';
      elSummaryRecord.classList.toggle('hidden', !game.isNewRecord);
      if (elSummaryAltitudeNote) {
        const parts = [`Max. Höhe: ${game.maxAltitudeMeters || 0} m`];
        if (game.warpsThisRun > 0) parts.push(`${game.warpsThisRun}× Highliner-Warp`);
        const br = game.bonusResourcesThisRun || {};
        const resParts = [];
        if (br.caladan > 0) resParts.push(`💧 +${br.caladan}`);
        if (br.giedi > 0) resParts.push(`⬢ +${br.giedi}`);
        if (br.salusa > 0) resParts.push(`🜂 +${br.salusa}`);
        if (resParts.length > 0) parts.push(resParts.join('  '));
        elSummaryAltitudeNote.textContent = parts.join(' • ');
      }
      elSumDist.textContent = `${Math.round(game.distance)} m`;
      elSumBest.textContent = `${Math.round(game.save.bestDistance)} m`;
      elSumSpeed.textContent = `${Math.round(game.maxSpeedKmh)} km/h`;
      elSumCombo.textContent = `x${game.bestCombo}`;
      elSumSpiceRun.textContent = `+${game.spiceThisRun} ✦`;
      if (elSumSolariRun) elSumSolariRun.textContent = `+${game.solariThisRun || 0} ◉`;
      renderSummaryMissions(game);
      renderUpgradeCards(elSumUpgrades, game);
      renderResourceBar(game);
      renderHangarResources(game);
      elSummaryModal.classList.remove('hidden');
      elTouchControls.classList.add('hidden');
    } else if (reason === 'reset') {
      elSummaryModal.classList.add('hidden');
      renderUpgradeCards(elWorkshopUpgrades, game);
      renderCodex(game);
      renderPacks(game);
      renderCollection(game);
      renderSkins(game);
      renderMissions(game);
      renderResourceBar(game);
    } else if (reason === 'planet' || reason === 'warp' || reason === 'save' || reason === 'pack') {
      renderResourceBar(game);
      renderHangarResources(game);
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
      renderCollection(game);
      renderSkins(game);
      renderMissions(game);
      renderResourceBar(game);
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
