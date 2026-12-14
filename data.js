// =========================================================================
// STORAGE KEYS & DEFAULT DATA (STAR CITIZEN LIVE 4.10.3)
// =========================================================================
const STORAGE_KEYS = {
  SETTINGS: 'vios_4103_settings_v3',
  SHIPS: 'vios_4103_ships_v3',
  QUEUE: 'vios_4103_queue_v3',
  LEDGER: 'vios_4103_ledger_v3',
  REFINERY: 'vios_4103_refinery_orders_v3',
  SALVAGE: 'vios_4103_salvage_batches_v3',
  WAYPOINTS: 'vios_4103_crew_waypoints_v3',
  PREFLIGHT: 'vios_4103_preflight_v3',
  MANUAL_PRICES: 'vios_4103_manual_prices_v3',
  LOCATIONS: 'vios_4103_locations_v3',
  UEX_CACHE: 'verse_uex_cache_v1',
  RECENT_ROOMS: 'verse_recent_rooms_v1'
};

const DEFAULT_PREFLIGHT_ITEMS = [
  { id: 'pf-1', label: 'MaxLift / Pyro RYT Tractor Tool + Spare Battery', checked: false, builtin: true },
  { id: 'pf-2', label: 'ARGO ATLS Power Suit Staged in Cargo / Rear Bay', checked: false, builtin: true },
  { id: 'pf-3', label: 'Spare 1/2/4 SCU Stor*All Crates Loaded', checked: false, builtin: true },
  { id: 'pf-4', label: 'MedPens, Oxypens & Cruz Lux Hydration Stowed', checked: false, builtin: true },
  { id: 'pf-5', label: 'Quantum & Hydrogen Fuel Topped Off at Pad', checked: false, builtin: true },
  { id: 'pf-6', label: 'Power Triangle, Shields & Gimbal / Turret Locks Verified', checked: false, builtin: true }
];

const CRATE_SIZES = [32, 24, 16, 8, 4, 2, 1];

// Salvage Ship Presets (Grid + Internal Buffer + Max Printable Box)
const SALVAGE_HULL_PRESETS = [
  { id: 'vulture', name: 'Drake Vulture', gridScu: 12, bufferScu: 13, maxBox: 1, defaultDest: 'Orison TDD (Crusader)' },
  { id: 'fortune', name: 'MISC Fortune', gridScu: 16, bufferScu: 12, maxBox: 1, defaultDest: 'Area18 TDD (ArcCorp)' },
  { id: 'salvation', name: 'RSI Salvation', gridScu: 6, bufferScu: 6, maxBox: 1, defaultDest: 'Lorville CBD/TDD (Hurston)' },
  { id: 'moth', name: 'ARGO MOTH', gridScu: 224, bufferScu: 48, maxBox: 8, defaultDest: 'New Babbage TDD (microTech)' },
  { id: 'reclaimer', name: 'Aegis Reclaimer', gridScu: 420, bufferScu: 240, maxBox: 16, defaultDest: 'Orison TDD (Crusader)' }
];

// 1-Click Salvage Wreck & Target Presets
const SALVAGE_WRECK_PRESETS = [
  { id: 'panels', label: 'Debris Panel Cluster', tag: 'Aaron Halo // Panel Cluster', rmc: 22, cm: 0, fee: 0, loot: 0, contraband: false },
  { id: 'cutlass', label: 'Cutlass / Freelancer', tag: 'Yela Belt // Cutlass Wreck', rmc: 8, cm: 12, fee: 1000, loot: 2500, contraband: false },
  { id: 'connie', label: 'Constellation / Corsair', tag: 'Daymar Orbit // Corsair Wreck', rmc: 18, cm: 28, fee: 5000, loot: 8000, contraband: false },
  { id: 'c2', label: 'C2 Hercules / Cat', tag: 'HUR-L2 // C2 Hercules Wreck', rmc: 46, cm: 84, fee: 20000, loot: 24000, contraband: false },
  { id: 'hammerhead', label: 'Hammerhead / 890J', tag: 'Pyro V // Hammerhead Wreck', rmc: 85, cm: 165, fee: 50000, loot: 45000, contraband: false },
  { id: 'risky', label: 'Unverified Risky Wreck', tag: 'Grim HEX Sector // Risky Hull', rmc: 24, cm: 34, fee: 15000, loot: 38000, contraband: true }
];

// All 9 Official Star Citizen Refining Methods
const REFINERY_METHODS = [
  { id: 'dinyx', name: 'Dinyx Solventation', yieldTier: 'HIGH', speedTier: 'SLOWEST', costTier: 'LOW', defaultHours: 8, defaultMins: 0 },
  { id: 'ferron', name: 'Ferron Exchange', yieldTier: 'HIGH', speedTier: 'MODERATE-SLOW', costTier: 'MODERATE', defaultHours: 4, defaultMins: 30 },
  { id: 'pyrometric', name: 'Pyrometric Chromalysis', yieldTier: 'HIGH', speedTier: 'MODERATE-FAST', costTier: 'HIGH', defaultHours: 2, defaultMins: 45 },
  { id: 'thermonatic', name: 'Thermonatic Deposition', yieldTier: 'MODERATE', speedTier: 'SLOW', costTier: 'LOW', defaultHours: 5, defaultMins: 15 },
  { id: 'electrostarolysis', name: 'Electrostarolysis', yieldTier: 'MODERATE', speedTier: 'MODERATE', costTier: 'MODERATE', defaultHours: 3, defaultMins: 0 },
  { id: 'gaskin', name: 'Gaskin Process', yieldTier: 'MODERATE', speedTier: 'FAST', costTier: 'HIGH', defaultHours: 1, defaultMins: 45 },
  { id: 'kazen', name: 'Kazen Winnowing', yieldTier: 'LOW', speedTier: 'MODERATE-SLOW', costTier: 'LOW', defaultHours: 3, defaultMins: 30 },
  { id: 'cormack', name: 'Cormack Method', yieldTier: 'LOW', speedTier: 'FAST', costTier: 'MODERATE', defaultHours: 1, defaultMins: 15 },
  { id: 'xcr', name: 'XCR Reaction', yieldTier: 'LOW', speedTier: 'FASTEST', costTier: 'HIGH', defaultHours: 0, defaultMins: 40 }
];

