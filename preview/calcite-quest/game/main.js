import { createWorkshopScene } from './scene.js';

const { kernel } = window.GACalcite;
const api = window.__GA__;

// Lightweight procedural Web Audio cues (zero external audio files)
function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      ctx = new Ctx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freq, dur = 0.07, type = 'triangle', gainPeak = 0.08, freqEnd = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    step() { beep(240, 0.045, 'triangle', 0.045, 290); },
    dial() { beep(420, 0.06, 'sine', 0.06, 520); },
    swap() { beep(320, 0.09, 'triangle', 0.07, 640); },
    fault() { beep(190, 0.14, 'sawtooth', 0.06, 120); },
    unlock() {
      beep(523.25, 0.12, 'triangle', 0.07);
      setTimeout(() => beep(659.25, 0.12, 'triangle', 0.07), 75);
      setTimeout(() => beep(783.99, 0.18, 'triangle', 0.08), 150);
    },
    victory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => beep(f, 0.2, 'triangle', 0.08), i * 90);
      });
    },
  };
}

// Shortest-path BFS on the walkable grid for click-to-walk convenience
function planPath(s, tx, tz) {
  const canWalk = (x, z) => {
    if (x >= -3 && x <= 3 && z >= 0 && z <= 2) return true;
    if (s.solved && x === 3 && z >= -3 && z < 0) return true;
    return false;
  };
  if (!canWalk(tx, tz) || (s.x === tx && s.z === tz)) return [];
  const queue = [[s.x, s.z, []]];
  const seen = new Set([`${s.x},${s.z}`]);
  const dirs = [
    [0, -1, 'move-north'],
    [0, 1, 'move-south'],
    [-1, 0, 'move-west'],
    [1, 0, 'move-east'],
  ];
  while (queue.length) {
    const [cx, cz, path] = queue.shift();
    for (const [dx, dz, act] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      const key = `${nx},${nz}`;
      if (seen.has(key) || !canWalk(nx, nz)) continue;
      const nextPath = [...path, act];
      if (nx === tx && nz === tz) return nextPath;
      seen.add(key);
      queue.push([nx, nz, nextPath]);
    }
  }
  return [];
}

