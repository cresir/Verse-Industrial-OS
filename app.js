// =========================================================================
// APPLICATION STATE
// =========================================================================
let state = {
  settings: {
    theme: 'GATAC',
    walletBalance: 1500000,
    activeShipId: 'rsi-galaxy',
    uexEnabled: false,
    uexToken: '',
    uexUseProxy: false,
    fbEnabled: false,
    fbDbUrl: '',
    fbRoomCode: '',
    fbHandle: 'Pilot-1',
    crewSplitPct: 50,
    refineryChimeEnabled: true,
    audioProfile: 'TACTICAL'
  },
  ships: [],
  queue: [],
  ledger: [],
  refineryOrders: [],
  salvageBatches: [],
  crewWaypoints: [],
  preflightItems: [],
  preflightExpanded: false,
  quantumFuelExpanded: false,
  threatIntelExpanded: false,
  deadheadExpanded: false,
  refDraftMinerals: [
    { mineral: 'Quantanium', scu: 16 },
    { mineral: 'Gold', scu: 8 }
  ],
  manualPrices: {},
  uexCache: null,
  uexNewDiscoveries: {
    locations: [],
    commodities: [],
    vehicles: []
  },
  locations: [],
  recentRooms: [],
  legMode: 'TRADE',
  systemFilter: 'ALL',
  uexRuntime: {
    status: 'OFFLINE',
    failsafeReason: '',
    drawerExpanded: true
  },
  crewRuntime: {
    status: 'OFFLINE',
    drawerExpanded: true,
    eventSource: null,
    lastAuthor: 'Local Only',
    isApplyingRemote: false
  },
  refineryTickerInterval: null
};

// =========================================================================
// MFD BOOT-UP SPLASH CONTROLLER
// =========================================================================
let bootTimers = [];
let bootDismissed = false;

function runBootSplashSequence() {
  const splash = document.getElementById('mfd-boot-splash');
  if (!splash) return;

  const steps = [
    { pct: 36, log: '>> LOADED: LIFO BOX TETRIS GRID CALCULATOR ... <span class="text-emerald-400">OK</span>', delay: 220 },
    { pct: 68, log: '>> LOADED: MASTER COMMODITY PRICE BOOK ... <span class="text-emerald-400">OK</span>', delay: 520 },
    { pct: 88, log: '>> CALIBRATING: FREIGHT ELEVATOR TRACTOR SYSTEMS ... <span class="text-emerald-400">OK</span>', delay: 840 },
    { pct: 100, log: '>> MFD BUS ONLINE — READY FOR SORTIE', delay: 1120 }
  ];

  const onKeySkip = () => dismissBootSplash(true);
  window.addEventListener('keydown', onKeySkip, { once: true });

  steps.forEach(s => {
    const t = setTimeout(() => {
      if (bootDismissed) return;
      const bar = document.getElementById('boot-progress-bar');
      const pctEl = document.getElementById('boot-pct-label');
      const logEl = document.getElementById('boot-log-lines');
      if (bar) bar.style.width = `${s.pct}%`;
      if (pctEl) pctEl.textContent = `${s.pct}%`;
      if (logEl) {
        const line = document.createElement('div');
        line.innerHTML = s.log;
        logEl.appendChild(line);
      }
    }, s.delay);
    bootTimers.push(t);
  });

  const endTimer = setTimeout(() => dismissBootSplash(false), 1450);
  bootTimers.push(endTimer);
}

function dismissBootSplash(manualSkip = false) {
  if (bootDismissed) return;
  bootDismissed = true;
  bootTimers.forEach(id => clearTimeout(id));
  bootTimers = [];

  const splash = document.getElementById('mfd-boot-splash');
  if (splash) {
    splash.classList.add('boot-fade-out');
    setTimeout(() => {
      if (splash && splash.parentNode) splash.remove();
    }, 380);
  }
  if (manualSkip) {
    showToast('Boot sequence bypassed — MFD ready.', 'accent');
  }
}

// =========================================================================
// REFINERY JOB COMPLETE SPLASH CONTROLLER
// =========================================================================
let refinerySplashTimer = null;

function showRefineryCompleteSplash(order) {
  const splash = document.getElementById('refinery-complete-splash');
  const card = document.getElementById('refinery-complete-splash-card');
  if (!splash || !card || !order) return;

  const { totalScu } = computeOrderValuation(order);
  const stationEl = document.getElementById('ref-splash-station');
  const metaEl = document.getElementById('ref-splash-meta');
  const mineralsEl = document.getElementById('ref-splash-minerals');
  const queueBtn = document.getElementById('ref-splash-queue-btn');

  if (stationEl) stationEl.textContent = order.stationName;
  if (metaEl) {
    metaEl.textContent = `${totalScu} SCU // Target: ${order.sellDest || 'TDD'}`;
  }

  if (mineralsEl) {
    mineralsEl.innerHTML = (order.minerals || []).map(m =>
      `<span class="px-2 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-mono-hud text-emerald-200">
        ${escapeHtml(m.mineral)} ${m.scu} SCU
      </span>`
    ).join('');
  }

  if (queueBtn) {
    queueBtn.onclick = (evt) => {
      evt.stopPropagation();
      dismissRefinerySplash();
      queueRefineryOrderToPlanner(order.id);
    };
  }

  if (refinerySplashTimer) clearTimeout(refinerySplashTimer);
  splash.classList.remove('hidden');
  requestAnimationFrame(() => {
    card.classList.remove('opacity-0', 'scale-95');
    card.classList.add('opacity-100', 'scale-100');
  });

  refinerySplashTimer = setTimeout(() => dismissRefinerySplash(), 5000);
}

function dismissRefinerySplash() {
  const splash = document.getElementById('refinery-complete-splash');
  const card = document.getElementById('refinery-complete-splash-card');
  if (refinerySplashTimer) {
    clearTimeout(refinerySplashTimer);
    refinerySplashTimer = null;
  }
  if (!splash || !card) return;

  card.classList.remove('opacity-100', 'scale-100');
  card.classList.add('opacity-0', 'scale-95');
  setTimeout(() => {
    if (card.classList.contains('opacity-0')) {
      splash.classList.add('hidden');
    }
  }, 260);
}

// =========================================================================
// MFD WEB AUDIO SYNTHESIZER & ALERT PROFILES
// =========================================================================
function setAudioProfile(profile) {
  state.settings.audioProfile = profile;
  state.settings.refineryChimeEnabled = profile !== 'MUTED';
  saveState(false);
  updateRefinerySoundUI();
  if (profile !== 'MUTED') {
    playMfdSound('refinery');
  }
}

function testMfdSound() {
  const profile = state.settings.audioProfile || 'TACTICAL';
  if (profile === 'MUTED') {
    showToast('Audio profile is currently set to MUTED.', 'amber');
    return;
  }
  playMfdSound('refinery');
}

function playMfdSound(eventType = 'refinery') {
  const profile = state.settings.audioProfile || 'TACTICAL';
  if (profile === 'MUTED' || !state.settings.refineryChimeEnabled) return;

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const banks = {
      TACTICAL: {
        refinery: { type: 'triangle', notes: [587.33, 880], dur: 0.30, gap: 0.14, vol: 0.08 },
        crew:     { type: 'sine',     notes: [1046.5, 1318.5], dur: 0.10, gap: 0.09, vol: 0.06 },
        warning:  { type: 'sawtooth', notes: [220, 196], dur: 0.18, gap: 0.22, vol: 0.05 },
        complete: { type: 'triangle', notes: [523.25, 659.25, 783.99], dur: 0.22, gap: 0.10, vol: 0.07 }
      },
      INDUSTRIAL: {
        refinery: { type: 'square',   notes: [330, 440], dur: 0.24, gap: 0.18, vol: 0.04 },
        crew:     { type: 'square',   notes: [660, 660], dur: 0.08, gap: 0.10, vol: 0.035 },
        warning:  { type: 'sawtooth', notes: [165, 155], dur: 0.28, gap: 0.24, vol: 0.06 },
        complete: { type: 'square',   notes: [261.63, 329.63, 392.00], dur: 0.18, gap: 0.12, vol: 0.04 }
      },
      ALIEN: {
        refinery: { type: 'sine',     notes: [493.88, 739.99, 1108.73], dur: 0.38, gap: 0.11, vol: 0.07 },
        crew:     { type: 'sine',     notes: [1174.66, 987.77], dur: 0.14, gap: 0.08, vol: 0.06 },
        warning:  { type: 'triangle', notes: [293.66, 207.65], dur: 0.25, gap: 0.18, vol: 0.06 },
        complete: { type: 'sine',     notes: [440, 659.25, 987.77], dur: 0.32, gap: 0.10, vol: 0.07 }
      }
    };

    const preset = (banks[profile] || banks.TACTICAL)[eventType] || banks.TACTICAL.refinery;

    preset.notes.forEach((freq, idx) => {
      const start = now + idx * preset.gap;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = preset.type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(preset.vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + preset.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + preset.dur + 0.02);
    });
  } catch (e) {
    console.warn('[Audio] Playback skipped:', e);
  }
}

function playMfdChime() {
  playMfdSound('refinery');
}

function toggleRefinerySound() {
  if (state.settings.audioProfile === 'MUTED') {
    setAudioProfile('TACTICAL');
  } else {
    setAudioProfile('MUTED');
  }
}

function updateRefinerySoundUI() {
  const btn = document.getElementById('ref-sound-btn');
  const sel = document.getElementById('audio-profile-select');
  const profile = state.settings.audioProfile || 'TACTICAL';
  if (sel) sel.value = profile;

  if (!btn) return;
  if (profile !== 'MUTED') {
    btn.textContent = `CHIME: ${profile}`;
    btn.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold accent-bg-soft border';
  } else {
    btn.textContent = 'CHIME: MUTED';
    btn.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold bg-slate-800 border border-slate-700 text-slate-400';
  }
}

// =========================================================================
// BOX TETRIS & HULL FOOTPRINT CALCULATOR ENGINE
// =========================================================================
function computeBoxBreakdown(totalScu, maxBoxCap = 0) {
  const qty = Math.max(0, Math.round(Number(totalScu) || 0));
  if (qty <= 0) {
    return { crates: [], totalLifts: 0, largestCrate: 0, effectiveCap: maxBoxCap || 32 };
  }

  const cap = (maxBoxCap && maxBoxCap > 0) ? maxBoxCap : 32;
  const allowedSizes = CRATE_SIZES.filter(sz => sz <= cap);
  if (allowedSizes.length === 0) allowedSizes.push(1);

  let rem = qty;
  const crates = [];
  let totalLifts = 0;

  for (const sz of allowedSizes) {
    if (rem >= sz) {
      const count = Math.floor(rem / sz);
      rem -= count * sz;
      crates.push({ size: sz, count });
      totalLifts += count;
    }
  }

  const largestCrate = crates.length > 0 ? crates[0].size : 1;
  return { crates, totalLifts, largestCrate, effectiveCap: cap };
}

function renderBoxChipsHTML(crates, compact = false) {
  if (!crates || crates.length === 0) {
    return `<span class="text-[10px] font-mono-hud text-slate-500">0 Boxes</span>`;
  }
  const sizeColors = {
    32: 'bg-purple-500/20 text-purple-200 border-purple-500/45',
    24: 'bg-indigo-500/20 text-indigo-200 border-indigo-500/45',
    16: 'bg-sky-500/20 text-sky-200 border-sky-500/45',
    8:  'bg-emerald-500/20 text-emerald-200 border-emerald-500/45',
    4:  'bg-amber-500/20 text-amber-200 border-amber-500/45',
    2:  'bg-orange-500/20 text-orange-200 border-orange-500/45',
    1:  'bg-slate-700/70 text-slate-200 border-slate-600'
  };
  return crates.map(c => {
    const cls = sizeColors[c.size] || sizeColors[1];
    return `<span class="${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'} rounded border font-mono-hud font-bold ${cls}">${c.count}&times;${c.size} SCU</span>`;
  }).join('');
}

function checkCrateFootprintAgainstShip(ship, largestCrateSize, totalScu) {
  const zones = getEffectiveZones(ship).filter(z => z.effectiveCapacity > 0);
  if (zones.length === 0) return { compatible: true, warning: '', suggestedCap: 16 };

  const maxSupportedAnywhere = Math.max(...zones.map(z => z.maxCrateSize || 32));
  const prio1Zones = zones.filter(z => z.priority === 1);
  const maxSupportedPrio1 = prio1Zones.length
    ? Math.max(...prio1Zones.map(z => z.maxCrateSize || 32))
    : maxSupportedAnywhere;

  if (largestCrateSize > maxSupportedAnywhere) {
    const bestSafe = CRATE_SIZES.find(s => s <= maxSupportedAnywhere) || 1;
    return {
      compatible: false,
      warning: `${ship.name} max physical crate footprint is ${maxSupportedAnywhere} SCU (cannot fit ${largestCrateSize} SCU boxes).`,
      suggestedCap: bestSafe
    };
  }

  if (largestCrateSize > maxSupportedPrio1 && totalScu <= prio1Zones.reduce((s, z) => s + z.effectiveCapacity, 0)) {
    const bestPrio1 = CRATE_SIZES.find(s => s <= maxSupportedPrio1) || 1;
    return {
      compatible: false,
      warning: `Fast-drop Priority 1 bays on ${ship.name} cap at ${maxSupportedPrio1} SCU (a ${largestCrateSize} SCU box will be pushed to deeper bays).`,
      suggestedCap: bestPrio1
    };
  }

  return { compatible: true, warning: '', suggestedCap: largestCrateSize };
}

function capFormCrateToShipSafeMax() {
  const ship = getActiveShip();
  const scu = parseFloat(document.getElementById('leg-scu').value) || 0;
  const curCap = parseInt(document.getElementById('leg-crate-size').value, 10) || 0;
  const breakdown = computeBoxBreakdown(scu, curCap);
  const check = checkCrateFootprintAgainstShip(ship, breakdown.largestCrate, scu);
  document.getElementById('leg-crate-size').value = String(check.suggestedCap);
  updateLegPreview();
  showToast(`Capped Max Box Size to ${check.suggestedCap} SCU for ${ship.name} grid compatibility.`, 'emerald');
}

function applyZoneSafeCapToLeg(legId, safeCap) {
  const leg = state.queue.find(l => l.id === legId);
  if (!leg) return;
  leg.crateSize = safeCap;
  saveState(true);
  renderAll();
  showToast(`Updated ${leg.commodity} Max Box Cap to ${safeCap} SCU.`, 'emerald');
}

// =========================================================================
// QUANTUM FUEL & JUMP ESTIMATOR
// =========================================================================
function toggleQuantumFuelDrawer() {
  state.quantumFuelExpanded = !state.quantumFuelExpanded;
  const body = document.getElementById('qf-collapsible-body');
  const btn = document.getElementById('qf-drawer-toggle-btn');
  if (!body || !btn) return;
  if (state.quantumFuelExpanded) {
    body.classList.remove('hidden');
    btn.innerHTML = 'Collapse &#9650;';
    renderQuantumFuelEstimator();
  } else {
    body.classList.add('hidden');
    btn.innerHTML = 'Open Fuel Calc &#9660;';
  }
}

function resolveDriveProfile(ship) {
  const sel = document.getElementById('qf-drive-class');
  const chosen = sel ? sel.value : 'AUTO';
  const profiles = {
    LIGHT:      { tank: 1800,  basePerHop: 140, massFactor: 0.45, label: 'Light Hull' },
    MEDIUM:     { tank: 4500,  basePerHop: 260, massFactor: 0.70, label: 'Medium Hauler' },
    HEAVY:      { tank: 10500, basePerHop: 520, massFactor: 1.15, label: 'Heavy / Cap' },
    INDUSTRIAL: { tank: 5200,  basePerHop: 310, massFactor: 0.85, label: 'Industrial' }
  };
  if (chosen && profiles[chosen]) return profiles[chosen];

  const maxScu = ship ? getShipMaxSCU(ship) : 200;
  if (maxScu >= 650) return profiles.HEAVY;
  if (maxScu >= 150) return profiles.MEDIUM;
  if (maxScu >= 40)  return profiles.INDUSTRIAL;
  return profiles.LIGHT;
}

function renderQuantumFuelEstimator() {
  const badge = document.getElementById('qf-status-badge');
  const grid = document.getElementById('qf-summary-grid');
  const note = document.getElementById('qf-advisory-note');
  if (!badge || !grid || !note) return;

  const ship = getActiveShip();
  const profile = resolveDriveProfile(ship);
  const hopDist = Math.max(5, parseFloat(document.getElementById('qf-hop-distance')?.value) || 35);
  const reservePct = Math.max(0, Math.min(50, parseFloat(document.getElementById('qf-reserve-pct')?.value) || 15));

  const legsCount = Math.max(1, state.queue.length);
  const totalScu = state.queue.reduce((sum, l) => sum + (Number(l.scu) || 0), 0);
  const distScale = hopDist / 35;

  const perLegFuel = (profile.basePerHop + totalScu * profile.massFactor) * distScale;
  const rawFuel = Math.round(legsCount * perLegFuel);
  const budgetFuel = Math.round(rawFuel * (1 + reservePct / 100));
  const refuelStops = profile.tank > 0 ? Math.max(0, Math.ceil(budgetFuel / profile.tank) - 1) : 0;

  grid.innerHTML = `
    <div class="mfd-subcard rounded-xl p-2.5">
      <div class="text-[9px] uppercase text-slate-400">Est. QF Needed</div>
      <div class="text-sm font-bold accent-text mt-0.5">${formatNum(budgetFuel)} QF</div>
    </div>
    <div class="mfd-subcard rounded-xl p-2.5">
      <div class="text-[9px] uppercase text-slate-400">Tank (${profile.label})</div>
      <div class="text-sm font-bold text-white mt-0.5">${formatNum(profile.tank)} QF</div>
    </div>
    <div class="mfd-subcard rounded-xl p-2.5">
      <div class="text-[9px] uppercase text-slate-400">Refuel Stops</div>
      <div class="text-sm font-bold ${refuelStops > 0 ? 'text-amber-300' : 'text-emerald-400'} mt-0.5">${refuelStops}</div>
    </div>
  `;

  if (refuelStops > 0) {
    badge.textContent = `REFUEL x${refuelStops}`;
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0';
    note.innerHTML = `Projected draw of <strong class="text-amber-300">${formatNum(budgetFuel)} QF</strong> (incl. ${reservePct}% reserve) across <strong class="text-white">${legsCount}</strong> leg(s) and <strong class="text-white">${formatNum(totalScu)} SCU</strong> exceeds a single tank (${formatNum(profile.tank)} QF). Top off at a Lagrange/orbital station mid-circuit.`;
  } else {
    badge.textContent = 'FUEL OK';
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0';
    note.innerHTML = `Projected draw of <strong class="text-emerald-300">${formatNum(budgetFuel)} QF</strong> (incl. ${reservePct}% reserve) fits inside a single <strong class="text-white">${formatNum(profile.tank)} QF</strong> tank for ${legsCount} leg(s) (${formatNum(totalScu)} SCU).`;
  }
}

// =========================================================================
// PIRATE / HAZARD ADVISORY & ALTERNATE STOP SUGGESTIONS
// =========================================================================
function toggleThreatDrawer() {
  state.threatIntelExpanded = !state.threatIntelExpanded;
  const body = document.getElementById('pirate-collapsible-body');
  const btn = document.getElementById('pirate-drawer-toggle-btn');
  if (!body || !btn) return;
  if (state.threatIntelExpanded) {
    body.classList.remove('hidden');
    btn.innerHTML = 'Collapse &#9650;';
    renderThreatAndAlternates();
  } else {
    body.classList.add('hidden');
    btn.innerHTML = 'Open Intel &#9660;';
  }
}

const HIGH_RISK_POI_KEYWORDS = [
  'grim hex', 'jumptown', 'brio', 'nt-999', 'orphanage', 'buko',
  'pyro', 'ruin station', 'checkmate', 'orbituary', 'patch city', 'endgame', 'gaslight'
];

const SAFE_ALTERNATE_TERMINALS = [
  { name: 'Orison TDD (Crusader)', system: 'STANTON', tag: 'Safe Legal TDD' },
  { name: 'Lorville CBD/TDD (Hurston)', system: 'STANTON', tag: 'Safe Legal TDD' },
  { name: 'Area18 TDD (ArcCorp)', system: 'STANTON', tag: 'Safe Legal TDD' },
  { name: 'New Babbage TDD (microTech)', system: 'STANTON', tag: 'Safe Legal TDD' },
  { name: 'Everus Harbor (Hurston)', system: 'STANTON', tag: 'Orbital Port' },
  { name: 'Port Tressler (microTech)', system: 'STANTON', tag: 'Orbital Port' },
  { name: 'Baijini Point (ArcCorp)', system: 'STANTON', tag: 'Orbital Port' },
  { name: 'Seraphim Station (Crusader)', system: 'STANTON', tag: 'Orbital Port' },
  { name: 'Grim HEX (Yela Belt)', system: 'STANTON', tag: 'Outlaw / NQA Drop' },
  { name: 'Ruin Station (Terminus)', system: 'PYRO', tag: 'Pyro Hub' },
  { name: 'Levski Grand Barter (Delamar)', system: 'NYX', tag: 'Nyx Trade Hub' }
];

function renderThreatAndAlternates() {
  const badge = document.getElementById('pirate-risk-badge');
  const advList = document.getElementById('pirate-advisory-list');
  const altList = document.getElementById('pirate-alternates-list');
  if (!badge || !advList || !altList) return;

  const draftCommName = (document.getElementById('leg-commodity')?.value || '').trim();
  const draftPickup = (document.getElementById('leg-pickup')?.value || '').trim();
  const draftDropoff = (document.getElementById('leg-dropoff')?.value || '').trim();
  const commInfo = lookupCommodityByName(draftCommName);

  const advisories = [];
  let riskScore = 0;

  const hasContrabandInDraft = !!(commInfo && commInfo.illegal);
  const hasContrabandInQueue = state.queue.some(l => {
    const info = lookupCommodityByName(l.commodity);
    return !!(info && info.illegal);
  });

  if (hasContrabandInDraft || hasContrabandInQueue) {
    riskScore += 2;
    advisories.push({
      level: 'HIGH',
      text: 'Contraband / NQA cargo detected. Avoid UEE security scan checkpoints and clear legal TDDs.'
    });
  }

  const locationsToScan = [draftPickup, draftDropoff, ...state.queue.flatMap(l => [l.pickup, l.dropoff])].filter(Boolean);
  const matchedHotspots = new Set();
  locationsToScan.forEach(loc => {
    const low = loc.toLowerCase();
    if (HIGH_RISK_POI_KEYWORDS.some(kw => low.includes(kw))) {
      matchedHotspots.add(loc);
    }
  });

  if (matchedHotspots.size > 0) {
    riskScore += matchedHotspots.size >= 2 ? 2 : 1;
    advisories.push({
      level: matchedHotspots.size >= 2 ? 'HIGH' : 'MODERATE',
      text: `Elevated interdiction / ambush risk near: ${Array.from(matchedHotspots).slice(0, 3).join(', ')}.`
    });
  }

  if (state.queue.length >= 3) {
    riskScore += 1;
    advisories.push({
      level: 'MODERATE',
      text: `Multi-stop circuit (${state.queue.length} legs) increases exposure time—consider staging profits at an orbital port.`
    });
  }

  if (advisories.length === 0) {
    advisories.push({
      level: 'LOW',
      text: 'No contraband flags or known high-risk hot spots detected on your active leg or queued route.'
    });
  }

  if (riskScore >= 2) {
    badge.textContent = 'THREAT: HIGH';
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0';
  } else if (riskScore === 1) {
    badge.textContent = 'THREAT: MOD';
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0';
  } else {
    badge.textContent = 'THREAT: LOW';
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0';
  }

  advList.innerHTML = advisories.map(a => {
    const cls = a.level === 'HIGH'
      ? 'border-rose-500/45 bg-rose-950/30 text-rose-200'
      : a.level === 'MODERATE'
        ? 'border-amber-500/45 bg-amber-950/25 text-amber-200'
        : 'border-emerald-500/35 bg-emerald-950/20 text-emerald-200';
    return `
      <div class="rounded-xl border px-3 py-2 text-[11px] font-mono-hud ${cls}">
        <span class="font-bold mr-1.5">[${a.level}]</span>${escapeHtml(a.text)}
      </div>
    `;
  }).join('');

  const scope = state.systemFilter || 'ALL';
  const filteredAlts = SAFE_ALTERNATE_TERMINALS
    .filter(t => scope === 'ALL' || t.system === scope)
    .filter(t => {
      const nameLow = t.name.toLowerCase();
      return nameLow !== draftDropoff.toLowerCase() && nameLow !== draftPickup.toLowerCase();
    })
    .slice(0, 3);

  altList.innerHTML = filteredAlts.map(alt => `
    <div class="mfd-subcard rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0">
        <div class="font-semibold text-white truncate">${escapeHtml(alt.name)}</div>
        <div class="text-[10px] font-mono-hud text-slate-400">[${alt.system}] &bull; ${escapeHtml(alt.tag)}</div>
      </div>
      <button type="button" onclick="applyAlternateLocation('${escapeHtml(alt.name).replace(/'/g, "\\'")}')"
        class="px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold accent-bg-soft border hover:opacity-90 shrink-0">
        Set Drop
      </button>
    </div>
  `).join('');
}