// Star Citizen Refinery Decks & Station Yield Specializations (Stanton, Pyro, Nyx)
const REFINERY_STATIONS = [
  { name: 'ARC-L1 Wide Forest', system: 'STANTON', bonus: '+11% Quartz, +7% Beryl, +3% Quantanium', defaultSell: 'Area18 TDD (ArcCorp)' },
  { name: 'ARC-L2 Lively Pathway', system: 'STANTON', bonus: '+7% Gold, +5% Quantanium (High Speed)', defaultSell: 'Area18 TDD (ArcCorp)' },
  { name: 'ARC-L4 Faint Glen', system: 'STANTON', bonus: '+5% Taranite, +4% Laranite', defaultSell: 'Area18 TDD (ArcCorp)' },
  { name: 'CRU-L1 Ambitious Dream', system: 'STANTON', bonus: '+7% Beryl, +7% Corundum, +6% Agricium', defaultSell: 'Orison TDD (Crusader)' },
  { name: 'HUR-L1 Green Glade', system: 'STANTON', bonus: '+4% Tungsten, +2% Quantanium', defaultSell: 'Lorville CBD/TDD (Hurston)' },
  { name: 'HUR-L2 Faithful Dream', system: 'STANTON', bonus: '+2% Quantanium, +5% Taranite', defaultSell: 'Lorville CBD/TDD (Hurston)' },
  { name: 'MIC-L1 Shallow Frontier', system: 'STANTON', bonus: '+8% Agricium, +6% Laranite', defaultSell: 'New Babbage TDD (microTech)' },
  { name: 'MIC-L2 Long Forest', system: 'STANTON', bonus: '+9% Bexalite, +9% Gold, +9% Tungsten', defaultSell: 'New Babbage TDD (microTech)' },
  { name: 'MIC-L5 Modern Icarus', system: 'STANTON', bonus: '+13% Titanium, +12% Bexalite, +4% Quant', defaultSell: 'New Babbage TDD (microTech)' },
  { name: 'Checkmate (Pyro II)', system: 'PYRO', bonus: '+8% Riccite, +6% Stileron', defaultSell: 'Ruin Station (Terminus)' },
  { name: 'Orbituary (Bloom)', system: 'PYRO', bonus: '+9% Savrilium, +5% Lindinium', defaultSell: 'Ruin Station (Terminus)' },
  { name: 'Ruin Station (Terminus)', system: 'PYRO', bonus: '+7% Stileron, +7% Taranite', defaultSell: 'Orison TDD (Crusader)' },
  { name: 'Starlight Service Station (Pyro I)', system: 'PYRO', bonus: '+6% Riccite, +5% Bexalite', defaultSell: 'Checkmate (Pyro II)' },
  { name: 'Levski Grand Barter (Delamar)', system: 'NYX', bonus: '+10% Pressurized Ice, +9% Taranite', defaultSell: 'New Babbage TDD (microTech)' }
];

