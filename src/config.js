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

  const SKIN_RARITIES = {
    common: {
      label: 'Gewöhnlich',
      color: '#cbd5e1',
      border: 'rgba(203, 213, 225, 0.45)',
      refund: 20
    },
    rare: {
      label: 'Selten',
      color: '#38bdf8',
      border: 'rgba(56, 189, 248, 0.6)',
      refund: 45
    },
    epic: {
      label: 'Episch',
      color: '#c084fc',
      border: 'rgba(192, 132, 252, 0.68)',
      refund: 90
    },
    legendary: {
      label: 'Legendär',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.85)',
      refund: 170
    }
  };

  const SKINS = [
    {
      id: 'classic',
      name: 'Arrakeen-Standard',
      house: 'Freihändler',
      rarity: 'common',
      desc: 'Bewährter Bronze-Rumpf mit polierter Bauchplatte und Bernstein-Kanzel.',
      trail: 'none',
      palette: {
        hullStops: ['#cfc0aa', '#7c6e5e', '#3c332b'],
        hullStroke: '#1f1914',
        tailFill: '#574c42',
        tailStroke: '#29221c',
        bellyColor: '#d99b52',
        bellyHot: '#fde047',
        bellyGlow: '#fbbf24',
        canopyStops: ['#fef08a', '#f59e0b', '#7c2d12'],
        helmetColor: '#291c12',
        gogglesColor: '#38bdf8',
        backWingFill: 'rgba(235, 224, 198, 0.34)',
        backWingStroke: 'rgba(214, 198, 165, 0.78)',
        backWingVein: 'rgba(214, 198, 165, 0.42)',
        frontWingFill: 'rgba(255, 240, 205, 0.46)',
        frontWingStroke: 'rgba(253, 230, 138, 0.92)',
        frontWingVein: 'rgba(253, 230, 138, 0.5)',
        flameStops: ['#fef9c3', '#f59e0b', 'rgba(239, 68, 68, 0)'],
        accentGlow: null
      }
    },
    {
      id: 'smuggler',
      name: 'Schmuggler-Schrottkiste',
      house: 'Wüstenschmuggler',
      rarity: 'common',
      desc: 'Rostig, zusammengeflickt und voller Funken — fliegt überraschend zäh!',
      trail: 'smuggler',
      palette: {
        hullStops: ['#c27850', '#7c4427', '#3b1f14'],
        hullStroke: '#1c0f0a',
        tailFill: '#52525b',
        tailStroke: '#27272a',
        bellyColor: '#b45309',
        bellyHot: '#fb923c',
        bellyGlow: '#f97316',
        canopyStops: ['#fed7aa', '#ea580c', '#431407'],
        helmetColor: '#1f1612',
        gogglesColor: '#facc15',
        backWingFill: 'rgba(180, 148, 118, 0.32)',
        backWingStroke: 'rgba(194, 120, 80, 0.78)',
        backWingVein: 'rgba(124, 68, 39, 0.5)',
        frontWingFill: 'rgba(220, 178, 142, 0.42)',
        frontWingStroke: 'rgba(251, 146, 60, 0.85)',
        frontWingVein: 'rgba(194, 120, 80, 0.55)',
        flameStops: ['#fef08a', '#ea580c', 'rgba(154, 52, 18, 0)'],
        accentGlow: null
      }
    },
    {
      id: 'fremen',
      name: 'Fremen-Wüstenschatten',
      house: 'Sietch Tabr',
      rarity: 'rare',
      desc: 'Matter Tarnsand mit leuchtend blauen Augen-von-Ibad-Gläsern.',
      trail: 'ibad',
      palette: {
        hullStops: ['#d6c19d', '#78664e', '#2e2822'],
        hullStroke: '#171411',
        tailFill: '#4a4136',
        tailStroke: '#1c1917',
        bellyColor: '#38bdf8',
        bellyHot: '#bae6fd',
        bellyGlow: '#0ea5e9',
        canopyStops: ['#93c5fd', '#2563eb', '#1e3a8a'],
        helmetColor: '#0f172a',
        gogglesColor: '#7dd3fc',
        backWingFill: 'rgba(214, 193, 157, 0.30)',
        backWingStroke: 'rgba(125, 211, 252, 0.72)',
        backWingVein: 'rgba(56, 189, 248, 0.42)',
        frontWingFill: 'rgba(186, 230, 253, 0.34)',
        frontWingStroke: 'rgba(56, 189, 248, 0.90)',
        frontWingVein: 'rgba(147, 197, 253, 0.52)',
        flameStops: ['#e0f2fe', '#38bdf8', 'rgba(30, 64, 175, 0)'],
        accentGlow: 'rgba(56, 189, 248, 0.38)'
      }
    },
    {
      id: 'atreides',
      name: 'Atreides-Falke',
      house: 'Haus Atreides',
      rarity: 'rare',
      desc: 'Smaragdgrüner Panzer mit edler Goldverzierung — Ehre im Flug.',
      trail: 'atreides',
      palette: {
        hullStops: ['#34d399', '#065f46', '#022c22'],
        hullStroke: '#052e16',
        tailFill: '#064e3b',
        tailStroke: '#022c22',
        bellyColor: '#eab308',
        bellyHot: '#fef08a',
        bellyGlow: '#facc15',
        canopyStops: ['#fef9c3', '#eab308', '#713f12'],
        helmetColor: '#064e3b',
        gogglesColor: '#fde047',
        backWingFill: 'rgba(52, 211, 153, 0.28)',
        backWingStroke: 'rgba(253, 224, 71, 0.75)',
        backWingVein: 'rgba(253, 224, 71, 0.42)',
        frontWingFill: 'rgba(253, 224, 71, 0.36)',
        frontWingStroke: 'rgba(254, 240, 138, 0.92)',
        frontWingVein: 'rgba(16, 185, 129, 0.55)',
        flameStops: ['#fef9c3', '#10b981', 'rgba(6, 78, 59, 0)'],
        accentGlow: 'rgba(52, 211, 153, 0.36)'
      }
    },
    {
      id: 'harkonnen',
      name: 'Harkonnen-Hornisse',
      house: 'Haus Harkonnen',
      rarity: 'epic',
      desc: 'Obsidianschwarz mit glühend roter Kanzel und dunklen Blut-Schwingen.',
      trail: 'harkonnen',
      palette: {
        hullStops: ['#4b5563', '#18181b', '#09090b'],
        hullStroke: '#000000',
        tailFill: '#18181b',
        tailStroke: '#09090b',
        bellyColor: '#dc2626',
        bellyHot: '#fca5a5',
        bellyGlow: '#ef4444',
        canopyStops: ['#fca5a5', '#dc2626', '#450a0a'],
        helmetColor: '#09090b',
        gogglesColor: '#ef4444',
        backWingFill: 'rgba(127, 29, 29, 0.34)',
        backWingStroke: 'rgba(248, 113, 113, 0.76)',
        backWingVein: 'rgba(220, 38, 38, 0.5)',
        frontWingFill: 'rgba(153, 27, 27, 0.38)',
        frontWingStroke: 'rgba(252, 165, 165, 0.88)',
        frontWingVein: 'rgba(239, 68, 68, 0.55)',
        flameStops: ['#fecaca', '#ef4444', 'rgba(127, 29, 29, 0)'],
        accentGlow: 'rgba(239, 68, 68, 0.48)'
      }
    },
    {
      id: 'sardaukar',
      name: 'Sardaukar-Klinge',
      house: 'Imperiale Garde',
      rarity: 'epic',
      desc: 'Elfenbeinweißes Titan mit rasiermesserscharfen Silber-Gold-Schwingen.',
      trail: 'sardaukar',
      palette: {
        hullStops: ['#f8fafc', '#cbd5e1', '#475569'],
        hullStroke: '#1e293b',
        tailFill: '#64748b',
        tailStroke: '#0f172a',
        bellyColor: '#f59e0b',
        bellyHot: '#fef08a',
        bellyGlow: '#fbbf24',
        canopyStops: ['#e0f2fe', '#38bdf8', '#0c4a6e'],
        helmetColor: '#e2e8f0',
        gogglesColor: '#ef4444',
        backWingFill: 'rgba(241, 245, 249, 0.38)',
        backWingStroke: 'rgba(253, 230, 138, 0.82)',
        backWingVein: 'rgba(148, 163, 184, 0.55)',
        frontWingFill: 'rgba(248, 250, 252, 0.50)',
        frontWingStroke: 'rgba(251, 191, 36, 0.95)',
        frontWingVein: 'rgba(56, 189, 248, 0.48)',
        flameStops: ['#ffffff', '#fde047', 'rgba(217, 119, 6, 0)'],
        accentGlow: 'rgba(248, 250, 252, 0.44)'
      }
    },
    {
      id: 'bene_gesserit',
      name: 'Bene-Gesserit-Seide',
      house: 'Schwesternschaft',
      rarity: 'legendary',
      desc: 'Mystisches Violett-Obsidian mit schimmernden Amethyst-Seidenschwingen.',
      trail: 'bene_gesserit',
      palette: {
        hullStops: ['#a855f7', '#4c1d95', '#1e1033'],
        hullStroke: '#140826',
        tailFill: '#3b0764',
        tailStroke: '#140826',
        bellyColor: '#e879f9',
        bellyHot: '#fdf4ff',
        bellyGlow: '#d946ef',
        canopyStops: ['#fdf4ff', '#d946ef', '#581c87'],
        helmetColor: '#1e1033',
        gogglesColor: '#fde047',
        backWingFill: 'rgba(192, 132, 252, 0.32)',
        backWingStroke: 'rgba(240, 171, 252, 0.86)',
        backWingVein: 'rgba(232, 121, 249, 0.52)',
        frontWingFill: 'rgba(233, 213, 255, 0.40)',
        frontWingStroke: 'rgba(253, 224, 71, 0.90)',
        frontWingVein: 'rgba(192, 132, 252, 0.58)',
        flameStops: ['#fdf4ff', '#c084fc', 'rgba(88, 28, 135, 0)'],
        accentGlow: 'rgba(192, 132, 252, 0.65)'
      }
    },
    {
      id: 'guild_navigator',
      name: 'Gilden-Navigator',
      house: 'Raumfahrergilde',
      rarity: 'legendary',
      desc: 'Strahlendes Melange-Gold mit prismatischer Raumfaltungs-Aura.',
      trail: 'navigator',
      palette: {
        hullStops: ['#fef08a', '#d97706', '#713f12'],
        hullStroke: '#451a03',
        tailFill: '#b45309',
        tailStroke: '#451a03',
        bellyColor: '#22d3ee',
        bellyHot: '#ecfeff',
        bellyGlow: '#06b6d4',
        canopyStops: ['#67e8f9', '#8b5cf6', '#312e81'],
        helmetColor: '#312e81',
        gogglesColor: '#fef08a',
        backWingFill: 'rgba(103, 232, 249, 0.32)',
        backWingStroke: 'rgba(254, 240, 138, 0.88)',
        backWingVein: 'rgba(139, 92, 246, 0.52)',
        frontWingFill: 'rgba(254, 249, 195, 0.42)',
        frontWingStroke: 'rgba(103, 232, 249, 0.96)',
        frontWingVein: 'rgba(167, 139, 250, 0.58)',
        flameStops: ['#ecfeff', '#38bdf8', 'rgba(139, 92, 246, 0)'],
        accentGlow: 'rgba(34, 211, 238, 0.72)'
      }
    }
  ];

  const PACKS = [
    {
      id: 'sietch',
      name: 'Sietch-Pack',
      cost: 60,
      cardCount: 1,
      icon: '🏜',
      tagline: '1 Sammelkarte • Solider Einstieg',
      odds: { common: 0.54, rare: 0.30, epic: 0.12, legendary: 0.04 },
      guarantee: null,
      accent: '#e8a849'
    },
    {
      id: 'arrakeen',
      name: 'Arrakeen-Pack',
      cost: 150,
      cardCount: 3,
      icon: '🦅',
      tagline: '3 Karten • Mind. 1× Selten+',
      odds: { common: 0.42, rare: 0.34, epic: 0.17, legendary: 0.07 },
      guarantee: 'rare',
      accent: '#38bdf8'
    },
    {
      id: 'highliner',
      name: 'Highliner-Pack',
      cost: 300,
      cardCount: 3,
      icon: '🌌',
      tagline: '3 Karten • Mind. 1× Episch+ & 22% Legendär',
      odds: { common: 0.15, rare: 0.33, epic: 0.30, legendary: 0.22 },
      guarantee: 'epic',
      accent: '#c084fc'
    }
  ];

  const MISSION_TEMPLATES = [
    { id: 'dist_400', label: '400 m in einem Flug', shortLabel: '400 m Flug', icon: '📏', stat: 'distance', target: 400, reward: 35, unit: 'm' },
    { id: 'dist_900', label: '900 m in einem Flug', shortLabel: '900 m Flug', icon: '🚀', stat: 'distance', target: 900, reward: 60, unit: 'm' },
    { id: 'dist_1600', label: '1.600 m in einem Flug', shortLabel: '1.600 m Flug', icon: '🌌', stat: 'distance', target: 1600, reward: 90, unit: 'm' },
    { id: 'dive_2', label: '2× Perfekter Sturzflug', shortLabel: '2× Sturzflug', icon: '⬇', stat: 'perfectDives', target: 2, reward: 40, unit: '' },
    { id: 'dive_4', label: '4× Perfekter Sturzflug', shortLabel: '4× Sturzflug', icon: '⬇', stat: 'perfectDives', target: 4, reward: 70, unit: '' },
    { id: 'worm_1', label: '1× Sandwurm reiten oder streifen', shortLabel: '1× Sandwurm', icon: '🪱', stat: 'worms', target: 1, reward: 55, unit: '' },
    { id: 'harvester_1', label: '1× auf Spice-Harvester bouncen', shortLabel: '1× Harvester', icon: '🚜', stat: 'harvesters', target: 1, reward: 50, unit: '' },
    { id: 'jetstream_2', label: '2× durch Coriolis-Jetstreams', shortLabel: '2× Jetstream', icon: '💨', stat: 'jetstreams', target: 2, reward: 45, unit: '' },
    { id: 'drum_2', label: '2× über Trommelsand boosten', shortLabel: '2× Trommelsand', icon: '🥁', stat: 'drumSand', target: 2, reward: 40, unit: '' },
    { id: 'rhythm_1', label: '1× Takt-Impuls treffen (0 Flügel)', shortLabel: '1× Takt-Impuls', icon: '⚡', stat: 'rhythmHits', target: 1, reward: 55, unit: '' },
    { id: 'spice_40', label: '40 Spice in einem Flug sammeln', shortLabel: '40 Spice', icon: '✦', stat: 'spiceRun', target: 40, reward: 45, unit: '' },
    { id: 'combo_5', label: 'Kombo x5 erreichen', shortLabel: 'Kombo x5', icon: '🔥', stat: 'bestCombo', target: 5, reward: 50, unit: '' }
  ];

  function getSkinById(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  function generateMissions(count = 3, excludeIds = [], existingStats = []) {
    const chosen = [];
    const usedIds = new Set(excludeIds);
    const usedStats = new Set(existingStats);
    const pool = MISSION_TEMPLATES.slice().sort(() => Math.random() - 0.5);

    for (let i = 0; i < pool.length && chosen.length < count; i++) {
      const tpl = pool[i];
      if (usedIds.has(tpl.id) || usedStats.has(tpl.stat)) continue;
      usedIds.add(tpl.id);
      usedStats.add(tpl.stat);
      chosen.push({ id: tpl.id, progress: 0, completed: false });
    }
    // Fallback if not enough unique stats left
    for (let i = 0; i < pool.length && chosen.length < count; i++) {
      const tpl = pool[i];
      if (usedIds.has(tpl.id)) continue;
      usedIds.add(tpl.id);
      chosen.push({ id: tpl.id, progress: 0, completed: false });
    }
    return chosen;
  }

  function defaultSave() {
    return {
      spice: 0,
      solari: 60,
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
      ownedSkins: ['classic'],
      foilSkins: [],
      equippedSkin: 'classic',
      missions: generateMissions(3),
      completedMissions: 0,
      muted: false
    };
  }

  function loadSave() {
    const base = defaultSave();
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);

      const validSkinIds = new Set(SKINS.map((s) => s.id));
      const ownedSet = new Set(['classic']);
      if (Array.isArray(parsed.ownedSkins)) {
        parsed.ownedSkins.forEach((id) => {
          if (validSkinIds.has(id)) ownedSet.add(id);
        });
      }
      const ownedSkins = Array.from(ownedSet);
      const foilSkins = Array.isArray(parsed.foilSkins)
        ? Array.from(new Set(parsed.foilSkins.filter((id) => ownedSet.has(id))))
        : [];
      const equippedSkin = ownedSet.has(parsed.equippedSkin) ? parsed.equippedSkin : 'classic';

      const validMissionIds = new Set(MISSION_TEMPLATES.map((m) => m.id));
      const missions = [];
      const seenMissionIds = new Set();
      if (Array.isArray(parsed.missions)) {
        parsed.missions.forEach((m) => {
          if (m && validMissionIds.has(m.id) && !seenMissionIds.has(m.id) && missions.length < 3) {
            seenMissionIds.add(m.id);
            missions.push({
              id: m.id,
              progress: Math.max(0, Number(m.progress) || 0),
              completed: Boolean(m.completed)
            });
          }
        });
      }
      if (missions.length < 3) {
        const usedStats = missions
          .map((m) => {
            const tpl = MISSION_TEMPLATES.find((t) => t.id === m.id);
            return tpl ? tpl.stat : null;
          })
          .filter(Boolean);
        const extras = generateMissions(3 - missions.length, Array.from(seenMissionIds), usedStats);
        extras.forEach((e) => missions.push(e));
      }

      const solari =
        parsed.solari === undefined || parsed.solari === null
          ? 60
          : Math.max(0, Math.floor(Number(parsed.solari) || 0));

      return {
        spice: Math.max(0, Number(parsed.spice) || 0),
        solari,
        bestDistance: Math.max(0, Number(parsed.bestDistance) || 0),
        totalRuns: Math.max(0, Number(parsed.totalRuns) || 0),
        upgrades: Object.assign({}, base.upgrades, parsed.upgrades || {}),
        codex: Array.isArray(parsed.codex) ? parsed.codex : [],
        ownedSkins,
        foilSkins,
        equippedSkin,
        missions,
        completedMissions: Math.max(0, Number(parsed.completedMissions) || 0),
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
  window.TG.SKIN_RARITIES = SKIN_RARITIES;
  window.TG.SKINS = SKINS;
  window.TG.PACKS = PACKS;
  window.TG.MISSION_TEMPLATES = MISSION_TEMPLATES;
  window.TG.generateMissions = generateMissions;
  window.TG.getSkinById = getSkinById;
  window.TG.defaultSave = defaultSave;
  window.TG.loadSave = loadSave;
  window.TG.persistSave = persistSave;
  window.TG.getUpgradeCost = getUpgradeCost;
})();