async function boot() {
  const t = await window.GAI18n;
  const sound = createSound();
  const canvas = document.getElementById('arena');
  const workshop = createWorkshopScene(canvas);

  const el = {
    stageBadge: document.getElementById('stage-badge'),
    stageDots: document.getElementById('stage-dots'),
    stageTitle: document.getElementById('stage-title'),
    stageGoal: document.getElementById('stage-goal'),
    formulaBar: document.getElementById('formula-bar'),
    chargeMeter: document.getElementById('charge-meter'),
    perfMeter: document.getElementById('perf-meter'),
    cameraBtn: document.getElementById('camera-btn'),
    ecoBtn: document.getElementById('eco-btn'),
    soundBtn: document.getElementById('sound-btn'),
    langBtn: document.getElementById('lang-btn'),
    restartBtn: document.getElementById('restart-btn'),
    pedestalLabel: document.getElementById('pedestal-label'),
    btnCcw: document.getElementById('btn-ccw'),
    btnCw: document.getElementById('btn-cw'),
    btnInteract: document.getElementById('btn-interact'),
    toast: document.getElementById('toast'),
    endOverlay: document.getElementById('end-overlay'),
    endTitle: document.getElementById('end-title'),
    endBody: document.getElementById('end-body'),
    endStats: document.getElementById('end-stats'),
    endReplay: document.getElementById('end-replay'),
    endNewSeed: document.getElementById('end-new-seed'),
  };

  let toastTimer = null;
  let walkQueue = [];
  let walkCooldown = 0;

  function showToast(msg, isFault = false) {
    if (!msg) return;
    el.toast.textContent = msg;
    el.toast.classList.toggle('fault-toast', isFault);
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, isFault ? 2600 : 4200);
  }

  function updateToolbarLabels() {
    el.cameraBtn.textContent = t(`hud.camera.${workshop.preset}`);
    el.ecoBtn.textContent = workshop.ecoMode ? t('hud.ecoOn') : t('hud.ecoOff');
    el.soundBtn.textContent = sound.muted ? t('hud.mute') : t('hud.unmute');
    el.langBtn.textContent = t('hud.langSwitch');
    el.restartBtn.textContent = t('hud.restart');
    el.btnCcw.textContent = t('action.ccw');
    el.btnCw.textContent = t('action.cw');
    el.endReplay.textContent = t('end.replay');
    el.endNewSeed.textContent = t('end.newSeed');
  }

  function updateHud(s) {
    el.stageBadge.textContent = t('hud.stage', { n: s.stage + 1 });
    const dots = el.stageDots.children;
    for (let i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('done', i < s.stage || (s.outcome === 'won'));
      dots[i].classList.toggle('active', i === s.stage && s.outcome === 'playing');
    }

    el.stageTitle.textContent = t(`stage.${s.stage}.name`);
    const eAng = s.calciteAxis % 180;
    const oAng = (s.calciteAxis + 90) % 180;
    if (s.stage === 0) {
      el.stageGoal.textContent = t('stage.0.goal', { p1: s.p1Angle });
      el.formulaBar.textContent = t('stage.0.formula', { pct: Math.round(s.primaryPower * 100) });
    } else if (s.stage === 1) {
      el.stageGoal.textContent = t('stage.1.goal', { target: s.targetAzimuth });
      el.formulaBar.textContent = t('stage.1.formula', { az: s.crystalAzimuth, target: s.targetAzimuth });
    } else if (s.stage === 2) {
      el.stageGoal.textContent = t('stage.2.goal', { oAng, eAng });
      el.formulaBar.textContent = t('stage.2.formula', {
        ePct: Math.round(s.primaryPower * 100),
        oPct: Math.round(s.alarmPower * 100),
      });
    } else {
      el.stageGoal.textContent = t('stage.3.goal', { glare: s.glareAngle, beam: s.beamAxisAngle });
      el.formulaBar.textContent = t('stage.3.formula', {
        gPct: Math.round(s.alarmPower * 100),
        ne: s.neEff.toFixed(4),
        uPct: Math.round(s.primaryPower * 100),
      });
    }

    el.chargeMeter.textContent = t('hud.charge', { cur: s.charge, max: s.maxCharge });
    el.chargeMeter.dataset.low = String(s.charge <= 35);

    // Legal actions & active pedestal readout
    const legal = new Set(api.legalActions().map((a) => a.id));
    for (const btn of document.querySelectorAll('[data-ga-action]')) {
      btn.disabled = !legal.has(btn.dataset.gaAction);
    }

    const hasRotate = legal.has('rotate-ccw') || legal.has('rotate-cw');
    const hasInteract = legal.has('interact');
    el.btnCcw.hidden = !hasRotate;
    el.btnCw.hidden = !hasRotate;
    el.btnInteract.hidden = !hasInteract;
    if (hasInteract) {
      el.btnInteract.textContent = s.medium === 'glass' ? t('action.swapToCalcite') : t('action.swapToGlass');
    }

    el.pedestalLabel.classList.toggle('solved', s.solved);
    if (s.solved) {
      el.pedestalLabel.textContent = t('pedestal.bridgeReady');
    } else if (s.stage === 0 && s.nearPedestal === 0) {
      el.pedestalLabel.textContent = t('pedestal.p2', { val: s.p2Angle, ref: s.p1Angle });
    } else if (s.stage === 1 && s.nearPedestal === 0) {
      el.pedestalLabel.textContent = t('pedestal.medium-swap', { med: t(`medium.${s.medium}`) });
    } else if (s.stage === 1 && s.nearPedestal === 1) {
      el.pedestalLabel.textContent = t('pedestal.crystal-rot', { val: s.crystalAzimuth, ref: s.targetAzimuth });
    } else if (s.stage === 2 && s.nearPedestal === 0) {
      el.pedestalLabel.textContent = t('pedestal.analyzer', { val: s.analyzerAngle, eAng, oAng });
    } else if (s.stage === 3 && s.nearPedestal === 0) {
      el.pedestalLabel.textContent = t('pedestal.glare-shield', { val: s.shieldAngle, ref: s.glareAngle });
    } else if (s.stage === 3 && s.nearPedestal === 1) {
      el.pedestalLabel.textContent = t('pedestal.optic-axis', { val: s.opticAxisAngle, ref: s.beamAxisAngle });
    } else {
      el.pedestalLabel.textContent = t('pedestal.none');
    }

    const st = api.status();
    if (st === 'won' || st === 'lost') {
      el.endOverlay.hidden = false;
      el.endTitle.textContent = st === 'won' ? t('end.won.title') : t('end.lost.title');
      el.endBody.textContent = st === 'won'
        ? t('end.won.body')
        : (s.causeKey ? t(s.causeKey) : t('end.lost.body'));
      el.endStats.textContent = t('end.stats', { turns: s.turn, charge: s.charge, seed: s.seed });
    } else {
      el.endOverlay.hidden = true;
    }
  }

  function handleStepFeedback(s) {
    const kind = s.lastEvent?.kind;
    if (kind === 'move-north' || kind === 'move-south' || kind === 'move-east' || kind === 'move-west') {
      sound.step();
    } else if (kind === 'dial-turn') {
      sound.dial();
    } else if (kind === 'medium-swap') {
      sound.swap();
    } else if (kind === 'optical-fault') {
      sound.fault();
      if (s.causeKey) showToast(t(s.causeKey), true);
    } else if (kind === 'bridge-unlocked') {
      sound.unlock();
      showToast(t(`stage.${s.stage}.insight`), false);
    } else if (kind === 'stage-advance') {
      sound.unlock();
      walkQueue = [];
      const prev = s.lastEvent?.clearedStage;
      if (typeof prev === 'number') showToast(t(`stage.${prev}.insight`), false);
    } else if (kind === 'victory') {
      sound.victory();
      walkQueue = [];
    } else if (kind === 'lamp-depleted') {
      sound.fault();
      walkQueue = [];
    }
  }

  kernel.on((ev) => {
    const s = api.state();
    if (ev === 'reset' || ev === 'restore') {
      walkQueue = [];
      workshop.snapToState(s);
    } else if (ev === 'step') {
      handleStepFeedback(s);
    }
    updateHud(s);
    workshop.markActive();
  });

  // Action button clicks
  for (const btn of document.querySelectorAll('[data-ga-action]')) {
    btn.addEventListener('click', () => {
      walkQueue = [];
      api.step(btn.dataset.gaAction);
    });
  }

  // Toolbar controls
  el.cameraBtn.addEventListener('click', () => {
    workshop.cycleCamera();
    updateToolbarLabels();
  });
  el.ecoBtn.addEventListener('click', () => {
    workshop.setEcoMode(!workshop.ecoMode);
    updateToolbarLabels();
  });
  el.soundBtn.addEventListener('click', () => {
    sound.toggle();
    updateToolbarLabels();
  });
  el.langBtn.addEventListener('click', () => {
    const next = t.lang === 'en' ? 'zh-CN' : 'en';
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    location.href = url.toString();
  });
  el.restartBtn.addEventListener('click', () => {
    api.reset(api.state().seed);
  });
  el.endReplay.addEventListener('click', () => {
    api.reset(api.state().seed);
  });
  el.endNewSeed.addEventListener('click', () => {
    api.reset(api.state().seed + 1);
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (event) => {
    if (document.documentElement.dataset.gaState !== 'playing') return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const k = event.key.toLowerCase();
    let act = null;
    if (k === 'w' || event.key === 'ArrowUp') act = 'move-north';
    else if (k === 's' || event.key === 'ArrowDown') act = 'move-south';
    else if (k === 'a' || event.key === 'ArrowLeft') act = 'move-west';
    else if (k === 'd' || event.key === 'ArrowRight') act = 'move-east';
    else if (k === 'q') act = 'rotate-ccw';
    else if (k === 'e') act = 'rotate-cw';
    else if (k === 'f' || event.key === ' ') act = 'interact';
    else if (k === 'c') {
      event.preventDefault();
      workshop.cycleCamera();
      updateToolbarLabels();
      return;
    } else if (k === 'l') {
      event.preventDefault();
      workshop.setEcoMode(!workshop.ecoMode);
      updateToolbarLabels();
      return;
    }
    if (act) {
      event.preventDefault();
      walkQueue = [];
      api.step(act);
    }
  });

  // Pointer drag orbit + click-to-walk on the 3D floor
  let dragging = false;
  let movedDist = 0;
  let lastPtr = { x: 0, y: 0 };

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    movedDist = 0;
    lastPtr = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    workshop.markActive();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPtr.x;
    const dy = e.clientY - lastPtr.y;
    movedDist += Math.hypot(dx, dy);
    lastPtr = { x: e.clientX, y: e.clientY };
    if (movedDist > 6) {
      workshop.nudgeOrbit(dx, dy);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (movedDist <= 8 && document.documentElement.dataset.gaState === 'playing') {
      const tile = workshop.pickTile(e.clientX, e.clientY);
      if (tile) {
        walkQueue = planPath(api.state(), tile.x, tile.z);
        walkCooldown = 0;
      }
    }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    workshop.nudgeZoom(e.deltaY);
  }, { passive: false });

  window.addEventListener('resize', () => workshop.resize());
  window.addEventListener('ga:run-state', () => {
    workshop.markActive();
    updateHud(api.state());
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) workshop.markActive();
  });

  updateToolbarLabels();
  workshop.snapToState(api.state());
  updateHud(api.state());
  workshop.update(api.state(), 0.016, 0);
  workshop.renderFrame();

  // Main requestAnimationFrame loop with automatic idle GPU sleep
  let prevTime = 0;
  let perfTick = 0;
  function frame(playMs) {
    const dt = Math.min(0.05, Math.max(0.001, (playMs - prevTime) / 1000 || 0.016));
    prevTime = playMs;
    const paused = document.documentElement.dataset.gaState !== 'playing';

    if (!paused && walkQueue.length > 0) {
      walkCooldown -= dt;
      if (walkCooldown <= 0) {
        const nextAct = walkQueue.shift();
        if (!api.step(nextAct)) walkQueue = [];
        walkCooldown = 0.13;
      }
    }

    const nowWall = performance.now();
    const active = workshop.shouldRender(nowWall, paused);
    if (active) {
      workshop.update(api.state(), dt, playMs / 1000);
      workshop.renderFrame();
    }

    perfTick += dt;
    if (perfTick >= 0.45) {
      perfTick = 0;
      const st = workshop.stats();
      const modeTag = active ? (workshop.ecoMode ? '按需' : '60Hz') : '休眠0%';
      el.perfMeter.textContent = `${st.calls} DC · ${(st.triangles / 1000).toFixed(1)}k tri · ${modeTag}`;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error('Calcite Workshop boot error:', err);
});
