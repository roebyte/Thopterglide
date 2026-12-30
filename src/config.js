(function () {
  window.TG = window.TG || {};

  const CONFIG = {
    SAVE_KEY: 'thopter_glide_save_v1',
    PIXELS_PER_METER: 12,
    GRAVITY: 580,
    LAUNCH_X: 0,
    STORM_START_X: -290,
    BASE_LAUNCH_MIN: 520,
    BASE_LAUNCH_MAX: 960,
    AIR_DRAG_X: 0.00024,
    AIR_DRAG_Y: 0.00030,
    COMBO_WINDOW: 4.5,
    SPICE_TRANCE_DURATION: 2.35,
    WORM_RIDE_DURATION: 2.15,
    CARRYALL_HOOK_DURATION: 0.56,
    MIN_ANGLE_DEG: 10,
    MAX_ANGLE_DEG: 56,
    AIM_ANGLE_SPEED: 1.55,
    AIM_POWER_SPEED: 2.15,
    STORM_BASE_SPEED: 48,
    CHUNK_SIZE: 2600,
    FLAP_RECHARGE_NEEDED: 3,
    SPECIAL_ZONE_INTERVAL: 8,
    SPEED_TO_KMH: 0.24
  };

  // Smoothly interpolated biomes keyed by distance in meters
  const BIOMES = [
    {
      at: 0,
      name: 'Erg von Arrakeen',
      skyTop: [204, 134, 68],
      skyMid: [238, 178, 102],
      skyBottom: [250, 214, 152],
      sunColor: [255, 244, 200],
      sunGlow: [255, 198, 102],
      ridge1: [198, 132, 72],
      ridge2: [164, 98, 48],
      ridge3: [128, 70, 32],
      sandTop: [241, 186, 110],
      sandMid: [212, 141, 66],
      sandDeep: [132, 74, 28],
      crest: [255, 224, 162],
      stars: 0.0,
      moonAlpha: 0.16
    },
    {
      at: 800,
      name: 'Gewürzbecken',
      skyTop: [148, 74, 96],
      skyMid: [224, 128, 86],
      skyBottom: [244, 174, 124],
      sunColor: [255, 226, 188],
      sunGlow: [224, 122, 162],
      ridge1: [162, 88, 86],
      ridge2: [126, 62, 68],
      ridge3: [88, 38, 46],
      sandTop: [228, 152, 98],
      sandMid: [190, 108, 66],
      sandDeep: [108, 52, 34],
      crest: [255, 202, 156],
      stars: 0.18,
      moonAlpha: 0.35
    },
    {
      at: 1800,
      name: 'Schildwall-Schluchten',
      skyTop: [74, 52, 76],
      skyMid: [168, 86, 64],
      skyBottom: [226, 134, 78],
      sunColor: [255, 198, 126],
      sunGlow: [234, 102, 54],
      ridge1: [110, 66, 62],
      ridge2: [78, 46, 48],
      ridge3: [50, 28, 32],
      sandTop: [204, 124, 74],
      sandMid: [158, 84, 46],
      sandDeep: [82, 38, 22],
      crest: [248, 178, 118],
      stars: 0.55,
      moonAlpha: 0.65
    },
    {
      at: 3000,
      name: 'Die Tiefe Wüste (Bled)',
      skyTop: [28, 20, 48],
      skyMid: [102, 38, 58],
      skyBottom: [188, 72, 48],
      sunColor: [255, 146, 94],
      sunGlow: [220, 56, 46],
      ridge1: [76, 38, 52],
      ridge2: [52, 24, 38],
      ridge3: [30, 14, 24],
      sandTop: [184, 96, 62],
      sandMid: [130, 58, 36],
      sandDeep: [60, 24, 18],
      crest: [246, 148, 96],
      stars: 0.92,
      moonAlpha: 0.95
    }
  ];

  // Upgrade catalog (balanced for rewarding multi-run progression)
  const UPGRADES = [
    {
      id: 'booster',
      name: 'Not-Impuls-Triebwerk',
      icon: '🔥',
      desc: 'Stärkerer Startschub & größeres goldenes „Perfekte Zündung“-Fenster.',
      maxLevel: 5,
      costs: [60, 160, 360, 720, 1300]
    },
    {
      id: 'wings',
      name: 'Libellen-Flügel',
      icon: '🪽',
      desc: 'Besserer Auftrieb beim Gleiten und weniger Luftwiderstand in der Höhe.',
      maxLevel: 5,
      costs: [55, 150, 340, 680, 1250]
    },
    {
      id: 'skids',
      name: 'Gleit-Rumpf',
      icon: '🛷',
      desc: 'Polierter Wüsten-Bauchpanzer: schnelleres Bauch-Rutschen bergab, stärkere Rampen & weniger Treibsand-Bremsung.',
      maxLevel: 5,
      costs: [55, 145, 330, 660, 1200]
    },
    {
      id: 'flaps',
      name: 'Not-Flügelschlag',
      icon: '⚡',
      desc: 'Mehr maximale Flügelschläge im Flug. Rutschen, Sturzflüge, Jetstreams, Windzellen & der Takt-Impuls laden sie wieder auf!',
      maxLevel: 4,
      costs: [95, 260, 580, 1150]
    },
    {
      id: 'shield',
      name: 'Holtzman-Startschild',
      icon: '🛡',
      desc: 'Starte jeden Flug mit einem Schild, der Felsen, Harvester-Flanken & Drohnen in Boosts verwandelt.',
      maxLevel: 3,
      costs: [120, 340, 780]
    }
  ];

  // All 16 discoverable Arrakis Codex entries
  const CODEX = [
    {
      id: 'drum_sand',
      name: 'Trommelsand-Düne',
      category: 'slide',
      icon: '🥁',
      color: '#fbbf24',
      shortDesc: 'Resonanter Wüstensand: Gibt beim Rutschen kräftigen Bass-Schub nach vorn und lockt in der Ferne einen Sandwurm an!'
    },
    {
      id: 'spice_field',
      name: 'Gewürzfeld',
      category: 'slide',
      icon: '✧',
      color: '#c084fc',
      shortDesc: 'Glitzernde Melange-Adern direkt auf dem Dünensand! Rutsche oder streife flach darüber, um kostbares Spice abzuschöpfen.'
    },
    {
      id: 'quicksand',
      name: 'Treibsand-Senke',
      category: 'hazard',
      icon: '🌀',
      color: '#d97706',
      shortDesc: 'Tückische Falle in Tälern: Ohne Schwung oder Flügelschlag versinkst du darin und der Flug ist vorbei!'
    },
    {
      id: 'sandworm',
      name: 'Shai-Hulud',
      category: 'special',
      icon: '🪱',
      color: '#f59e0b',
      shortDesc: 'Seltener Riesenwurm in 4 Größen: Jungwurm, Sandwurm, Großer Shai-Hulud & legendärer Riesenwurm. Lädt +1 Flügelschlag beim Aufspringen!'
    },
    {
      id: 'colossal_worm',
      name: 'Der Alte Mann',
      category: 'special',
      icon: '👑',
      color: '#fde047',
      shortDesc: 'Extrem seltener, bildschirmfüllender Riesenwurm! Trägt dich über 7 Sekunden lang in rasender Fahrt durch die Tiefe Wüste.'
    },
    {
      id: 'harvester',
      name: 'Spice-Harvester',
      category: 'special',
      icon: '🚜',
      color: '#f97316',
      shortDesc: 'Gigantische Erntemaschine! Von OBEN drauf bouncen = riesiger Turbinen-Sprung + 1 Flügelschlag. Seitlich droht Totalschaden!'
    },
    {
      id: 'jetstream',
      name: 'Coriolis-Jetstream',
      category: 'boost',
      icon: '💨',
      color: '#38bdf8',
      shortDesc: 'Rasender Höhen-Windtunnel in der Luft: Beschleunigt deinen Thopter massiv nach vorn und lädt den Flügel-Dynamo!'
    },
    {
      id: 'wind_cell',
      name: 'Wind-Kondensator',
      category: 'boost',
      icon: '🔋',
      color: '#34d399',
      shortDesc: 'Fremen-Energiezelle im Aufwind: Füllt den Flügel-Dynamo um über 50 % auf und gibt sofort Extra-Tempo!'
    },
    {
      id: 'geyser',
      name: 'Spice-Geysir',
      category: 'boost',
      icon: '💜',
      color: '#a855f7',
      shortDesc: 'Gewürz-Eruption aus der Tiefe! Katapultiert dich hoch hinauf und gewährt kurze Spice-Trance.'
    },
    {
      id: 'thumper',
      name: 'Fremen-Klopfer',
      category: 'special',
      icon: '🥁',
      color: '#fbbf24',
      shortDesc: 'Schleudert dich mit Druckwelle in den Himmel und lockt zuverlässig einen Sandwurm direkt in deine Landezone!'
    },
    {
      id: 'thermal',
      name: 'Thermik-Aufwind',
      category: 'boost',
      icon: '🌬',
      color: '#fde68a',
      shortDesc: 'Aufsteigende Wüstenluft in hohen Säulen. Trägt deinen Thopter kraftvoll zurück auf Reiseflughöhe.'
    },
    {
      id: 'carryall',
      name: 'Carryall-Transporter',
      category: 'special',
      icon: '🚁',
      color: '#38bdf8',
      shortDesc: 'Flieg in seinen blauen Zugstrahl: Er hakt dich kurz ein und schleudert dich mit Hochtempo weiter!'
    },
    {
      id: 'mine',
      name: 'Impuls-Mine',
      category: 'boost',
      icon: '💥',
      color: '#ef4444',
      shortDesc: 'Seismische Harkonnen-Ladung. Die Druckwelle ist ruppig, aber ein fantastischer Not-Katapult!'
    },
    {
      id: 'rock',
      name: 'Basalt-Felsnadel',
      category: 'hazard',
      icon: '🪨',
      color: '#9ca3af',
      shortDesc: 'Tödlicher Wüstenfels! Ohne Holtzman-Schild oder Wurm-Ritt endet dein Flug sofort am Basalt.'
    },
    {
      id: 'drone',
      name: 'Harkonnen-Drohne',
      category: 'hazard',
      icon: '🤖',
      color: '#f87171',
      shortDesc: 'Von vorn verpasst dir ihr EMP-Strahl einen starken Bremsschock! Von OBEN kannst du sie zerschmettern und abprallen.'
    },
    {
      id: 'shield_pickup',
      name: 'Holtzman-Zelle',
      category: 'special',
      icon: '🛡',
      color: '#22d3ee',
      shortDesc: 'Lädt deinen kinetischen Schild auf. Verwandelt Felsen, Harvester-Flanken & Drohnen in Abprall-Boosts!'
    }
  ];

  function defaultSave() {
    return {
      spice: 0,
      bestDistance: 0,
      totalRuns: 0,
      upgrades: {
        booster: 0,
        wings: 0,
        skids: 0,
        flaps: 0,
        shield: 0
      },
      codex: [],
      muted: false
    };
  }

  function loadSave() {
    const base = defaultSave();
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        spice: Math.max(0, Number(parsed.spice) || 0),
        bestDistance: Math.max(0, Number(parsed.bestDistance) || 0),
        totalRuns: Math.max(0, Number(parsed.totalRuns) || 0),
        upgrades: Object.assign({}, base.upgrades, parsed.upgrades || {}),
        codex: Array.isArray(parsed.codex) ? parsed.codex : [],
        muted: Boolean(parsed.muted)
      };
    } catch {
      return base;
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function getUpgradeCost(id, level) {
    const u = UPGRADES.find((item) => item.id === id);
    if (!u || level >= u.maxLevel) return Infinity;
    return u.costs[level];
  }

  window.TG.CONFIG = CONFIG;
  window.TG.BIOMES = BIOMES;
  window.TG.UPGRADES = UPGRADES;
  window.TG.CODEX = CODEX;
  window.TG.defaultSave = defaultSave;
  window.TG.loadSave = loadSave;
  window.TG.persistSave = persistSave;
  window.TG.getUpgradeCost = getUpgradeCost;
})();
