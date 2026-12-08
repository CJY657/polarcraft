// Calcite Workshop: The Hidden Axis — Pure deterministic rules & uniaxial polarization physics.
// Runs identically in browser (window.GAME_RULES) and headless Node VM (env-runtime.mjs).
(() => {
  const DEG = Math.PI / 180;
  const NO = 1.6584; // Calcite ordinary index at 589 nm
  const NE = 1.4864; // Calcite extraordinary index at 589 nm
  const BEATS = ['malus-gate', 'calcite-split', 'selective-erase', 'optic-axis-vault'];
  const PORTAL = { x: 3, z: -3 };
  const SPAWN = { x: -2, z: 2, yaw: 0 };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mod = (n, m) => ((n % m) + m) % m;
  const round4 = (v) => Math.round(clamp(v, 0, 1) * 10000) / 10000;

  function diff180(a, b) {
    const d = mod(a - b, 180);
    return d > 90 ? 180 - d : d;
  }

  function diff360(a, b) {
    const d = mod(a - b, 360);
    return d > 180 ? 360 - d : d;
  }

  function cos2Deg(deltaDeg) {
    const c = Math.cos(deltaDeg * DEG);
    return c * c;
  }

  function effectiveNe(psiDeg) {
    const s = Math.sin(psiDeg * DEG);
    const c = Math.cos(psiDeg * DEG);
    return 1 / Math.sqrt((s * s) / (NE * NE) + (c * c) / (NO * NO));
  }

  function pedestalsForStage(stage) {
    switch (stage) {
      case 0:
        return [{ index: 0, id: 'p2', x: -1, z: 1, benchX: -0.6, benchZ: -2.0, kind: 'rotary', rule: 'K1' }];
      case 1:
        return [
          { index: 0, id: 'medium-swap', x: -2, z: 1, benchX: -2.0, benchZ: -2.0, kind: 'toggle', rule: 'K2' },
          { index: 1, id: 'crystal-rot', x: 1, z: 1, benchX: 0.4, benchZ: -2.0, kind: 'rotary', rule: 'K2' },
        ];
      case 2:
        return [{ index: 0, id: 'analyzer', x: 0, z: 1, benchX: -0.2, benchZ: -2.0, kind: 'rotary', rule: 'K3' }];
      case 3:
      default:
        return [
          { index: 0, id: 'glare-shield', x: -2, z: 1, benchX: -2.0, benchZ: -2.8, kind: 'rotary', rule: 'K4' },
          { index: 1, id: 'optic-axis', x: 1, z: 1, benchX: 0.6, benchZ: -1.7, kind: 'rotary', rule: 'K4' },
        ];
    }
  }

  function findNearPedestal(s) {
    const peds = pedestalsForStage(s.stage);
    for (const p of peds) {
      if (Math.abs(s.x - p.x) <= 1 && s.z >= 0 && s.z <= 1) return p.index;
    }
    return -1;
  }

  function canWalk(s, nx, nz) {
    if (nx >= -3 && nx <= 3 && nz >= 0 && nz <= 2) return true;
    if (s.solved && nx === PORTAL.x && nz >= PORTAL.z && nz < 0) return true;
    return false;
  }

  function evaluateOptics(s) {
    let primary = 0;
    let secondary = 0;
    let alarm = 0;
    let solved = false;
    let neEff = NO;

    if (s.stage === 0) {
      const d = diff180(s.p2Angle, s.p1Angle);
      primary = cos2Deg(d);
      secondary = 0;
      alarm = 0;
      solved = primary >= 0.93;
    } else if (s.stage === 1) {
      if (s.medium === 'glass') {
        primary = 1.0;
        secondary = 0.0;
        solved = false;
      } else {
        primary = 1.0;
        const dOrbit = diff360(s.crystalAzimuth, s.targetAzimuth);
        const align = Math.max(0, Math.cos(dOrbit * DEG));
        secondary = Math.pow(align, 4);
        solved = dOrbit <= 15;
      }
      alarm = 0;
    } else if (s.stage === 2) {
      const thetaE = mod(s.calciteAxis, 180);
      const thetaO = mod(s.calciteAxis + 90, 180);
      const tE = cos2Deg(diff180(s.analyzerAngle, thetaE));
      const tO = cos2Deg(diff180(s.analyzerAngle, thetaO));
      primary = tE;
      secondary = 1 - tO;
      alarm = tO;
      solved = tE >= 0.92 && tO <= 0.08;
    } else {
      const dGlare = diff180(s.shieldAngle, s.glareAngle);
      const glareTrans = cos2Deg(dGlare);
      const psi = diff180(s.opticAxisAngle, s.beamAxisAngle);
      neEff = effectiveNe(psi);
      const walkOff = Math.abs(Math.sin(2 * psi * DEG));
      const unified = clamp(1 - 0.55 * walkOff - 0.45 * Math.pow(Math.sin(psi * DEG), 2), 0, 1);
      primary = unified;
      secondary = 1 - glareTrans;
      alarm = glareTrans;
      solved = glareTrans <= 0.08 && psi <= 15;
    }

    s.primaryPower = round4(primary);
    s.secondaryPower = round4(secondary);
    s.alarmPower = round4(alarm);
    s.neEff = Math.round(neEff * 10000) / 10000;
    s.solved = solved;
    s.nearPedestal = findNearPedestal(s);
    s.onPortal = s.x === PORTAL.x && s.z === PORTAL.z;
  }

  function generateConfigs(tools, difficulty = 2) {
    const angles180 = [0, 15, 30, 45, 60, 75, 105, 120, 135, 150, 165];
    const p1 = tools.pick(angles180);
    const p2Offset = tools.pick([60, 75, 90, 105, 120]);
    const p2 = mod(p1 + p2Offset, 180);

    const orbitTargets = [30, 60, 120, 150, 210, 240, 300, 330];
    const targetAz = tools.pick(orbitTargets);
    const startAz = mod(targetAz + tools.pick([90, 120, 150, 180, 210]), 360);

    const cAxis = tools.pick([15, 30, 45, 60, 75, 105, 120, 135, 150]);
    const anaStart = mod(cAxis + 90 + tools.pick([-15, 0, 15]), 180);

    const glare = tools.pick([0, 30, 60, 120, 150]);
    const shieldStart = mod(glare + tools.pick([0, 15, 165]), 180);

    const beamAxis = tools.pick([0, 30, 45, 60, 120, 135, 150]);
    const opticStart = mod(beamAxis + tools.pick([45, 60, 75, 105, 120]), 180);

    const baseCharge = difficulty === 1 ? 185 : difficulty === 3 ? 125 : 155;
    return {
      maxCharge: 220,
      charge: baseCharge,
      difficulty,
      p1Angle: p1,
      p2Angle: p2,
      medium: 'glass',
      crystalAzimuth: startAz,
      targetAzimuth: targetAz,
      calciteAxis: cAxis,
      analyzerAngle: anaStart,
      glareAngle: glare,
      shieldAngle: shieldStart,
      beamAxisAngle: beamAxis,
      opticAxisAngle: opticStart,
    };
  }

  function init(seed, tools) {
    const cfg = generateConfigs(tools, 2);
    const s = {
      stage: 0,
      x: SPAWN.x,
      z: SPAWN.z,
      yaw: SPAWN.yaw,
      ...cfg,
      solved: false,
      nearPedestal: -1,
      onPortal: false,
      primaryPower: 0,
      secondaryPower: 0,
      alarmPower: 0,
      neEff: NO,
      outcome: 'playing',
      causeKey: '',
      lastEvent: { kind: 'spawn', stage: 0, turn: 0 },
      stagesCleared: 0,
    };
    evaluateOptics(s);
    return s;
  }

  function status(s) {
    if (s.outcome === 'won') return 'won';
    if (s.outcome === 'lost' || s.charge <= 0) return 'lost';
    return 'playing';
  }

  function actions(s) {
    if (status(s) !== 'playing') return [];
    const list = [];
    if (canWalk(s, s.x, s.z - 1)) list.push({ id: 'move-north', type: 'move' });
    if (canWalk(s, s.x, s.z + 1)) list.push({ id: 'move-south', type: 'move' });
    if (canWalk(s, s.x - 1, s.z)) list.push({ id: 'move-west', type: 'move' });
    if (canWalk(s, s.x + 1, s.z)) list.push({ id: 'move-east', type: 'move' });

    const peds = pedestalsForStage(s.stage);
    const ped = s.nearPedestal >= 0 ? peds[s.nearPedestal] : null;
    if (ped && ped.kind === 'rotary') {
      list.push({ id: 'rotate-ccw', type: 'rotate' });
      list.push({ id: 'rotate-cw', type: 'rotate' });
    }
    if (ped && ped.kind === 'toggle') {
      list.push({ id: 'interact', type: 'interact' });
    }
    list.push({ id: 'wait', idle: true });
    return list;
  }

  function tags(s, action) {
    const out = [];
    const peds = pedestalsForStage(s.stage);
    const ped = s.nearPedestal >= 0 ? peds[s.nearPedestal] : null;
    if (!ped) return out;

    if (s.stage === 0 && ped.id === 'p2' && (action.id === 'rotate-ccw' || action.id === 'rotate-cw')) {
      const step = action.id === 'rotate-cw' ? 15 : -15;
      const before = diff180(s.p2Angle, s.p1Angle);
      const after = diff180(mod(s.p2Angle + step, 180), s.p1Angle);
      if (after < before) out.push('K1:follow');
      else if (after > before && after >= 60) out.push('K1:violate');
    } else if (s.stage === 1) {
      if (ped.id === 'medium-swap' && action.id === 'interact') {
        if (s.medium === 'glass') out.push('K2:follow');
        else out.push('K2:violate');
      } else if (ped.id === 'crystal-rot' && (action.id === 'rotate-ccw' || action.id === 'rotate-cw')) {
        if (s.medium === 'glass') {
          out.push('K2:violate');
        } else {
          const step = action.id === 'rotate-cw' ? 15 : -15;
          const before = diff360(s.crystalAzimuth, s.targetAzimuth);
          const after = diff360(mod(s.crystalAzimuth + step, 360), s.targetAzimuth);
          if (after < before) out.push('K2:follow');
          else if (after > before && after >= 105) out.push('K2:violate');
        }
      }
    } else if (s.stage === 2 && ped.id === 'analyzer' && (action.id === 'rotate-ccw' || action.id === 'rotate-cw')) {
      const step = action.id === 'rotate-cw' ? 15 : -15;
      const thetaE = mod(s.calciteAxis, 180);
      const before = diff180(s.analyzerAngle, thetaE);
      const after = diff180(mod(s.analyzerAngle + step, 180), thetaE);
      if (after < before) out.push('K3:follow');
      else if (after > before && after >= 60) out.push('K3:violate');
    } else if (s.stage === 3 && (action.id === 'rotate-ccw' || action.id === 'rotate-cw')) {
      const step = action.id === 'rotate-cw' ? 15 : -15;
      if (ped.id === 'glare-shield') {
        const targetCross = mod(s.glareAngle + 90, 180);
        const before = diff180(s.shieldAngle, targetCross);
        const after = diff180(mod(s.shieldAngle + step, 180), targetCross);
        if (after < before) out.push('K4:follow');
        else if (after > before && after >= 60) out.push('K4:violate');
      } else if (ped.id === 'optic-axis') {
        const before = diff180(s.opticAxisAngle, s.beamAxisAngle);
        const after = diff180(mod(s.opticAxisAngle + step, 180), s.beamAxisAngle);
        if (after < before) out.push('K4:follow');
        else if (after > before && after >= 60) out.push('K4:violate');
      }
    }
    return out;
  }

  function apply(s, action) {
    if (status(s) !== 'playing') return;
    const actTags = tags(s, action);
    const wasSolved = s.solved;
    let cost = 1;
    let eventKind = action.id;

    if (action.id === 'move-north') {
      s.z -= 1;
      s.yaw = 0;
    } else if (action.id === 'move-east') {
      s.x += 1;
      s.yaw = 1;
    } else if (action.id === 'move-south') {
      s.z += 1;
      s.yaw = 2;
    } else if (action.id === 'move-west') {
      s.x -= 1;
      s.yaw = 3;
    } else if (action.id === 'rotate-ccw' || action.id === 'rotate-cw') {
      const delta = action.id === 'rotate-cw' ? 15 : -15;
      const peds = pedestalsForStage(s.stage);
      const ped = s.nearPedestal >= 0 ? peds[s.nearPedestal] : null;
      s.yaw = 0;
      if (ped) {
        if (ped.id === 'p2') s.p2Angle = mod(s.p2Angle + delta, 180);
        else if (ped.id === 'crystal-rot') s.crystalAzimuth = mod(s.crystalAzimuth + delta, 360);
        else if (ped.id === 'analyzer') s.analyzerAngle = mod(s.analyzerAngle + delta, 180);
        else if (ped.id === 'glare-shield') s.shieldAngle = mod(s.shieldAngle + delta, 180);
        else if (ped.id === 'optic-axis') s.opticAxisAngle = mod(s.opticAxisAngle + delta, 180);
      }
      if (actTags.some((t) => t.endsWith(':violate'))) {
        cost = 5;
        eventKind = 'optical-fault';
        s.causeKey = `fault.stage${s.stage}`;
      } else {
        eventKind = 'dial-turn';
      }
    } else if (action.id === 'interact') {
      const peds = pedestalsForStage(s.stage);
      const ped = s.nearPedestal >= 0 ? peds[s.nearPedestal] : null;
      s.yaw = 0;
      if (ped && ped.id === 'medium-swap') {
        s.medium = s.medium === 'glass' ? 'calcite' : 'glass';
        if (s.medium === 'glass') {
          cost = 5;
          eventKind = 'optical-fault';
          s.causeKey = 'fault.stage1';
        } else {
          eventKind = 'medium-swap';
        }
      }
    }

    s.charge = Math.max(0, s.charge - cost);
    evaluateOptics(s);

    // Stepping into the glowing stage portal automatically clears the chamber!
    if (s.solved && s.onPortal) {
      s.stagesCleared += 1;
      if (s.stage >= 3) {
        s.outcome = 'won';
        s.lastEvent = { kind: 'victory', stage: s.stage, turn: s.turn + 1 };
        return;
      }
      const clearedStage = s.stage;
      s.stage += 1;
      s.x = SPAWN.x;
      s.z = SPAWN.z;
      s.yaw = SPAWN.yaw;
      s.charge = Math.min(s.maxCharge, s.charge + 30);
      s.causeKey = '';
      evaluateOptics(s);
      s.lastEvent = { kind: 'stage-advance', stage: s.stage, clearedStage, turn: s.turn + 1 };
      return;
    }

    if (!wasSolved && s.solved) {
      eventKind = 'bridge-unlocked';
    }
    if (s.charge <= 0 && s.outcome === 'playing') {
      s.outcome = 'lost';
      if (!s.causeKey) s.causeKey = 'fault.chargeDepleted';
      eventKind = 'lamp-depleted';
    }
    s.lastEvent = { kind: eventKind, stage: s.stage, turn: s.turn + 1 };
  }

  function chamberOpticalProgress(s) {
    if (s.stage === 0) {
      const align = 1 - diff180(s.p2Angle, s.p1Angle) / 90;
      const dist = Math.abs(s.x - (-1)) + Math.abs(s.z - 1);
      return 0.14 * (1 - dist / 8) + 0.86 * align;
    }
    if (s.stage === 1) {
      if (s.medium === 'glass') {
        const dist = Math.abs(s.x - (-2)) + Math.abs(s.z - 1);
        return 0.34 * (1 - dist / 8);
      }
      const dist = Math.abs(s.x - 1) + Math.abs(s.z - 1);
      const align = 1 - diff360(s.crystalAzimuth, s.targetAzimuth) / 180;
      return 0.40 + 0.12 * (1 - dist / 8) + 0.48 * align;
    }
    if (s.stage === 2) {
      const thetaE = mod(s.calciteAxis, 180);
      const dist = Math.abs(s.x - 0) + Math.abs(s.z - 1);
      const align = 1 - diff180(s.analyzerAngle, thetaE) / 90;
      return 0.14 * (1 - dist / 8) + 0.86 * align;
    }
    const targetCross = mod(s.glareAngle + 90, 180);
    const glareAlign = 1 - diff180(s.shieldAngle, targetCross) / 90;
    const glareDone = cos2Deg(diff180(s.shieldAngle, s.glareAngle)) <= 0.08;
    const axisAlign = 1 - diff180(s.opticAxisAngle, s.beamAxisAngle) / 90;
    if (!glareDone) {
      const dist = Math.abs(s.x - (-2)) + Math.abs(s.z - 1);
      return 0.10 * (1 - dist / 8) + 0.38 * glareAlign + 0.20 * axisAlign;
    }
    const dist = Math.abs(s.x - 1) + Math.abs(s.z - 1);
    return 0.52 + 0.10 * (1 - dist / 8) + 0.38 * axisAlign;
  }

  function progress(s) {
    if (s.outcome === 'won') return 1;
    if (status(s) === 'lost') return clamp(s.stage * 0.25, 0, 0.95);
    const base = s.stage * 0.25;
    if (!s.solved) {
      return clamp(base + 0.16 * chamberOpticalProgress(s), 0, 0.99);
    }
    const distPortal = Math.abs(s.x - PORTAL.x) + Math.abs(s.z - PORTAL.z);
    return clamp(base + 0.175 + 0.07 * (1 - distPortal / 10), 0, 0.995);
  }

  function phase(s) {
    return BEATS[clamp(s.stage, 0, BEATS.length - 1)];
  }

  const env = {
    observe(s) {
      return {
        stage: s.stage,
        x: s.x,
        z: s.z,
        yaw: s.yaw,
        turn: s.turn,
        charge: clamp(Math.trunc(s.charge), 0, s.maxCharge),
        maxCharge: s.maxCharge,
        solved: Boolean(s.solved),
        nearPedestal: s.nearPedestal,
        onPortal: Boolean(s.onPortal),
        p1Angle: s.p1Angle,
        p2Angle: s.p2Angle,
        medium: s.medium,
        crystalAzimuth: s.crystalAzimuth,
        targetAzimuth: s.targetAzimuth,
        calciteAxis: s.calciteAxis,
        analyzerAngle: s.analyzerAngle,
        glareAngle: s.glareAngle,
        shieldAngle: s.shieldAngle,
        beamAxisAngle: s.beamAxisAngle,
        opticAxisAngle: s.opticAxisAngle,
        primaryPower: s.primaryPower,
        secondaryPower: s.secondaryPower,
        alarmPower: s.alarmPower,
      };
    },
    task({ difficulty = 2 }, rand) {
      const pick = (arr) => arr[Math.floor(rand() * arr.length)];
      return generateConfigs({ pick }, difficulty);
    },
    setup(s, task) {
      Object.assign(s, task.spec, {
        stage: 0,
        x: SPAWN.x,
        z: SPAWN.z,
        yaw: SPAWN.yaw,
        outcome: 'playing',
        causeKey: '',
        stagesCleared: 0,
      });
      evaluateOptics(s);
    },
    verify(s) {
      const st = status(s);
      const won = st === 'won';
      const score = won ? clamp(0.5 + 0.5 * (s.charge / s.maxCharge), 0, 1) : s.stage * 0.2;
      return {
        success: won,
        outcome: st === 'playing' ? 'draw' : st,
        score: round4(score),
      };
    },
    reward(s) {
      const st = status(s);
      if (st === 'won') return 1;
      if (st === 'lost') return -1;
      return 0;
    },
  };

  const rules = { init, status, actions, apply, progress, tags, phase, env };
  window.GAME_RULES = rules;
  window.CalciteOptics = {
    NO,
    NE,
    PORTAL,
    SPAWN,
    BEATS,
    pedestalsForStage,
    diff180,
    diff360,
    cos2Deg,
    effectiveNe,
    canWalk,
  };
})();