function applyAlternateLocation(locName) {
  const dropInput = document.getElementById('leg-dropoff');
  if (!dropInput) return;
  dropInput.value = locName;
  renderThreatAndAlternates();
  showToast(`Updated Drop Location to ${locName}.`, 'emerald');
}

// =========================================================================
// PRE-FLIGHT HANGAR & LOADOUT CHECKLIST
// =========================================================================
function togglePreflightDrawer() {
  state.preflightExpanded = !state.preflightExpanded;
  const body = document.getElementById('pf-collapsible-body');
  const btn = document.getElementById('pf-drawer-toggle-btn');
  if (state.preflightExpanded) {
    body.classList.remove('hidden');
    btn.innerHTML = 'Collapse &#9650;';
  } else {
    body.classList.add('hidden');
    btn.innerHTML = 'Open Checklist &#9660;';
  }
}

function togglePreflightItem(id) {
  const item = state.preflightItems.find(i => i.id === id);
  if (!item) return;
  item.checked = !item.checked;
  saveState(false);
  renderPreflightChecklist();
}

function handleAddPreflightItem(e) {
  e.preventDefault();
  const input = document.getElementById('pf-new-item-input');
  const label = (input.value || '').trim();
  if (!label) return;
  state.preflightItems.push({
    id: 'pf-custom-' + Date.now(),
    label,
    checked: false,
    builtin: false
  });
  input.value = '';
  saveState(false);
  renderPreflightChecklist();
  showToast('Added custom pre-flight check.', 'emerald');
}

function removePreflightItem(id) {
  state.preflightItems = state.preflightItems.filter(i => i.id !== id);
  saveState(false);
  renderPreflightChecklist();
}

function resetPreflightChecklist() {
  state.preflightItems.forEach(i => { i.checked = false; });
  saveState(false);
  renderPreflightChecklist();
  showToast('Pre-flight checklist reset for next sortie.', 'accent');
}

function markAllPreflightDone() {
  state.preflightItems.forEach(i => { i.checked = true; });
  saveState(false);
  renderPreflightChecklist();
  showToast('All pre-flight checks verified READY!', 'emerald');
}

function renderPreflightChecklist() {
  const grid = document.getElementById('pf-checklist-grid');
  const badge = document.getElementById('pf-status-badge');
  if (!grid || !badge) return;

  const total = state.preflightItems.length;
  const done = state.preflightItems.filter(i => i.checked).length;

  badge.textContent = `PRE-FLIGHT: ${done} / ${total} READY`;
  if (total > 0 && done === total) {
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0';
  } else {
    badge.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0';
  }

  grid.innerHTML = state.preflightItems.map(item => `
    <div class="mfd-subcard rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs transition-all ${item.checked ? 'border-emerald-500/40 bg-emerald-950/20' : ''}">
      <label class="flex items-center gap-2.5 cursor-pointer select-none min-w-0 flex-1">
        <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="togglePreflightItem('${item.id}')"
          class="rounded accent-emerald-500 w-4 h-4 shrink-0 cursor-pointer" />
        <span class="${item.checked ? 'line-through text-slate-500' : 'text-slate-200'} truncate">
          ${escapeHtml(item.label)}
        </span>
      </label>
      ${!item.builtin ? `
        <button type="button" onclick="removePreflightItem('${item.id}')"
          class="text-[10px] font-mono-hud text-slate-500 hover:text-rose-400 px-1 shrink-0" title="Remove custom item">
          &#10005;
        </button>
      ` : ''}
    </div>
  `).join('');
}

// =========================================================================
// DEADHEAD / EN-ROUTE EMPTY HOLD FILLER FINDER
// =========================================================================
function toggleDeadheadDrawer() {
  state.deadheadExpanded = !state.deadheadExpanded;
  const body = document.getElementById('dh-collapsible-body');
  const btn = document.getElementById('dh-drawer-toggle-btn');
  if (state.deadheadExpanded) {
    body.classList.remove('hidden');
    btn.innerHTML = 'Collapse &#9650;';
    prefillDeadheadDefaults();
    renderDeadheadSuggestions();
  } else {
    body.classList.add('hidden');
    btn.innerHTML = 'Find Filler Cargo &#9660;';
  }
}

function prefillDeadheadDefaults() {
  const originEl = document.getElementById('dh-origin');
  const destEl = document.getElementById('dh-dest');
  if (!originEl.value.trim()) {
    const lastDrop = state.queue.length ? state.queue[state.queue.length - 1].dropoff : '';
    originEl.value = lastDrop || 'Area18 TDD (ArcCorp)';
  }
  if (!destEl.value.trim()) {
    destEl.value = 'Port Tressler (microTech)';
  }
}

function getAvailableHoldAndBudget() {
  const ship = getActiveShip();
  const maxScu = getShipMaxSCU(ship);
  const loadedScu = state.queue.filter(l => l.loaded).reduce((sum, l) => sum + l.scu, 0);
  const freeScu = Math.max(0, maxScu - loadedScu);

  const committedCapital = state.queue.reduce((sum, l) => {
    if (l.mode === 'TRADE') return sum + (l.scu * l.buyPrice);
    return sum + (l.fee || 0);
  }, 0);
  const wallet = state.settings.walletBalance || 0;
  const safeMaxCapital = Math.max(0, (wallet * 0.5) - committedCapital);

  return { ship, freeScu, safeMaxCapital };
}

function renderDeadheadSuggestions() {
  const listEl = document.getElementById('dh-suggestions-list');
  const capBadge = document.getElementById('dh-free-cap-badge');
  const summaryPill = document.getElementById('dh-summary-pill');
  if (!listEl) return;

  const { ship, freeScu, safeMaxCapital } = getAvailableHoldAndBudget();
  if (capBadge) capBadge.textContent = `${freeScu} SCU FREE`;
  if (summaryPill) summaryPill.textContent = `Safe budget: ${formatNum(Math.round(safeMaxCapital))} ¤`;

  if (freeScu <= 0) {
    listEl.innerHTML = `
      <div class="mfd-subcard rounded-xl p-3 text-center text-[11px] font-mono-hud text-amber-300">
        Hold is currently at 100% capacity (${ship.name}). Unload or complete a leg to free SCU for filler cargo.
      </div>
    `;
    return;
  }

  const sysScope = document.getElementById('dh-system-scope').value;
  const excludeContraband = document.getElementById('dh-exclude-contraband').checked;
  const origin = (document.getElementById('dh-origin').value || 'Current Port').trim();
  const dest = (document.getElementById('dh-dest').value || 'Next Destination').trim();

  const catalog = getMergedCommodityCatalog();
  const candidates = catalog
    .filter(c => c.buy > 0 && c.sell > c.buy)
    .filter(c => !excludeContraband || !c.illegal)
    .filter(c => sysScope === 'ALL' || c.system === sysScope || c.system === 'ALL')
    .map(c => {
      const maxAffordableScu = safeMaxCapital > 0 ? Math.floor(safeMaxCapital / c.buy) : freeScu;
      const recScu = Math.max(1, Math.min(freeScu, maxAffordableScu > 0 ? maxAffordableScu : freeScu));
      const unitMargin = c.sell - c.buy;
      const estNet = Math.round(recScu * unitMargin);
      const estCost = Math.round(recScu * c.buy);
      return { ...c, recScu, unitMargin, estNet, estCost };
    })
    .sort((a, b) => b.estNet - a.estNet)
    .slice(0, 4);

  if (candidates.length === 0) {
    listEl.innerHTML = `
      <div class="mfd-subcard rounded-xl p-3 text-center text-[11px] font-mono-hud text-slate-400">
        No profitable tradeable commodities match your selected corridor filter.
      </div>
    `;
    return;
  }

  listEl.innerHTML = candidates.map(c => `
    <div class="mfd-subcard rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="font-bold text-white">${escapeHtml(c.name)}</span>
          <span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud accent-bg-soft border">${c.recScu} SCU</span>
          ${c.illegal ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud bg-rose-500/20 text-rose-300 border border-rose-500/40">NQA</span>' : ''}
        </div>
        <div class="text-[10px] font-mono-hud text-slate-400 mt-0.5 truncate">
          ${escapeHtml(origin)} &rarr; ${escapeHtml(dest)} &bull; Cost ${formatNum(c.estCost)} ¤
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <div class="text-right font-mono-hud">
          <div class="text-xs font-bold text-emerald-400">+${formatNum(c.estNet)} ¤</div>
          <div class="text-[9px] text-slate-400">+${formatNum(Math.round(c.unitMargin))}/SCU</div>
        </div>
        <button type="button" onclick="queueDeadheadFillerLeg('${escapeHtml(c.name).replace(/'/g, "\\'")}', ${c.recScu})"
          class="px-2.5 py-1.5 rounded-lg text-[10px] font-mono-hud font-bold accent-bg hover:opacity-90">
          + Add Filler
        </button>
      </div>
    </div>
  `).join('');
}

function queueDeadheadFillerLeg(commodityName, scu) {
  const item = lookupCommodityByName(commodityName);
  if (!item) return;

  const ship = getActiveShip();
  const zones = getEffectiveZones(ship).filter(z => z.effectiveCapacity > 0);
  const maxBox = zones.length ? Math.max(...zones.map(z => z.maxCrateSize || 32)) : 32;
  const safeCap = maxBox < 32 ? maxBox : 0;

  const pickup = (document.getElementById('dh-origin').value || 'Current Port').trim();
  const dropoff = (document.getElementById('dh-dest').value || 'Next Destination').trim();

  state.queue.unshift({
    id: 'dh-leg-' + Date.now(),
    mode: 'TRADE',
    commodity: item.name,
    scu: Math.max(1, scu),
    crateSize: safeCap,
    pickup,
    dropoff,
    buyPrice: item.buy,
    sellPrice: item.sell,
    fee: 0,
    dropOrder: 1,
    loaded: true
  });

  saveState(true);
  renderAll();
  showToast(`Added Deadhead Filler: ${scu} SCU ${item.name} (${pickup} -> ${dropoff})!`, 'emerald');
}

// =========================================================================
// UEX TWO-WAY LEG ADVISOR (TOP-3 BUYERS + RETURN / MULTI-LEG BUYS)
// =========================================================================
function buildUexRouteIndexes(priceRows, cachedPricesMap) {
  const buyersMap = new Map();   // commodityKey -> Map(terminalKey -> offer)
  const sellersMap = new Map();  // terminalKey  -> Map(commodityKey -> offer)

  (priceRows || []).forEach(row => {
    const cName = String(row.commodity_name || row.name || '').trim();
    const tName = String(row.terminal_name || '').trim();
    const sysName = String(row.star_system_name || 'STANTON').toUpperCase();
    if (!cName || !tName) return;

    const cKey = cName.toLowerCase();
    const tKey = tName.toLowerCase();
    const pBuy = parseFloat(row.price_buy || 0) || 0;
    const pSell = parseFloat(row.price_sell || 0) || 0;

    if (pSell > 0) {
      if (!buyersMap.has(cKey)) buyersMap.set(cKey, new Map());
      const tMap = buyersMap.get(cKey);
      const prev = tMap.get(tKey);
      if (!prev || pSell > prev.priceSell) {
        tMap.set(tKey, {
          terminalName: tName,
          system: sysName,
          priceSell: pSell,
          priceBuy: pBuy
        });
      }
    }

    if (pBuy > 0) {
      if (!sellersMap.has(tKey)) sellersMap.set(tKey, new Map());
      const cMap = sellersMap.get(tKey);
      const prev = cMap.get(cKey);
      const fallbackSell = (cachedPricesMap && cachedPricesMap[cKey]) ? (cachedPricesMap[cKey].sell || 0) : 0;
      const bestSell = Math.max(pSell, prev ? prev.priceSell : 0, fallbackSell);
      if (!prev || pBuy < prev.priceBuy) {
        cMap.set(cKey, {
          commodity: cName,
          system: sysName,
          priceBuy: pBuy,
          priceSell: bestSell
        });
      }
    }
  });

  const buyersByCommodity = {};
  buyersMap.forEach((tMap, cKey) => {
    buyersByCommodity[cKey] = Array.from(tMap.values())
      .sort((a, b) => b.priceSell - a.priceSell)
      .slice(0, 25);
  });

  const sellersByTerminal = {};
  sellersMap.forEach((cMap, tKey) => {
    sellersByTerminal[tKey] = Array.from(cMap.values())
      .sort((a, b) => b.priceSell - a.priceSell)
      .slice(0, 40);
  });

  return { buyersByCommodity, sellersByTerminal };
}

function getTopBuyersForCommodity(commodityName, pickupName = '', limit = 3) {
  const key = String(commodityName || '').trim().toLowerCase();
  const byComm = state.uexCache && state.uexCache.buyersByCommodity;
  const rows = (byComm && Array.isArray(byComm[key])) ? byComm[key] : [];
  const pickupKey = String(pickupName || '').trim().toLowerCase();
  const sysScope = state.systemFilter || 'ALL';

  return rows
    .filter(r => r && r.priceSell > 0 && r.terminalName)
    .filter(r => r.terminalName.toLowerCase() !== pickupKey)
    .filter(r => sysScope === 'ALL' || (r.system || 'STANTON').toUpperCase() === sysScope)
    .sort((a, b) => b.priceSell - a.priceSell)
    .slice(0, limit);
}

function getTopReturnBuysForTerminal(terminalName, limit = 3) {
  const key = String(terminalName || '').trim().toLowerCase();
  const byTerm = state.uexCache && state.uexCache.sellersByTerminal;
  const rows = (byTerm && Array.isArray(byTerm[key])) ? byTerm[key] : [];
  const sysScope = state.systemFilter || 'ALL';
  const { freeScu, safeMaxCapital } = getAvailableHoldAndBudget();
  const catalog = getMergedCommodityCatalog();
  const catalogMap = new Map(catalog.map(c => [c.name.toLowerCase(), c]));

  return rows
    .filter(r => r && r.priceBuy > 0 && r.commodity)
    .filter(r => sysScope === 'ALL' || (r.system || 'STANTON').toUpperCase() === sysScope)
    .map(r => {
      const meta = catalogMap.get(r.commodity.toLowerCase());
      const sellRef = r.priceSell > 0 ? r.priceSell : (meta ? meta.sell : 0);
      const recScu = freeScu > 0
        ? Math.max(1, Math.min(freeScu, safeMaxCapital > 0 ? Math.floor(safeMaxCapital / r.priceBuy) : freeScu))
        : 0;
      const unitMargin = sellRef > r.priceBuy ? (sellRef - r.priceBuy) : 0;
      return {
        ...r,
        illegal: !!(meta && meta.illegal),
        sellRef,
        recScu,
        estNet: Math.round(recScu * unitMargin)
      };
    })
    .sort((a, b) => b.estNet - a.estNet || b.sellRef - a.sellRef)
    .slice(0, limit);
}

function applySuggestedBuyer(terminalName, sellPrice) {
  const dropEl = document.getElementById('leg-dropoff');
  const sellEl = document.getElementById('leg-sell-price');
  if (dropEl) dropEl.value = terminalName;
  if (sellEl && Number(sellPrice) > 0) sellEl.value = Number(sellPrice);
  setPriceSourceBadge('[UEX BUYER]', 'UEX_LIVE');
  updateLegPreview();
  renderThreatAndAlternates();
  renderUexLegAdvisor();
  showToast(`Set buyer: ${terminalName} (${formatNum(sellPrice)} ¤/SCU).`, 'emerald');
}

function applyReturnBuySuggestion(commodityName, pickupName, buyPrice, sellPrice) {
  const commEl = document.getElementById('leg-commodity');
  const pickEl = document.getElementById('leg-pickup');
  const buyEl = document.getElementById('leg-buy-price');
  const sellEl = document.getElementById('leg-sell-price');
  const dropOrderEl = document.getElementById('leg-drop-order');

  if (commEl) commEl.value = commodityName;
  if (pickEl) pickEl.value = pickupName;
  if (buyEl) buyEl.value = Number(buyPrice) || 0;
  if (sellEl && Number(sellPrice) > 0) sellEl.value = Number(sellPrice);
  if (dropOrderEl) {
    const nextOrder = Math.min(4, (parseInt(dropOrderEl.value, 10) || 1) + 1);
    dropOrderEl.value = String(nextOrder);
  }
  setLegMode('TRADE');
  setPriceSourceBadge('[UEX RETURN BUY]', 'UEX_LIVE');
  updateLegPreview();
  renderThreatAndAlternates();
  renderUexLegAdvisor();
  showToast(`Staged return leg: ${commodityName} from ${pickupName}.`, 'emerald');
}