// 15 Built-In Ships with Explicit Zone Capacities, Priorities & Physical Max Crate Footprints
const BUILTIN_SHIPS = [
  {
    {
    id: 'rsi-galaxy',
    name: 'RSI Galaxy (Cargo Module)',
    manufacturer: 'RSI',
    builtin: true,
    zones: [
      { id: 'galaxy-center', name: 'Center Lift Bay (Fast Drop)', capacity: 144, priority: 1, maxCrateSize: 32 },
      { id: 'galaxy-port', name: 'Port Side Cargo Grid', capacity: 256, priority: 2, maxCrateSize: 32 },
      { id: 'galaxy-stbd', name: 'Starboard Side Cargo Grid', capacity: 256, priority: 2, maxCrateSize: 32 },
      { id: 'galaxy-rear', name: 'Rear Bay Grid', capacity: 64, priority: 3, maxCrateSize: 32, isGalaxyHangar: true }
    ]
  },
  {
    id: 'crusader-c2',
    name: 'Crusader Hercules C2',
    manufacturer: 'CRUSADER',
    builtin: true,
    zones: [
      { id: 'c2-fwd', name: 'Forward Ramp Bay', capacity: 192, priority: 1, maxCrateSize: 32 },
      { id: 'c2-aft', name: 'Aft Ramp Bay', capacity: 192, priority: 1, maxCrateSize: 32 },
      { id: 'c2-mid', name: 'Center Main Deck', capacity: 312, priority: 2, maxCrateSize: 32 }
    ]
  },
  {
    id: 'drake-caterpillar',
    name: 'Drake Caterpillar',
    manufacturer: 'DRAKE',
    builtin: true,
    zones: [
      { id: 'cat-front', name: 'Front Bow Module', capacity: 144, priority: 1, maxCrateSize: 24 },
      { id: 'cat-mod2', name: 'Module Bay 02', capacity: 144, priority: 2, maxCrateSize: 24 },
      { id: 'cat-mod3', name: 'Module Bay 03', capacity: 144, priority: 2, maxCrateSize: 24 },
      { id: 'cat-mod4', name: 'Module Bay 04 (Aft)', capacity: 144, priority: 3, maxCrateSize: 24 }
    ]
  },
  {
    id: 'misc-hull-c',
    name: 'MISC Hull C',
    manufacturer: 'MISC',
    builtin: true,
    zones: [
      { id: 'hc-top', name: 'Dorsal Spindle Arms', capacity: 1152, priority: 1, maxCrateSize: 32 },
      { id: 'hc-bot', name: 'Ventral Spindle Arms', capacity: 1152, priority: 1, maxCrateSize: 32 },
      { id: 'hc-port', name: 'Port Spindle Arms', capacity: 1152, priority: 2, maxCrateSize: 32 },
      { id: 'hc-stbd', name: 'Starboard Spindle Arms', capacity: 1152, priority: 2, maxCrateSize: 32 }
    ]
  },
  {
    id: 'gatac-railen',
    name: 'Gatac Railen (Xi\'an Hauler)',
    manufacturer: 'GATAC',
    builtin: true,
    zones: [
      { id: 'railen-aft', name: 'Aft Triangular Pod Array', capacity: 128, priority: 1, maxCrateSize: 16 },
      { id: 'railen-port', name: 'Port Grav-Lev Pod Array', capacity: 96, priority: 2, maxCrateSize: 16 },
      { id: 'railen-stbd', name: 'Starboard Grav-Lev Pod Array', capacity: 96, priority: 2, maxCrateSize: 16 }
    ]
  },
  {
    id: 'gatac-hyun',
    name: 'Gatac Hyūn (Industrial Duo)',
    manufacturer: 'GATAC',
    builtin: true,
    zones: [
      { id: 'hyun-ore', name: 'Port/Stbd Ore Pod Grid', capacity: 32, priority: 1, maxCrateSize: 8 },
      { id: 'hyun-salvage', name: 'Aft Salvage & Cargo Grid', capacity: 32, priority: 2, maxCrateSize: 8 }
    ]
  },
  {
    id: 'argo-moth',
    name: 'ARGO MOTH (Medium Salvage)',
    manufacturer: 'ARGO',
    builtin: true,
    zones: [
      { id: 'moth-aft', name: 'Aft Salvage Bay Grid', capacity: 128, priority: 1, maxCrateSize: 8 },
      { id: 'moth-ext', name: 'Port/Stbd External Pod Grid', capacity: 96, priority: 2, maxCrateSize: 8 },
      { id: 'moth-buf', name: 'Internal Hopper Buffer', capacity: 48, priority: 3, maxCrateSize: 8 }
    ]
  },
  {
    id: 'argo-raft',
    name: 'ARGO RAFT',
    manufacturer: 'ARGO',
    builtin: true,
    zones: [
      { id: 'raft-c1', name: 'Container Clamp #1 (Aft)', capacity: 32, priority: 1, maxCrateSize: 32 },
      { id: 'raft-c2', name: 'Container Clamp #2 (Mid)', capacity: 32, priority: 2, maxCrateSize: 32 },
      { id: 'raft-c3', name: 'Container Clamp #3 (Fwd)', capacity: 32, priority: 3, maxCrateSize: 32 }
    ]
  },
  {
    id: 'rsi-taurus',
    name: 'RSI Constellation Taurus',
    manufacturer: 'RSI',
    builtin: true,
    zones: [
      { id: 'taurus-main', name: 'Main Lower Cargo Lift', capacity: 168, priority: 1, maxCrateSize: 24 },
      { id: 'taurus-smug', name: 'Aft Shielded Smuggling Bay', capacity: 6, priority: 2, maxCrateSize: 2 }
    ]
  },
  {
    id: 'misc-freelancer-max',
    name: 'MISC Freelancer MAX',
    manufacturer: 'MISC',
    builtin: true,
    zones: [
      { id: 'fmax-aft', name: 'Aft Ramp Bay', capacity: 36, priority: 1, maxCrateSize: 16 },
      { id: 'fmax-main', name: 'Wide-Body Center Hold', capacity: 84, priority: 2, maxCrateSize: 16 }
    ]
  },
  {
    id: 'drake-vulture',
    name: 'Drake Vulture (Salvage)',
    manufacturer: 'DRAKE',
    builtin: true,
    zones: [
      { id: 'vul-grid', name: 'Aft Ejector Cargo Grid', capacity: 12, priority: 1, maxCrateSize: 1 },
      { id: 'vul-buf', name: 'Internal Filler Buffer', capacity: 13, priority: 2, maxCrateSize: 1 }
    ]
  },
  {
    id: 'misc-fortune',
    name: 'MISC Fortune (Salvage)',
    manufacturer: 'MISC',
    builtin: true,
    zones: [
      { id: 'fort-grid', name: 'External Cargo Rack Grid', capacity: 16, priority: 1, maxCrateSize: 1 },
      { id: 'fort-buf', name: 'Internal Hopper Buffer', capacity: 12, priority: 2, maxCrateSize: 1 }
    ]
  },
  {
    id: 'aegis-reclaimer',
    name: 'Aegis Reclaimer (Heavy Salvage)',
    manufacturer: 'ANVIL',
    builtin: true,
    zones: [
      { id: 'rec-lift', name: 'Rear Salvage Elevator Grid', capacity: 180, priority: 1, maxCrateSize: 16 },
      { id: 'rec-hold', name: 'Salvage Processing Hold', capacity: 240, priority: 2, maxCrateSize: 16 },
      { id: 'rec-buf', name: 'Hopper Buffer Storage', capacity: 240, priority: 3, maxCrateSize: 16 }
    ]
  },
  {
    id: 'argo-mole',
    name: 'ARGO MOLE (Multi-Crew Mining)',
    manufacturer: 'ARGO',
    builtin: true,
    zones: [
      { id: 'mole-port', name: 'Port Detachable Ore Pods', capacity: 48, priority: 1, maxCrateSize: 12 },
      { id: 'mole-stbd', name: 'Starboard Detachable Ore Pods', capacity: 48, priority: 2, maxCrateSize: 12 }
    ]
  },
  {
    id: 'misc-prospector',
    name: 'MISC Prospector (Solo Mining)',
    manufacturer: 'MISC',
    builtin: true,
    zones: [
      { id: 'prosp-pods', name: 'Saddlebag Ore Pods (4x 8 SCU)', capacity: 32, priority: 1, maxCrateSize: 8 }
    ]
  }
];

// 105 Star Citizen Live 4.10.3 Commodities across 7 Categories
const DEFAULT_COMMODITIES = [
  // Metals & Alloys (29)
  { name: 'Quantanium', category: 'Metals & Alloys', system: 'ALL', buy: 0, sell: 24800, illegal: false },
  { name: 'Gold', category: 'Metals & Alloys', system: 'STANTON', buy: 6180, sell: 7490, illegal: false },
  { name: 'Taranite', category: 'Metals & Alloys', system: 'ALL', buy: 0, sell: 8950, illegal: false },
  { name: 'Bexalite', category: 'Metals & Alloys', system: 'ALL', buy: 5890, sell: 7620, illegal: false },
  { name: 'Laranite', category: 'Metals & Alloys', system: 'STANTON', buy: 2680, sell: 3290, illegal: false },
  { name: 'Riccite', category: 'Metals & Alloys', system: 'PYRO', buy: 6450, sell: 8120, illegal: false },
  { name: 'Stileron', category: 'Metals & Alloys', system: 'PYRO', buy: 7100, sell: 8940, illegal: false },
  { name: 'Savrilium', category: 'Metals & Alloys', system: 'PYRO', buy: 5280, sell: 6790, illegal: false },
  { name: 'Lindinium', category: 'Metals & Alloys', system: 'PYRO', buy: 4150, sell: 5380, illegal: false },
  { name: 'Agricium', category: 'Metals & Alloys', system: 'STANTON', buy: 2350, sell: 2940, illegal: false },
  { name: 'Titanium', category: 'Metals & Alloys', system: 'STANTON', buy: 760, sell: 1090, illegal: false },
  { name: 'Diamond', category: 'Metals & Alloys', system: 'STANTON', buy: 5850, sell: 7190, illegal: false },
  { name: 'Aluminium', category: 'Metals & Alloys', system: 'STANTON', buy: 125, sell: 185, illegal: false },
  { name: 'Copper', category: 'Metals & Alloys', system: 'STANTON', buy: 480, sell: 685, illegal: false },
  { name: 'Corundum', category: 'Metals & Alloys', system: 'STANTON', buy: 220, sell: 335, illegal: false },
  { name: 'Tungsten', category: 'Metals & Alloys', system: 'STANTON', buy: 360, sell: 525, illegal: false },
  { name: 'Quartz', category: 'Metals & Alloys', system: 'STANTON', buy: 145, sell: 225, illegal: false },
  { name: 'Iron', category: 'Metals & Alloys', system: 'STANTON', buy: 185, sell: 275, illegal: false },
  { name: 'Hephaestanite', category: 'Metals & Alloys', system: 'ALL', buy: 1180, sell: 1620, illegal: false },
  { name: 'Tin', category: 'Metals & Alloys', system: 'PYRO', buy: 390, sell: 560, illegal: false },
  { name: 'Cobalt', category: 'Metals & Alloys', system: 'STANTON', buy: 540, sell: 760, illegal: false },
  { name: 'Beryllium', category: 'Metals & Alloys', system: 'STANTON', buy: 2210, sell: 2740, illegal: false },
  { name: 'Silicon', category: 'Metals & Alloys', system: 'STANTON', buy: 410, sell: 615, illegal: false },
  { name: 'Bismuth', category: 'Metals & Alloys', system: 'STANTON', buy: 1680, sell: 2240, illegal: false },
  { name: 'Borase', category: 'Metals & Alloys', system: 'ALL', buy: 2890, sell: 3650, illegal: false },
  { name: 'Atlasium', category: 'Metals & Alloys', system: 'PYRO', buy: 1420, sell: 1960, illegal: false },
  { name: 'Lead', category: 'Metals & Alloys', system: 'STANTON', buy: 340, sell: 495, illegal: false },
  { name: 'Mercury', category: 'Metals & Alloys', system: 'PYRO', buy: 980, sell: 1360, illegal: false },
  { name: 'Torite', category: 'Metals & Alloys', system: 'ALL', buy: 2150, sell: 2820, illegal: false },

  // Minerals & Gems (11)
  { name: 'Carinite', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 36800, illegal: false },
  { name: 'Carinite (Pure)', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 58400, illegal: false },
  { name: 'Janalite', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 145000, illegal: false },
  { name: 'Hadanite', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 27500, illegal: false },
  { name: 'Dolivine', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 13000, illegal: false },
  { name: 'Aphorite', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 15250, illegal: false },
  { name: 'Feynmaline', category: 'Minerals & Gems', system: 'PYRO', buy: 0, sell: 24200, illegal: false },
  { name: 'Glacosite', category: 'Minerals & Gems', system: 'NYX', buy: 0, sell: 31800, illegal: false },
  { name: 'Beradom', category: 'Minerals & Gems', system: 'NYX', buy: 0, sell: 29500, illegal: false },
  { name: 'Jaclium', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 21400, illegal: false },
  { name: 'Saldynium', category: 'Minerals & Gems', system: 'STANTON', buy: 0, sell: 26800, illegal: false },

  // Gases (12)
  { name: 'Hydrogen', category: 'Gases', system: 'ALL', buy: 940, sell: 1340, illegal: false },
  { name: 'Quantum Fuel', category: 'Gases', system: 'ALL', buy: 1250, sell: 1740, illegal: false },
  { name: 'Nitrogen', category: 'Gases', system: 'STANTON', buy: 290, sell: 430, illegal: false },
  { name: 'Oxygen', category: 'Gases', system: 'PYRO', buy: 195, sell: 295, illegal: false },
  { name: 'Helium', category: 'Gases', system: 'NYX', buy: 1120, sell: 1610, illegal: false },
  { name: 'Argon', category: 'Gases', system: 'STANTON', buy: 420, sell: 610, illegal: false },
  { name: 'Methane', category: 'Gases', system: 'PYRO', buy: 510, sell: 735, illegal: false },
  { name: 'Neon (Gas)', category: 'Gases', system: 'PYRO', buy: 620, sell: 890, illegal: false },
  { name: 'Fluorine', category: 'Gases', system: 'STANTON', buy: 245, sell: 365, illegal: false },
  { name: 'Chlorine', category: 'Gases', system: 'STANTON', buy: 140, sell: 215, illegal: false },
  { name: 'Ammonia', category: 'Gases', system: 'STANTON', buy: 380, sell: 545, illegal: false },
  { name: 'CO2', category: 'Gases', system: 'STANTON', buy: 110, sell: 175, illegal: false },

  // Agricultural & Organics (19)
  { name: 'Revenant Tree Pollen', category: 'Agricultural & Organics', system: 'PYRO', buy: 2450, sell: 3420, illegal: false },
  { name: 'Blue Bilva', category: 'Agricultural & Organics', system: 'PYRO', buy: 1450, sell: 2040, illegal: false },
  { name: 'Golden Medmon', category: 'Agricultural & Organics', system: 'PYRO', buy: 1690, sell: 2320, illegal: false },
  { name: 'Distilled Spirits', category: 'Agricultural & Organics', system: 'STANTON', buy: 460, sell: 685, illegal: false },
  { name: 'Processed Food', category: 'Agricultural & Organics', system: 'STANTON', buy: 135, sell: 210, illegal: false },
  { name: 'Stims', category: 'Agricultural & Organics', system: 'STANTON', buy: 310, sell: 465, illegal: false },
  { name: 'Agro-Goods', category: 'Agricultural & Organics', system: 'STANTON', buy: 115, sell: 180, illegal: false },
  { name: 'Agricultural Supplies', category: 'Agricultural & Organics', system: 'STANTON', buy: 105, sell: 165, illegal: false },
  { name: 'Fresh Food', category: 'Agricultural & Organics', system: 'STANTON', buy: 185, sell: 280, illegal: false },
  { name: 'CK13-GID Seed Blend', category: 'Agricultural & Organics', system: 'STANTON', buy: 820, sell: 1180, illegal: false },
  { name: 'Laranite-Enriched Soil', category: 'Agricultural & Organics', system: 'STANTON', buy: 590, sell: 860, illegal: false },
  { name: 'Pitambu', category: 'Agricultural & Organics', system: 'PYRO', buy: 1320, sell: 1880, illegal: false },
  { name: 'Prota', category: 'Agricultural & Organics', system: 'PYRO', buy: 980, sell: 1410, illegal: false },
  { name: 'Sunset Berries', category: 'Agricultural & Organics', system: 'PYRO', buy: 1140, sell: 1650, illegal: false },
  { name: 'Yearning Poppy', category: 'Agricultural & Organics', system: 'PYRO', buy: 1750, sell: 2410, illegal: false },
  { name: 'Ranta Dung', category: 'Agricultural & Organics', system: 'STANTON', buy: 0, sell: 1200, illegal: false },
  { name: 'Bio-Waste', category: 'Agricultural & Organics', system: 'STANTON', buy: 15, sell: 55, illegal: false },
  { name: 'Waste', category: 'Agricultural & Organics', system: 'STANTON', buy: 12, sell: 45, illegal: false },
  { name: 'Scrap', category: 'Agricultural & Organics', system: 'ALL', buy: 165, sell: 255, illegal: false },

  // Medical & Chemicals (11)
  { name: 'Medical Supplies', category: 'Medical & Chemicals', system: 'STANTON', buy: 1620, sell: 2080, illegal: false },
  { name: 'Anesthetic', category: 'Medical & Chemicals', system: 'STANTON', buy: 1290, sell: 1780, illegal: false },
  { name: 'Dymantium', category: 'Medical & Chemicals', system: 'STANTON', buy: 2480, sell: 3290, illegal: false },
  { name: 'Osoian Hides', category: 'Medical & Chemicals', system: 'PYRO', buy: 2150, sell: 2940, illegal: false },
  { name: 'Compboard', category: 'Medical & Chemicals', system: 'STANTON', buy: 1940, sell: 2590, illegal: false },
  { name: 'Audio Visual Equipment', category: 'Medical & Chemicals', system: 'STANTON', buy: 1580, sell: 2140, illegal: false },
  { name: 'Holographic Displays', category: 'Medical & Chemicals', system: 'STANTON', buy: 2290, sell: 3010, illegal: false },
  { name: 'Party Favors', category: 'Medical & Chemicals', system: 'STANTON', buy: 1420, sell: 1950, illegal: false },
  { name: 'Souvenirs', category: 'Medical & Chemicals', system: 'STANTON', buy: 1680, sell: 2290, illegal: false },
  { name: 'Bioplastic', category: 'Medical & Chemicals', system: 'STANTON', buy: 640, sell: 920, illegal: false },
  { name: 'Thermalfoam', category: 'Medical & Chemicals', system: 'STANTON', buy: 860, sell: 1240, illegal: false },

  // Processed Goods & Salvage (15)
  { name: 'Recycled Material Composite (RMC)', category: 'Processed Goods & Salvage', system: 'ALL', buy: 0, sell: 7850, illegal: false },
  { name: 'Construction Materials (CM)', category: 'Processed Goods & Salvage', system: 'ALL', buy: 0, sell: 11200, illegal: false },
  { name: 'Diamond Laminate', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 4650, sell: 5890, illegal: false },
  { name: 'Titanium Plating', category: 'Processed Goods & Salvage', system: 'PYRO', buy: 1340, sell: 1890, illegal: false },
  { name: 'Carbon-Silk', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 3120, sell: 4050, illegal: false },
  { name: 'Astatine', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 760, sell: 1050, illegal: false },
  { name: 'Iodine', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 35, sell: 72, illegal: false },
  { name: 'Pressurized Ice', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 790, sell: 1190, illegal: false },
  { name: 'Cadmium Allinide', category: 'Processed Goods & Salvage', system: 'PYRO', buy: 2790, sell: 3680, illegal: false },
  { name: 'Carbon', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 280, sell: 415, illegal: false },
  { name: 'Degnous Root', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 1480, sell: 2060, illegal: false },
  { name: 'Ferro-Tungsten', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 1390, sell: 1890, illegal: false },
  { name: 'Laranite Paste', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 1920, sell: 2540, illegal: false },
  { name: 'Ship Ammunition', category: 'Processed Goods & Salvage', system: 'ALL', buy: 1850, sell: 2490, illegal: false },
  { name: 'Steel', category: 'Processed Goods & Salvage', system: 'STANTON', buy: 320, sell: 475, illegal: false },

  // Vice & Contraband (9)
  { name: 'Maze', category: 'Vice & Contraband', system: 'STANTON', buy: 14500, sell: 19800, illegal: true },
  { name: 'WiDoW', category: 'Vice & Contraband', system: 'STANTON', buy: 12800, sell: 16400, illegal: true },
  { name: 'SLAM', category: 'Vice & Contraband', system: 'STANTON', buy: 10400, sell: 13650, illegal: true },
  { name: 'Altruciatoxin', category: 'Vice & Contraband', system: 'STANTON', buy: 9850, sell: 12900, illegal: true },
  { name: 'E\'tam', category: 'Vice & Contraband', system: 'STANTON', buy: 8200, sell: 10850, illegal: true },
  { name: 'Neon', category: 'Vice & Contraband', system: 'STANTON', buy: 6900, sell: 9150, illegal: true },
  { name: 'Decari', category: 'Vice & Contraband', system: 'PYRO', buy: 7400, sell: 9650, illegal: true },
  { name: 'Glow', category: 'Vice & Contraband', system: 'PYRO', buy: 7600, sell: 9950, illegal: true },
  { name: 'Amioshi Plague', category: 'Vice & Contraband', system: 'PYRO', buy: 11200, sell: 14600, illegal: true }
];

// 225 Star Citizen Live 4.10.3 Terminals & Outposts (Stanton, Pyro, Nyx)
const DEFAULT_LOCATIONS = [
  { name: 'Lorville CBD/TDD (Hurston)', system: 'STANTON' },
  { name: 'Orison TDD (Crusader)', system: 'STANTON' },
  { name: 'Area18 TDD (ArcCorp)', system: 'STANTON' },
  { name: 'New Babbage TDD (microTech)', system: 'STANTON' },
  { name: 'Port Tressler (microTech)', system: 'STANTON' },
  { name: 'Everus Harbor (Hurston)', system: 'STANTON' },
  { name: 'Baijini Point (ArcCorp)', system: 'STANTON' },
  { name: 'Seraphim Station (Crusader)', system: 'STANTON' },
  { name: 'Grim HEX (Yela Belt)', system: 'STANTON' },
  { name: 'ARC-L1 Wide Forest', system: 'STANTON' },
  { name: 'ARC-L2 Lively Pathway', system: 'STANTON' },
  { name: 'ARC-L3 Modern Express', system: 'STANTON' },
  { name: 'ARC-L4 Faint Glen', system: 'STANTON' },
  { name: 'ARC-L5 Yellow Core', system: 'STANTON' },
  { name: 'CRU-L1 Ambitious Dream', system: 'STANTON' },
  { name: 'CRU-L4 Shallow Fields', system: 'STANTON' },
  { name: 'CRU-L5 Beautiful Glen', system: 'STANTON' },
  { name: 'HUR-L1 Green Glade', system: 'STANTON' },
  { name: 'HUR-L2 Faithful Dream', system: 'STANTON' },
  { name: 'HUR-L3 Thundering Express', system: 'STANTON' },
  { name: 'HUR-L4 Melodic Fields', system: 'STANTON' },
  { name: 'HUR-L5 High Course', system: 'STANTON' },
  { name: 'MIC-L1 Shallow Frontier', system: 'STANTON' },
  { name: 'MIC-L2 Long Forest', system: 'STANTON' },
  { name: 'MIC-L3 Endless Odyssey', system: 'STANTON' },
  { name: 'MIC-L4 Red Crossroads', system: 'STANTON' },
  { name: 'MIC-L5 Modern Icarus', system: 'STANTON' },
  { name: 'Stanton-Pyro Jump Gateway', system: 'STANTON' },
  { name: 'Stanton-Nyx Jump Gateway', system: 'STANTON' },
  { name: 'Stanton-Magnus Jump Gateway', system: 'STANTON' },
  { name: 'Stanton-Terra Jump Gateway', system: 'STANTON' },
  { name: 'HDMS-Edmond (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Hadley (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Oparei (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Pinewood (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Stanhope (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Thedus (Hurston)', system: 'STANTON' },
  { name: 'HDMS-Bezdek (Arial)', system: 'STANTON' },
  { name: 'HDMS-Lathan (Arial)', system: 'STANTON' },
  { name: 'HDMS-Anderson (Aberdeen)', system: 'STANTON' },
  { name: 'HDMS-Norgaard (Aberdeen)', system: 'STANTON' },
  { name: 'HDMS-Hahn (Magda)', system: 'STANTON' },
  { name: 'HDMS-Perlman (Magda)', system: 'STANTON' },
  { name: 'HDMS-Woodruff (Ita)', system: 'STANTON' },
  { name: 'HDMS-Ryder (Ita)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SCD-1 (Daymar)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SAL-2 (Lyria)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SAL-5 (Lyria)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMCa-6 (Calliope)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMCa-8 (Calliope)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMO-10 (microTech)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMO-13 (microTech)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMO-18 (microTech)', system: 'STANTON' },
  { name: 'Shubin Mining Facility SMO-22 (microTech)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 045 (Wala)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 048 (Wala)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 056 (Wala)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 061 (Wala)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 141 (Daymar)', system: 'STANTON' },
  { name: 'ArcCorp Mining Area 157 (Yela)', system: 'STANTON' },
  { name: 'Rayari Anvik Research Outpost (Calliope)', system: 'STANTON' },
  { name: 'Rayari Cantwell Research Outpost (Clio)', system: 'STANTON' },
  { name: 'Rayari Deltana Research Outpost (microTech)', system: 'STANTON' },
  { name: 'Rayari Kaltag Research Outpost (Calliope)', system: 'STANTON' },
  { name: 'Rayari McGrath Research Outpost (Clio)', system: 'STANTON' },
  { name: 'Hickes Research Outpost (Cellin)', system: 'STANTON' },
  { name: 'Deakins Research Outpost (Yela)', system: 'STANTON' },
  { name: 'Gallete Family Farms (Cellin)', system: 'STANTON' },
  { name: 'Terra Mills HydroFarm (Cellin)', system: 'STANTON' },
  { name: 'Bountiful Harvest Hydroponics (Daymar)', system: 'STANTON' },
  { name: 'Bud\'s Growery (Euterpe)', system: 'STANTON' },
  { name: 'Shady Glen Farms (Wala)', system: 'STANTON' },
  { name: 'Loveridge Mineral Reserve (Lyria)', system: 'STANTON' },
  { name: 'Humboldt Mines (Lyria)', system: 'STANTON' },
  { name: 'Kudre Ore (Daymar)', system: 'STANTON' },
  { name: 'Tram & Myers Mining (Cellin)', system: 'STANTON' },
  { name: 'Benson Mining Outpost (Yela)', system: 'STANTON' },
  { name: 'Brio\'s Breaker Yard (Daymar)', system: 'STANTON' },
  { name: 'Devlin Scrap & Salvage (Euterpe)', system: 'STANTON' },
  { name: 'Reclamation & Disposal Orinth (Hurston)', system: 'STANTON' },
  { name: 'Samson & Son\'s Salvage Center (Wala)', system: 'STANTON' },
  { name: 'Picker\'s Field (Hurston)', system: 'STANTON' },
  { name: 'Rappel (Hurston)', system: 'STANTON' },
  { name: 'Zephyr (Hurston)', system: 'STANTON' },
  { name: 'Maker\'s Point (Hurston)', system: 'STANTON' },
  { name: 'Weeping Cove (Hurston)', system: 'STANTON' },
  { name: 'Jumptown (Yela)', system: 'STANTON' },
  { name: 'NT-999-XX (Yela)', system: 'STANTON' },
  { name: 'Private Property (Cellin)', system: 'STANTON' },
  { name: 'The Orphanage (Lyria)', system: 'STANTON' },
  { name: 'Buko\'s Bar (Lyria)', system: 'STANTON' },
  { name: 'Nuen Waste Management (Daymar)', system: 'STANTON' },
  { name: 'The Icebreaker (Euterpe)', system: 'STANTON' },
  { name: 'Dunboro (microTech)', system: 'STANTON' },
  { name: 'Ghost Hollow (microTech)', system: 'STANTON' },
  { name: 'Harper\'s Point (microTech)', system: 'STANTON' },
  { name: 'Moreland Hills (microTech)', system: 'STANTON' },
  { name: 'Razor\'s Edge (microTech)', system: 'STANTON' },
  { name: 'Bloodshot Ridge (microTech)', system: 'STANTON' },
  { name: 'Frostbite (microTech)', system: 'STANTON' },
  { name: 'Necropolis (microTech)', system: 'STANTON' },
  { name: 'Covalex Distribution Centre S1DC06 (Hurston)', system: 'STANTON' },
  { name: 'Covalex Distribution Centre S4DC05 (microTech)', system: 'STANTON' },
  { name: 'Greycat Stanton I Production Complex-B (Hurston)', system: 'STANTON' },
  { name: 'Greycat Stanton IV Production Complex-A (microTech)', system: 'STANTON' },
  { name: 'Sakura Sun Goldenrod Workcenter (microTech)', system: 'STANTON' },
  { name: 'Sakura Sun Magnolia Workcenter (Hurston)', system: 'STANTON' },
  { name: 'MicroTech Logistics Depot S4LD01 (microTech)', system: 'STANTON' },
  { name: 'MicroTech Logistics Depot S4LD13 (microTech)', system: 'STANTON' },
  { name: 'Cry-Astro Processing Plant 19-02 (microTech)', system: 'STANTON' },
  { name: 'Cry-Astro Processing Plant 34-12 (microTech)', system: 'STANTON' },
  { name: 'Dupree Industrial Manufacturing Facility (Hurston)', system: 'STANTON' },
  { name: 'Farnesway (Hurston)', system: 'STANTON' },
  { name: 'HDPC-Cassillo (Hurston)', system: 'STANTON' },
  { name: 'Ruin Station (Terminus)', system: 'PYRO' },
  { name: 'Checkmate (Pyro II)', system: 'PYRO' },
  { name: 'Orbituary (Bloom)', system: 'PYRO' },
  { name: 'Patch City (Pyro III)', system: 'PYRO' },
  { name: 'Endgame (Pyro VI)', system: 'PYRO' },
  { name: 'Gaslight (Pyro V)', system: 'PYRO' },
  { name: 'Dudley & Daughters (Pyro VI)', system: 'PYRO' },
  { name: 'Starlight Service Station (Pyro I)', system: 'PYRO' },
  { name: 'Rod\'s Fuel \'N Supplies (Pyro V)', system: 'PYRO' },
  { name: 'Megumi Refueling (Pyro VI)', system: 'PYRO' },
  { name: 'Rat\'s Nest (Pyro V Belt)', system: 'PYRO' },
  { name: 'Pyro-Stanton Jump Gateway', system: 'PYRO' },
  { name: 'Pyro-Nyx Jump Gateway', system: 'PYRO' },
  { name: 'Bueno Ravine (Bloom)', system: 'PYRO' },
  { name: 'Chawla\'s Beach (Pyro IV)', system: 'PYRO' },
  { name: 'Fallow Field (Pyro IV)', system: 'PYRO' },
  { name: 'Jackson\'s Swap (Monox)', system: 'PYRO' },
  { name: 'Last Landings (Monox)', system: 'PYRO' },
  { name: 'Seer\'s Canyon (Vatra)', system: 'PYRO' },
  { name: 'Shepherd\'s Rest (Bloom)', system: 'PYRO' },
  { name: 'Sunset Mesa (Monox)', system: 'PYRO' },
  { name: 'The Golden Riviera (Bloom)', system: 'PYRO' },
  { name: 'Watcher\'s Depot (Pyro IV)', system: 'PYRO' },
  { name: 'Canard View (Terminus)', system: 'PYRO' },
  { name: 'Dinger\'s Depot (Pyro IV)', system: 'PYRO' },
  { name: 'Frigate (Bloom)', system: 'PYRO' },
  { name: 'Rustville (Pyro I)', system: 'PYRO' },
  { name: 'Sacren\'s Plot (Pyro IV)', system: 'PYRO' },
  { name: 'Stenchwater (Pyro I)', system: 'PYRO' },
  { name: 'Windfall (Bloom)', system: 'PYRO' },
  { name: 'Ashlands (Ignis)', system: 'PYRO' },
  { name: 'Kabar\'s Crater (Ignis)', system: 'PYRO' },
  { name: 'Carin\'s Haven (Bloom)', system: 'PYRO' },
  { name: 'Carver\'s Ridge (Bloom)', system: 'PYRO' },
  { name: 'Feo Canyon (Fairo)', system: 'PYRO' },
  { name: 'Ostler\'s Aid (Monox)', system: 'PYRO' },
  { name: 'Prophet\'s Peak (Adir)', system: 'PYRO' },
  { name: 'Scarper\'s Turn (Terminus)', system: 'PYRO' },
  { name: 'Slowburn Depot (Pyro I)', system: 'PYRO' },
  { name: 'Yang\'s Place (Monox)', system: 'PYRO' },
  { name: 'Gray Gardens Depot (Pyro I)', system: 'PYRO' },
  { name: 'Stag\'s Rut (Pyro I)', system: 'PYRO' },
  { name: 'Arid Reach (Monox)', system: 'PYRO' },
  { name: 'Ostler\'s Field (Monox)', system: 'PYRO' },
  { name: 'Frigid Knot (Bloom)', system: 'PYRO' },
  { name: 'Narena\'s Rest (Bloom)', system: 'PYRO' },
  { name: 'Shadowfall (Bloom)', system: 'PYRO' },
  { name: 'Goner\'s Deal (Pyro IV)', system: 'PYRO' },
  { name: 'Kabir\'s Post (Ignis)', system: 'PYRO' },
  { name: 'Farrister\'s Outpost (Fuego)', system: 'PYRO' },
  { name: 'Blackrock Exchange (Terminus)', system: 'PYRO' },
  { name: 'Kinder\'s Field (Terminus)', system: 'PYRO' },
  { name: 'Rough Landing (Terminus)', system: 'PYRO' },
  { name: 'Scarborough\'s Pride (Terminus)', system: 'PYRO' },
  { name: 'Supply Depot (Terminus)', system: 'PYRO' },
  { name: 'Levski Grand Barter (Delamar)', system: 'NYX' },
  { name: 'Levski Admin (Delamar)', system: 'NYX' },
  { name: 'People\'s Service Station Alpha (Nyx Belt)', system: 'NYX' },
  { name: 'People\'s Service Station Delta (Nyx Belt)', system: 'NYX' },
  { name: 'People\'s Service Station Lambda (Nyx Belt)', system: 'NYX' },
  { name: 'People\'s Service Station Theta (Nyx Belt)', system: 'NYX' },
  { name: 'Nyx-Stanton Jump Gateway', system: 'NYX' },
  { name: 'Nyx-Pyro Jump Gateway', system: 'NYX' },
  { name: 'Glaciem Ring Outpost (Nyx)', system: 'NYX' },
  { name: 'Keeger Belt Depot (Nyx)', system: 'NYX' },
  { name: 'Delamar Mining Outpost 01', system: 'NYX' },
  { name: 'Delamar Salvage Yard', system: 'NYX' }
];
