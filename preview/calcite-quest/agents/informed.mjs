// Physics-informed policy for Calcite Workshop (Game-Anything baseline).
const mod = (n, m) => ((n % m) + m) % m;
const diff180 = (a, b) => {
  const d = mod(a - b, 180);
  return d > 90 ? 180 - d : d;
};
const diff360 = (a, b) => {
  const d = mod(a - b, 360);
  return d > 180 ? 360 - d : d;
};

function stepToward(obs, tx, tz, legalSet) {
  if (tz < 0 && obs.x < tx && legalSet.has('move-east')) return 'move-east';
  if (obs.x < tx && legalSet.has('move-east')) return 'move-east';
  if (obs.x > tx && legalSet.has('move-west')) return 'move-west';
  if (obs.z > tz && legalSet.has('move-north')) return 'move-north';
  if (obs.z < tz && legalSet.has('move-south')) return 'move-south';
  return 'wait';
}

function bestRotate180(cur, target, legalSet) {
  const cw = diff180(mod(cur + 15, 180), target);
  const ccw = diff180(mod(cur - 15, 180), target);
  if (cw <= ccw && legalSet.has('rotate-cw')) return 'rotate-cw';
  if (legalSet.has('rotate-ccw')) return 'rotate-ccw';
  return 'wait';
}

export function chooseAction(observation, legalActions) {
  const legalSet = new Set(legalActions.map((a) => a.id));
  if (observation.solved) {
    return stepToward(observation, 3, -3, legalSet);
  }

  if (observation.stage === 0) {
    if (observation.nearPedestal !== 0) return stepToward(observation, -1, 1, legalSet);
    return bestRotate180(observation.p2Angle, observation.p1Angle, legalSet);
  }

  if (observation.stage === 1) {
    if (observation.medium === 'glass') {
      if (observation.nearPedestal !== 0) return stepToward(observation, -2, 1, legalSet);
      if (legalSet.has('interact')) return 'interact';
    }
    if (observation.nearPedestal !== 1) return stepToward(observation, 1, 1, legalSet);
    const cw = diff360(mod(observation.crystalAzimuth + 15, 360), observation.targetAzimuth);
    const ccw = diff360(mod(observation.crystalAzimuth - 15, 360), observation.targetAzimuth);
    return cw <= ccw ? 'rotate-cw' : 'rotate-ccw';
  }

  if (observation.stage === 2) {
    if (observation.nearPedestal !== 0) return stepToward(observation, 0, 1, legalSet);
    return bestRotate180(observation.analyzerAngle, mod(observation.calciteAxis, 180), legalSet);
  }

  if (observation.alarmPower > 0.08) {
    if (observation.nearPedestal !== 0) return stepToward(observation, -2, 1, legalSet);
    return bestRotate180(observation.shieldAngle, mod(observation.glareAngle + 90, 180), legalSet);
  }
  if (observation.nearPedestal !== 1) return stepToward(observation, 1, 1, legalSet);
  return bestRotate180(observation.opticAxisAngle, observation.beamAxisAngle, legalSet);
}

export default chooseAction;