function renderUexLegAdvisor() {
  const buyersBox = document.getElementById('top-buyers-box');
  const buyersList = document.getElementById('top-buyers-list');
  const returnBox = document.getElementById('top-return-buys-box');
  const returnList = document.getElementById('top-return-buys-list');
  if (!buyersBox || !buyersList || !returnBox || !returnList) return;

  const commodity = (document.getElementById('leg-commodity')?.value || '').trim();
  const pickup = (document.getElementById('leg-pickup')?.value || '').trim();
  const dropoff = (document.getElementById('leg-dropoff')?.value || '').trim();
  const scu = Math.max(1, parseFloat(document.getElementById('leg-scu')?.value) || 64);
  const mode = state.legMode || 'TRADE';
  const buyPrice = parseFloat(document.getElementById('leg-buy-price')?.value) || 0;
  const fee = parseFloat(document.getElementById('leg-fee')?.value) || 0;

  const hasBuyerIndex = !!(state.uexCache && state.uexCache.buyersByCommodity);
  const topBuyers = commodity ? getTopBuyersForCommodity(commodity, pickup, 3) : [];

  if (!commodity || !hasBuyerIndex || topBuyers.length === 0) {
    buyersBox.classList.add('hidden');
  } else {
    buyersBox.classList.remove('hidden');
    buyersList.innerHTML = topBuyers.map((b, idx) => {
      const gross = scu * b.priceSell;
      const cost = mode === 'TRADE' ? (scu * buyPrice) : (mode === 'INDUSTRIAL' ? fee : 0);
      const net = Math.round(gross - cost);
      const safeName = escapeHtml(b.terminalName).replace(/'/g, "\\'");
      return `
        <div class="mfd-subcard rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-hud">
          <div class="min-w-0">
            <span class="text-emerald-300 font-bold">#${idx + 1}</span>
            <span class="text-white font-semibold ml-1 truncate">${escapeHtml(b.terminalName)}</span>
            <span class="text-slate-400 text-[10px] ml-1">[${escapeHtml(b.system)}]</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <div class="text-right">
              <div class="text-emerald-300 font-bold">${formatNum(b.priceSell)} ¤</div>
              <div class="text-[9px] ${net >= 0 ? 'text-slate-300' : 'text-rose-300'}">${net >= 0 ? '+' : ''}${formatNum(net)} net</div>
            </div>
            <button type="button" onclick="applySuggestedBuyer('${safeName}', ${b.priceSell})"
              class="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-[10px]">
              Use Drop
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  const hasSellerIndex = !!(state.uexCache && state.uexCache.sellersByTerminal);
  const returnBuys = dropoff ? getTopReturnBuysForTerminal(dropoff, 3) : [];

  if (!dropoff || !hasSellerIndex || returnBuys.length === 0) {
    returnBox.classList.add('hidden');
  } else {
    returnBox.classList.remove('hidden');
    returnList.innerHTML = returnBuys.map((r, idx) => {
      const safeComm = escapeHtml(r.commodity).replace(/'/g, "\\'");
      const safePick = escapeHtml(dropoff).replace(/'/g, "\\'");
      return `
        <div class="mfd-subcard rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-hud">
          <div class="min-w-0">
            <span class="accent-text font-bold">#${idx + 1}</span>
            <span class="text-white font-semibold ml-1 truncate">${escapeHtml(r.commodity)}</span>
            <span class="text-slate-400 text-[10px] ml-1">${r.recScu} SCU @ ${formatNum(r.priceBuy)}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <div class="text-right">
              <div class="text-emerald-300 font-bold">+${formatNum(r.estNet)} ¤</div>
              <div class="text-[9px] text-slate-400">Sell ~${formatNum(r.sellRef)}</div>
            </div>
            <button type="button" onclick="applyReturnBuySuggestion('${safeComm}', '${safePick}', ${r.priceBuy}, ${r.sellRef})"
              class="px-2 py-1 rounded accent-bg-soft border font-bold text-[10px] hover:opacity-90">
              Next Leg
            </button>
          </div>
        </div>
      `;
    }).join('');
  }
}

// =========================================================================
// INITIALIZATION & PERSISTENCE
// =========================================================================
function initApp() {
  loadState();
  applyTheme(state.settings.theme);
  document.getElementById('theme-select').value = state.settings.theme;
  document.getElementById('wallet-balance-input').value = state.settings.walletBalance;
  document.getElementById('uex-api-key').value = state.settings.uexToken || '';
  document.getElementById('uex-use-proxy').checked = !!state.settings.uexUseProxy;

  document.getElementById('fb-db-url').value = state.settings.fbDbUrl || '';
  document.getElementById('fb-room-code').value = state.settings.fbRoomCode || '';
  document.getElementById('fb-handle').value = state.settings.fbHandle || 'Pilot-1';
  document.getElementById('crew-split-slider').value = state.settings.crewSplitPct ?? 50;

  const joinedFromHash = checkUrlHashForCrewInvite();

  const hasToken = !!(state.settings.uexToken && state.settings.uexToken.trim().length > 0);
  state.uexRuntime.drawerExpanded = !(hasToken && state.settings.uexEnabled);

  const hasFbConfig = isValidFirebaseConfig();
  state.crewRuntime.drawerExpanded = !(hasFbConfig && state.settings.fbEnabled);

  document.getElementById('wallet-balance-input').addEventListener('input', (e) => {
    state.settings.walletBalance = Math.max(0, parseFloat(e.target.value) || 0);
    saveState(false);
    updateHeaderKPIs();
    if (state.deadheadExpanded) renderDeadheadSuggestions();
  });

  populateShipDropdown();
  populateDatalists();
  populateSalvageSelectors();
  populateRefinerySelectors();
  renderRecentRoomsDropdown();
  renderRefineryDraftBatch();
  updateRefinerySoundUI();
  updateSalvageDraftPreview();
  updateUexStatusUI();
  updateUexDiscoveryUI();
  updateCrewStatusUI();
  updateLegPreview();
  renderAll();
  runBootSplashSequence();

  if (state.refineryTickerInterval) clearInterval(state.refineryTickerInterval);
  state.refineryTickerInterval = setInterval(tickRefineryTimers, 1000);
  tickRefineryTimers();

  if (state.settings.uexEnabled) {
    syncUEXPrices(false);
  }

  if (state.settings.fbEnabled && hasFbConfig) {
    connectCrewRoom(joinedFromHash);
  }
}

function loadState() {
  try {
    const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
    if (savedSettings) state.settings = { ...state.settings, ...savedSettings };

    const savedShips = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHIPS));
    if (Array.isArray(savedShips) && savedShips.length) {
      const customShips = savedShips.filter(s => !s.builtin && !BUILTIN_SHIPS.some(b => b.id === s.id));
      state.ships = [...JSON.parse(JSON.stringify(BUILTIN_SHIPS)), ...customShips];
    } else {
      state.ships = JSON.parse(JSON.stringify(BUILTIN_SHIPS));
    }

    const savedQueue = JSON.parse(localStorage.getItem(STORAGE_KEYS.QUEUE));
    state.queue = Array.isArray(savedQueue) ? savedQueue : [
      {
        id: 'demo-leg-1',
        mode: 'TRADE',
        commodity: 'Gold',
        scu: 128,
        crateSize: 16,
        pickup: 'Shubin Mining Facility SMO-18 (microTech)',
        dropoff: 'New Babbage TDD (microTech)',
        buyPrice: 6180,
        sellPrice: 7490,
        fee: 0,
        dropOrder: 1,
        loaded: true
      },
      {
        id: 'demo-leg-2',
        mode: 'TRADE',
        commodity: 'Laranite',
        scu: 192,
        crateSize: 0,
        pickup: 'HDMS-Bezdek (Arial)',
        dropoff: 'Lorville CBD/TDD (Hurston)',
        buyPrice: 2680,
        sellPrice: 3290,
        fee: 0,
        dropOrder: 2,
        loaded: true
      }
    ];

    const savedLedger = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEDGER));
    state.ledger = Array.isArray(savedLedger) ? savedLedger : [];

    const savedRefinery = JSON.parse(localStorage.getItem(STORAGE_KEYS.REFINERY));
    state.refineryOrders = Array.isArray(savedRefinery) ? savedRefinery : [];

    const savedSalvage = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALVAGE));
    state.salvageBatches = Array.isArray(savedSalvage) ? savedSalvage : [];

    const savedWaypoints = JSON.parse(localStorage.getItem(STORAGE_KEYS.WAYPOINTS));
    state.crewWaypoints = Array.isArray(savedWaypoints) ? savedWaypoints : [
      {
        id: 'wp-demo-1',
        tag: 'PANEL CLUSTER',
        title: 'CRU-L1 -> ARC-L3 @ 12.4M km',
        note: 'Dense Aaron Halo salvage panel cluster (30+ SCU RMC)',
        author: 'Pilot-1',
        createdAt: Date.now() - 3600000
      }
    ];

    const savedPreflight = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFLIGHT));
    state.preflightItems = Array.isArray(savedPreflight) && savedPreflight.length
      ? savedPreflight
      : JSON.parse(JSON.stringify(DEFAULT_PREFLIGHT_ITEMS));

    const savedManual = JSON.parse(localStorage.getItem(STORAGE_KEYS.MANUAL_PRICES));
    state.manualPrices = (savedManual && typeof savedManual === 'object') ? savedManual : {};

    const savedUexCache = JSON.parse(localStorage.getItem(STORAGE_KEYS.UEX_CACHE));
    state.uexCache = (savedUexCache && typeof savedUexCache === 'object') ? savedUexCache : null;

    const savedLocations = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCATIONS));
    state.locations = Array.isArray(savedLocations) && savedLocations.length ? savedLocations : JSON.parse(JSON.stringify(DEFAULT_LOCATIONS));

    const savedRooms = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECENT_ROOMS));
    state.recentRooms = Array.isArray(savedRooms) ? savedRooms : [];
  } catch (err) {
    console.error('Error loading localStorage state:', err);
    state.ships = JSON.parse(JSON.stringify(BUILTIN_SHIPS));
    state.locations = JSON.parse(JSON.stringify(DEFAULT_LOCATIONS));
    state.preflightItems = JSON.parse(JSON.stringify(DEFAULT_PREFLIGHT_ITEMS));
    state.manualPrices = {};
    state.uexCache = null;
    state.recentRooms = [];
    state.refineryOrders = [];
    state.salvageBatches = [];
    state.crewWaypoints = [];
  }

  if (!state.settings.audioProfile) {
    state.settings.audioProfile = state.settings.refineryChimeEnabled === false ? 'MUTED' : 'TACTICAL';
  }

  if (!state.settings.uexEnabled) {
    state.uexRuntime.status = 'OFFLINE';
  } else if (state.uexCache) {
    state.uexRuntime.status = 'LIVE';
  }
}

function saveState(syncToCrew = true) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.SHIPS, JSON.stringify(state.ships));
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(state.queue));
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(state.ledger));
    localStorage.setItem(STORAGE_KEYS.REFINERY, JSON.stringify(state.refineryOrders));
    localStorage.setItem(STORAGE_KEYS.SALVAGE, JSON.stringify(state.salvageBatches));
    localStorage.setItem(STORAGE_KEYS.WAYPOINTS, JSON.stringify(state.crewWaypoints));
    localStorage.setItem(STORAGE_KEYS.PREFLIGHT, JSON.stringify(state.preflightItems));
    localStorage.setItem(STORAGE_KEYS.MANUAL_PRICES, JSON.stringify(state.manualPrices));
    localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(state.locations));
    localStorage.setItem(STORAGE_KEYS.RECENT_ROOMS, JSON.stringify(state.recentRooms));
    if (state.uexCache) {
      localStorage.setItem(STORAGE_KEYS.UEX_CACHE, JSON.stringify(state.uexCache));
    } else {
      localStorage.removeItem(STORAGE_KEYS.UEX_CACHE);
    }
  } catch (err) {
    showToast('Warning: Could not persist to localStorage.', 'rose');
  }

  if (syncToCrew && state.settings.fbEnabled && !state.crewRuntime.isApplyingRemote) {
    pushCrewRoomSnapshot(false);
  }
}

function renderAll() {
  updateHeaderKPIs();
  updateLegPreview();
  renderPreflightChecklist();
  renderQuantumFuelEstimator();
  renderThreatAndAlternates();
  const { freeScu } = getAvailableHoldAndBudget();
  const capBadge = document.getElementById('dh-free-cap-badge');
  if (capBadge) capBadge.textContent = `${freeScu} SCU FREE`;
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  renderRouteQueue();
  renderHoldSchematic();
  renderLedger();
  renderPriceBook();
  renderSalvageBatches();
  renderCrewWaypoints();
  renderRefineryOrders();
  renderFleetRoster();
}

// =========================================================================
// SALVAGE OPS LOGGER, HAULER RELAY & CREW WAYPOINT NOTEBOOK
// =========================================================================
function populateSalvageSelectors() {
  const hullSel = document.getElementById('sal-hull-select');
  hullSel.innerHTML = SALVAGE_HULL_PRESETS.map((h, idx) =>
    `<option value="${idx}">${escapeHtml(h.name)} (${h.gridScu + h.bufferScu} SCU)</option>`
  ).join('');

  const presetsGrid = document.getElementById('sal-wreck-presets-grid');
  presetsGrid.innerHTML = SALVAGE_WRECK_PRESETS.map((p, idx) => `
    <button type="button" onclick="applySalvageWreckPreset(${idx})"
      class="mfd-subcard hover:border-[var(--accent-primary)] px-2.5 py-1.5 rounded-xl text-left transition-all">
      <div class="text-[11px] font-semibold text-white truncate">${escapeHtml(p.label)}</div>
      <div class="text-[9px] font-mono-hud text-slate-400">~${p.rmc} RMC / ${p.cm} CM</div>
    </button>
  `).join('');

  onSalvageHullChange();
}

function getSelectedSalvageHull() {
  const idx = parseInt(document.getElementById('sal-hull-select').value, 10) || 0;
  return SALVAGE_HULL_PRESETS[idx] || SALVAGE_HULL_PRESETS[0];
}

function onSalvageHullChange() {
  const hull = getSelectedSalvageHull();
  document.getElementById('sal-max-box-badge').textContent = `MAX BOX: ${hull.maxBox} SCU`;
  document.getElementById('sal-hull-cap-label').textContent = `${hull.gridScu} Grid + ${hull.bufferScu} Buf`;
  if (hull.defaultDest) {
    document.getElementById('sal-sell-dest').value = hull.defaultDest;
  }
  updateSalvageDraftPreview();
}

function applySalvageWreckPreset(idx) {
  const p = SALVAGE_WRECK_PRESETS[idx];
  if (!p) return;
  document.getElementById('sal-wreck-tag').value = p.tag;
  document.getElementById('sal-rmc-scu').value = p.rmc;
  document.getElementById('sal-cm-scu').value = p.cm;
  document.getElementById('sal-claim-fee').value = p.fee;
  document.getElementById('sal-loot-value').value = p.loot;
  document.getElementById('sal-contraband').checked = !!p.contraband;
  if (p.contraband) {
    document.getElementById('sal-sell-dest').value = 'Grim HEX (Yela Belt)';
  }
  updateSalvageDraftPreview();
  showToast(`Applied preset: ${p.label}`, 'accent');
}

function getSalvageUnitPrices() {
  const rmcInfo = lookupCommodityByName('Recycled Material Composite (RMC)');
  const cmInfo = lookupCommodityByName('Construction Materials (CM)');
  return {
    rmcSell: rmcInfo ? rmcInfo.sell : 7850,
    cmSell: cmInfo ? cmInfo.sell : 11200
  };
}

function updateSalvageDraftPreview() {
  const hull = getSelectedSalvageHull();
  const totalCap = hull.gridScu + hull.bufferScu;

  const rmcScu = Math.max(0, parseFloat(document.getElementById('sal-rmc-scu').value) || 0);
  const cmScu = Math.max(0, parseFloat(document.getElementById('sal-cm-scu').value) || 0);
  const fee = Math.max(0, parseFloat(document.getElementById('sal-claim-fee').value) || 0);
  const loot = Math.max(0, parseFloat(document.getElementById('sal-loot-value').value) || 0);

  const totalScu = Math.round((rmcScu + cmScu) * 10) / 10;
  const pct = totalCap > 0 ? Math.min(100, (totalScu / totalCap) * 100) : 0;

  const fillLabel = document.getElementById('sal-fill-pct-label');
  fillLabel.textContent = `${totalScu} / ${totalCap} SCU (${pct.toFixed(0)}%)`;
  fillLabel.className = totalScu > totalCap ? 'font-bold text-rose-400' : 'font-bold text-emerald-300';

  const fillBar = document.getElementById('sal-fill-bar');
  fillBar.style.width = `${pct}%`;
  fillBar.className = totalScu > totalCap ? 'h-full bg-rose-500 transition-all duration-300' : 'h-full bg-amber-400 transition-all duration-300';

  const { rmcSell, cmSell } = getSalvageUnitPrices();
  const gross = Math.round((rmcScu * rmcSell) + (cmScu * cmSell) + loot);
  const net = gross - Math.round(fee);

  document.getElementById('sal-draft-gross').textContent = `${formatNum(gross)} ¤`;
  const netEl = document.getElementById('sal-draft-net');
  netEl.textContent = `${net >= 0 ? '+' : ''}${formatNum(net)} ¤`;
  netEl.className = `font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const boxBreakdown = computeBatchBoxBreakdown(
    [
      ...(rmcScu > 0 ? [{ mineral: 'RMC', scu: rmcScu }] : []),
      ...(cmScu > 0 ? [{ mineral: 'CM', scu: cmScu }] : [])
    ],
    hull.maxBox
  );
  document.getElementById('sal-draft-box-chips').innerHTML = renderBoxChipsHTML(boxBreakdown.crates, true) +
    (boxBreakdown.totalLifts > 0 ? `<span class="text-[10px] text-slate-400 ml-1">(${boxBreakdown.totalLifts} Boxes)</span>` : '');
}

function handleAddSalvageBatch(e) {
  e.preventDefault();
  const hull = getSelectedSalvageHull();
  const wreckTag = (document.getElementById('sal-wreck-tag').value || 'Debris Field').trim();
  const sellDest = (document.getElementById('sal-sell-dest').value || hull.defaultDest).trim();
  const rmcScu = Math.max(0, parseFloat(document.getElementById('sal-rmc-scu').value) || 0);
  const cmScu = Math.max(0, parseFloat(document.getElementById('sal-cm-scu').value) || 0);
  const fee = Math.max(0, parseFloat(document.getElementById('sal-claim-fee').value) || 0);
  const lootValue = Math.max(0, parseFloat(document.getElementById('sal-loot-value').value) || 0);
  const contraband = !!document.getElementById('sal-contraband').checked;

  if (rmcScu <= 0 && cmScu <= 0 && lootValue <= 0) {
    showToast('Enter RMC SCU, CM SCU, or Recovered Loot value.', 'amber');
    return;
  }

  const newBatch = {
    id: 'sal-' + Date.now(),
    hullName: hull.name,
    maxBox: hull.maxBox,
    wreckTag,
    sellDest,
    rmcScu: Math.round(rmcScu * 10) / 10,
    cmScu: Math.round(cmScu * 10) / 10,
    fee: Math.round(fee),
    lootValue: Math.round(lootValue),
    contraband,
    status: 'HOLD',
    loggedBy: (state.settings.fbHandle || 'Pilot-1').trim(),
    createdAt: Date.now()
  };

  state.salvageBatches.unshift(newBatch);
  saveState(true);
  renderSalvageBatches();
  tickRefineryTimers();
  showToast(`Logged ${hull.name} salvage batch (${newBatch.rmcScu + newBatch.cmScu} SCU).`, 'emerald');
}

function computeSalvageBatchValuation(batch) {
  const { rmcSell, cmSell } = getSalvageUnitPrices();
  const totalScu = Math.round(((batch.rmcScu || 0) + (batch.cmScu || 0)) * 10) / 10;
  const gross = Math.round(((batch.rmcScu || 0) * rmcSell) + ((batch.cmScu || 0) * cmSell) + (batch.lootValue || 0));
  const net = gross - (batch.fee || 0);
  return { totalScu, gross, net, rmcSell, cmSell };
}

function transferSalvageToHauler(batchId) {
  const batch = state.salvageBatches.find(b => b.id === batchId);
  if (!batch) return;

  const { rmcSell, cmSell } = getSalvageUnitPrices();
  const maxStop = state.queue.reduce((m, l) => Math.max(m, l.dropOrder || 1), 0);
  const targetStop = Math.min(4, maxStop + 1);
  let feeAttached = false;

  if (batch.rmcScu > 0) {
    state.queue.push({
      id: `sal-relay-rmc-${Date.now()}`,
      mode: 'INDUSTRIAL',
      commodity: 'Recycled Material Composite (RMC)',
      scu: Math.max(1, Math.ceil(batch.rmcScu)),
      crateSize: batch.maxBox || 1,
      pickup: `${batch.hullName} (${batch.wreckTag})`,
      dropoff: batch.sellDest || 'Orison TDD (Crusader)',
      buyPrice: 0,
      sellPrice: rmcSell,
      fee: !feeAttached ? (batch.fee || 0) : 0,
      dropOrder: targetStop,
      loaded: true
    });
    feeAttached = true;
  }

  if (batch.cmScu > 0) {
    state.queue.push({
      id: `sal-relay-cm-${Date.now() + 1}`,
      mode: 'INDUSTRIAL',
      commodity: 'Construction Materials (CM)',
      scu: Math.max(1, Math.ceil(batch.cmScu)),
      crateSize: batch.maxBox || 1,
      pickup: `${batch.hullName} (${batch.wreckTag})`,
      dropoff: batch.sellDest || 'Orison TDD (Crusader)',
      buyPrice: 0,
      sellPrice: cmSell,
      fee: !feeAttached ? (batch.fee || 0) : 0,
      dropOrder: targetStop,
      loaded: true
    });
    feeAttached = true;
  }

  if (batch.lootValue > 0) {
    state.queue.push({
      id: `sal-relay-loot-${Date.now() + 2}`,
      mode: 'CONTRACT',
      commodity: `Recovered Wreck Loot (${batch.wreckTag})`,
      scu: 1,
      crateSize: 1,
      pickup: `${batch.hullName} (${batch.wreckTag})`,
      dropoff: batch.contraband ? 'Grim HEX (Yela Belt)' : (batch.sellDest || 'Orison TDD (Crusader)'),
      buyPrice: 0,
      sellPrice: batch.lootValue,
      fee: !feeAttached ? (batch.fee || 0) : 0,
      dropOrder: targetStop,
      loaded: true
    });
  }

  batch.status = 'TRANSFERRED';
  saveState(true);
  renderAll();
  tickRefineryTimers();
  switchTab('planner');
  showToast(`Transferred ${batch.hullName} salvage to Hauler Route & 2D Hold Grid!`, 'emerald');
}

function logSalvageDirectToLedger(batchId) {
  const idx = state.salvageBatches.findIndex(b => b.id === batchId);
  if (idx === -1) return;
  const batch = state.salvageBatches[idx];
  const { totalScu, gross, net } = computeSalvageBatchValuation(batch);

  state.settings.walletBalance = Math.max(0, Math.round((state.settings.walletBalance || 0) + net));
  document.getElementById('wallet-balance-input').value = state.settings.walletBalance;

  const summaryParts = [];
  if (batch.rmcScu > 0) summaryParts.push(`${batch.rmcScu} RMC`);
  if (batch.cmScu > 0) summaryParts.push(`${batch.cmScu} CM`);
  if (batch.lootValue > 0) summaryParts.push(`Loot`);

  state.ledger.unshift({
    id: 'sal-run-' + Date.now(),
    date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    mode: 'INDUSTRIAL',
    shipName: batch.hullName,
    loggedBy: batch.loggedBy || (state.settings.fbHandle || 'Pilot-1').trim(),
    commodity: `Salvage (${summaryParts.join(' + ')})`,
    pickup: batch.wreckTag,
    dropoff: batch.sellDest,
    scu: Math.max(1, Math.round(totalScu)),
    cost: batch.fee || 0,
    revenue: gross,
    netProfit: net
  });

  state.salvageBatches.splice(idx, 1);
  saveState(true);
  renderAll();
  tickRefineryTimers();
  playMfdSound('complete');
  showToast(`Logged direct salvage sale: ${net >= 0 ? '+' : ''}${formatNum(net)} ¤!`, 'emerald');
}

function removeSalvageBatch(batchId) {
  state.salvageBatches = state.salvageBatches.filter(b => b.id !== batchId);
  saveState(true);
  renderSalvageBatches();
  tickRefineryTimers();
}

function clearAllSalvageBatches() {
  if (state.salvageBatches.length === 0) return;
  state.salvageBatches = [];
  saveState(true);
  renderSalvageBatches();
  tickRefineryTimers();
  showToast('Cleared active salvage batches.', 'accent');
}

function renderSalvageBatches() {
  const container = document.getElementById('salvage-batches-list');
  const badge = document.getElementById('sal-total-hold-badge');
  if (!container) return;

  let activeScu = 0;
  let activeNet = 0;
  state.salvageBatches.forEach(b => {
    if (b.status !== 'TRANSFERRED') {
      const val = computeSalvageBatchValuation(b);
      activeScu += val.totalScu;
      activeNet += val.net;
    }
  });

  if (badge) {
    badge.textContent = `${Math.round(activeScu * 10) / 10} SCU // ${activeNet >= 0 ? '+' : ''}${formatNum(activeNet)} ¤`;
  }

  if (state.salvageBatches.length === 0) {
    container.innerHTML = `
      <div class="mfd-subcard rounded-xl p-6 text-center text-xs font-mono-hud text-slate-400">
        No salvage batches in hold. Log scraped RMC / munched CM on the left to relay to a hauler or log direct sales.
      </div>
    `;
    return;
  }

  container.innerHTML = state.salvageBatches.map(b => {
    const { totalScu, gross, net } = computeSalvageBatchValuation(b);
    const isTransferred = b.status === 'TRANSFERRED';
    const boxes = computeBatchBoxBreakdown(
      [
        ...(b.rmcScu > 0 ? [{ mineral: 'RMC', scu: b.rmcScu }] : []),
        ...(b.cmScu > 0 ? [{ mineral: 'CM', scu: b.cmScu }] : [])
      ],
      b.maxBox || 1
    );

    return `
      <div class="mfd-subcard rounded-xl p-3.5 transition-all ${isTransferred ? 'opacity-70 border-slate-700' : 'border-l-4 border-amber-400'}">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold ${isTransferred ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}">
                ${isTransferred ? 'IN HAULER QUEUE' : 'ON SALVAGE GRID'}
              </span>
              <span class="font-hud text-sm font-bold text-white">${escapeHtml(b.hullName)}</span>
              <span class="text-xs text-slate-300">&bull; ${escapeHtml(b.wreckTag)}</span>
              ${b.contraband ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud bg-rose-500/20 text-rose-300 border border-rose-500/40">UNVERIFIED / NQA</span>' : ''}
            </div>
            <div class="text-[10px] font-mono-hud text-slate-400 mt-1">
              Dest: <span class="text-slate-200">${escapeHtml(b.sellDest)}</span>
              ${b.loggedBy ? ` // By <span class="accent-text">${escapeHtml(b.loggedBy)}</span>` : ''}
            </div>
          </div>

          <div class="text-right font-mono-hud">
            <div class="text-sm font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
              ${net >= 0 ? '+' : ''}${formatNum(net)} ¤
            </div>
            <div class="text-[10px] text-slate-400">${totalScu} SCU // ${boxes.totalLifts} Boxes</div>
          </div>
        </div>

        <div class="mt-2 flex flex-wrap items-center justify-between gap-2 bg-black/35 px-2.5 py-1.5 rounded-lg border border-slate-800/80 text-[11px] font-mono-hud">
          <div class="flex flex-wrap items-center gap-2">
            ${b.rmcScu > 0 ? `<span class="text-amber-300 font-bold">${b.rmcScu} SCU RMC</span>` : ''}
            ${b.cmScu > 0 ? `<span class="accent-text font-bold">${b.cmScu} SCU CM</span>` : ''}
            ${b.lootValue > 0 ? `<span class="text-emerald-300">+${formatNum(b.lootValue)} ¤ Loot</span>` : ''}
            ${b.fee > 0 ? `<span class="text-slate-400">(Fee -${formatNum(b.fee)} ¤)</span>` : ''}
          </div>
          <div class="flex flex-wrap items-center gap-1">
            ${renderBoxChipsHTML(boxes.crates, true)}
          </div>
        </div>

        <div class="mt-2.5 flex flex-wrap items-center gap-2">
          <button type="button" onclick="transferSalvageToHauler('${b.id}')"
            class="px-3 py-1.5 rounded-lg text-[11px] font-mono-hud font-bold accent-bg-soft border hover:opacity-90">
            ${isTransferred ? 'Relay Another Copy &rarr;' : 'Transfer to Hauler Route &rarr;'}
          </button>
          <button type="button" onclick="logSalvageDirectToLedger('${b.id}')"
            class="px-3 py-1.5 rounded-lg text-[11px] font-mono-hud font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/45">
            Log Direct Sale
          </button>
          <button type="button" onclick="removeSalvageBatch('${b.id}')"
            class="ml-auto px-2 py-1.5 rounded-lg text-[11px] font-mono-hud text-slate-400 hover:text-rose-400">
            Remove
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// Synced Crew Wreck & Cluster Waypoint Notebook
function handleAddCrewWaypoint(e) {
  e.preventDefault();
  const tag = document.getElementById('wp-tag').value;
  const title = (document.getElementById('wp-title').value || '').trim();
  const note = (document.getElementById('wp-note').value || '').trim();
  if (!title) return;

  state.crewWaypoints.unshift({
    id: 'wp-' + Date.now(),
    tag,
    title,
    note,
    author: (state.settings.fbHandle || 'Pilot-1').trim(),
    createdAt: Date.now()
  });

  document.getElementById('wp-title').value = '';
  document.getElementById('wp-note').value = '';
  saveState(true);
  renderCrewWaypoints();
  playMfdSound('crew');
  showToast(`Pinned crew waypoint: ${title}`, 'emerald');
}

function removeCrewWaypoint(id) {
  state.crewWaypoints = state.crewWaypoints.filter(w => w.id !== id);
  saveState(true);
  renderCrewWaypoints();
}

function clearAllCrewWaypoints() {
  if (state.crewWaypoints.length === 0) return;
  state.crewWaypoints = [];
  saveState(true);
  renderCrewWaypoints();
  showToast('Cleared crew waypoint notebook.', 'accent');
}

function copyWaypointText(id) {
  const wp = state.crewWaypoints.find(w => w.id === id);
  if (!wp) return;
  copyTextToClipboard(`[${wp.tag}] ${wp.title}${wp.note ? ' — ' + wp.note : ''}`);
  showToast('Copied waypoint coordinates/note to clipboard!', 'emerald');
}

function renderCrewWaypoints() {
  const container = document.getElementById('crew-waypoints-list');
  if (!container) return;

  if (state.crewWaypoints.length === 0) {
    container.innerHTML = `
      <div class="mfd-subcard rounded-xl p-4 text-center text-xs font-mono-hud text-slate-400">
        No pinned crew waypoints. Log Aaron Halo drop-out distances, active wreck bearings, or safe-log points above.
      </div>
    `;
    return;
  }

  const tagStyles = {
    'SALVAGE WRECK': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    'PANEL CLUSTER': 'bg-purple-500/20 text-purple-200 border-purple-500/40',
    'MINING BELT': 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    'SAFE-LOG': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    'PIRATE RISK': 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  };

  container.innerHTML = state.crewWaypoints.map(wp => {
    const cls = tagStyles[wp.tag] || tagStyles['SALVAGE WRECK'];
    return `
      <div class="mfd-subcard rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded border text-[9px] font-mono-hud font-bold ${cls}">
              ${escapeHtml(wp.tag)}
            </span>
            <span class="font-mono-hud font-bold text-white">${escapeHtml(wp.title)}</span>
            <span class="text-[10px] font-mono-hud text-slate-400">
              by ${escapeHtml(wp.author || 'Pilot-1')} &bull; ${formatTimeAgo(wp.createdAt)}
            </span>
          </div>
          ${wp.note ? `<div class="text-slate-300 text-[11px] mt-0.5">${escapeHtml(wp.note)}</div>` : ''}
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="copyWaypointText('${wp.id}')"
            class="px-2 py-1 rounded text-[10px] font-mono-hud accent-bg-soft border hover:opacity-90">
            Copy
          </button>
          <button type="button" onclick="removeCrewWaypoint('${wp.id}')"
            class="px-1.5 py-1 rounded text-[10px] font-mono-hud text-slate-500 hover:text-rose-400">
            &#10005;
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// REFINERY OPERATIONS, STATION BONUSES & LIVE COUNTDOWN TIMERS
// =========================================================================
function populateRefinerySelectors() {
  const stationSel = document.getElementById('ref-station');
  stationSel.innerHTML = REFINERY_STATIONS.map((s, idx) =>
    `<option value="${idx}">[${s.system}] ${escapeHtml(s.name)}</option>`
  ).join('');

  const methodSel = document.getElementById('ref-method');
  methodSel.innerHTML = REFINERY_METHODS.map((m, idx) =>
    `<option value="${idx}" ${m.id === 'ferron' ? 'selected' : ''}>${escapeHtml(m.name)} (${m.yieldTier} Yield / ${m.speedTier} Speed)</option>`
  ).join('');

  const cheatsheet = document.getElementById('ref-station-cheatsheet');
  cheatsheet.innerHTML = REFINERY_STATIONS.map(s => `
    <div class="mfd-subcard rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <span class="accent-text font-bold">[${s.system}]</span>
        <span class="text-white font-semibold ml-1">${escapeHtml(s.name)}</span>
      </div>
      <span class="text-emerald-300 text-right shrink-0">${escapeHtml(s.bonus)}</span>
    </div>
  `).join('');

  onRefineryStationChange();
  onRefineryMethodChange();
}

function onRefineryStationChange() {
  const idx = parseInt(document.getElementById('ref-station').value, 10) || 0;
  const station = REFINERY_STATIONS[idx] || REFINERY_STATIONS[0];
  const box = document.getElementById('ref-station-bonus-box');
  box.innerHTML = `
    <span>Yield Bonus: <strong class="text-emerald-200">${escapeHtml(station.bonus)}</strong></span>
    <span class="text-[10px] text-slate-400 shrink-0">[${station.system}]</span>
  `;
  if (station.defaultSell) {
    document.getElementById('ref-sell-dest').value = station.defaultSell;
  }
}

function onRefineryMethodChange() {
  const idx = parseInt(document.getElementById('ref-method').value, 10) || 0;
  const method = REFINERY_METHODS[idx] || REFINERY_METHODS[1];
  const box = document.getElementById('ref-method-profile-box');
  box.innerHTML = `
    <span class="accent-text font-bold">YIELD: ${method.yieldTier}</span>
    <span class="text-amber-300">SPEED: ${method.speedTier}</span>
    <span class="text-emerald-300">FEE: ${method.costTier}</span>
  `;
  document.getElementById('ref-hours').value = method.defaultHours;
  document.getElementById('ref-mins').value = method.defaultMins;
  updateRefineryDraftSummary();
}

function addMineralToDraftBatch() {
  const mineral = document.getElementById('ref-mineral-select').value;
  const scu = Math.max(0.1, parseFloat(document.getElementById('ref-mineral-scu').value) || 0);
  if (!mineral || scu <= 0) return;

  const existing = state.refDraftMinerals.find(m => m.mineral === mineral);
  if (existing) {
    existing.scu = Math.round((existing.scu + scu) * 10) / 10;
  } else {
    state.refDraftMinerals.push({ mineral, scu: Math.round(scu * 10) / 10 });
  }
  renderRefineryDraftBatch();
}

function removeMineralFromDraftBatch(idx) {
  state.refDraftMinerals.splice(idx, 1);
  renderRefineryDraftBatch();
}

function renderRefineryDraftBatch() {
  const container = document.getElementById('ref-draft-minerals-list');
  if (state.refDraftMinerals.length === 0) {
    container.innerHTML = `<div class="text-[11px] font-mono-hud text-slate-500 text-center py-2">No minerals added to batch yet.</div>`;
  } else {
    container.innerHTML = state.refDraftMinerals.map((item, idx) => {
      const priceInfo = lookupCommodityByName(item.mineral);
      const unitSell = priceInfo ? priceInfo.sell : 0;
      const gross = Math.round(item.scu * unitSell);
      return `
        <div class="flex items-center justify-between gap-2 bg-black/45 px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs font-mono-hud">
          <div class="min-w-0">
            <span class="font-bold text-white">${escapeHtml(item.mineral)}</span>
            <span class="accent-text ml-1.5">${item.scu} SCU</span>
            <span class="text-slate-400 text-[10px] ml-1.5">(~${formatNum(gross)} ¤)</span>
          </div>
          <button type="button" onclick="removeMineralFromDraftBatch(${idx})"
            class="text-slate-500 hover:text-rose-400 px-1.5 font-bold">&#10005;</button>
        </div>
      `;
    }).join('');
  }
  updateRefineryDraftSummary();
}

function computeBatchBoxBreakdown(minerals, maxBoxCap = 0) {
  const agg = new Map();
  let totalLifts = 0;
  minerals.forEach(m => {
    const wholeScu = Math.max(1, Math.ceil(m.scu));
    const bd = computeBoxBreakdown(wholeScu, maxBoxCap);
    totalLifts += bd.totalLifts;
    bd.crates.forEach(c => {
      agg.set(c.size, (agg.get(c.size) || 0) + c.count);
    });
  });
  const crates = CRATE_SIZES
    .filter(sz => agg.has(sz))
    .map(sz => ({ size: sz, count: agg.get(sz) }));
  return { crates, totalLifts };
}

function updateRefineryDraftSummary() {
  let totalScu = 0;
  let totalGross = 0;
  state.refDraftMinerals.forEach(item => {
    totalScu += item.scu;
    const p = lookupCommodityByName(item.mineral);
    totalGross += item.scu * (p ? p.sell : 0);
  });

  const fee = Math.max(0, parseFloat(document.getElementById('ref-fee').value) || 0);
  const maxBoxCap = parseInt(document.getElementById('ref-max-box').value, 10) || 0;
  const net = Math.round(totalGross - fee);

  document.getElementById('ref-batch-total-badge').textContent = `${Math.round(totalScu * 10) / 10} SCU // Est. ${formatNum(Math.round(totalGross))} ¤`;
  const netEl = document.getElementById('ref-draft-net-preview');
  netEl.textContent = `${net >= 0 ? '+' : ''}${formatNum(net)} ¤`;
  netEl.className = `font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const batchBoxes = computeBatchBoxBreakdown(state.refDraftMinerals, maxBoxCap);
  const boxChipsEl = document.getElementById('ref-draft-box-chips');
  if (boxChipsEl) {
    boxChipsEl.innerHTML = renderBoxChipsHTML(batchBoxes.crates, true) +
      (batchBoxes.totalLifts > 0 ? `<span class="text-[10px] text-slate-400 ml-1">(${batchBoxes.totalLifts} Lifts)</span>` : '');
  }
}

function handleAddRefineryOrder(e) {
  e.preventDefault();
  if (state.refDraftMinerals.length === 0) {
    showToast('Add at least one refined mineral to the batch.', 'amber');
    return;
  }

  const stIdx = parseInt(document.getElementById('ref-station').value, 10) || 0;
  const station = REFINERY_STATIONS[stIdx] || REFINERY_STATIONS[0];

  const mIdx = parseInt(document.getElementById('ref-method').value, 10) || 0;
  const method = REFINERY_METHODS[mIdx] || REFINERY_METHODS[1];

  const hours = Math.max(0, parseInt(document.getElementById('ref-hours').value, 10) || 0);
  const mins = Math.max(0, parseInt(document.getElementById('ref-mins').value, 10) || 0);
  const durationMs = Math.max(10000, ((hours * 60) + mins) * 60 * 1000);
  const fee = Math.max(0, parseFloat(document.getElementById('ref-fee').value) || 0);
  const maxBoxCap = parseInt(document.getElementById('ref-max-box').value, 10) || 0;
  const sellDest = (document.getElementById('ref-sell-dest').value || station.defaultSell).trim();

  const now = Date.now();
  const newOrder = {
    id: 'ref-' + now,
    stationName: station.name,
    system: station.system,
    methodName: method.name,
    minerals: JSON.parse(JSON.stringify(state.refDraftMinerals)),
    fee: Math.round(fee),
    maxBoxCap,
    sellDest,
    startedAt: now,
    endsAt: now + durationMs,
    submittedBy: (state.settings.fbHandle || 'Pilot-1').trim(),
    chimePlayed: false
  };

  state.refineryOrders.unshift(newOrder);
  saveState(true);
  renderRefineryOrders();
  tickRefineryTimers();
  showToast(`Started ${station.name} work order (${hours}h ${mins}m).`, 'emerald');
}

function queueRefineryOrderToPlanner(orderId) {
  const idx = state.refineryOrders.findIndex(o => o.id === orderId);
  if (idx === -1) return;
  const order = state.refineryOrders[idx];

  const maxStop = state.queue.reduce((m, l) => Math.max(m, l.dropOrder || 1), 0);
  const targetStop = Math.min(4, maxStop + 1);

  order.minerals.forEach((m, mIdx) => {
    const wholeScu = Math.max(1, Math.ceil(m.scu));
    const pInfo = lookupCommodityByName(m.mineral);
    const unitSell = pInfo ? pInfo.sell : 0;

    state.queue.push({
      id: `ref-pickup-${Date.now()}-${mIdx}`,
      mode: 'INDUSTRIAL',
      commodity: m.mineral,
      scu: wholeScu,
      crateSize: order.maxBoxCap || 0,
      pickup: order.stationName,
      dropoff: order.sellDest || 'Area18 TDD (ArcCorp)',
      buyPrice: 0,
      sellPrice: unitSell,
      fee: mIdx === 0 ? (order.fee || 0) : 0,
      dropOrder: targetStop,
      loaded: true
    });
  });

  state.refineryOrders.splice(idx, 1);
  saveState(true);
  renderAll();
  tickRefineryTimers();
  switchTab('planner');
  showToast(`Loaded ${order.stationName} refined batch into Hauler Route & Hold Grid!`, 'emerald');
}

function removeRefineryOrder(orderId) {
  state.refineryOrders = state.refineryOrders.filter(o => o.id !== orderId);
  saveState(true);
  renderRefineryOrders();
  tickRefineryTimers();
}

function clearAllRefineryOrders() {
  if (state.refineryOrders.length === 0) return;
  state.refineryOrders = [];
  saveState(true);
  renderRefineryOrders();
  tickRefineryTimers();
  showToast('Cleared all refinery work orders.', 'accent');
}

function formatCountdownHMS(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function computeOrderValuation(order) {
  let totalScu = 0;
  let gross = 0;
  order.minerals.forEach(m => {
    totalScu += m.scu;
    const p = lookupCommodityByName(m.mineral);
    gross += m.scu * (p ? p.sell : 0);
  });
  const net = Math.round(gross - (order.fee || 0));
  return {
    totalScu: Math.round(totalScu * 10) / 10,
    gross: Math.round(gross),
    net
  };
}

function renderRefineryOrders() {
  const container = document.getElementById('refinery-orders-list');
  if (!container) return;

  let activeCount = 0;
  let readyCount = 0;
  let totalScu = 0;
  let totalNet = 0;
  const now = Date.now();

  state.refineryOrders.forEach(o => {
    const rem = o.endsAt - now;
    if (rem <= 0) readyCount++;
    else activeCount++;
    const val = computeOrderValuation(o);
    totalScu += val.totalScu;
    totalNet += val.net;
  });

  document.getElementById('ref-kpi-counts').textContent = `${activeCount} Active / ${readyCount} Ready`;
  document.getElementById('ref-kpi-scu').textContent = `${Math.round(totalScu * 10) / 10} SCU`;
  const valEl = document.getElementById('ref-kpi-value');
  valEl.textContent = `${totalNet >= 0 ? '+' : ''}${formatNum(totalNet)} ¤`;
  valEl.className = `font-mono-hud text-lg sm:text-xl font-bold mt-0.5 ${totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  if (state.refineryOrders.length === 0) {
    container.innerHTML = `
      <div class="mfd-subcard rounded-xl p-8 text-center text-xs font-mono-hud text-slate-400">
        No active refinery work orders. Log a refining batch on the left to track live countdowns and auto-load your hauler when ready.
      </div>
    `;
    return;
  }

  const sorted = [...state.refineryOrders].sort((a, b) => a.endsAt - b.endsAt);
  container.innerHTML = sorted.map(order => {
    const remMs = Math.max(0, order.endsAt - now);
    const totalDuration = Math.max(1, order.endsAt - order.startedAt);
    const elapsed = Math.min(totalDuration, Math.max(0, now - order.startedAt));
    const pct = remMs <= 0 ? 100 : Math.min(99.9, (elapsed / totalDuration) * 100);
    const isReady = remMs <= 0;
    const { totalScu: orderScu, gross, net } = computeOrderValuation(order);
    const boxSplit = computeBatchBoxBreakdown(order.minerals, order.maxBoxCap || 0);

    return `
      <div id="ref-card-${order.id}" class="mfd-subcard rounded-2xl p-4 transition-all ${isReady ? 'border-emerald-500/70 bg-emerald-950/25' : 'border-l-4 accent-border'}">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span id="ref-badge-${order.id}" class="px-2 py-0.5 rounded-full text-[10px] font-mono-hud font-bold ${isReady ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 animate-pulse' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}">
                ${isReady ? 'READY FOR PICKUP' : 'PROCESSING'}
              </span>
              <span class="font-hud text-base font-bold text-white">${escapeHtml(order.stationName)}</span>
              <span class="text-[10px] font-mono-hud text-slate-400">(${escapeHtml(order.methodName)})</span>
            </div>
            <div class="text-[11px] font-mono-hud text-slate-400 mt-0.5">
              Target TDD: <span class="text-slate-200">${escapeHtml(order.sellDest)}</span>
              ${order.submittedBy ? ` // Logged by <span class="accent-text">${escapeHtml(order.submittedBy)}</span>` : ''}
            </div>
          </div>

          <div class="text-right">
            <div id="ref-timer-${order.id}" class="font-mono-hud text-lg sm:text-xl font-bold ${isReady ? 'text-emerald-400' : 'accent-text'}">
              ${isReady ? '00:00:00' : formatCountdownHMS(remMs)}
            </div>
            <div class="text-[10px] font-mono-hud text-slate-400">
              ${orderScu} SCU // ${boxSplit.totalLifts} Lifts
            </div>
          </div>
        </div>

        <div class="w-full h-2 bg-black/60 rounded-full overflow-hidden my-3 border border-slate-800">
          <div id="ref-bar-${order.id}" class="h-full transition-all duration-500 ${isReady ? 'bg-emerald-400' : 'accent-bg'}" style="width: ${pct.toFixed(1)}%"></div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex flex-wrap gap-1.5">
            ${order.minerals.map(m => `
              <span class="px-2.5 py-1 rounded-lg bg-black/45 border border-slate-800 text-xs font-mono-hud">
                <strong class="text-white">${escapeHtml(m.mineral)}</strong>
                <span class="accent-text ml-1">${m.scu} SCU</span>
              </span>
            `).join('')}
          </div>
          <div class="flex flex-wrap items-center gap-1">
            ${renderBoxChipsHTML(boxSplit.crates, true)}
          </div>
        </div>

        <div class="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-3 text-[11px] font-mono-hud text-slate-400">
            <span>Gross: <strong class="text-slate-200">${formatNum(gross)} ¤</strong></span>
            <span>Fee: <strong class="text-amber-300">-${formatNum(order.fee || 0)} ¤</strong></span>
            <span>Net: <strong class="${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${net >= 0 ? '+' : ''}${formatNum(net)} ¤</strong></span>
          </div>

          <div class="flex items-center gap-2">
            <button type="button" onclick="queueRefineryOrderToPlanner('${order.id}')"
              class="px-3 py-1.5 rounded-xl text-xs font-mono-hud font-bold ${isReady ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'accent-bg-soft border hover:opacity-90'} transition-all">
              Queue Pickup Leg &rarr;
            </button>
            <button type="button" onclick="removeRefineryOrder('${order.id}')"
              class="px-2 py-1.5 rounded-lg text-[11px] font-mono-hud text-slate-400 hover:text-rose-400">
              Remove
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function tickRefineryTimers() {
  const now = Date.now();
  let activeCount = 0;
  let readyCount = 0;
  let nearestRemMs = Infinity;
  let needsFullRerender = false;
  let chimeTriggered = false;
  const completedOrdersThisTick = [];

  state.refineryOrders.forEach(order => {
    const remMs = Math.max(0, order.endsAt - now);
    const totalDuration = Math.max(1, order.endsAt - order.startedAt);
    const elapsed = Math.min(totalDuration, Math.max(0, now - order.startedAt));
    const pct = remMs <= 0 ? 100 : Math.min(99.9, (elapsed / totalDuration) * 100);

    if (remMs <= 0) {
      readyCount++;
      if (!order.chimePlayed) {
        order.chimePlayed = true;
        chimeTriggered = true;
        needsFullRerender = true;
        completedOrdersThisTick.push(order);
        showToast(`REFINERY READY: ${order.stationName} batch complete!`, 'emerald');
      }
    } else {
      activeCount++;
      if (remMs < nearestRemMs) nearestRemMs = remMs;
    }

    const timerEl = document.getElementById(`ref-timer-${order.id}`);
    const barEl = document.getElementById(`ref-bar-${order.id}`);
    if (timerEl) timerEl.textContent = formatCountdownHMS(remMs);
    if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;
  });

  if (chimeTriggered) {
    playMfdChime();
    saveState(false);
  }

  if (completedOrdersThisTick.length > 0) {
    showRefineryCompleteSplash(completedOrdersThisTick[completedOrdersThisTick.length - 1]);
  }

  if (needsFullRerender) {
    renderRefineryOrders();
  }

  const activeSalvageCount = state.salvageBatches.filter(b => b.status !== 'TRANSFERRED').length;

  const pill = document.getElementById('header-refinery-pill');
  const dot = document.getElementById('header-refinery-dot');
  const label = document.getElementById('header-refinery-label');
  const navBadge = document.getElementById('nav-refinery-count');

  const totalBadgeCount = activeCount + readyCount + activeSalvageCount;
  if (totalBadgeCount > 0) {
    navBadge.textContent = totalBadgeCount;
    navBadge.classList.remove('hidden');
  } else {
    navBadge.classList.add('hidden');
  }

  if (readyCount > 0) {
    pill.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-500/65 bg-emerald-950/85 text-xs font-mono-hud font-bold transition-all cursor-pointer text-emerald-200';
    dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-ping';
    label.textContent = `REF: ${readyCount} READY${activeSalvageCount ? ` • SAL: ${activeSalvageCount}` : ''}`;
  } else if (activeCount > 0) {
    pill.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/50 bg-amber-950/70 text-xs font-mono-hud font-bold transition-all cursor-pointer text-amber-200';
    dot.className = 'w-2 h-2 rounded-full bg-amber-400 animate-pulse';
    label.textContent = `REF: ${formatCountdownHMS(nearestRemMs)}${activeSalvageCount ? ` • SAL: ${activeSalvageCount}` : ''}`;
  } else if (activeSalvageCount > 0) {
    pill.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/50 bg-amber-950/70 text-xs font-mono-hud font-bold transition-all cursor-pointer text-amber-200';
    dot.className = 'w-2 h-2 rounded-full bg-amber-400';
    label.textContent = `SALVAGE HOLD: ${activeSalvageCount} BATCH${activeSalvageCount === 1 ? '' : 'ES'}`;
  } else {
    pill.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-900/90 text-xs font-mono-hud font-bold transition-all cursor-pointer text-slate-300 hover:border-[var(--accent-primary)]';
    dot.className = 'w-2 h-2 rounded-full bg-slate-500';
    label.textContent = 'IND OPS: IDLE';
  }
}

// =========================================================================
// FIREBASE REALTIME DATABASE CREW CO-OP SYNC (REST + SSE EVENTSOURCE)
// =========================================================================
function encodeCrewInvitePayload(obj) {
  const json = JSON.stringify(obj);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeCrewInvitePayload(rawInput) {
  if (!rawInput) return null;
  let token = rawInput.trim();
  if (token.includes('#crew=')) {
    token = token.split('#crew=')[1].split('&')[0].trim();
  } else if (token.toUpperCase().startsWith('CREW-INVITE://')) {
    token = token.slice('CREW-INVITE://'.length).trim();
  }
  if (!token) return null;
  try {
    let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed.dbUrl === 'string' && typeof parsed.roomCode === 'string') {
      return {
        dbUrl: parsed.dbUrl.trim(),
        roomCode: parsed.roomCode.trim().toUpperCase(),
        hostHandle: (parsed.hostHandle || '').trim()
      };
    }
  } catch (e) {
    return null;
  }
  return null;
}

function checkUrlHashForCrewInvite() {
  const hash = window.location.hash || '';
  if (!hash.includes('crew=')) return false;
  const decoded = decodeCrewInvitePayload(hash);
  if (!decoded || !decoded.dbUrl.startsWith('https://') || decoded.roomCode.length < 8) {
    return false;
  }

  state.settings.fbDbUrl = decoded.dbUrl;
  state.settings.fbRoomCode = decoded.roomCode;
  state.settings.fbEnabled = true;

  if (!state.settings.fbHandle || state.settings.fbHandle === 'Pilot-1') {
    state.settings.fbHandle = 'CoPilot-' + Math.floor(10 + Math.random() * 89);
  }

  document.getElementById('fb-db-url').value = state.settings.fbDbUrl;
  document.getElementById('fb-room-code').value = state.settings.fbRoomCode;
  document.getElementById('fb-handle').value = state.settings.fbHandle;

  recordRecentRoom(decoded.roomCode, decoded.dbUrl);
  saveState(false);

  try {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch (e) {}

  return true;
}

function copyCrewInviteShare() {
  saveFirebaseConfigInputs();
  if (!isValidFirebaseConfig()) {
    jumpToCrewPanel();
    showToast('Enter your Firebase DB URL & an 8+ char Room Code first.', 'amber');
    return;
  }

  const payload = encodeCrewInvitePayload({
    dbUrl: state.settings.fbDbUrl.trim(),
    roomCode: state.settings.fbRoomCode.trim().toUpperCase(),
    hostHandle: (state.settings.fbHandle || 'Pilot-1').trim()
  });

  const isHostedHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const baseUrl = window.location.href.split('#')[0];
  const shareString = isHostedHttp
    ? `${baseUrl}#crew=${payload}`
    : `CREW-INVITE://${payload}`;

  copyTextToClipboard(shareString);

  if (isHostedHttp) {
    showToast(`Copied 1-Click Crew Invite URL for room "${state.settings.fbRoomCode}"!`, 'emerald');
  } else {
    showToast(`Copied CREW-INVITE:// code! Friend clicks "Join" in top bar & pastes.`, 'emerald');
  }
}

function openJoinInviteModal() {
  document.getElementById('join-invite-input').value = '';
  document.getElementById('join-invite-handle').value = state.settings.fbHandle || '';
  document.getElementById('join-invite-modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('join-invite-input').focus(), 50);
}

function closeJoinInviteModal() {
  document.getElementById('join-invite-modal').classList.add('hidden');
}

function submitJoinInviteModal() {
  const raw = document.getElementById('join-invite-input').value;
  const decoded = decodeCrewInvitePayload(raw);
  if (!decoded || !decoded.dbUrl.startsWith('https://') || decoded.roomCode.length < 8) {
    showToast('Invalid Crew Invite Link or Code. Paste the full string.', 'rose');
    return;
  }

  const customHandle = (document.getElementById('join-invite-handle').value || '').trim();
  state.settings.fbDbUrl = decoded.dbUrl;
  state.settings.fbRoomCode = decoded.roomCode;
  if (customHandle) {
    state.settings.fbHandle = customHandle;
  } else if (!state.settings.fbHandle || state.settings.fbHandle === 'Pilot-1') {
    state.settings.fbHandle = 'CoPilot-' + Math.floor(10 + Math.random() * 89);
  }

  document.getElementById('fb-db-url').value = state.settings.fbDbUrl;
  document.getElementById('fb-room-code').value = state.settings.fbRoomCode;
  document.getElementById('fb-handle').value = state.settings.fbHandle;

  closeJoinInviteModal();
  connectCrewRoom(true);
}

function recordRecentRoom(roomCode, dbUrl) {
  const cleanCode = (roomCode || '').trim().toUpperCase();
  const cleanUrl = (dbUrl || '').trim();
  if (!cleanCode || cleanCode.length < 8 || !cleanUrl.startsWith('https://')) return;

  state.recentRooms = state.recentRooms.filter(r => r.roomCode !== cleanCode);
  state.recentRooms.unshift({
    roomCode: cleanCode,
    dbUrl: cleanUrl,
    lastUsed: Date.now()
  });
  if (state.recentRooms.length > 15) {
    state.recentRooms = state.recentRooms.slice(0, 15);
  }
  renderRecentRoomsDropdown();
}

function renderRecentRoomsDropdown() {
  const sel = document.getElementById('fb-recent-rooms');
  if (!sel) return;
  const current = (state.settings.fbRoomCode || '').trim().toUpperCase();
  sel.innerHTML = `<option value="">-- Select a previously used room (${state.recentRooms.length}) --</option>` +
    state.recentRooms.map(r =>
      `<option value="${escapeHtml(r.roomCode)}" ${r.roomCode === current ? 'selected' : ''}>
        ${escapeHtml(r.roomCode)} (${formatTimeAgo(r.lastUsed)})
      </option>`
    ).join('');
}

function switchToRecentRoom(roomCode) {
  if (!roomCode) return;
  const found = state.recentRooms.find(r => r.roomCode === roomCode);
  if (!found) return;
  state.settings.fbRoomCode = found.roomCode;
  state.settings.fbDbUrl = found.dbUrl;
  document.getElementById('fb-room-code').value = found.roomCode;
  document.getElementById('fb-db-url').value = found.dbUrl;
  connectCrewRoom(true);
}

function startNewBlankCrewRoom() {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const newCode = `CREW-${randNum}-OPS`;
  state.settings.fbRoomCode = newCode;
  document.getElementById('fb-room-code').value = newCode;

  state.queue = [];
  state.ledger = [];
  state.refineryOrders = [];
  state.salvageBatches = [];
  state.crewWaypoints = [];
  saveState(false);
  renderAll();
  tickRefineryTimers();

  if ((state.settings.fbDbUrl || '').trim().startsWith('https://')) {
    connectCrewRoom(true);
  } else {
    updateCrewStatusUI();
    showToast(`Generated new room code "${newCode}". Enter Firebase DB URL & Connect.`, 'accent');
  }
}

function isValidFirebaseConfig() {
  const url = (state.settings.fbDbUrl || '').trim();
  const room = (state.settings.fbRoomCode || '').trim();
  return url.startsWith('https://') && room.length >= 8;
}

function buildFirebaseRoomEndpoint() {
  const cleanUrl = (state.settings.fbDbUrl || '').trim().replace(/\/+$/, '');
  const cleanRoom = encodeURIComponent((state.settings.fbRoomCode || '').trim().toUpperCase());
  return `${cleanUrl}/rooms/${cleanRoom}.json`;
}

function toggleCrewDrawer() {
  state.crewRuntime.drawerExpanded = !state.crewRuntime.drawerExpanded;
  updateCrewStatusUI();
}

function jumpToCrewPanel() {
  switchTab('market');
  state.crewRuntime.drawerExpanded = true;
  updateCrewStatusUI();
  const card = document.getElementById('crew-config-card');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function saveFirebaseConfigInputs() {
  state.settings.fbDbUrl = (document.getElementById('fb-db-url').value || '').trim();
  state.settings.fbRoomCode = (document.getElementById('fb-room-code').value || '').trim().toUpperCase();
  state.settings.fbHandle = (document.getElementById('fb-handle').value || '').trim() || 'Pilot-1';
  saveState(false);
  updateCrewStatusUI();
}

function toggleCrewSyncMaster() {
  if (state.settings.fbEnabled) {
    disconnectCrewRoom(true);
  } else {
    if (!isValidFirebaseConfig()) {
      jumpToCrewPanel();
      showToast('Enter your Firebase DB URL & an 8+ char Room Code first.', 'amber');
      return;
    }
    connectCrewRoom(true);
  }
}

function disconnectCrewRoom(showUserToast = true) {
  state.settings.fbEnabled = false;
  state.crewRuntime.status = 'OFFLINE';
  state.crewRuntime.drawerExpanded = true;
  if (state.crewRuntime.eventSource) {
    state.crewRuntime.eventSource.close();
    state.crewRuntime.eventSource = null;
  }
  saveState(false);
  updateCrewStatusUI();
  if (showUserToast) {
    showToast('Firebase Crew Sync disconnected — Operating in Solo Local mode.', 'accent');
  }
}

async function connectCrewRoom(showUserToast = true) {
  saveFirebaseConfigInputs();
  if (!isValidFirebaseConfig()) {
    state.crewRuntime.drawerExpanded = true;
    updateCrewStatusUI();
    if (showUserToast) {
      showToast('Firebase URL must start with https:// and Room Code must be 8+ characters.', 'rose');
    }
    return;
  }

  if (state.crewRuntime.eventSource) {
    state.crewRuntime.eventSource.close();
    state.crewRuntime.eventSource = null;
  }

  state.settings.fbEnabled = true;
  state.crewRuntime.status = 'CONNECTING';
  updateCrewStatusUI();

  const endpoint = buildFirebaseRoomEndpoint();

  try {
    const res = await fetchWithTimeout(endpoint, {}, 6000);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (Check Firebase Rules or URL)`);
    }

    const existingData = await res.json();
    if (existingData && typeof existingData === 'object' && Array.isArray(existingData.queue)) {
      applyRemoteCrewPayload(existingData);
    } else {
      await pushCrewRoomSnapshot(false);
    }

    const es = new EventSource(endpoint);
    state.crewRuntime.eventSource = es;

    es.addEventListener('put', (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed && parsed.path === '/' && parsed.data) {
          applyRemoteCrewPayload(parsed.data);
        } else if (parsed && parsed.path && parsed.path !== '/') {
          fetch(endpoint).then(r => r.json()).then(full => {
            if (full) applyRemoteCrewPayload(full);
          }).catch(() => {});
        }
      } catch (e) {
        console.warn('SSE parse warning:', e);
      }
    });

    es.addEventListener('patch', () => {
      fetch(endpoint).then(r => r.json()).then(full => {
        if (full) applyRemoteCrewPayload(full);
      }).catch(() => {});
    });

    es.onerror = () => {
      if (state.settings.fbEnabled) {
        state.crewRuntime.status = 'ERROR';
        updateCrewStatusUI();
      }
    };

    state.crewRuntime.status = 'LIVE';
    state.crewRuntime.drawerExpanded = false;
    recordRecentRoom(state.settings.fbRoomCode, state.settings.fbDbUrl);
    saveState(false);
    updateCrewStatusUI();

    if (showUserToast) {
      showToast(`Connected to Crew Room "${state.settings.fbRoomCode}"!`, 'emerald');
    }
  } catch (err) {
    state.settings.fbEnabled = false;
    state.crewRuntime.status = 'ERROR';
    state.crewRuntime.drawerExpanded = true;
    saveState(false);
    updateCrewStatusUI();
    if (showUserToast) {
      showToast(`Firebase Sync Failed: ${err.message}`, 'rose');
    }
  }
}

async function pushCrewRoomSnapshot(showUserToast = false) {
  if (!isValidFirebaseConfig()) {
    if (showUserToast) showToast('Configure Firebase URL & 8+ char Room Code first.', 'amber');
    return;
  }

  const endpoint = buildFirebaseRoomEndpoint();
  const author = (state.settings.fbHandle || 'Pilot-1').trim();
  const payload = {
    updatedAt: Date.now(),
    updatedBy: author,
    activeShipId: state.settings.activeShipId,
    queue: state.queue,
    ledger: state.ledger,
    refineryOrders: state.refineryOrders,
    salvageBatches: state.salvageBatches,
    crewWaypoints: state.crewWaypoints
  };

  try {
    const res = await fetchWithTimeout(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }, 6000);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    state.crewRuntime.lastAuthor = `${author} (Just now)`;
    updateCrewStatusUI();
    if (showUserToast) {
      showToast(`Pushed crew manifest, salvage, waypoints & timers to "${state.settings.fbRoomCode}".`, 'emerald');
    }
  } catch (err) {
    if (showUserToast) {
      showToast(`Push failed: ${err.message}`, 'rose');
    }
  }
}

function applyRemoteCrewPayload(data) {
  if (!data || typeof data !== 'object') return;
  state.crewRuntime.isApplyingRemote = true;
  try {
    if (data.activeShipId && state.ships.some(s => s.id === data.activeShipId)) {
      state.settings.activeShipId = data.activeShipId;
    }
    if (Array.isArray(data.queue)) {
      state.queue = data.queue;
    }
    if (Array.isArray(data.ledger)) {
      state.ledger = data.ledger;
    }
    if (Array.isArray(data.refineryOrders)) {
      state.refineryOrders = data.refineryOrders;
    }
    if (Array.isArray(data.salvageBatches)) {
      state.salvageBatches = data.salvageBatches;
    }
    if (Array.isArray(data.crewWaypoints)) {
      state.crewWaypoints = data.crewWaypoints;
    }
    if (data.updatedBy) {
      state.crewRuntime.lastAuthor = `${data.updatedBy} (${formatTimeAgo(data.updatedAt)})`;
    }

    saveState(false);
    populateShipDropdown();
    updateCrewStatusUI();
    renderAll();
    tickRefineryTimers();

    const myHandle = (state.settings.fbHandle || 'Pilot-1').trim();
    if (data.updatedBy && data.updatedBy !== myHandle) {
      playMfdSound('crew');
    }
  } finally {
    state.crewRuntime.isApplyingRemote = false;
  }
}

function updateCrewStatusUI() {
  const pillGroup = document.getElementById('header-crew-pill-group');
  const headerBtn = document.getElementById('header-crew-toggle-btn');
  const headerDot = document.getElementById('header-crew-dot');
  const headerLabel = document.getElementById('header-crew-label');

  const marketBadge = document.getElementById('crew-status-badge');
  const roomPill = document.getElementById('crew-room-summary-pill');
  const marketToggle = document.getElementById('market-crew-quick-toggle');
  const drawerBody = document.getElementById('crew-collapsible-body');
  const drawerBtn = document.getElementById('crew-drawer-toggle-btn');
  const streamDiag = document.getElementById('crew-stream-diag');
  const authorEl = document.getElementById('crew-last-author');
  const queueBadge = document.getElementById('queue-crew-sync-badge');
  const refBadge = document.getElementById('ref-crew-sync-badge');
  const salBadge = document.getElementById('sal-crew-sync-badge');
  const wpBadge = document.getElementById('wp-crew-sync-badge');
  const ledgerTag = document.getElementById('ledger-crew-room-tag');

  const roomCode = (state.settings.fbRoomCode || '').trim();
  roomPill.textContent = roomCode ? `Room: ${roomCode}` : 'Room: None';
  authorEl.textContent = state.crewRuntime.lastAuthor || 'Local Only';

  if (state.crewRuntime.drawerExpanded) {
    drawerBody.classList.remove('hidden');
    drawerBtn.innerHTML = 'Collapse &#9650;';
  } else {
    drawerBody.classList.add('hidden');
    drawerBtn.innerHTML = 'Configure Crew Sync &#9660;';
  }

  if (state.settings.fbEnabled && state.crewRuntime.status === 'LIVE') {
    pillGroup.className = 'flex items-center rounded-xl border border-emerald-500/55 bg-emerald-950/75 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-emerald-200';
    headerDot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
    headerLabel.textContent = `CREW: ${roomCode || 'LIVE'}`;

    marketBadge.textContent = 'CREW LIVE';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0';
    marketToggle.textContent = 'ON';
    marketToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-emerald-500/20 border-emerald-500/50 text-emerald-200';
    streamDiag.textContent = 'CONNECTED (REALTIME SSE)';
    streamDiag.className = 'text-emerald-400 font-bold';
    queueBadge.classList.remove('hidden');
    if (refBadge) refBadge.classList.remove('hidden');
    if (salBadge) salBadge.classList.remove('hidden');
    if (wpBadge) wpBadge.classList.remove('hidden');
    ledgerTag.textContent = `SYNCED ROOM: ${roomCode}`;
  } else if (state.crewRuntime.status === 'ERROR') {
    pillGroup.className = 'flex items-center rounded-xl border border-rose-500/55 bg-rose-950/75 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-rose-200';
    headerDot.className = 'w-2 h-2 rounded-full bg-rose-400';
    headerLabel.textContent = 'CREW: ERROR';

    marketBadge.textContent = 'SYNC ERROR';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 shrink-0';
    marketToggle.textContent = 'ERR';
    marketToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-rose-500/20 border-rose-500/50 text-rose-200';
    streamDiag.textContent = 'CONNECTION INTERRUPTED';
    streamDiag.className = 'text-rose-400 font-bold';
    queueBadge.classList.add('hidden');
    if (refBadge) refBadge.classList.add('hidden');
    if (salBadge) salBadge.classList.add('hidden');
    if (wpBadge) wpBadge.classList.add('hidden');
    ledgerTag.textContent = 'LOCAL SOLO LEDGER';
  } else {
    pillGroup.className = 'flex items-center rounded-xl border border-slate-700 bg-slate-900/90 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-slate-300 hover:text-white';
    headerDot.className = 'w-2 h-2 rounded-full bg-slate-400';
    headerLabel.textContent = 'CREW: OFFLINE';

    marketBadge.textContent = 'CREW OFFLINE';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0';
    marketToggle.textContent = 'OFF';
    marketToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-slate-800 border-slate-600 text-slate-300 hover:border-[var(--accent-primary)]';
    streamDiag.textContent = 'DISCONNECTED (SOLO LOCAL)';
    streamDiag.className = 'text-slate-400';
    queueBadge.classList.add('hidden');
    if (refBadge) refBadge.classList.add('hidden');
    if (salBadge) salBadge.classList.add('hidden');
    if (wpBadge) wpBadge.classList.add('hidden');
    ledgerTag.textContent = 'LOCAL SOLO LEDGER';
  }
}

// =========================================================================
// MERGED PRICE RESOLUTION LAYER (MANUAL > UEX LIVE/CACHED > DEFAULT 4.10.3)
// =========================================================================
function getMergedCommodityCatalog() {
  const map = new Map();

  DEFAULT_COMMODITIES.forEach(item => {
    const key = item.name.toLowerCase();
    map.set(key, {
      name: item.name,
      category: item.category,
      system: item.system,
      buy: item.buy,
      sell: item.sell,
      illegal: !!item.illegal,
      sourceType: 'DEFAULT',
      sourceLabel: '[DEFAULT 4.10.3]'
    });
  });

  if (state.uexCache && state.uexCache.prices) {
    const ageStr = formatTimeAgo(state.uexCache.timestamp);
    const isLive = state.settings.uexEnabled && state.uexRuntime.status === 'LIVE';
    const tag = isLive ? `[UEX LIVE • ${ageStr}]` : `[UEX CACHED • ${ageStr}]`;
    const srcType = isLive ? 'UEX_LIVE' : 'UEX_CACHED';

    Object.entries(state.uexCache.prices).forEach(([key, uItem]) => {
      const existing = map.get(key);
      if (existing) {
        if (uItem.buy > 0) existing.buy = uItem.buy;
        if (uItem.sell > 0) existing.sell = uItem.sell;
        existing.sourceType = srcType;
        existing.sourceLabel = tag;
      } else {
        map.set(key, {
          name: uItem.name,
          category: 'Processed Goods & Salvage',
          system: uItem.system || 'STANTON',
          buy: uItem.buy || 0,
          sell: uItem.sell || 0,
          illegal: false,
          sourceType: srcType,
          sourceLabel: tag
        });
      }
    });
  }

  Object.entries(state.manualPrices).forEach(([key, mItem]) => {
    const existing = map.get(key);
    map.set(key, {
      name: mItem.name,
      category: mItem.category || (existing ? existing.category : 'Processed Goods & Salvage'),
      system: mItem.system || (existing ? existing.system : 'STANTON'),
      buy: mItem.buy,
      sell: mItem.sell,
      illegal: mItem.illegal !== undefined ? mItem.illegal : (existing ? existing.illegal : false),
      sourceType: 'MANUAL',
      sourceLabel: `[MANUAL OVERRIDE • ${mItem.updated || 'Locked'}]`
    });
  });

  return Array.from(map.values());
}

function lookupCommodityByName(name) {
  if (!name) return null;
  const key = name.trim().toLowerCase();
  return getMergedCommodityCatalog().find(c => c.name.toLowerCase() === key) || null;
}

// =========================================================================
// UEX CORP SYNC, COLLAPSIBLE DRAWER & 6-SECOND CIRCUIT-BREAKER FAILSAFE
// =========================================================================
function toggleUexDrawer() {
  state.uexRuntime.drawerExpanded = !state.uexRuntime.drawerExpanded;
  updateUexStatusUI();
}

function jumpToUexPanel() {
  switchTab('market');
  state.uexRuntime.drawerExpanded = true;
  updateUexStatusUI();
  const card = document.getElementById('uex-config-card');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function toggleTokenVisibility() {
  const input = document.getElementById('uex-api-key');
  const btn = document.getElementById('uex-token-vis-btn');
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = 'Hide Token';
  } else {
    input.type = 'password';
    btn.textContent = 'Show Token';
  }
}

function getMaskedTokenDisplay(token) {
  const trimmed = (token || '').trim();
  if (!trimmed) return 'Token: None';
  if (trimmed.length <= 4) return 'Token: ••••';
  return `Token: ••••${trimmed.slice(-4)}`;
}

function toggleUexMaster() {
  setUexEnabled(!state.settings.uexEnabled);
}

function setUexEnabled(enabled) {
  state.settings.uexEnabled = !!enabled;
  const hasToken = !!(state.settings.uexToken && state.settings.uexToken.trim().length > 0);

  if (!state.settings.uexEnabled) {
    state.uexRuntime.status = 'OFFLINE';
    state.uexRuntime.failsafeReason = '';
    state.uexRuntime.drawerExpanded = true;
    saveState(false);
    updateUexStatusUI();
    renderPriceBook();
    if (state.deadheadExpanded) renderDeadheadSuggestions();
    updateSalvageDraftPreview();
    renderSalvageBatches();
    renderRefineryDraftBatch();
    renderRefineryOrders();
    onCommodityInput(document.getElementById('leg-commodity').value);
    showToast('UEX Live Sync switched OFF — Operating in Manual Offline mode.', 'accent');
  } else {
    if (hasToken) {
      state.uexRuntime.drawerExpanded = false;
    }
    saveState(false);
    updateUexStatusUI();
    syncUEXPrices(true);
  }
}

function saveUexTokenInput(val) {
  state.settings.uexToken = (val || '').trim();
  saveState(false);
  updateUexStatusUI();
}

function saveUexProxyToggle(checked) {
  state.settings.uexUseProxy = !!checked;
  saveState(false);
}

function updateUexDiscoveryUI() {
  const box = document.getElementById('uex-new-discoveries-box');
  const countEl = document.getElementById('uex-new-discoveries-count');
  const fleetBox = document.getElementById('fleet-uex-discoveries-box');
  const fleetCountEl = document.getElementById('fleet-uex-discoveries-count');

  const locCount = (state.uexNewDiscoveries && state.uexNewDiscoveries.locations)
    ? state.uexNewDiscoveries.locations.length : 0;
  const commCount = (state.uexNewDiscoveries && state.uexNewDiscoveries.commodities)
    ? state.uexNewDiscoveries.commodities.length : 0;
  const vehCount = (state.uexNewDiscoveries && state.uexNewDiscoveries.vehicles)
    ? state.uexNewDiscoveries.vehicles.length : 0;
  const total = locCount + commCount + vehCount;

  if (box && countEl) {
    if (total <= 0) {
      box.classList.add('hidden');
    } else {
      const parts = [];
      if (locCount > 0) parts.push(`${locCount} location${locCount === 1 ? '' : 's'}`);
      if (commCount > 0) parts.push(`${commCount} commodit${commCount === 1 ? 'y' : 'ies'}`);
      if (vehCount > 0) parts.push(`${vehCount} vehicle${vehCount === 1 ? '' : 's'}`);
      countEl.textContent = parts.join(', ');
      box.classList.remove('hidden');
    }
  }

  if (fleetBox && fleetCountEl) {
    if (vehCount <= 0) {
      fleetBox.classList.add('hidden');
    } else {
      fleetCountEl.textContent = `${vehCount} new cargo hull${vehCount === 1 ? '' : 's'} found`;
      fleetBox.classList.remove('hidden');
    }
  }
}

function autoAddDiscoveredUexVehicles() {
  const rawVehicles = (state.uexNewDiscoveries && state.uexNewDiscoveries.vehicles) || [];
  if (rawVehicles.length === 0) {
    showToast('No new UEX cargo vehicles pending import.', 'accent');
    return;
  }

  const existingIds = new Set(state.ships.map(s => s.id.toLowerCase()));
  const existingNames = new Set(state.ships.map(s => s.name.toLowerCase()));
  let addedCount = 0;

  rawVehicles.forEach(v => {
    const cleanName = (v.name || '').trim();
    const scu = Math.max(0, Math.round(Number(v.scu) || 0));
    if (!cleanName || scu <= 0) return;

    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `uex-${slug}`;
    if (existingIds.has(id) || existingNames.has(cleanName.toLowerCase())) return;

    const mfg = (v.manufacturer || 'RSI').toUpperCase();
    state.ships.push({
      id,
      name: cleanName,
      manufacturer: mfg,
      builtin: false,
      source: 'UEX_AUTO',
      needsGridAudit: true,
      zones: [
        {
          id: `${id}-main`,
          name: 'Main Cargo Grid (Auto-Synced)',
          capacity: scu,
          priority: 1,
          maxCrateSize: 32
        }
      ]
    });

    existingIds.add(id);
    existingNames.add(cleanName.toLowerCase());
    addedCount++;
  });

  state.uexNewDiscoveries.vehicles = [];
  saveState(true);
  populateShipDropdown();
  renderFleetRoster();
  updateUexDiscoveryUI();
  updateHeaderKPIs();
  renderHoldSchematic();
  showToast(`Auto-added ${addedCount} UEX hull${addedCount === 1 ? '' : 's'} to your Fleet Roster!`, 'emerald');
}

function copyNewUexEntriesForDataJs() {
  const rawLocs = (state.uexNewDiscoveries && state.uexNewDiscoveries.locations) || [];
  const rawComms = (state.uexNewDiscoveries && state.uexNewDiscoveries.commodities) || [];
  const rawVehs = (state.uexNewDiscoveries && state.uexNewDiscoveries.vehicles) || [];

  const knownLocs = new Set(DEFAULT_LOCATIONS.map(l => l.name.toLowerCase()));
  const knownComms = new Set(DEFAULT_COMMODITIES.map(c => c.name.toLowerCase()));
  const knownShips = new Set(BUILTIN_SHIPS.map(s => s.name.toLowerCase()));

  const uniqueLocs = [];
  const seenExportLocs = new Set();
  rawLocs.forEach(l => {
    const key = (l.name || '').trim().toLowerCase();
    if (!key || knownLocs.has(key) || seenExportLocs.has(key)) return;
    seenExportLocs.add(key);
    uniqueLocs.push({ name: l.name.trim(), system: (l.system || 'STANTON').toUpperCase() });
  });

  const uniqueComms = [];
  const seenExportComms = new Set();
  rawComms.forEach(c => {
    const key = (c.name || '').trim().toLowerCase();
    if (!key || knownComms.has(key) || seenExportComms.has(key)) return;
    seenExportComms.add(key);
    uniqueComms.push({
      name: c.name.trim(),
      category: c.category || 'Processed Goods & Salvage',
      system: (c.system || 'STANTON').toUpperCase(),
      buy: Number(c.buy || 0),
      sell: Number(c.sell || 0),
      illegal: false
    });
  });

  const uniqueVehs = [];
  const seenExportVehs = new Set();
  rawVehs.forEach(v => {
    const key = (v.name || '').trim().toLowerCase();
    const scu = Math.max(0, Math.round(Number(v.scu) || 0));
    if (!key || scu <= 0 || knownShips.has(key) || seenExportVehs.has(key)) return;
    seenExportVehs.add(key);
    uniqueVehs.push({
      name: v.name.trim(),
      manufacturer: (v.manufacturer || 'RSI').toUpperCase(),
      scu
    });
  });

  if (uniqueLocs.length === 0 && uniqueComms.length === 0 && uniqueVehs.length === 0) {
    state.uexNewDiscoveries = { locations: [], commodities: [], vehicles: [] };
    updateUexDiscoveryUI();
    showToast('No new unique entries to export.', 'accent');
    return;
  }

  const sections = [];
  if (uniqueLocs.length > 0) {
    const locLines = uniqueLocs.map(l =>
      `  { name: '${l.name.replace(/'/g, "\\'")}', system: '${l.system}' },`
    );
    sections.push(`// Add to DEFAULT_LOCATIONS in data.js:\n${locLines.join('\n')}`);
  }
  if (uniqueComms.length > 0) {
    const commLines = uniqueComms.map(c =>
      `  { name: '${c.name.replace(/'/g, "\\'")}', category: '${c.category.replace(/'/g, "\\'")}', system: '${c.system}', buy: ${c.buy}, sell: ${c.sell}, illegal: false },`
    );
    sections.push(`// Add to DEFAULT_COMMODITIES in data.js:\n${commLines.join('\n')}`);
  }
  if (uniqueVehs.length > 0) {
    const vehLines = uniqueVehs.map(v => {
      const slug = v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return `  {\n    id: 'uex-${slug}',\n    name: '${v.name.replace(/'/g, "\\'")}',\n    manufacturer: '${v.manufacturer}',\n    builtin: true,\n    zones: [\n      { id: 'uex-${slug}-main', name: 'Main Cargo Grid (Auto-Synced)', capacity: ${v.scu}, priority: 1, maxCrateSize: 32 }\n    ]\n  },`;
    });
    sections.push(`// Add to BUILTIN_SHIPS in data.js:\n${vehLines.join('\n')}`);
  }

  copyTextToClipboard(sections.join('\n\n'));
  state.uexNewDiscoveries = { locations: [], commodities: [], vehicles: [] };
  updateUexDiscoveryUI();
  showToast('Copied deduplicated data.js entries (incl. vehicles) to clipboard!', 'emerald');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } finally {
    clearTimeout(timerId);
  }
}

async function syncUEXPrices(showUserToast = true) {
  if (!state.settings.uexEnabled) {
    state.settings.uexEnabled = true;
    saveState(false);
  }

  const headerLabel = document.getElementById('header-uex-label');
  const marketBadge = document.getElementById('uex-status-badge');
  const syncBtn = document.getElementById('uex-sync-btn');
  const quickSyncBtn = document.getElementById('uex-quick-sync-btn');

  headerLabel.textContent = 'UEX: SYNCING...';
  marketBadge.textContent = 'SYNCING...';
  syncBtn.disabled = true;
  quickSyncBtn.disabled = true;

  const token = (state.settings.uexToken || '').trim();
  const useProxy = !!state.settings.uexUseProxy;
  const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

  const pricesEndpoint = 'https://api.uexcorp.space/2.0/commodities_prices_all';
  const terminalsEndpoint = 'https://api.uexcorp.space/2.0/terminals';
  const vehiclesEndpoint = 'https://api.uexcorp.space/2.0/vehicles';

  const buildUrl = (target) => useProxy
    ? `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`
    : target;

  try {
    const [pricesRes, terminalsRes, vehiclesRes] = await Promise.all([
      fetchWithTimeout(buildUrl(pricesEndpoint), { headers }, 6000),
      fetchWithTimeout(buildUrl(terminalsEndpoint), { headers }, 6000).catch(() => null),
      fetchWithTimeout(buildUrl(vehiclesEndpoint), { headers }, 6000).catch(() => null)
    ]);

    if (!pricesRes || !pricesRes.ok) {
      throw new Error(`HTTP ${pricesRes ? pricesRes.status : 'NO_RESPONSE'}`);
    }

    const pricesJson = await pricesRes.json();
    const priceRows = Array.isArray(pricesJson)
      ? pricesJson
      : (Array.isArray(pricesJson.data) ? pricesJson.data : []);

    if (!priceRows.length) {
      throw new Error('Empty UEX commodity payload');
    }

    const defaultLocSet = new Set(DEFAULT_LOCATIONS.map(l => l.name.toLowerCase()));
    const defaultCommSet = new Set(DEFAULT_COMMODITIES.map(c => c.name.toLowerCase()));

    const discoveredLocMap = new Map();
    const discoveredCommMap = new Map();

    const aggregated = {};
    let addedLocs = 0;

    priceRows.forEach(row => {
      const cName = (row.commodity_name || row.name || '').trim();
      const tName = (row.terminal_name || '').trim();
      const sysName = (row.star_system_name || 'STANTON').toUpperCase();

      if (tName) {
        const locKey = tName.toLowerCase();
        if (!defaultLocSet.has(locKey) && !discoveredLocMap.has(locKey)) {
          discoveredLocMap.set(locKey, { name: tName, system: sysName });
        }
        if (!state.locations.some(l => l.name.toLowerCase() === locKey)) {
          state.locations.push({ name: tName, system: sysName });
          addedLocs++;
        }
      }

      if (!cName) return;
      const key = cName.toLowerCase();
      const b = parseFloat(row.price_buy || 0);
      const s = parseFloat(row.price_sell || 0);

      if (!aggregated[key]) {
        aggregated[key] = { name: cName, buys: [], sells: [], system: sysName };
      }
      if (b > 0) aggregated[key].buys.push(b);
      if (s > 0) aggregated[key].sells.push(s);
    });

    if (terminalsRes && terminalsRes.ok) {
      const termJson = await terminalsRes.json();
      const termRows = Array.isArray(termJson)
        ? termJson
        : (Array.isArray(termJson.data) ? termJson.data : []);
      termRows.forEach(t => {
        const tName = (t.name || t.nickname || '').trim();
        const sysName = (t.star_system_name || 'STANTON').toUpperCase();
        if (tName) {
          const locKey = tName.toLowerCase();
          if (!defaultLocSet.has(locKey) && !discoveredLocMap.has(locKey)) {
            discoveredLocMap.set(locKey, { name: tName, system: sysName });
          }
          if (!state.locations.some(l => l.name.toLowerCase() === locKey)) {
            state.locations.push({ name: tName, system: sysName });
            addedLocs++;
          }
        }
      });
    }

    const cachedPricesMap = {};
    Object.entries(aggregated).forEach(([key, entry]) => {
      const minBuy = entry.buys.length ? Math.min(...entry.buys) : 0;
      const maxSell = entry.sells.length ? Math.max(...entry.sells) : 0;
      if (minBuy > 0 || maxSell > 0) {
        cachedPricesMap[key] = {
          name: entry.name,
          buy: minBuy,
          sell: maxSell,
          system: entry.system
        };
        if (!defaultCommSet.has(key) && !discoveredCommMap.has(key)) {
          discoveredCommMap.set(key, {
            name: entry.name,
            category: 'Processed Goods & Salvage',
            system: entry.system,
            buy: minBuy,
            sell: maxSell
          });
        }
      }
    });

    const discoveredVehMap = new Map();
    if (vehiclesRes && vehiclesRes.ok) {
      const vehJson = await vehiclesRes.json();
      const vehRows = Array.isArray(vehJson)
        ? vehJson
        : (Array.isArray(vehJson.data) ? vehJson.data : []);
      const knownShipNames = new Set(state.ships.map(s => s.name.toLowerCase()));

      vehRows.forEach(v => {
        const vName = (v.name || v.name_full || '').trim();
        const scu = Math.round(Number(v.scu || v.cargo || 0));
        if (!vName || scu <= 0) return;

        const key = vName.toLowerCase();
        if (!knownShipNames.has(key) && !discoveredVehMap.has(key)) {
          discoveredVehMap.set(key, {
            name: vName,
            manufacturer: (v.company_name || v.manufacturer || 'RSI').toUpperCase(),
            scu
          });
        }
      });
    }

    state.uexNewDiscoveries = {
      locations: Array.from(discoveredLocMap.values()),
      commodities: Array.from(discoveredCommMap.values()),
      vehicles: Array.from(discoveredVehMap.values())
    };

    const { buyersByCommodity, sellersByTerminal } = buildUexRouteIndexes(priceRows, cachedPricesMap);

    state.uexCache = {
      timestamp: Date.now(),
      prices: cachedPricesMap,
      buyersByCommodity,
      sellersByTerminal
    };
    state.uexRuntime.status = 'LIVE';
    state.uexRuntime.failsafeReason = '';

    const hasDiscoveries =
      state.uexNewDiscoveries.locations.length +
      state.uexNewDiscoveries.commodities.length +
      state.uexNewDiscoveries.vehicles.length > 0;
    if (token.length > 0 && !hasDiscoveries) {
      state.uexRuntime.drawerExpanded = false;
    } else if (hasDiscoveries) {
      state.uexRuntime.drawerExpanded = true;
    }

    saveState(false);
    populateDatalists();
    updateUexStatusUI();
    updateUexDiscoveryUI();
    renderUexLegAdvisor();
    renderPriceBook();
    if (state.deadheadExpanded) renderDeadheadSuggestions();
    updateSalvageDraftPreview();
    renderSalvageBatches();
    renderRefineryDraftBatch();
    renderRefineryOrders();
    onCommodityInput(document.getElementById('leg-commodity').value);

    if (showUserToast) {
      const vehMsg = discoveredVehMap.size ? `, +${discoveredVehMap.size} hulls` : '';
      showToast(`UEX Live Synced: ${Object.keys(cachedPricesMap).length} commodities, +${addedLocs} terminals${vehMsg}.`, 'emerald');
    }
  } catch (err) {
    const reasonText = err.name === 'AbortError'
      ? 'Request timed out (>6s)'
      : `Connection/CORS error (${err.message})`;

    state.uexRuntime.status = 'FAILSAFE';
    state.uexRuntime.failsafeReason = `UEX Unreachable (${reasonText}) — Failsafe Active: Using ${state.uexCache ? 'Cached UEX Snapshot &' : ''} Manual Price Book.`;

    saveState(false);
    updateUexStatusUI();
    updateUexDiscoveryUI();
    renderUexLegAdvisor();
    renderPriceBook();
    if (state.deadheadExpanded) renderDeadheadSuggestions();
    updateSalvageDraftPreview();
    renderSalvageBatches();
    renderRefineryDraftBatch();
    renderRefineryOrders();
    onCommodityInput(document.getElementById('leg-commodity').value);

    if (showUserToast) {
      showToast(`UEX Circuit-Breaker Tripped: ${reasonText}. Reverted to safe fallback.`, 'amber');
    }
  } finally {
    syncBtn.disabled = false;
    quickSyncBtn.disabled = false;
  }
}

function clearUexCache() {
  state.uexCache = null;
  state.uexNewDiscoveries = { locations: [], commodities: [], vehicles: [] };
  if (state.uexRuntime.status === 'LIVE') {
    state.uexRuntime.status = state.settings.uexEnabled ? 'FAILSAFE' : 'OFFLINE';
  }
  saveState(false);
  updateUexStatusUI();
  updateUexDiscoveryUI();
  populateDatalists();
  renderUexLegAdvisor();
  renderPriceBook();
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  updateSalvageDraftPreview();
  renderSalvageBatches();
  renderRefineryDraftBatch();
  renderRefineryOrders();
  onCommodityInput(document.getElementById('leg-commodity').value);
  showToast('Cleared cached UEX snapshot.', 'accent');
}

function updateUexStatusUI() {
  const pillGroup = document.getElementById('header-uex-pill-group');
  const headerBtn = document.getElementById('header-uex-toggle-btn');
  const headerDot = document.getElementById('header-uex-dot');
  const headerLabel = document.getElementById('header-uex-label');

  const marketSwitch = document.getElementById('market-uex-switch-btn');
  const marketQuickToggle = document.getElementById('market-uex-quick-toggle');
  const marketBadge = document.getElementById('uex-status-badge');
  const maskedTokenPill = document.getElementById('uex-masked-token-pill');
  const drawerBody = document.getElementById('uex-collapsible-body');
  const drawerToggleBtn = document.getElementById('uex-drawer-toggle-btn');

  const cacheStatus = document.getElementById('uex-cache-status');
  const failsafeDiag = document.getElementById('uex-failsafe-diag');
  const failsafeBanner = document.getElementById('uex-failsafe-banner');
  const failsafeReasonEl = document.getElementById('uex-failsafe-reason');

  maskedTokenPill.textContent = getMaskedTokenDisplay(state.settings.uexToken);

  if (state.uexRuntime.drawerExpanded) {
    drawerBody.classList.remove('hidden');
    drawerToggleBtn.innerHTML = 'Collapse &#9650;';
  } else {
    drawerBody.classList.add('hidden');
    drawerToggleBtn.innerHTML = 'Configure API &#9660;';
  }

  if (state.uexCache && state.uexCache.timestamp) {
    const count = Object.keys(state.uexCache.prices || {}).length;
    cacheStatus.textContent = `${count} items (${formatTimeAgo(state.uexCache.timestamp)})`;
  } else {
    cacheStatus.textContent = 'Empty (No Snapshot)';
  }

  if (!state.settings.uexEnabled) {
    pillGroup.className = 'flex items-center rounded-xl border border-slate-700 bg-slate-900/90 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-slate-300 hover:text-white';
    headerDot.className = 'w-2 h-2 rounded-full bg-slate-400';
    headerLabel.textContent = 'UEX: OFFLINE';

    marketQuickToggle.textContent = 'OFF';
    marketQuickToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-slate-800 border-slate-600 text-slate-300 hover:border-[var(--accent-primary)]';

    marketSwitch.textContent = 'OFF (MANUAL)';
    marketSwitch.className = 'px-3.5 py-1.5 rounded-xl text-xs font-mono-hud font-bold border transition-all bg-slate-800 border-slate-600 text-slate-300';
    marketBadge.textContent = 'MANUAL OFFLINE';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0';
    failsafeDiag.textContent = 'BYPASSED (MANUAL MODE)';
    failsafeDiag.className = 'text-slate-400';
    failsafeBanner.classList.add('hidden');
  } else if (state.uexRuntime.status === 'FAILSAFE') {
    pillGroup.className = 'flex items-center rounded-xl border border-amber-500/60 bg-amber-950/85 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-amber-200';
    headerDot.className = 'w-2 h-2 rounded-full bg-amber-400 animate-pulse';
    headerLabel.textContent = state.uexCache ? 'UEX: CACHED' : 'UEX: SAFE';

    marketQuickToggle.textContent = 'ON (SAFE)';
    marketQuickToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-amber-500/20 border-amber-500/50 text-amber-200';

    marketSwitch.textContent = 'ON (FAILSAFE)';
    marketSwitch.className = 'px-3.5 py-1.5 rounded-xl text-xs font-mono-hud font-bold border transition-all bg-amber-500/20 border-amber-500/50 text-amber-200';
    marketBadge.textContent = 'FAILSAFE CACHED';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0';
    failsafeDiag.textContent = 'TRIPPED (FALLBACK ACTIVE)';
    failsafeDiag.className = 'text-amber-400 font-bold';

    failsafeReasonEl.textContent = state.uexRuntime.failsafeReason || 'UEX Unreachable — Failsafe Active: Using Cached / Manual Price Book.';
    failsafeBanner.classList.remove('hidden');
  } else {
    pillGroup.className = 'flex items-center rounded-xl border border-emerald-500/55 bg-emerald-950/75 overflow-hidden';
    headerBtn.className = 'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-hud font-bold transition-all cursor-pointer text-emerald-200';
    headerDot.className = 'w-2 h-2 rounded-full bg-emerald-400';
    headerLabel.textContent = 'UEX: LIVE';

    marketQuickToggle.textContent = 'ON';
    marketQuickToggle.className = 'px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold border transition-all bg-emerald-500/20 border-emerald-500/50 text-emerald-200';

    marketSwitch.textContent = 'ON (LIVE)';
    marketSwitch.className = 'px-3.5 py-1.5 rounded-xl text-xs font-mono-hud font-bold border transition-all bg-emerald-500/20 border-emerald-500/50 text-emerald-200';
    marketBadge.textContent = 'UEX LIVE';
    marketBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0';
    failsafeDiag.textContent = 'HEALTHY';
    failsafeDiag.className = 'text-emerald-400';
    failsafeBanner.classList.add('hidden');
  }
}

// =========================================================================
// THEME & TAB NAVIGATION
// =========================================================================
function setTheme(themeName) {
  state.settings.theme = themeName;
  applyTheme(themeName);
  saveState(false);
}

function applyTheme(themeName) {
  document.body.setAttribute('data-theme', themeName || 'GATAC');
}

function switchTab(tabKey) {
  ['planner', 'ledger', 'market', 'refinery', 'fleet'].forEach(key => {
    const panel = document.getElementById(`tab-${key}`);
    const btn = document.getElementById(`nav-${key}`);
    if (key === tabKey) {
      panel.classList.remove('hidden');
      btn.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all accent-bg-soft border whitespace-nowrap flex items-center gap-1.5';
    } else {
      panel.classList.add('hidden');
      btn.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-slate-400 hover:text-white border border-transparent whitespace-nowrap flex items-center gap-1.5';
    }
  });

  if (tabKey === 'ledger') renderLedger();
  if (tabKey === 'market') renderPriceBook();
  if (tabKey === 'refinery') {
    renderSalvageBatches();
    renderCrewWaypoints();
    renderRefineryOrders();
  }
  if (tabKey === 'fleet') {
    renderFleetRoster();
    updateUexDiscoveryUI();
  }
}

// =========================================================================
// SHIP & CAPACITY HELPERS
// =========================================================================
function getActiveShip() {
  return state.ships.find(s => s.id === state.settings.activeShipId) || state.ships[0];
}

function getEffectiveZones(ship) {
  return ship.zones.map(z => ({ ...z, effectiveCapacity: z.capacity, reservedNote: '' }));
}

function getShipMaxSCU(ship) {
  return getEffectiveZones(ship).reduce((sum, z) => sum + z.effectiveCapacity, 0);
}

function populateShipDropdown() {
  const sel = document.getElementById('active-ship-select');
  sel.innerHTML = state.ships.map(s => {
    const cap = getShipMaxSCU(s);
    return `<option value="${s.id}" ${s.id === state.settings.activeShipId ? 'selected' : ''}>
      ${escapeHtml(s.name)} (${cap} SCU)
    </option>`;
  }).join('');
}

function selectActiveShip(shipId) {
  state.settings.activeShipId = shipId;
  saveState(true);
  updateHeaderKPIs();
  updateLegPreview();
  renderQuantumFuelEstimator();
  const { freeScu } = getAvailableHoldAndBudget();
  const capBadge = document.getElementById('dh-free-cap-badge');
  if (capBadge) capBadge.textContent = `${freeScu} SCU FREE`;
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  renderRouteQueue();
  renderHoldSchematic();
}

// =========================================================================
// HEADER KPIS & 50% WALLET RULE
// =========================================================================
function updateHeaderKPIs() {
  const ship = getActiveShip();
  const maxScu = getShipMaxSCU(ship);
  const loadedLegs = state.queue.filter(l => l.loaded);
  const loadedScu = loadedLegs.reduce((sum, l) => sum + l.scu, 0);

  const committedCapital = state.queue.reduce((sum, l) => {
    if (l.mode === 'TRADE') return sum + (l.scu * l.buyPrice);
    return sum + (l.fee || 0);
  }, 0);

  const wallet = state.settings.walletBalance || 0;
  const riskRatio = wallet > 0 ? (committedCapital / wallet) : (committedCapital > 0 ? 1 : 0);

  document.getElementById('kpi-capital-risk').textContent = `${formatNum(Math.round(committedCapital))} ¤`;
  const riskBadge = document.getElementById('kpi-wallet-rule-badge');
  if (committedCapital === 0) {
    riskBadge.textContent = 'NO CAPITAL AT RISK';
    riskBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 shrink-0';
  } else if (riskRatio > 0.5) {
    riskBadge.textContent = `ALERT ${(riskRatio * 100).toFixed(0)}% (>50%)`;
    riskBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/50 shrink-0 animate-pulse';
  } else {
    riskBadge.textContent = `SAFE ${(riskRatio * 100).toFixed(0)}% (\u226450%)`;
    riskBadge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shrink-0';
  }

  const cumProfit = state.ledger.reduce((sum, item) => sum + item.netProfit, 0);
  const profitEl = document.getElementById('kpi-net-profit');
  profitEl.textContent = `${cumProfit >= 0 ? '+' : ''}${formatNum(Math.round(cumProfit))} ¤`;
  profitEl.className = `font-mono-hud text-sm sm:text-base font-bold truncate mt-0.5 ${cumProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
  document.getElementById('kpi-total-hauls').textContent = `${state.ledger.length} RUNS`;

  document.getElementById('kpi-ship-name').textContent = ship.name;
  const holdScuEl = document.getElementById('kpi-hold-scu');
  holdScuEl.textContent = `${loadedScu} / ${maxScu} SCU`;
  holdScuEl.className = loadedScu > maxScu ? 'text-rose-400 font-bold' : 'accent-text font-bold';

  const pct = maxScu > 0 ? Math.min(100, (loadedScu / maxScu) * 100) : 0;
  const bar = document.getElementById('kpi-hold-bar');
  bar.style.width = `${pct}%`;
  bar.style.backgroundColor = loadedScu > maxScu ? '#f43f5e' : 'var(--accent-primary)';
}

// =========================================================================
// DATALISTS, SYSTEM FILTERS & ADD LEG FORM
// =========================================================================
function populateDatalists() {
  try {
    const catalog = getMergedCommodityCatalog();
    const commList = document.getElementById('commodity-datalist');
    if (commList && Array.isArray(catalog)) {
      commList.innerHTML = catalog
        .filter(p => p && p.name)
        .map(p => {
          const meta = `${p.category || 'Cargo'} • ${p.system || 'STANTON'}${p.illegal ? ' • NQA' : ''}`;
          return `<option value="${escapeHtml(p.name)}" label="${escapeHtml(`${p.name} (${meta})`)}">${escapeHtml(p.name)} — ${escapeHtml(meta)}</option>`;
        })
        .join('');
    }
  } catch (err) {
    console.warn('Commodity datalist fallback:', err);
    const commList = document.getElementById('commodity-datalist');
    if (commList && typeof DEFAULT_COMMODITIES !== 'undefined') {
      commList.innerHTML = DEFAULT_COMMODITIES
        .map(p => `<option value="${escapeHtml(p.name)}" label="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`)
        .join('');
    }
  }

  refreshLocationDatalist();
}

function refreshLocationDatalist() {
  const locList = document.getElementById('location-datalist');
  if (!locList) return;
  const sourceLocs = (Array.isArray(state.locations) && state.locations.length)
    ? state.locations
    : (typeof DEFAULT_LOCATIONS !== 'undefined' ? DEFAULT_LOCATIONS : []);
  const filtered = sourceLocs.filter(l =>
    l && l.name && (state.systemFilter === 'ALL' || l.system === state.systemFilter)
  );
  const countEl = document.getElementById('loc-db-count');
  if (countEl) countEl.textContent = filtered.length;
  locList.innerHTML = filtered.map(l => {
    const sys = l.system || 'STANTON';
    return `<option value="${escapeHtml(l.name)}" label="${escapeHtml(`${l.name} [${sys}]`)}">${escapeHtml(l.name)} [${escapeHtml(sys)}]</option>`;
  }).join('');
}

function setSystemFilter(sys) {
  state.systemFilter = sys;
  ['ALL', 'STANTON', 'PYRO', 'NYX'].forEach(key => {
    const btn = document.getElementById(`sys-chip-${key}`);
    if (!btn) return;
    if (key === sys) {
      btn.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold accent-bg-soft border';
    } else {
      btn.className = 'px-2 py-0.5 rounded text-[10px] font-mono-hud font-bold text-slate-400 hover:text-white border border-transparent';
    }
  });
  refreshLocationDatalist();
  renderThreatAndAlternates();
  renderUexLegAdvisor();
}

function setLegMode(mode) {
  state.legMode = mode;
  ['TRADE', 'CONTRACT', 'INDUSTRIAL'].forEach(m => {
    const btn = document.getElementById(`mode-btn-${m}`);
    if (m === mode) {
      btn.className = 'py-1.5 px-2 rounded-lg text-[11px] font-mono-hud font-bold transition-all accent-bg-soft border';
    } else {
      btn.className = 'py-1.5 px-2 rounded-lg text-[11px] font-mono-hud font-bold transition-all text-slate-400 hover:text-white border border-transparent';
    }
  });

  const buyWrap = document.getElementById('field-buy-wrap');
  const feeWrap = document.getElementById('field-fee-wrap');
  const sellLabel = document.getElementById('label-sell-field');
  const sellInput = document.getElementById('leg-sell-price');

  if (mode === 'TRADE') {
    buyWrap.classList.remove('hidden');
    feeWrap.classList.add('hidden');
    sellLabel.textContent = 'Sell Price (¤/SCU)';
    onCommodityInput(document.getElementById('leg-commodity').value);
  } else if (mode === 'CONTRACT') {
    buyWrap.classList.add('hidden');
    feeWrap.classList.add('hidden');
    sellLabel.textContent = 'Total Payout (¤)';
    sellInput.value = 55000;
    setPriceSourceBadge('[CONTRACT FIXED PAYOUT]', 'DEFAULT');
  } else {
    buyWrap.classList.add('hidden');
    feeWrap.classList.remove('hidden');
    sellLabel.textContent = 'Sell Price (¤/SCU)';
    onCommodityInput(document.getElementById('leg-commodity').value);
  }
  updateLegPreview();
}

function setPriceSourceBadge(text, sourceType) {
  const badge = document.getElementById('price-source-badge');
  badge.textContent = text;
  if (sourceType === 'UEX_LIVE') {
    badge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
  } else if (sourceType === 'UEX_CACHED') {
    badge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40';
  } else if (sourceType === 'MANUAL') {
    badge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded accent-bg-soft border';
  } else {
    badge.className = 'text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700';
  }
}

function onCommodityInput(val) {
  const item = lookupCommodityByName(val);
  if (!item) {
    if (state.legMode !== 'CONTRACT') {
      setPriceSourceBadge('[CUSTOM / UNLISTED]', 'DEFAULT');
    }
    updateLegPreview();
    renderThreatAndAlternates();
    return;
  }
  if (state.legMode === 'TRADE') {
    document.getElementById('leg-buy-price').value = item.buy;
    document.getElementById('leg-sell-price').value = item.sell;
    setPriceSourceBadge(item.sourceLabel, item.sourceType);
  } else if (state.legMode === 'INDUSTRIAL') {
    document.getElementById('leg-sell-price').value = item.sell;
    setPriceSourceBadge(item.sourceLabel, item.sourceType);
  }
  updateLegPreview();
  renderThreatAndAlternates();
}

function onManualPriceEdit() {
  setPriceSourceBadge('[KIOSK MANUAL EDIT]', 'MANUAL');
  updateLegPreview();
}

function saveCurrentCommodityQuick() {
  const name = document.getElementById('leg-commodity').value.trim();
  if (!name) {
    showToast('Enter a commodity name first.', 'amber');
    return;
  }
  const key = name.toLowerCase();
  const buy = state.legMode === 'TRADE' ? (parseFloat(document.getElementById('leg-buy-price').value) || 0) : 0;
  const sell = state.legMode === 'CONTRACT' ? 0 : (parseFloat(document.getElementById('leg-sell-price').value) || 0);
  const sys = state.systemFilter === 'ALL' ? 'STANTON' : state.systemFilter;

  state.manualPrices[key] = {
    name,
    category: 'Processed Goods & Salvage',
    system: sys,
    buy,
    sell,
    illegal: false,
    updated: new Date().toLocaleDateString()
  };
  saveState(false);
  populateDatalists();
  renderPriceBook();
  setPriceSourceBadge(`[MANUAL OVERRIDE • ${state.manualPrices[key].updated}]`, 'MANUAL');
  showToast(`Saved "${name}" as Manual Override in Price Book!`, 'emerald');
}

function calcLegFinancials(leg) {
  if (leg.mode === 'CONTRACT') {
    const cost = leg.fee || 0;
    return { cost, revenue: leg.sellPrice, net: leg.sellPrice - cost };
  }
  if (leg.mode === 'INDUSTRIAL') {
    const cost = leg.fee || 0;
    const revenue = leg.scu * leg.sellPrice;
    return { cost, revenue, net: revenue - cost };
  }
  const cost = leg.scu * leg.buyPrice;
  const revenue = leg.scu * leg.sellPrice;
  return { cost, revenue, net: revenue - cost };
}

function updateLegPreview() {
  const scu = parseFloat(document.getElementById('leg-scu').value) || 0;
  const maxBoxCap = parseInt(document.getElementById('leg-crate-size').value, 10) || 0;
  const buyPrice = parseFloat(document.getElementById('leg-buy-price').value) || 0;
  const sellPrice = parseFloat(document.getElementById('leg-sell-price').value) || 0;
  const fee = parseFloat(document.getElementById('leg-fee').value) || 0;

  const { net } = calcLegFinancials({ mode: state.legMode, scu, buyPrice, sellPrice, fee });
  const el = document.getElementById('form-margin-preview');
  el.textContent = `Est. Net: ${net >= 0 ? '+' : ''}${formatNum(Math.round(net))} ¤`;
  el.className = `text-xs font-mono-hud font-semibold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const breakdown = computeBoxBreakdown(scu, maxBoxCap);
  document.getElementById('form-box-lift-count').textContent = `${breakdown.totalLifts} Tractor Lift${breakdown.totalLifts === 1 ? '' : 's'}`;
  document.getElementById('form-box-chips').innerHTML = renderBoxChipsHTML(breakdown.crates, false);

  const ship = getActiveShip();
  const compat = checkCrateFootprintAgainstShip(ship, breakdown.largestCrate, scu);
  const warnWrap = document.getElementById('form-footprint-warning');
  const warnText = document.getElementById('form-footprint-warning-text');
  const capBtn = document.getElementById('form-cap-zone-btn');

  if (!compat.compatible && scu > 0) {
    warnText.textContent = compat.warning;
    capBtn.textContent = `Cap to ${compat.suggestedCap} SCU`;
    warnWrap.classList.remove('hidden');
  } else {
    warnWrap.classList.add('hidden');
  }
  renderUexLegAdvisor();
}

function handleAddLeg(e) {
  e.preventDefault();
  const commodity = document.getElementById('leg-commodity').value.trim();
  const scu = Math.max(1, parseInt(document.getElementById('leg-scu').value, 10) || 1);
  const crateSize = parseInt(document.getElementById('leg-crate-size').value, 10) || 0;
  const pickup = document.getElementById('leg-pickup').value.trim();
  const dropoff = document.getElementById('leg-dropoff').value.trim();
  const buyPrice = parseFloat(document.getElementById('leg-buy-price').value) || 0;
  const sellPrice = parseFloat(document.getElementById('leg-sell-price').value) || 0;
  const fee = parseFloat(document.getElementById('leg-fee').value) || 0;
  const dropOrder = parseInt(document.getElementById('leg-drop-order').value, 10) || 1;
  const loaded = document.getElementById('leg-auto-load').checked;

  if (!commodity || !pickup || !dropoff) return;

  const existingComm = lookupCommodityByName(commodity);
  if (!existingComm) {
    state.manualPrices[commodity.toLowerCase()] = {
      name: commodity,
      category: 'Processed Goods & Salvage',
      system: state.systemFilter === 'ALL' ? 'STANTON' : state.systemFilter,
      buy: state.legMode === 'TRADE' ? buyPrice : 0,
      sell: state.legMode === 'CONTRACT' ? 0 : sellPrice,
      illegal: false,
      updated: new Date().toLocaleDateString()
    };
  }

  [pickup, dropoff].forEach(locName => {
    if (!state.locations.some(l => l.name.toLowerCase() === locName.toLowerCase())) {
      const guessedSys = locName.toLowerCase().includes('pyro') ? 'PYRO'
        : (locName.toLowerCase().includes('nyx') || locName.toLowerCase().includes('levski')) ? 'NYX'
        : (state.systemFilter === 'ALL' ? 'STANTON' : state.systemFilter);
      state.locations.unshift({ name: locName, system: guessedSys });
    }
  });

  state.queue.push({
    id: 'leg-' + Date.now(),
    mode: state.legMode,
    commodity,
    scu,
    crateSize,
    pickup,
    dropoff,
    buyPrice: state.legMode === 'TRADE' ? buyPrice : 0,
    sellPrice,
    fee: state.legMode === 'INDUSTRIAL' ? fee : 0,
    dropOrder,
    loaded
  });

  saveState(true);
  populateDatalists();
  renderAll();
  const bd = computeBoxBreakdown(scu, crateSize);

  const addedComm = lookupCommodityByName(commodity);
  const lowDrop = dropoff.toLowerCase();
  if ((addedComm && addedComm.illegal) || HIGH_RISK_POI_KEYWORDS.some(k => lowDrop.includes(k))) {
    playMfdSound('warning');
  }

  showToast(`Queued ${scu} SCU ${commodity} (${bd.totalLifts} boxes, Drop #${dropOrder}).`, 'emerald');
}

// =========================================================================
// ROUTE QUEUE ACTIONS
// =========================================================================
function toggleLegLoaded(legId) {
  const leg = state.queue.find(l => l.id === legId);
  if (!leg) return;
  leg.loaded = !leg.loaded;
  saveState(true);
  updateHeaderKPIs();
  renderQuantumFuelEstimator();
  const { freeScu } = getAvailableHoldAndBudget();
  const capBadge = document.getElementById('dh-free-cap-badge');
  if (capBadge) capBadge.textContent = `${freeScu} SCU FREE`;
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  renderRouteQueue();
  renderHoldSchematic();
}

function completeAndLogLeg(legId) {
  const idx = state.queue.findIndex(l => l.id === legId);
  if (idx === -1) return;
  const leg = state.queue[idx];
  const ship = getActiveShip();
  const { cost, revenue, net } = calcLegFinancials(leg);

  state.settings.walletBalance = Math.max(0, Math.round((state.settings.walletBalance || 0) + net));
  document.getElementById('wallet-balance-input').value = state.settings.walletBalance;

  state.ledger.unshift({
    id: 'run-' + Date.now(),
    date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    mode: leg.mode,
    shipName: ship.name,
    loggedBy: (state.settings.fbHandle || 'Pilot-1').trim(),
    commodity: leg.commodity,
    pickup: leg.pickup,
    dropoff: leg.dropoff,
    scu: leg.scu,
    cost: Math.round(cost),
    revenue: Math.round(revenue),
    netProfit: Math.round(net)
  });

  state.queue.splice(idx, 1);

  saveState(true);
  renderAll();
  playMfdSound('complete');
  showToast(`Logged ${leg.commodity}: ${net >= 0 ? '+' : ''}${formatNum(Math.round(net))} ¤ credited!`, 'emerald');
}

function removeQueuedLeg(legId) {
  state.queue = state.queue.filter(l => l.id !== legId);
  saveState(true);
  renderAll();
}

function clearCompletedOrAllLegs() {
  if (state.queue.length === 0) return;
  state.queue = [];
  saveState(true);
  renderAll();
  showToast('Route circuit queue cleared.', 'accent');
}

function renderRouteQueue() {
  const container = document.getElementById('route-queue-list');
  if (state.queue.length === 0) {
    container.innerHTML = `
      <div class="mfd-subcard rounded-xl p-6 text-center text-xs font-mono-hud text-slate-400">
        No legs in active circuit. Use the form above (or relay from Tab 4 Refinery &amp; Salvage) to plan runs.
      </div>
    `;
    return;
  }

  const ship = getActiveShip();
  const sorted = [...state.queue].sort((a, b) => a.dropOrder - b.dropOrder);
  container.innerHTML = sorted.map(leg => {
    const { cost, revenue, net } = calcLegFinancials(leg);
    const breakdown = computeBoxBreakdown(leg.scu, leg.crateSize || 0);
    const compat = checkCrateFootprintAgainstShip(ship, breakdown.largestCrate, leg.scu);

    const modeBadge = leg.mode === 'CONTRACT'
      ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-mono-hud bg-sky-500/20 text-sky-300 border border-sky-500/40">CONTRACT / LOOT</span>'
      : leg.mode === 'INDUSTRIAL'
        ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-mono-hud bg-amber-500/20 text-amber-300 border border-amber-500/40">MINING / SALVAGE</span>'
        : '<span class="px-1.5 py-0.5 rounded text-[10px] font-mono-hud accent-bg-soft border">TRADE</span>';

    return `
      <div class="mfd-subcard rounded-xl p-3.5 transition-all ${leg.loaded ? 'border-l-4 accent-border' : 'opacity-85'}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-md text-[10px] font-mono-hud font-bold bg-slate-800 text-white">
              DROP #${leg.dropOrder}
            </span>
            ${modeBadge}
            <span class="font-bold text-sm text-white">${escapeHtml(leg.commodity)}</span>
            <span class="text-xs font-mono-hud accent-text font-semibold">${leg.scu} SCU</span>
          </div>
          <span class="text-[10px] font-mono-hud font-bold px-2 py-0.5 rounded-full ${leg.loaded ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'}">
            ${leg.loaded ? 'LOADED IN HOLD' : 'PLANNED'}
          </span>
        </div>

        <div class="mt-2 text-xs text-slate-300 flex items-center gap-1.5 flex-wrap">
          <span class="font-medium">${escapeHtml(leg.pickup)}</span>
          <span class="accent-text font-bold">&rarr;</span>
          <span class="font-medium alien-secondary-text">${escapeHtml(leg.dropoff)}</span>
        </div>

        <!-- Box Tetris Breakdown Strip on Leg Card -->
        <div class="mt-2 flex flex-wrap items-center justify-between gap-1.5 bg-black/35 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
          <div class="flex flex-wrap items-center gap-1">
            ${renderBoxChipsHTML(breakdown.crates, true)}
          </div>
          <span class="text-[10px] font-mono-hud text-slate-400">
            ${breakdown.totalLifts} Lift${breakdown.totalLifts === 1 ? '' : 's'}
          </span>
        </div>

        ${!compat.compatible ? `
          <div class="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/70 border border-amber-500/45 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-hud text-amber-200">
            <span>&#9888; ${escapeHtml(compat.warning)}</span>
            <button type="button" onclick="applyZoneSafeCapToLeg('${leg.id}', ${compat.suggestedCap})"
              class="px-2 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 font-bold shrink-0">
              Cap to ${compat.suggestedCap} SCU
            </button>
          </div>
        ` : ''}

        <div class="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-hud">
          <div class="flex items-center gap-3 text-slate-400">
            <span>Cost/Fee: <strong class="text-slate-200">${formatNum(Math.round(cost))} ¤</strong></span>
            <span>Rev: <strong class="text-slate-200">${formatNum(Math.round(revenue))} ¤</strong></span>
            <span>Net: <strong class="${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${net >= 0 ? '+' : ''}${formatNum(Math.round(net))} ¤</strong></span>
          </div>
        </div>

        <div class="mt-2.5 flex flex-wrap items-center gap-2">
          <button type="button" onclick="toggleLegLoaded('${leg.id}')"
            class="px-2.5 py-1.5 rounded-lg text-[11px] font-mono-hud font-semibold border transition-colors ${leg.loaded ? 'bg-slate-800 text-slate-300 border-slate-600 hover:text-white' : 'accent-bg-soft'}">
            ${leg.loaded ? 'Unload from Hold' : 'Load Onto Hold'}
          </button>
          <button type="button" onclick="completeAndLogLeg('${leg.id}')"
            class="px-3 py-1.5 rounded-lg text-[11px] font-mono-hud font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/45 transition-colors">
            Complete &amp; Log Leg
          </button>
          <button type="button" onclick="removeQueuedLeg('${leg.id}')"
            class="ml-auto px-2 py-1.5 rounded-lg text-[11px] font-mono-hud text-slate-400 hover:text-rose-400">
            Remove
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// LIFO CARGO HOLD OPTIMIZER & VISUAL GRID SCHEMATIC (FOOTPRINT-AWARE)
// =========================================================================
function computeLIFOAllocation(ship, loadedLegs) {
  const zones = getEffectiveZones(ship).map(z => ({
    ...z,
    used: 0,
    items: [],
    footprintWarning: false
  }));

  const priorityZones = [...zones].sort((a, b) => a.priority - b.priority);
  const sortedLegs = [...loadedLegs].sort((a, b) => a.dropOrder - b.dropOrder);

  let overflowScu = 0;

  sortedLegs.forEach(leg => {
    const bd = computeBoxBreakdown(leg.scu, leg.crateSize || 0);
    let remaining = leg.scu;

    for (const zone of priorityZones) {
      if (remaining <= 0) break;
      const avail = zone.effectiveCapacity - zone.used;
      if (avail <= 0) continue;
      const zoneMaxCrate = zone.maxCrateSize || 32;
      if (bd.largestCrate > zoneMaxCrate) continue;

      const alloc = Math.min(remaining, avail);
      const allocBreakdown = computeBoxBreakdown(alloc, leg.crateSize || 0);
      zone.used += alloc;
      zone.items.push({
        commodity: leg.commodity,
        scu: alloc,
        crateSize: leg.crateSize || 0,
        crates: allocBreakdown.crates,
        totalLifts: allocBreakdown.totalLifts,
        dropOrder: leg.dropOrder,
        dropoff: leg.dropoff,
        oversized: false
      });
      remaining -= alloc;
    }

    if (remaining > 0) {
      for (const zone of priorityZones) {
        if (remaining <= 0) break;
        const avail = zone.effectiveCapacity - zone.used;
        if (avail <= 0) continue;

        const alloc = Math.min(remaining, avail);
        const allocBreakdown = computeBoxBreakdown(alloc, leg.crateSize || 0);
        zone.used += alloc;
        zone.footprintWarning = true;
        zone.items.push({
          commodity: leg.commodity,
          scu: alloc,
          crateSize: leg.crateSize || 0,
          crates: allocBreakdown.crates,
          totalLifts: allocBreakdown.totalLifts,
          dropOrder: leg.dropOrder,
          dropoff: leg.dropoff,
          oversized: true
        });
        remaining -= alloc;
      }
    }

    if (remaining > 0) overflowScu += remaining;
  });

  return { zones, overflowScu };
}

function renderHoldSchematic() {
  const ship = getActiveShip();
  const maxScu = getShipMaxSCU(ship);
  const loadedLegs = state.queue.filter(l => l.loaded);
  const loadedScu = loadedLegs.reduce((sum, l) => sum + l.scu, 0);
  const projProfit = loadedLegs.reduce((sum, l) => sum + calcLegFinancials(l).net, 0);

  let totalHoldLifts = 0;
  const aggregateCrates = new Map();
  loadedLegs.forEach(leg => {
    const bd = computeBoxBreakdown(leg.scu, leg.crateSize || 0);
    totalHoldLifts += bd.totalLifts;
    bd.crates.forEach(c => {
      aggregateCrates.set(c.size, (aggregateCrates.get(c.size) || 0) + c.count);
    });
  });

  document.getElementById('hold-loaded-label').textContent = `${loadedScu} SCU`;
  const freeScu = Math.max(0, maxScu - loadedScu);
  document.getElementById('hold-free-label').textContent = `${freeScu} SCU`;
  document.getElementById('hold-total-lifts').textContent = `${totalHoldLifts} Box${totalHoldLifts === 1 ? '' : 'es'}`;
  const profEl = document.getElementById('hold-proj-profit');
  profEl.textContent = `${projProfit >= 0 ? '+' : ''}${formatNum(Math.round(projProfit))} ¤`;
  profEl.className = `font-bold ml-1 ${projProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const { zones, overflowScu } = computeLIFOAllocation(ship, loadedLegs);
  const hasFootprintMismatch = zones.some(z => z.footprintWarning);
  const isSingleZoneAuto = ship.needsGridAudit && zones.length === 1;

  const advisoryEl = document.getElementById('lifo-advisory-text');
  if (loadedLegs.length === 0) {
    advisoryEl.textContent = isSingleZoneAuto
      ? `Hold empty (${maxScu} SCU auto-synced). Unverified single-zone layout—edit bays in Tab 5 once in-game grid limits are confirmed.`
      : `Hold empty (${maxScu} SCU available). Priority 1 bays (${zones.filter(z => z.priority === 1).map(z => `${z.name} [Max ${z.maxCrateSize || 32} SCU]`).join(', ')}) are staged for Drop #1 cargo.`;
  } else if (overflowScu > 0) {
    advisoryEl.innerHTML = `<span class="text-rose-400 font-bold">HOLD OVERCAPACITY BY ${overflowScu} SCU!</span> Reduce cargo volume or switch to a larger hull.`;
  } else if (hasFootprintMismatch) {
    advisoryEl.innerHTML = `<span class="text-amber-300 font-bold">BOX FOOTPRINT WARNING:</span> One or more bays contain crates larger than their physical max box limit. Use "Cap to Zone Max" on the queued leg so boxes don't jam.`;
  } else if (isSingleZoneAuto) {
    advisoryEl.textContent = `Auto-synced hull (${totalHoldLifts} total elevator boxes) tracked by drop order in one bay. Split into Priority zones in Tab 5 for full LIFO staging.`;
  } else {
    const drop1Zones = zones.filter(z => z.items.some(i => i.dropOrder === 1)).map(z => z.name);
    const laterZones = zones.filter(z => z.items.some(i => i.dropOrder > 1)).map(z => z.name);
    advisoryEl.textContent = `Drop #1 cargo staged in ${drop1Zones.length ? drop1Zones.join(' & ') : 'fast-access bays'} (${totalHoldLifts} total elevator boxes). Later drops balanced across ${laterZones.length ? laterZones.join(' & ') : 'main grids'}.`;
  }

  const gridContainer = document.getElementById('ship-zones-grid');
  const dropColors = {
    1: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    2: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    3: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    4: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  };

  gridContainer.innerHTML = zones.map(z => {
    const pct = z.effectiveCapacity > 0 ? Math.min(100, (z.used / z.effectiveCapacity) * 100) : 0;
    const isReserved = z.effectiveCapacity === 0 && z.reservedNote;
    const zoneMaxBox = z.maxCrateSize || 32;

    return `
      <div class="mfd-subcard rounded-2xl p-4 flex flex-col justify-between ${isReserved ? 'opacity-65 border-amber-500/40' : z.footprintWarning ? 'border-amber-500/65' : ''}">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-mono-hud uppercase px-1.5 py-0.5 rounded bg-black/50 text-slate-400">
                  PRIORITY ${z.priority}
                </span>
                <span class="text-[10px] font-mono-hud uppercase px-1.5 py-0.5 rounded bg-black/50 accent-text border border-[var(--border-hud)]">
                  MAX ${zoneMaxBox} SCU BOX
                </span>
                ${ship.needsGridAudit ? `<span class="text-[9px] font-mono-hud uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">UNVERIFIED GRID</span>` : ''}
              </div>
              <h3 class="font-hud text-base font-bold text-white mt-1">${escapeHtml(z.name)}</h3>
            </div>
            <span class="font-mono-hud text-xs font-bold accent-text shrink-0">
              ${z.used} / ${z.effectiveCapacity} SCU
            </span>
          </div>

          <div class="w-full h-2 bg-black/60 rounded-full overflow-hidden my-2.5 border border-slate-800">
            <div class="h-full ${z.footprintWarning ? 'bg-amber-400' : 'accent-bg'} transition-all duration-300" style="width: ${pct}%"></div>
          </div>

          ${isReserved
            ? `<div class="py-3 text-center text-[11px] font-mono-hud text-amber-300 font-semibold">${z.reservedNote}</div>`
            : z.items.length === 0
              ? `<div class="py-3 text-center text-[11px] font-mono-hud text-slate-500">EMPTY GRID (${z.effectiveCapacity} SCU FREE)</div>`
              : `<div class="space-y-2 mt-2">
                  ${z.items.map(item => `
                    <div class="bg-black/40 px-2.5 py-2 rounded-lg border ${item.oversized ? 'border-amber-500/60' : 'border-slate-800/80'} text-xs space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <span class="font-semibold text-white truncate block">${escapeHtml(item.commodity)}</span>
                          <span class="text-[10px] font-mono-hud text-slate-400 truncate block">&rarr; ${escapeHtml(item.dropoff)}</span>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <span class="px-1.5 py-0.5 rounded border text-[10px] font-mono-hud font-bold ${dropColors[item.dropOrder] || dropColors[1]}">
                            D#${item.dropOrder}
                          </span>
                          <span class="font-mono-hud font-bold text-slate-200">${item.scu} SCU</span>
                        </div>
                      </div>
                      <div class="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-800/60">
                        <div class="flex flex-wrap items-center gap-1">
                          ${renderBoxChipsHTML(item.crates, true)}
                        </div>
                        <span class="text-[9px] font-mono-hud ${item.oversized ? 'text-amber-300 font-bold' : 'text-slate-400'}">
                          ${item.oversized ? `EXCEEDS ${zoneMaxBox} SCU CAP` : `${item.totalLifts} Lift${item.totalLifts === 1 ? '' : 's'}`}
                        </span>
                      </div>
                    </div>
                  `).join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }).join('');

  const aggEl = document.getElementById('manifest-aggregate-chips');
  const aggList = CRATE_SIZES.filter(sz => aggregateCrates.has(sz)).map(sz => ({ size: sz, count: aggregateCrates.get(sz) }));
  aggEl.innerHTML = aggList.length
    ? `<span class="text-[10px] font-mono-hud text-slate-400 uppercase mr-1">Total Hold Boxes:</span>` + renderBoxChipsHTML(aggList, true)
    : '';

  const manifestEl = document.getElementById('manifest-breakdown');
  if (loadedLegs.length === 0) {
    manifestEl.innerHTML = `<div class="text-slate-400 font-mono-hud col-span-full">No crates currently loaded in hold.</div>`;
  } else {
    manifestEl.innerHTML = loadedLegs.map(leg => {
      const bd = computeBoxBreakdown(leg.scu, leg.crateSize || 0);
      return `
        <div class="mfd-subcard rounded-xl p-2.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <div class="font-semibold text-white truncate">${escapeHtml(leg.commodity)}</div>
            <span class="font-mono-hud font-bold accent-text shrink-0">${leg.scu} SCU</span>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-1">
            <div class="flex flex-wrap items-center gap-1">
              ${renderBoxChipsHTML(bd.crates, true)}
            </div>
            <span class="text-[10px] font-mono-hud text-slate-400">${bd.totalLifts} Lifts</span>
          </div>
        </div>
      `;
    }).join('');
  }
}

// =========================================================================
// TAB 2: HAUL & INDUSTRIAL LEDGER + CREW PAYOUT SPLIT CALCULATOR
// =========================================================================
function updateCrewSplitPercent(val) {
  const pct = Math.max(0, Math.min(100, parseInt(val, 10) || 50));
  state.settings.crewSplitPct = pct;
  saveState(false);
  renderCrewSplitCard();
}

function renderCrewSplitCard() {
  const myPct = state.settings.crewSplitPct ?? 50;
  const matePct = 100 - myPct;

  document.getElementById('crew-split-label').textContent = `${myPct}% / ${matePct}%`;
  document.getElementById('split-my-pct').textContent = myPct;
  document.getElementById('split-mate-pct').textContent = matePct;

  const totalProfit = state.ledger.reduce((sum, r) => sum + r.netProfit, 0);
  const myCumShare = Math.round(totalProfit * (myPct / 100));
  const mateCumShare = Math.round(totalProfit * (matePct / 100));

  document.getElementById('split-my-amount').textContent = `${myCumShare >= 0 ? '+' : ''}${formatNum(myCumShare)} ¤`;
  document.getElementById('split-mate-amount').textContent = `${mateCumShare >= 0 ? '+' : ''}${formatNum(mateCumShare)} ¤`;

  const lastRun = state.ledger[0];
  const lastMateShare = lastRun ? Math.max(0, Math.round(lastRun.netProfit * (matePct / 100))) : 0;
  document.getElementById('split-last-run-transfer').textContent = `${formatNum(lastMateShare)} ¤ to Crewmate`;
  document.getElementById('split-last-run-transfer').dataset.rawAmount = String(lastMateShare);
}

function copyLastTransferAmount() {
  const raw = document.getElementById('split-last-run-transfer').dataset.rawAmount || '0';
  copyTextToClipboard(raw);
  showToast(`Copied ${formatNum(raw)} aUEC for Trader transfer!`, 'emerald');
}

function renderLedger() {
  const query = (document.getElementById('ledger-search').value || '').toLowerCase();
  const modeFilter = document.getElementById('ledger-mode-filter').value;

  let totalProfit = 0;
  let totalScu = 0;
  let tradeCost = 0;
  let tradeProfit = 0;
  let bestPerScu = 0;

  state.ledger.forEach(r => {
    totalProfit += r.netProfit;
    totalScu += r.scu;
    if (r.mode === 'TRADE' && r.cost > 0) {
      tradeCost += r.cost;
      tradeProfit += r.netProfit;
    }
    const perScu = r.scu > 0 ? (r.netProfit / r.scu) : 0;
    if (perScu > bestPerScu) bestPerScu = perScu;
  });

  const avgRoi = tradeCost > 0 ? ((tradeProfit / tradeCost) * 100) : 0;
  document.getElementById('ledger-stat-profit').textContent = `${totalProfit >= 0 ? '+' : ''}${formatNum(Math.round(totalProfit))} ¤`;
  document.getElementById('ledger-stat-scu').textContent = `${formatNum(totalScu)} SCU`;
  document.getElementById('ledger-stat-roi').textContent = `${avgRoi.toFixed(1)}%`;
  document.getElementById('ledger-stat-best').textContent = `${formatNum(Math.round(bestPerScu))} ¤/SCU`;

  renderCrewSplitCard();

  const filtered = state.ledger.filter(r => {
    const matchMode = modeFilter === 'ALL' || r.mode === modeFilter;
    const matchText = !query ||
      r.commodity.toLowerCase().includes(query) ||
      r.pickup.toLowerCase().includes(query) ||
      r.dropoff.toLowerCase().includes(query) ||
      (r.shipName || '').toLowerCase().includes(query) ||
      (r.loggedBy || '').toLowerCase().includes(query);
    return matchMode && matchText;
  });

  const tbody = document.getElementById('ledger-tbody');
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="py-8 text-center font-mono-hud text-slate-400">
          No logged runs match your filter. Complete a leg in the Route Planner or log a Salvage Sale to record it here.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const badge = r.mode === 'CONTRACT'
      ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud bg-sky-500/20 text-sky-300">CONTRACT</span>'
      : r.mode === 'INDUSTRIAL'
        ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud bg-amber-500/20 text-amber-300">MINING/SALVAGE</span>'
        : '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono-hud accent-bg-soft">TRADE</span>';

    return `
      <tr class="hover:bg-white/5 transition-colors">
        <td class="py-2.5 px-3 whitespace-nowrap">
          <div class="font-mono-hud text-[11px] text-slate-300">${escapeHtml(r.date)}</div>
          <div class="mt-0.5">${badge}</div>
        </td>
        <td class="py-2.5 px-3 font-mono-hud text-xs text-slate-300">
          <div>${escapeHtml(r.shipName || 'RSI Galaxy')}</div>
          ${r.loggedBy ? `<div class="text-[10px] accent-text">By: ${escapeHtml(r.loggedBy)}</div>` : ''}
        </td>
        <td class="py-2.5 px-3 font-semibold text-white">${escapeHtml(r.commodity)}</td>
        <td class="py-2.5 px-3 text-xs">
          <div class="text-slate-300">${escapeHtml(r.pickup)}</div>
          <div class="accent-text">&rarr; ${escapeHtml(r.dropoff)}</div>
        </td>
        <td class="py-2.5 px-3 text-right font-mono-hud font-bold accent-text">${r.scu}</td>
        <td class="py-2.5 px-3 text-right font-mono-hud text-slate-300">${formatNum(r.cost)} ¤</td>
        <td class="py-2.5 px-3 text-right font-mono-hud text-slate-200">${formatNum(r.revenue)} ¤</td>
        <td class="py-2.5 px-3 text-right font-mono-hud font-bold ${r.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
          ${r.netProfit >= 0 ? '+' : ''}${formatNum(r.netProfit)} ¤
        </td>
        <td class="py-2.5 px-3 text-center">
          <button type="button" onclick="deleteLedgerItem('${r.id}')"
            class="text-xs font-mono-hud text-slate-500 hover:text-rose-400 px-2 py-1">
            Delete
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function deleteLedgerItem(id) {
  state.ledger = state.ledger.filter(r => r.id !== id);
  saveState(true);
  renderAll();
  showToast('Ledger entry removed.', 'accent');
}

function clearAllLedger() {
  if (state.ledger.length === 0) return;
  state.ledger = [];
  saveState(true);
  renderAll();
  showToast('All ledger history cleared.', 'amber');
}

function exportLedgerCSV() {
  const headers = ['Date', 'Mode', 'Ship', 'LoggedBy', 'Commodity', 'Pickup', 'Dropoff', 'SCU', 'Cost_aUEC', 'Revenue_aUEC', 'NetProfit_aUEC'];
  const rows = state.ledger.map(r => [
    `"${r.date}"`,
    r.mode,
    `"${(r.shipName || '').replace(/"/g, '""')}"`,
    `"${(r.loggedBy || '').replace(/"/g, '""')}"`,
    `"${r.commodity.replace(/"/g, '""')}"`,
    `"${r.pickup.replace(/"/g, '""')}"`,
    `"${r.dropoff.replace(/"/g, '""')}"`,
    r.scu,
    r.cost,
    r.revenue,
    r.netProfit
  ].join(','));

  const csvContent = [headers.join(','), ...rows].join('\n');
  downloadFile(csvContent, `verse_industrial_ledger_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  showToast('Exported CSV ledger.', 'emerald');
}

function exportBackupJSON() {
  const payload = JSON.stringify({
    settings: state.settings,
    ships: state.ships,
    queue: state.queue,
    ledger: state.ledger,
    refineryOrders: state.refineryOrders,
    salvageBatches: state.salvageBatches,
    crewWaypoints: state.crewWaypoints,
    preflightItems: state.preflightItems,
    manualPrices: state.manualPrices,
    uexCache: state.uexCache,
    locations: state.locations
  }, null, 2);
  downloadFile(payload, `verse_industrial_backup_${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  showToast('Exported full JSON backup.', 'emerald');
}

function importBackupJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed.settings) state.settings = { ...state.settings, ...parsed.settings };
      if (Array.isArray(parsed.ships)) state.ships = parsed.ships;
      if (Array.isArray(parsed.queue)) state.queue = parsed.queue;
      if (Array.isArray(parsed.ledger)) state.ledger = parsed.ledger;
      if (Array.isArray(parsed.refineryOrders)) state.refineryOrders = parsed.refineryOrders;
      if (Array.isArray(parsed.salvageBatches)) state.salvageBatches = parsed.salvageBatches;
      if (Array.isArray(parsed.crewWaypoints)) state.crewWaypoints = parsed.crewWaypoints;
      if (Array.isArray(parsed.preflightItems)) state.preflightItems = parsed.preflightItems;
      if (parsed.manualPrices && typeof parsed.manualPrices === 'object') state.manualPrices = parsed.manualPrices;
      if (parsed.uexCache) state.uexCache = parsed.uexCache;
      if (Array.isArray(parsed.locations)) state.locations = parsed.locations;

      applyTheme(state.settings.theme);
      document.getElementById('theme-select').value = state.settings.theme;
      document.getElementById('wallet-balance-input').value = state.settings.walletBalance;
      document.getElementById('uex-api-key').value = state.settings.uexToken || '';
      document.getElementById('uex-use-proxy').checked = !!state.settings.uexUseProxy;
      document.getElementById('fb-db-url').value = state.settings.fbDbUrl || '';
      document.getElementById('fb-room-code').value = state.settings.fbRoomCode || '';
      document.getElementById('fb-handle').value = state.settings.fbHandle || 'Pilot-1';

      const hasToken = !!(state.settings.uexToken && state.settings.uexToken.trim().length > 0);
      state.uexRuntime.drawerExpanded = !(hasToken && state.settings.uexEnabled);
      state.crewRuntime.drawerExpanded = !(isValidFirebaseConfig() && state.settings.fbEnabled);

      saveState(false);
      populateShipDropdown();
      populateDatalists();
      updateRefinerySoundUI();
      updateUexStatusUI();
      updateUexDiscoveryUI();
      updateCrewStatusUI();
      renderAll();
      tickRefineryTimers();
      showToast('JSON backup restored!', 'emerald');
    } catch (err) {
      showToast('Invalid JSON backup file.', 'rose');
    }
  };
  reader.readAsText(file);
}

// =========================================================================
// TAB 3: MARKET & PATCH PRICE BOOK
// =========================================================================
function handleSavePriceEntry(e) {
  e.preventDefault();
  const name = document.getElementById('pb-commodity').value.trim();
  const category = document.getElementById('pb-category').value;
  const system = document.getElementById('pb-system').value;
  const buy = Math.max(0, parseFloat(document.getElementById('pb-buy').value) || 0);
  const sell = Math.max(0, parseFloat(document.getElementById('pb-sell').value) || 0);

  if (!name) return;
  const key = name.toLowerCase();
  state.manualPrices[key] = {
    name,
    category,
    system,
    buy,
    sell,
    illegal: category === 'Vice & Contraband',
    updated: new Date().toLocaleDateString()
  };

  saveState(false);
  populateDatalists();
  renderPriceBook();
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  updateSalvageDraftPreview();
  renderSalvageBatches();
  renderRefineryDraftBatch();
  renderRefineryOrders();
  onCommodityInput(document.getElementById('leg-commodity').value);
  showToast(`Locked Manual Override for ${name}.`, 'emerald');
}

function clearManualPriceOverride(name) {
  const key = name.toLowerCase();
  delete state.manualPrices[key];
  saveState(false);
  populateDatalists();
  renderPriceBook();
  if (state.deadheadExpanded) renderDeadheadSuggestions();
  updateSalvageDraftPreview();
  renderSalvageBatches();
  renderRefineryDraftBatch();
  renderRefineryOrders();
  onCommodityInput(document.getElementById('leg-commodity').value);
  showToast(`Cleared manual override for ${name}.`, 'accent');
}

function renderPriceBook() {
  const catalog = getMergedCommodityCatalog();
  document.getElementById('pb-total-count').textContent = catalog.length;

  const q = (document.getElementById('pb-search').value || '').toLowerCase();
  const cat = document.getElementById('pb-cat-filter').value;

  const filtered = catalog.filter(p => {
    const matchCat = cat === 'ALL' || p.category === cat;
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.system.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const tbody = document.getElementById('pb-tbody');
  tbody.innerHTML = filtered.map(p => {
    const margin = p.sell - p.buy;
    const srcBadgeClass = p.sourceType === 'UEX_LIVE'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : p.sourceType === 'UEX_CACHED'
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
        : p.sourceType === 'MANUAL'
          ? 'accent-bg-soft border'
          : 'bg-slate-800 text-slate-400 border-slate-700';

    return `
      <tr class="hover:bg-white/5">
        <td class="py-2.5 px-3 font-semibold text-white">
          ${escapeHtml(p.name)}
          ${p.illegal ? '<span class="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono-hud bg-rose-500/20 text-rose-300 border border-rose-500/40">CONTRABAND</span>' : ''}
        </td>
        <td class="py-2.5 px-3 font-mono-hud text-[11px] text-slate-300">${escapeHtml(p.category)}</td>
        <td class="py-2.5 px-3 font-mono-hud text-[11px] accent-text">${escapeHtml(p.system)}</td>
        <td class="py-2.5 px-3 text-right font-mono-hud text-slate-300">${formatNum(p.buy)}</td>
        <td class="py-2.5 px-3 text-right font-mono-hud text-white">${formatNum(p.sell)}</td>
        <td class="py-2.5 px-3 text-right font-mono-hud font-bold ${margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
          ${margin >= 0 ? '+' : ''}${formatNum(margin)}
        </td>
        <td class="py-2.5 px-3">
          <span class="px-2 py-0.5 rounded border text-[10px] font-mono-hud font-semibold ${srcBadgeClass}">
            ${escapeHtml(p.sourceLabel)}
          </span>
        </td>
        <td class="py-2.5 px-3 text-center whitespace-nowrap">
          <button type="button" onclick="useCommodityInPlanner('${escapeHtml(p.name).replace(/'/g, "\\'")}')"
            class="px-2.5 py-1 rounded-lg text-[10px] font-mono-hud font-bold accent-bg-soft border hover:opacity-90">
            Use in Planner
          </button>
          ${p.sourceType === 'MANUAL' ? `
            <button type="button" onclick="clearManualPriceOverride('${escapeHtml(p.name).replace(/'/g, "\\'")}')"
              class="ml-1 px-2 py-1 rounded-lg text-[10px] font-mono-hud text-slate-400 hover:text-rose-400 border border-slate-700">
              Clear Override
            </button>
          ` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

function useCommodityInPlanner(name) {
  const item = lookupCommodityByName(name);
  if (!item) return;

  switchTab('planner');
  setLegMode(item.buy === 0 ? 'INDUSTRIAL' : 'TRADE');
  document.getElementById('leg-commodity').value = item.name;
  document.getElementById('leg-buy-price').value = item.buy;
  document.getElementById('leg-sell-price').value = item.sell;
  setPriceSourceBadge(item.sourceLabel, item.sourceType);
  updateLegPreview();
  renderThreatAndAlternates();
  showToast(`Loaded ${item.name} into Route Planner.`, 'accent');
}

// =========================================================================
// TAB 5: FLEET & CUSTOM SHIP BUILDER
// =========================================================================
function handleCreateCustomShip(e) {
  e.preventDefault();
  const name = document.getElementById('cs-name').value.trim();
  const manufacturer = document.getElementById('cs-mfg').value;
  if (!name) return;

  const zones = [];
  for (let i = 1; i <= 4; i++) {
    const zName = document.getElementById(`cs-z${i}-name`).value.trim();
    const zCap = parseInt(document.getElementById(`cs-z${i}-cap`).value, 10) || 0;
    const zPrio = parseInt(document.getElementById(`cs-z${i}-prio`).value, 10) || i;
    const zMaxBox = parseInt(document.getElementById(`cs-z${i}-maxbox`).value, 10) || 32;
    if (zName && zCap > 0) {
      zones.push({
        id: `custom-z-${Date.now()}-${i}`,
        name: zName,
        capacity: zCap,
        priority: zPrio,
        maxCrateSize: zMaxBox
      });
    }
  }

  if (zones.length === 0) {
    showToast('Define at least one cargo zone with > 0 SCU.', 'rose');
    return;
  }

  const newShip = {
    id: 'ship-' + Date.now(),
    name,
    manufacturer,
    builtin: false,
    zones
  };

  state.ships.push(newShip);
  state.settings.activeShipId = newShip.id;
  saveState(true);
  populateShipDropdown();
  renderFleetRoster();
  renderHoldSchematic();
  updateHeaderKPIs();
  updateLegPreview();
  renderQuantumFuelEstimator();
  document.getElementById('cs-name').value = '';
  showToast(`Registered ${name} (${getShipMaxSCU(newShip)} SCU)!`, 'emerald');
}

function deleteCustomShip(shipId) {
  state.ships = state.ships.filter(s => s.id !== shipId);
  if (state.settings.activeShipId === shipId) {
    state.settings.activeShipId = state.ships[0].id;
  }
  saveState(true);
  populateShipDropdown();
  renderFleetRoster();
  renderHoldSchematic();
  updateHeaderKPIs();
  updateLegPreview();
  renderQuantumFuelEstimator();
  showToast('Custom hull removed.', 'accent');
}

function renderFleetRoster() {
  document.getElementById('fleet-count-badge').textContent = `${state.ships.length} SHIPS`;
  const container = document.getElementById('fleet-roster-grid');

  container.innerHTML = state.ships.map(ship => {
    const totalCap = ship.zones.reduce((s, z) => s + z.capacity, 0);
    const isActive = ship.id === state.settings.activeShipId;

    return `
      <div class="mfd-subcard rounded-2xl p-4 flex flex-col justify-between ${isActive ? 'border-[var(--accent-primary)]' : ''}">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-[10px] font-mono-hud uppercase px-2 py-0.5 rounded bg-black/50 accent-text font-bold">
                ${escapeHtml(ship.manufacturer)}
              </span>
              <h3 class="font-hud text-base font-bold text-white mt-1">${escapeHtml(ship.name)}</h3>
            </div>
            <span class="font-mono-hud text-sm font-bold text-white">${totalCap} SCU</span>
          </div>

          <div class="mt-3 space-y-1 text-xs">
            ${ship.zones.map(z => `
              <div class="flex items-center justify-between gap-2 text-slate-300 bg-black/35 px-2.5 py-1 rounded-lg">
                <span class="truncate">${escapeHtml(z.name)} (P${z.priority})</span>
                <span class="font-mono-hud text-[11px] text-slate-400 shrink-0">${z.capacity} SCU // Max ${z.maxCrateSize || 32}s</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
          <button type="button" onclick="selectActiveShip('${ship.id}'); switchTab('planner');"
            class="px-3 py-1.5 rounded-lg text-xs font-mono-hud font-bold ${isActive ? 'accent-bg' : 'accent-bg-soft border'}">
            ${isActive ? 'Active Hull' : 'Set Active Hull'}
          </button>
          ${!ship.builtin ? `
            <div class="flex items-center gap-2">
              ${ship.needsGridAudit ? `<span class="text-[9px] font-mono-hud px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">UNVERIFIED GRID</span>` : ''}
              <button type="button" onclick="deleteCustomShip('${ship.id}')"
                class="text-xs font-mono-hud text-slate-400 hover:text-rose-400">
                Delete
              </button>
            </div>
          ` : `<span class="text-[10px] font-mono-hud text-slate-500">4.10.3 HULL</span>`}
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// UTILITIES
// =========================================================================
function copyTextToClipboard(text) {
  const temp = document.createElement('textarea');
  temp.value = text;
  temp.style.position = 'fixed';
  temp.style.left = '-9999px';
  document.body.appendChild(temp);
  temp.select();
  try {
    document.execCommand('copy');
  } catch (e) {
    console.warn('Clipboard copy fallback failed:', e);
  }
  document.body.removeChild(temp);
}

function formatNum(num) {
  return Number(num || 0).toLocaleString('en-US');
}

function formatTimeAgo(timestampMs) {
  if (!timestampMs) return 'just now';
  const diffSec = Math.max(1, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function showToast(message, variant = 'accent') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const styles = variant === 'emerald'
    ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
    : variant === 'rose'
      ? 'bg-rose-950/95 border-rose-500/60 text-rose-200'
      : variant === 'amber'
        ? 'bg-amber-950/95 border-amber-500/60 text-amber-200'
        : 'bg-slate-900/95 border-[var(--accent-primary)] text-white';

  el.className = `pointer-events-auto px-3.5 py-2.5 rounded-xl border shadow-2xl text-xs font-mono-hud transition-all ${styles}`;
  el.textContent = message;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 250);
  }, 3400);
}

window.addEventListener('DOMContentLoaded', initApp);

// =========================================================================
// PWA SERVICE WORKER REGISTRATION & UPDATE NOTIFICATION
// =========================================================================
if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => {
        console.log('[PWA] Service Worker active:', reg.scope);
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('MFD update ready — close & reopen app (or press Ctrl+R) to load.', 'emerald');
            }
          });
        });
      })
      .catch((err) => console.warn('[PWA] Service Worker registration skipped:', err));
  });
}
