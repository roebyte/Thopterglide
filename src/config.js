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
      maxLevel: 7,
      costs: [60, 160, 360, 720, 1300, 2100, 3200]
    },
    {
      id: 'wings',
      name: 'Libellen-Flügel',
      icon: '🪽',
      desc: 'Besserer Auftrieb beim Gleiten und weniger Luftwiderstand bis in die Stratosphäre.',
      maxLevel: 7,
      costs: [55, 150, 340, 680, 1250, 2000, 3000]
    },
    {
      id: 'skids',
      name: 'Gleit-Rumpf',
      icon: '🛷',
      desc: 'Polierter Wüsten-Bauchpanzer: schnelleres Bauch-Rutschen bergab, stärkere Rampen & weniger Treibsand-Bremsung.',
      maxLevel: 7,
      costs: [55, 145, 330, 660, 1200, 1900, 2900]
    },
    {
      id: 'flaps',
      name: 'Not-Flügelschlag',
      icon: '⚡',
      desc: 'Mehr maximale Flügelschläge. Nur echte Boden-Manöver (Rutschen, Sturzflüge, Harvester, Würmer) laden sie mit steigenden Kosten nach (max. 4×/Run)!',
      maxLevel: 6,
      costs: [95, 260, 580, 1150, 1850, 2800]
    },
    {
      id: 'shield',
      name: 'Holtzman-Startschild',
      icon: '🛡',
      desc: 'Starte jeden Flug mit einem Schild, der Felsen, Harvester-Flanken & Drohnen in Boosts verwandelt.',
      maxLevel: 4,
      costs: [120, 340, 780, 1500]
    }
  ];

  // All 25 discoverable Arrakis, Orbit & Bonus World Codex entries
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
      shortDesc: 'Glitzernde Melange-Adern exklusiv auf Arrakis! Rutsche oder streife flach darüber, um kostbares Spice abzuschöpfen.'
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
      shortDesc: 'Seltener Riesenwurm exklusiv auf Arrakis in 4 Größen! Lädt beim Aufspringen deinen Boden-Dynamo auf.'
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
      shortDesc: 'Gigantische Erntemaschine! Von OBEN drauf bouncen = riesiger Turbinen-Sprung + Dynamo-Aufladung. Seitlich droht Totalschaden!'
    },
    {
      id: 'jetstream',
      name: 'Coriolis-Jetstream',
      category: 'boost',
      icon: '💨',
      color: '#38bdf8',
      shortDesc: 'Rasender Höhen-Windtunnel in der Luft: Beschleunigt deinen Thopter massiv nach vorn und hebt dich höher in den Himmel!'
    },
    {
      id: 'wind_cell',
      name: 'Wind-Kondensator',
      category: 'boost',
      icon: '🔋',
      color: '#34d399',
      shortDesc: 'Fremen-Energiezelle im Aufwind: Gibt dir sofort Extra-Tempo und Aufwind (auf Arrakis zusätzlich +Spice)!'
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
    },
    {
      id: 'storm_cloud',
      name: 'Coriolis-Gewitterwolke',
      category: 'hazard',
      icon: '⛈',
      color: '#f59e0b',
      shortDesc: 'Elektrische Höhenwolke in der Stratosphäre! Ein Blitzschock bremst dich ab und drückt dich nach unten (Schild schützt).'
    },
    {
      id: 'harkonnen_frigate',
      name: 'Harkonnen-Fregatte',
      category: 'hazard',
      icon: '🛸',
      color: '#ef4444',
      shortDesc: 'Gepanzerter Kreuzer in der oberen Stratosphäre! Seitlich/unten tödlich — von OBEN riskanter Katapult-Abpraller Richtung Orbit!'
    },
    {
      id: 'defense_sat',
      name: 'Abwehr-Satellit',
      category: 'hazard',
      icon: '🔴',
      color: '#f87171',
      shortDesc: 'Orbitaler Laser-Satellit vor dem Highliner: Sein EMP-Stoß wirft dich zurück in die Atmosphäre!'
    },
    {
      id: 'weather_sat',
      name: 'Fremen-Wettersatellit',
      category: 'boost',
      icon: '🛰',
      color: '#38bdf8',
      shortDesc: 'Versteckter Aufklärungssatellit in der Stratosphäre. Schleudert dich per Impuls-Strahl Richtung Mesosphäre!'
    },
    {
      id: 'spice_balloon',
      name: 'CHOAM-Gewürzballon',
      category: 'boost',
      icon: '🎈',
      color: '#fbbf24',
      shortDesc: 'Stratosphären-Sammlerballon über den Stürmen: sanfter Aufwärts-Schub, +8 ✦ Spice & +8 ◉ Solari!'
    },
    {
      id: 'bg_ship',
      name: 'Bene-Gesserit-Schiff',
      category: 'special',
      icon: '👁',
      color: '#c084fc',
      shortDesc: 'Schweigender Monolith der Schwesternschaft in der Mesosphäre. Verleiht Spice-Trance und gewaltigen Orbit-Schub!'
    },
    {
      id: 'sardaukar_drop',
      name: 'Sardaukar-Kreuzer',
      category: 'hazard',
      icon: '⚔',
      color: '#f8fafc',
      shortDesc: 'Imperiales Angriffsschiff in Mesosphäre & Hohem Orbit! Seitlich/unten tödlich — von OBEN gewaltiger Katapult-Abpraller (+22 ◉)!'
    },
    {
      id: 'choam_freighter',
      name: 'CHOAM-Erzfrachter',
      category: 'boost',
      icon: '🚢',
      color: '#eab308',
      shortDesc: 'Massiver Melange-Frachter im Niederen Orbit! Sein Windschatten-Ring katapultiert dich hoch (+15 ✦, +18 ◉, +50 % Dynamo).'
    },
    {
      id: 'orbital_debris',
      name: 'Orbital-Trümmer',
      category: 'hazard',
      icon: '☄',
      color: '#94a3b8',
      shortDesc: 'Rotierende Wrackteile im Orbit — bremsen dich ab und stoßen dich abwärts (Holtzman-Schild zerschmettert sie!).'
    },
    {
      id: 'fold_rift',
      name: 'Raumfaltungs-Riss',
      category: 'special',
      icon: '🔮',
      color: '#22d3ee',
      shortDesc: 'Schimmernde Holtzman-Spur eines Gilden-Navigators im Hohen Orbit! Schleudert dich mit Spice-Trance in den Raumfaltungs-Gürtel (+25 ◉).'
    },
    {
      id: 'heighliner',
      name: 'Gilden-Highliner',
      category: 'special',
      icon: '🌌',
      color: '#22d3ee',
      shortDesc: 'Seltenes Giganten-Raumschiff im tiefen Raumfaltungs-Gürtel (~485+ m). Flieg in sein Portal für ein begrenztes Bonus-Level!'
    },
    {
      id: 'planet_caladan',
      name: 'Bonuswelt: Caladan',
      category: 'special',
      icon: '🌊',
      color: '#34d399',
      shortDesc: '750 m Ozean-Bonuslevel: Hüpfe per Water-Skimming über Wellen, meide Riffe und sammle 💧 Wasser-Kristalle!'
    },
    {
      id: 'planet_giedi',
      name: 'Bonuswelt: Giedi Prime',
      category: 'special',
      icon: '🌑',
      color: '#f87171',
      shortDesc: '850 m Industrie-Bonuslevel unter der Schwarzen Sonne: Dampfschlote, Öl-Rampen, Fregatten & ⬢ Harkonnen-Erz!'
    },
    {
      id: 'planet_salusa',
      name: 'Bonuswelt: Salusa Secundus',
      category: 'special',
      icon: '🔥',
      color: '#fb923c',
      shortDesc: '950 m Feuerprobe: Lava-Thermiken, Gewitter, Drohnen & die wertvollen 🜂 Imperialen Siegel!'
    }
  ];

  const SKIN_RARITIES = {
    common: {
      label: 'Gewöhnlich',
      color: '#cbd5e1',
      border: 'rgba(203, 213, 225, 0.45)',
      refund: 16
    },
    rare: {
      label: 'Selten',
      color: '#38bdf8',
      border: 'rgba(56, 189, 248, 0.6)',
      refund: 36
    },
    epic: {
      label: 'Episch',
      color: '#c084fc',
      border: 'rgba(192, 132, 252, 0.68)',
      refund: 75
    },
    legendary: {
      label: 'Legendär',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.85)',
      refund: 150
    },
    mythic: {
      label: 'Mythisch',
      color: '#f472b6',
      border: 'rgba(244, 114, 182, 0.95)',
      refund: 260
    }
  };

  const SKINS = [
    {
      id: 'classic',
      name: 'Arrakeen-Standard',
      house: 'Freihändler',
      rarity: 'common',
      unlockType: 'starter',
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
      unlockType: 'set',
      setId: 'smugglers_dune',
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
      unlockType: 'set',
      setId: 'sietch_fremen',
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
      unlockType: 'set',
      setId: 'house_atreides',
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
      id: 'caladan_leviathan',
      name: 'Caladan-Sturmvogel',
      house: 'Meere von Caladan',
      rarity: 'rare',
      unlockType: 'direct',
      preferredPlanet: 'caladan',
      desc: 'Tiefsee-Türkis mit leuchtenden Gischt-Schwingen — direkter Pack-Fund!',
      trail: 'ocean',
      palette: {
        hullStops: ['#67e8f9', '#0284c7', '#082f49'],
        hullStroke: '#042f2e',
        tailFill: '#0e7490',
        tailStroke: '#083344',
        bellyColor: '#2dd4bf',
        bellyHot: '#ccfbf1',
        bellyGlow: '#14b8a6',
        canopyStops: ['#e0f2fe', '#06b6d4', '#0c4a6e'],
        helmetColor: '#082f49',
        gogglesColor: '#67e8f9',
        backWingFill: 'rgba(56, 189, 248, 0.28)',
        backWingStroke: 'rgba(103, 232, 249, 0.85)',
        backWingVein: 'rgba(45, 212, 191, 0.5)',
        frontWingFill: 'rgba(186, 230, 253, 0.36)',
        frontWingStroke: 'rgba(94, 234, 212, 0.95)',
        frontWingVein: 'rgba(14, 165, 233, 0.55)',
        flameStops: ['#ecfeff', '#22d3ee', 'rgba(2, 132, 199, 0)'],
        accentGlow: 'rgba(34, 211, 238, 0.48)'
      }
    },
    {
      id: 'harkonnen',
      name: 'Harkonnen-Hornisse',
      house: 'Haus Harkonnen',
      rarity: 'epic',
      unlockType: 'set',
      setId: 'house_harkonnen',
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
      id: 'giedi_eclipse',
      name: 'Schwarze Sonne',
      house: 'Giedi Prime',
      rarity: 'epic',
      unlockType: 'direct',
      preferredPlanet: 'giedi_prime',
      desc: 'Monolithisches Schwarz mit gleißender Korona — seltener Direkt-Fund!',
      trail: 'eclipse',
      palette: {
        hullStops: ['#e5e7eb', '#18181b', '#030712'],
        hullStroke: '#000000',
        tailFill: '#09090b',
        tailStroke: '#ef4444',
        bellyColor: '#f8fafc',
        bellyHot: '#fecaca',
        bellyGlow: '#ffffff',
        canopyStops: ['#ffffff', '#94a3b8', '#09090b'],
        helmetColor: '#030712',
        gogglesColor: '#ffffff',
        backWingFill: 'rgba(15, 23, 42, 0.52)',
        backWingStroke: 'rgba(248, 250, 252, 0.85)',
        backWingVein: 'rgba(239, 68, 68, 0.55)',
        frontWingFill: 'rgba(24, 24, 27, 0.58)',
        frontWingStroke: 'rgba(255, 255, 255, 0.96)',
        frontWingVein: 'rgba(248, 113, 113, 0.65)',
        flameStops: ['#ffffff', '#f87171', 'rgba(15, 23, 42, 0)'],
        accentGlow: 'rgba(248, 250, 252, 0.52)'
      }
    },
    {
      id: 'sardaukar',
      name: 'Sardaukar-Klinge',
      house: 'Imperiale Garde',
      rarity: 'epic',
      unlockType: 'set',
      setId: 'imperium_salusa',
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
      unlockType: 'set',
      setId: 'sisterhood_guild',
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
      unlockType: 'direct',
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
    },
    {
      id: 'kwisatz_golden',
      name: 'Kwisatz-Haderach',
      house: 'Goldener Pfad',
      rarity: 'mythic',
      unlockType: 'direct',
      desc: 'Gleißendes Sonnen-Gold & Saphir-Auge — extrem seltener Mythisch-Fund!',
      trail: 'kwisatz',
      palette: {
        hullStops: ['#fffbeb', '#fbbf24', '#92400e'],
        hullStroke: '#f472b6',
        tailFill: '#d97706',
        tailStroke: '#fef08a',
        bellyColor: '#38bdf8',
        bellyHot: '#ffffff',
        bellyGlow: '#f472b6',
        canopyStops: ['#ecfeff', '#3b82f6', '#1e1b4b'],
        helmetColor: '#0c4a6e',
        gogglesColor: '#fde047',
        backWingFill: 'rgba(254, 240, 138, 0.38)',
        backWingStroke: 'rgba(244, 114, 182, 0.9)',
        backWingVein: 'rgba(56, 189, 248, 0.6)',
        frontWingFill: 'rgba(255, 251, 235, 0.48)',
        frontWingStroke: 'rgba(103, 232, 249, 0.98)',
        frontWingVein: 'rgba(244, 114, 182, 0.68)',
        flameStops: ['#ffffff', '#f472b6', 'rgba(56, 189, 248, 0)'],
        accentGlow: 'rgba(244, 114, 182, 0.78)'
      }
    },
    {
      id: 'shai_hulud_aspect',
      name: 'Sandwurm-Avatar',
      house: 'Shai-Hulud',
      rarity: 'mythic',
      unlockType: 'direct',
      desc: 'Gehämmertes Urzeit-Bronze & glühendes Melange-Herz — legendärer Wüsten-Geist!',
      trail: 'worm_avatar',
      palette: {
        hullStops: ['#fde68a', '#b45309', '#431407'],
        hullStroke: '#fbbf24',
        tailFill: '#78350f',
        tailStroke: '#f59e0b',
        bellyColor: '#f97316',
        bellyHot: '#fef08a',
        bellyGlow: '#c084fc',
        canopyStops: ['#fef08a', '#f97316', '#7e22ce'],
        helmetColor: '#431407',
        gogglesColor: '#c084fc',
        backWingFill: 'rgba(251, 146, 60, 0.34)',
        backWingStroke: 'rgba(192, 132, 252, 0.9)',
        backWingVein: 'rgba(253, 224, 71, 0.62)',
        frontWingFill: 'rgba(254, 243, 199, 0.42)',
        frontWingStroke: 'rgba(251, 191, 36, 0.98)',
        frontWingVein: 'rgba(168, 85, 247, 0.64)',
        flameStops: ['#fef9c3', '#c084fc', 'rgba(234, 88, 12, 0)'],
        accentGlow: 'rgba(251, 146, 60, 0.76)'
      }
    }
  ];

  // 6 thematic Dune card sets (4 cards each = 24 collectible cards).
  // Completing a set (4/4) automatically unlocks its rewardSkinId + 40 Solari bonus!
  const CARD_SETS = [
    {
      id: 'sietch_fremen',
      name: 'Kinder der Wüste',
      icon: '🏜',
      accent: '#38bdf8',
      rewardSkinId: 'fremen',
      planet: 'arrakis'
    },
    {
      id: 'smugglers_dune',
      name: 'Schmuggler & Bestien',
      icon: '🪱',
      accent: '#f59e0b',
      rewardSkinId: 'smuggler',
      planet: 'arrakis'
    },
    {
      id: 'house_atreides',
      name: 'Haus Atreides',
      icon: '🌊',
      accent: '#34d399',
      rewardSkinId: 'atreides',
      planet: 'caladan'
    },
    {
      id: 'house_harkonnen',
      name: 'Haus Harkonnen',
      icon: '🌑',
      accent: '#ef4444',
      rewardSkinId: 'harkonnen',
      planet: 'giedi_prime'
    },
    {
      id: 'imperium_salusa',
      name: 'Imperium & Sardaukar',
      icon: '🔥',
      accent: '#fb923c',
      rewardSkinId: 'sardaukar',
      planet: 'salusa_secundus'
    },
    {
      id: 'sisterhood_guild',
      name: 'Schwesternschaft & Gilde',
      icon: '👁',
      accent: '#c084fc',
      rewardSkinId: 'bene_gesserit',
      planet: 'orbit'
    }
  ];

  // 24 iconic Dune characters, creatures & artifacts
  const CARDS = [
    // Set 1: Kinder der Wüste -> Fremen-Wüstenschatten
    { id: 'paul_muaddib', name: "Paul Muad'Dib", setId: 'sietch_fremen', kind: 'Figur', rarity: 'epic', icon: '🗡', quote: 'Der Schläfer erwacht.', bgStops: ['#0c4a6e', '#d97706'], accent: '#38bdf8' },
    { id: 'chani', name: 'Chani', setId: 'sietch_fremen', kind: 'Figur', rarity: 'rare', icon: '🌙', quote: 'Tell me of the waters of your homeworld.', bgStops: ['#1e3a8a', '#92400e'], accent: '#7dd3fc' },
    { id: 'stilgar', name: 'Stilgar', setId: 'sietch_fremen', kind: 'Figur', rarity: 'common', icon: '🏜', quote: 'Naib von Sietch Tabr.', bgStops: ['#78350f', '#1c1917'], accent: '#fbbf24' },
    { id: 'muaddib_mouse', name: "Wüstenmaus Muad'Dib", setId: 'sietch_fremen', kind: 'Wesen', rarity: 'common', icon: '🐭', quote: 'Sie erzeugt ihr eigenes Wasser.', bgStops: ['#92400e', '#451a03'], accent: '#fde68a' },

    // Set 2: Schmuggler & Bestien -> Schmuggler-Schrottkiste
    { id: 'gurney_halleck', name: 'Gurney Halleck', setId: 'smugglers_dune', kind: 'Figur', rarity: 'rare', icon: '🎵', quote: 'Krieger und Baliset-Sänger.', bgStops: ['#7c2d12', '#292524'], accent: '#fb923c' },
    { id: 'sandtrout', name: 'Sandforelle', setId: 'smugglers_dune', kind: 'Wesen', rarity: 'common', icon: '🦎', quote: 'Lebender Ursprung des Melange.', bgStops: ['#a16207', '#3f2e16'], accent: '#facc15' },
    { id: 'crysknife', name: 'Krysmesser', setId: 'smugglers_dune', kind: 'Artefakt', rarity: 'common', icon: '🔪', quote: 'Aus dem Zahn eines Shai-Hulud.', bgStops: ['#57534e', '#1c1917'], accent: '#e5e7eb' },
    { id: 'shai_hulud', name: 'Shai-Hulud', setId: 'smugglers_dune', kind: 'Wesen', rarity: 'epic', icon: '🪱', quote: 'Der Alte Mann der Wüste.', bgStops: ['#b45309', '#2b1608'], accent: '#fde047' },

    // Set 3: Haus Atreides -> Atreides-Falke
    { id: 'duke_leto', name: 'Herzog Leto', setId: 'house_atreides', kind: 'Figur', rarity: 'rare', icon: '🦅', quote: 'Ein guter Herrscher dient.', bgStops: ['#065f46', '#022c22'], accent: '#34d399' },
    { id: 'duncan_idaho', name: 'Duncan Idaho', setId: 'house_atreides', kind: 'Figur', rarity: 'rare', icon: '⚔', quote: 'Schwertmeister von Ginaz.', bgStops: ['#047857', '#0f172a'], accent: '#6ee7b7' },
    { id: 'thufir_hawat', name: 'Thufir Hawat', setId: 'house_atreides', kind: 'Figur', rarity: 'common', icon: '🧠', quote: 'Mentat und Meister der Assassinen.', bgStops: ['#0f766e', '#111827'], accent: '#5eead4' },
    { id: 'caladan_whale', name: 'Caladan-Leviathan', setId: 'house_atreides', kind: 'Wesen', rarity: 'epic', icon: '🐋', quote: 'Gigant der smaragdenen Tiefen.', bgStops: ['#0284c7', '#064e3b'], accent: '#67e8f9' },

    // Set 4: Haus Harkonnen -> Harkonnen-Hornisse
    { id: 'baron_harkonnen', name: 'Baron Vladimir', setId: 'house_harkonnen', kind: 'Figur', rarity: 'epic', icon: '👑', quote: 'Mein Arrakis. Meine Düne.', bgStops: ['#7f1d1d', '#09090b'], accent: '#f87171' },
    { id: 'feyd_rautha', name: 'Feyd-Rautha', setId: 'house_harkonnen', kind: 'Figur', rarity: 'rare', icon: '🗡', quote: 'Duellant der Schwarzen Arena.', bgStops: ['#450a0a', '#18181b'], accent: '#ef4444' },
    { id: 'glossu_rabban', name: 'Bestie Rabban', setId: 'house_harkonnen', kind: 'Figur', rarity: 'common', icon: '🪓', quote: 'Eiserne Faust über Arrakeen.', bgStops: ['#52525b', '#18181b'], accent: '#fca5a5' },
    { id: 'hunter_seeker', name: 'Jäger-Sucher', setId: 'house_harkonnen', kind: 'Artefakt', rarity: 'rare', icon: '🎯', quote: 'Tödliche Schwebe-Nadel.', bgStops: ['#991b1b', '#09090b'], accent: '#fb7185' },

    // Set 5: Imperium & Sardaukar -> Sardaukar-Klinge
    { id: 'emperor_shaddam', name: 'Imperator Shaddam IV.', setId: 'imperium_salusa', kind: 'Figur', rarity: 'epic', icon: '🦁', quote: 'Padischah des Goldenen Löwenthrons.', bgStops: ['#b45309', '#450a0a'], accent: '#fde047' },
    { id: 'princess_irulan', name: 'Prinzessin Irulan', setId: 'imperium_salusa', kind: 'Figur', rarity: 'rare', icon: '📜', quote: 'Chronistin des Imperiums.', bgStops: ['#9a3412', '#1e293b'], accent: '#fed7aa' },
    { id: 'sardaukar_bashar', name: 'Sardaukar-Bashar', setId: 'imperium_salusa', kind: 'Figur', rarity: 'rare', icon: '🛡', quote: 'Geschmiedet auf Salusa Secundus.', bgStops: ['#475569', '#0f172a'], accent: '#f8fafc' },
    { id: 'laza_tiger', name: 'Laza-Tiger', setId: 'imperium_salusa', kind: 'Wesen', rarity: 'epic', icon: '🐅', quote: 'Gezüchtete Bestie des Hofes.', bgStops: ['#ea580c', '#1c1917'], accent: '#fdba74' },

    // Set 6: Schwesternschaft & Gilde -> Bene-Gesserit-Seide
    { id: 'lady_jessica', name: 'Lady Jessica', setId: 'sisterhood_guild', kind: 'Figur', rarity: 'epic', icon: '🔮', quote: 'Meisterin der Stimme.', bgStops: ['#6b21a8', '#1e1033'], accent: '#e879f9' },
    { id: 'gaius_mohiam', name: 'Ehrw. Mutter Mohiam', setId: 'sisterhood_guild', kind: 'Figur', rarity: 'rare', icon: '👁', quote: 'Wahrheitssagerin des Imperators.', bgStops: ['#4c1d95', '#09090b'], accent: '#c084fc' },
    { id: 'gom_jabbar', name: 'Gom Jabbar', setId: 'sisterhood_guild', kind: 'Artefakt', rarity: 'rare', icon: '💉', quote: 'Die Prüfung der Menschlichkeit.', bgStops: ['#581c87', '#18181b'], accent: '#f0abfc' },
    { id: 'guild_steersman', name: 'Gilden-Navigator', setId: 'sisterhood_guild', kind: 'Wesen', rarity: 'legendary', icon: '🌌', quote: 'Er faltet den Raum mit Melange.', bgStops: ['#312e81', '#0891b2'], accent: '#67e8f9' }
  ];

  // 6 Packs: 3 Solari Packs + 3 Planet-Resource Packs (Caladan / Giedi Prime / Salusa Secundus)
  const PACKS = [
    {
      id: 'sietch',
      name: 'Arrakis-Pack',
      currency: 'solari',
      currencyIcon: '◉',
      cost: 60,
      cardCount: 3,
      icon: '🏜',
      tagline: '3 Karten • Fokus: Wüsten-Sets • 8 % Direkt-Skin',
      odds: { common: 0.52, rare: 0.31, epic: 0.14, legendary: 0.03 },
      guarantee: null,
      directSkinChance: 0.08,
      directSkinOdds: { rare: 0.55, epic: 0.30, legendary: 0.12, mythic: 0.03 },
      focusSets: ['sietch_fremen', 'smugglers_dune'],
      preferredDirectSkin: null,
      accent: '#e8a849'
    },
    {
      id: 'arrakeen',
      name: 'Imperium-Booster',
      currency: 'solari',
      currencyIcon: '◉',
      cost: 160,
      cardCount: 4,
      icon: '🦅',
      tagline: '4 Karten (1× Selten+) • Alle Sets • 18 % Direkt-Skin',
      odds: { common: 0.38, rare: 0.36, epic: 0.19, legendary: 0.07 },
      guarantee: 'rare',
      directSkinChance: 0.18,
      directSkinOdds: { rare: 0.42, epic: 0.32, legendary: 0.18, mythic: 0.08 },
      focusSets: null,
      preferredDirectSkin: null,
      accent: '#38bdf8'
    },
    {
      id: 'highliner',
      name: 'Highliner-Tresor',
      currency: 'solari',
      currencyIcon: '◉',
      cost: 320,
      cardCount: 4,
      icon: '🌌',
      tagline: '4 Karten (1× Episch+) • 34 % Direkt-Skin (18 % Mythisch)',
      odds: { common: 0.16, rare: 0.34, epic: 0.31, legendary: 0.19 },
      guarantee: 'epic',
      directSkinChance: 0.34,
      directSkinOdds: { rare: 0.22, epic: 0.34, legendary: 0.26, mythic: 0.18 },
      focusSets: ['sisterhood_guild', 'imperium_salusa'],
      preferredDirectSkin: null,
      accent: '#c084fc'
    },
    {
      id: 'caladan_pack',
      name: 'Caladan-Reliktpack',
      currency: 'caladan',
      currencyIcon: '💧',
      cost: 5,
      cardCount: 3,
      icon: '🌊',
      tagline: '3 Karten (1× Selten+) • Fokus: Atreides • 26 % Direkt-Skin',
      odds: { common: 0.28, rare: 0.40, epic: 0.22, legendary: 0.10 },
      guarantee: 'rare',
      directSkinChance: 0.26,
      directSkinOdds: { rare: 0.45, epic: 0.25, legendary: 0.18, mythic: 0.12 },
      focusSets: ['house_atreides', 'sisterhood_guild'],
      preferredDirectSkin: 'caladan_leviathan',
      accent: '#34d399'
    },
    {
      id: 'giedi_pack',
      name: 'Giedi-Kriegspack',
      currency: 'giedi',
      currencyIcon: '⬢',
      cost: 5,
      cardCount: 3,
      icon: '🌑',
      tagline: '3 Karten (1× Selten+) • Fokus: Harkonnen • 28 % Direkt-Skin',
      odds: { common: 0.26, rare: 0.38, epic: 0.25, legendary: 0.11 },
      guarantee: 'rare',
      directSkinChance: 0.28,
      directSkinOdds: { rare: 0.24, epic: 0.44, legendary: 0.18, mythic: 0.14 },
      focusSets: ['house_harkonnen', 'smugglers_dune'],
      preferredDirectSkin: 'giedi_eclipse',
      accent: '#ef4444'
    },
    {
      id: 'salusa_pack',
      name: 'Salusa-Elitenpack',
      currency: 'salusa',
      currencyIcon: '🜂',
      cost: 5,
      cardCount: 3,
      icon: '🔥',
      tagline: '3 Karten (1× Episch+) • Fokus: Imperium • 36 % Direkt-Skin',
      odds: { common: 0.14, rare: 0.32, epic: 0.34, legendary: 0.20 },
      guarantee: 'epic',
      directSkinChance: 0.36,
      directSkinOdds: { rare: 0.15, epic: 0.30, legendary: 0.31, mythic: 0.24 },
      focusSets: ['imperium_salusa', 'sisterhood_guild'],
      preferredDirectSkin: null,
      accent: '#fb923c'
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
    { id: 'stage_clear', label: '1× Planeten-Bonuslevel meistern', shortLabel: '1× Bonuslevel', icon: '🌌', stat: 'stagesCleared', target: 1, reward: 140, unit: '' },
    { id: 'spice_40', label: '40 Spice in einem Flug sammeln', shortLabel: '40 Spice', icon: '✦', stat: 'spiceRun', target: 40, reward: 45, unit: '' },
    { id: 'combo_5', label: 'Kombo x5 erreichen', shortLabel: 'Kombo x5', icon: '🔥', stat: 'bestCombo', target: 5, reward: 50, unit: '' },
    { id: 'alt_120', label: 'Stratosphäre meistern (120 m Höhe)', shortLabel: '120 m Höhe', icon: '🛰', stat: 'maxAltitude', target: 120, reward: 75, unit: 'm' },
    { id: 'alt_320', label: 'Niederen Orbit erreichen (320 m Höhe)', shortLabel: '320 m Höhe', icon: '🛰', stat: 'maxAltitude', target: 320, reward: 110, unit: 'm' },
    { id: 'strat_hit', label: '1× Satellit oder Bene-Gesserit-Schiff', shortLabel: '1× Orbit-Objekt', icon: '👁', stat: 'orbitalHits', target: 1, reward: 75, unit: '' },
    { id: 'warp_1', label: '1× Highliner-Planetenwarp', shortLabel: '1× Warp', icon: '🌌', stat: 'warps', target: 1, reward: 120, unit: '' }
  ];

  // Arrakis = main endless world (exclusive Spice & Sandworms).
  // Caladan, Giedi Prime & Salusa Secundus = finite high-risk Bonus Stages reached via Orbit Heighliner!
  const PLANETS = [
    {
      id: 'arrakis',
      name: 'Arrakis',
      shortName: 'Arrakis',
      icon: '🏜',
      isBonusStage: false,
      stageLength: 0,
      resourceKey: null,
      resourceIcon: '✦',
      resourceName: 'Spice',
      subtitle: 'Wüstenplanet • Einzige Welt mit Spice & Sandwürmern',
      codexId: null,
      accent: '#e8a849',
      atmosphereColor: [255, 178, 92],
      sunStyle: 'desert',
      gravityMult: 1.0,
      dragMult: 1.0,
      spiceMult: 1.0,
      solariMult: 1.0,
      biomes: BIOMES
    },
    {
      id: 'caladan',
      name: 'Caladan',
      shortName: 'Caladan',
      icon: '🌊',
      isBonusStage: true,
      stageLength: 750,
      resourceKey: 'caladan',
      resourceIcon: '💧',
      resourceName: 'Wasser-Kristall',
      subtitle: '750 m Ozean-Bonuslevel • Water-Skimming • 💧 Wasser-Kristalle',
      codexId: 'planet_caladan',
      accent: '#34d399',
      atmosphereColor: [56, 189, 248],
      sunStyle: 'ocean',
      gravityMult: 0.94,
      dragMult: 0.92,
      spiceMult: 0,
      solariMult: 1.25,
      biomes: [
        {
          at: 0,
          name: 'Smaragdküste',
          skyTop: [34, 88, 128],
          skyMid: [74, 152, 178],
          skyBottom: [152, 214, 218],
          sunColor: [240, 253, 250],
          sunGlow: [125, 211, 252],
          ridge1: [32, 92, 108],
          ridge2: [24, 72, 86],
          ridge3: [18, 52, 66],
          sandTop: [98, 178, 158],
          sandMid: [42, 118, 112],
          sandDeep: [18, 62, 68],
          crest: [198, 246, 232],
          stars: 0.08,
          moonAlpha: 0.35
        },
        {
          at: 800,
          name: 'Nebel-Fjorde',
          skyTop: [24, 64, 106],
          skyMid: [54, 118, 154],
          skyBottom: [124, 186, 202],
          sunColor: [224, 242, 254],
          sunGlow: [94, 234, 212],
          ridge1: [28, 78, 98],
          ridge2: [20, 58, 78],
          ridge3: [14, 42, 58],
          sandTop: [76, 156, 148],
          sandMid: [34, 98, 104],
          sandDeep: [16, 48, 60],
          crest: [167, 243, 208],
          stars: 0.24,
          moonAlpha: 0.52
        },
        {
          at: 1800,
          name: 'Sturm-Archipel',
          skyTop: [16, 40, 76],
          skyMid: [36, 82, 122],
          skyBottom: [84, 146, 176],
          sunColor: [207, 250, 254],
          sunGlow: [56, 189, 248],
          ridge1: [22, 58, 86],
          ridge2: [16, 42, 68],
          ridge3: [10, 28, 48],
          sandTop: [62, 134, 146],
          sandMid: [26, 78, 98],
          sandDeep: [12, 36, 54],
          crest: [147, 197, 253],
          stars: 0.58,
          moonAlpha: 0.78
        },
        {
          at: 3000,
          name: 'Sternenmeer',
          skyTop: [8, 22, 52],
          skyMid: [20, 52, 92],
          skyBottom: [52, 108, 148],
          sunColor: [224, 242, 254],
          sunGlow: [45, 212, 191],
          ridge1: [16, 44, 72],
          ridge2: [12, 30, 56],
          ridge3: [8, 18, 38],
          sandTop: [54, 122, 144],
          sandMid: [20, 62, 88],
          sandDeep: [10, 26, 44],
          crest: [165, 243, 252],
          stars: 0.9,
          moonAlpha: 0.95
        }
      ]
    },
    {
      id: 'giedi_prime',
      name: 'Giedi Prime',
      shortName: 'Giedi Prime',
      icon: '🌑',
      isBonusStage: true,
      stageLength: 850,
      resourceKey: 'giedi',
      resourceIcon: '⬢',
      resourceName: 'Harkonnen-Erz',
      subtitle: '850 m Industrie-Bonuslevel • Dampfschlote & Flak • ⬢ Harkonnen-Erz',
      codexId: 'planet_giedi',
      accent: '#f87171',
      atmosphereColor: [239, 68, 68],
      sunStyle: 'eclipse',
      gravityMult: 1.05,
      dragMult: 0.95,
      spiceMult: 0,
      solariMult: 1.45,
      biomes: [
        {
          at: 0,
          name: 'Asche-Industrie',
          skyTop: [24, 24, 28],
          skyMid: [58, 56, 62],
          skyBottom: [112, 104, 106],
          sunColor: [20, 18, 22],
          sunGlow: [248, 113, 113],
          ridge1: [64, 62, 68],
          ridge2: [44, 42, 48],
          ridge3: [28, 26, 32],
          sandTop: [124, 118, 120],
          sandMid: [74, 70, 76],
          sandDeep: [32, 30, 36],
          crest: [212, 198, 198],
          stars: 0.35,
          moonAlpha: 0.45
        },
        {
          at: 800,
          name: 'Schwarze Sonne',
          skyTop: [18, 14, 20],
          skyMid: [62, 34, 38],
          skyBottom: [122, 68, 64],
          sunColor: [12, 10, 14],
          sunGlow: [239, 68, 68],
          ridge1: [58, 42, 46],
          ridge2: [38, 26, 32],
          ridge3: [24, 16, 22],
          sandTop: [118, 96, 98],
          sandMid: [68, 52, 56],
          sandDeep: [28, 20, 26],
          crest: [248, 180, 180],
          stars: 0.55,
          moonAlpha: 0.65
        },
        {
          at: 1800,
          name: 'Kessel-Schluchten',
          skyTop: [16, 10, 16],
          skyMid: [54, 22, 26],
          skyBottom: [134, 48, 44],
          sunColor: [10, 8, 12],
          sunGlow: [220, 38, 38],
          ridge1: [48, 28, 32],
          ridge2: [32, 18, 24],
          ridge3: [20, 12, 16],
          sandTop: [108, 76, 78],
          sandMid: [58, 38, 42],
          sandDeep: [24, 14, 18],
          crest: [252, 165, 165],
          stars: 0.72,
          moonAlpha: 0.8
        },
        {
          at: 3000,
          name: 'Barons-Zitadelle',
          skyTop: [10, 8, 14],
          skyMid: [42, 14, 20],
          skyBottom: [108, 28, 32],
          sunColor: [8, 6, 10],
          sunGlow: [239, 68, 68],
          ridge1: [36, 20, 24],
          ridge2: [24, 14, 18],
          ridge3: [14, 8, 12],
          sandTop: [96, 60, 64],
          sandMid: [48, 28, 34],
          sandDeep: [18, 10, 14],
          crest: [248, 113, 113],
          stars: 0.92,
          moonAlpha: 0.95
        }
      ]
    },
    {
      id: 'salusa_secundus',
      name: 'Salusa Secundus',
      shortName: 'Salusa',
      icon: '🔥',
      isBonusStage: true,
      stageLength: 950,
      resourceKey: 'salusa',
      resourceIcon: '🜂',
      resourceName: 'Imperiales Siegel',
      subtitle: '950 m Feuerprobe • Lava-Thermik & Blitze • 🜂 Imperiale Siegel',
      codexId: 'planet_salusa',
      accent: '#fb923c',
      atmosphereColor: [251, 146, 60],
      sunStyle: 'crimson',
      gravityMult: 1.02,
      dragMult: 0.88,
      spiceMult: 0,
      solariMult: 1.70,
      biomes: [
        {
          at: 0,
          name: 'Sardaukar-Ödland',
          skyTop: [96, 28, 26],
          skyMid: [178, 64, 38],
          skyBottom: [240, 134, 72],
          sunColor: [255, 224, 178],
          sunGlow: [251, 113, 60],
          ridge1: [118, 44, 36],
          ridge2: [86, 30, 28],
          ridge3: [54, 18, 20],
          sandTop: [198, 106, 68],
          sandMid: [138, 62, 42],
          sandDeep: [66, 26, 22],
          crest: [254, 215, 170],
          stars: 0.25,
          moonAlpha: 0.45
        },
        {
          at: 800,
          name: 'Strahlungs-Ebene',
          skyTop: [74, 22, 34],
          skyMid: [158, 48, 38],
          skyBottom: [232, 112, 62],
          sunColor: [254, 215, 170],
          sunGlow: [249, 115, 22],
          ridge1: [104, 36, 38],
          ridge2: [72, 24, 28],
          ridge3: [44, 14, 20],
          sandTop: [184, 92, 62],
          sandMid: [122, 52, 38],
          sandDeep: [56, 20, 18],
          crest: [253, 186, 116],
          stars: 0.45,
          moonAlpha: 0.65
        },
        {
          at: 1800,
          name: 'Imperiale Zitadelle',
          skyTop: [46, 16, 32],
          skyMid: [128, 34, 36],
          skyBottom: [214, 88, 52],
          sunColor: [253, 186, 116],
          sunGlow: [239, 68, 68],
          ridge1: [84, 28, 34],
          ridge2: [56, 18, 24],
          ridge3: [34, 10, 16],
          sandTop: [164, 78, 56],
          sandMid: [104, 42, 34],
          sandDeep: [46, 16, 16],
          crest: [251, 146, 60],
          stars: 0.72,
          moonAlpha: 0.82
        },
        {
          at: 3000,
          name: 'Blutmond-Kamm',
          skyTop: [24, 10, 24],
          skyMid: [94, 22, 32],
          skyBottom: [184, 62, 42],
          sunColor: [252, 165, 165],
          sunGlow: [220, 38, 38],
          ridge1: [62, 20, 28],
          ridge2: [40, 12, 20],
          ridge3: [24, 8, 14],
          sandTop: [148, 64, 52],
          sandMid: [88, 32, 30],
          sandDeep: [38, 12, 14],
          crest: [252, 165, 165],
          stars: 0.94,
          moonAlpha: 0.98
        }
      ]
    }
  ];

  function getPlanetById(id) {
    return PLANETS.find((p) => p.id === id) || PLANETS[0];
  }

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
      bestAltitude: 0,
      totalRuns: 0,
      totalWarps: 0,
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
      unlockedPlanets: ['arrakis'],
      selectedPlanet: 'arrakis',
      resources: {
        caladan: 0,
        giedi: 0,
        salusa: 0
      },
      stagesCleared: {
        caladan: 0,
        giedi: 0,
        salusa: 0
      },
      ownedCards: [],
      foilCards: [],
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

      const validPlanetIds = new Set(PLANETS.map((p) => p.id));
      const planetSet = new Set(['arrakis']);
      if (Array.isArray(parsed.unlockedPlanets)) {
        parsed.unlockedPlanets.forEach((id) => {
          if (validPlanetIds.has(id)) planetSet.add(id);
        });
      }
      const unlockedPlanets = Array.from(planetSet);

      const rawRes = parsed.resources || {};
      const resources = {
        caladan: Math.max(0, Math.floor(Number(rawRes.caladan) || 0)),
        giedi: Math.max(0, Math.floor(Number(rawRes.giedi) || 0)),
        salusa: Math.max(0, Math.floor(Number(rawRes.salusa) || 0))
      };
      const rawCleared = parsed.stagesCleared || {};
      const stagesCleared = {
        caladan: Math.max(0, Math.floor(Number(rawCleared.caladan) || 0)),
        giedi: Math.max(0, Math.floor(Number(rawCleared.giedi) || 0)),
        salusa: Math.max(0, Math.floor(Number(rawCleared.salusa) || 0))
      };

      const validCardIds = new Set(CARDS.map((c) => c.id));
      const ownedCardSet = new Set();
      if (Array.isArray(parsed.ownedCards)) {
        parsed.ownedCards.forEach((id) => {
          if (validCardIds.has(id)) ownedCardSet.add(id);
        });
      }
      const ownedCards = Array.from(ownedCardSet);
      const foilCards = Array.isArray(parsed.foilCards)
        ? Array.from(new Set(parsed.foilCards.filter((id) => ownedCardSet.has(id))))
        : [];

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
        bestAltitude: Math.max(0, Math.floor(Number(parsed.bestAltitude) || 0)),
        totalRuns: Math.max(0, Number(parsed.totalRuns) || 0),
        totalWarps: Math.max(0, Math.floor(Number(parsed.totalWarps) || 0)),
        upgrades: Object.assign({}, base.upgrades, parsed.upgrades || {}),
        codex: Array.isArray(parsed.codex) ? parsed.codex : [],
        ownedSkins,
        foilSkins,
        equippedSkin,
        unlockedPlanets,
        selectedPlanet: 'arrakis',
        resources,
        stagesCleared,
        ownedCards,
        foilCards,
        missions,
        completedMissions: Math.max(0, Number(parsed.completedMissions) || 0),
        muted: Boolean(parsed.muted)
      };
    } catch {
      return base;
    }
  }

  function getCardById(id) {
    return CARDS.find((c) => c.id === id) || null;
  }

  function getCardSetById(id) {
    return CARD_SETS.find((s) => s.id === id) || null;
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
  window.TG.PLANETS = PLANETS;
  window.TG.getPlanetById = getPlanetById;
  window.TG.UPGRADES = UPGRADES;
  window.TG.CODEX = CODEX;
  window.TG.SKIN_RARITIES = SKIN_RARITIES;
  window.TG.SKINS = SKINS;
  window.TG.CARD_SETS = CARD_SETS;
  window.TG.CARDS = CARDS;
  window.TG.PACKS = PACKS;
  window.TG.MISSION_TEMPLATES = MISSION_TEMPLATES;
  window.TG.generateMissions = generateMissions;
  window.TG.getSkinById = getSkinById;
  window.TG.getCardById = getCardById;
  window.TG.getCardSetById = getCardSetById;
  window.TG.defaultSave = defaultSave;
  window.TG.loadSave = loadSave;
  window.TG.persistSave = persistSave;
  window.TG.getUpgradeCost = getUpgradeCost;
})();
