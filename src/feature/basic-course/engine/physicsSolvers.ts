/**
 * 权威物理计算引擎 (C01–C12)
 * 与马老师重构版 Python 复算脚本 (计算与绘图.py / 教学计算复算.json) 100% 数值对齐。
 * 所有输出均代表显式物理假设下的教学模型解，不冒充具体样品实测参数。
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

/** C01: 厚玻璃平板斜入射侧向位移 */
export function solveThickPlateShift(iDeg: number, dMm: number, n1 = 1.0, n2 = 1.5) {
  const sinR = (n1 * Math.sin(iDeg * DEG)) / n2;
  const clamped = Math.max(-1, Math.min(1, sinR));
  const rRad = Math.asin(clamped);
  const iRad = iDeg * DEG;
  const shiftMm = (dMm * Math.sin(iRad - rRad)) / Math.cos(rRad);
  return { rDeg: rRad * RAD, shiftMm };
}

/** C02: 双光束正交马吕斯检偏 + 环境偏置 b */
export function solveMalusDualBeam(betaDeg: number, alphaDeg = 0, i0 = 100, offsetB = 2) {
  const diff = (betaDeg - alphaDeg) * DEG;
  const io = offsetB + i0 * Math.pow(Math.cos(diff), 2);
  const ie = offsetB + i0 * Math.pow(Math.sin(diff), 2);
  const contrast = (i0 + offsetB - offsetB) / (i0 + 2 * offsetB);
  return { io, ie, contrast };
}

/** C03: 六通道 Stokes 矢量与庞加莱球归一化坐标 */
export function solveStokes6Channel(iH: number, iV: number, i45: number, i135: number, iL: number, iR: number) {
  const s0 = Math.max(1e-6, iH + iV);
  const s1 = iH - iV;
  const s2 = i45 - i135;
  const s3 = iL - iR;
  const polNorm = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
  const scale = polNorm > s0 ? s0 / polNorm : 1; // 保持物理态 S1²+S2²+S3² ≤ S0²
  const cs1 = s1 * scale;
  const cs2 = s2 * scale;
  const cs3 = s3 * scale;
  const dolp = Math.hypot(cs1, cs2) / s0;
  const dop = Math.sqrt(cs1 * cs1 + cs2 * cs2 + cs3 * cs3) / s0;
  const azimuthDeg = 0.5 * Math.atan2(cs2, cs1) * RAD;
  const ellipticityDeg = 0.5 * Math.asin(Math.max(-1, Math.min(1, cs3 / Math.max(1e-6, Math.sqrt(cs1 * cs1 + cs2 * cs2 + cs3 * cs3))))) * RAD;
  return {
    s0,
    s1: cs1,
    s2: cs2,
    s3: cs3,
    nx: cs1 / s0,
    ny: cs2 / s0,
    nz: cs3 / s0,
    dolp,
    dop,
    azimuthDeg,
    ellipticityDeg,
    clampedPhysical: polNorm > s0
  };
}

/** C04: 单轴晶体精确色散方程与能流走离求解器（空气 vs 浸水折射率匹配） */
export function solveUniaxialCrystalRay(
  iDeg = 0,
  axisDeg = 45,
  nm = 1.0,
  no = 1.658,
  ne = 1.486,
  dMm = 10.0
) {
  const ax = Math.sin(axisDeg * DEG);
  const az = Math.cos(axisDeg * DEG);
  const qx = nm * Math.sin(iDeg * DEG);
  const D = 1 / (no * no) - 1 / (ne * ne);
  const A = 1 / (ne * ne) + D * az * az;
  const B = 2 * D * qx * ax * az;
  const C = (qx * qx) / (ne * ne) + D * Math.pow(qx * ax, 2) - 1;
  const disc = B * B - 4 * A * C;

  if (disc < 0 || no * no - qx * qx <= 0) {
    return { valid: false, xoMm: 0, xeMm: 0, separationMm: 0, energyAngleDeg: 0, oAngleDeg: 0, nEff: no, surfaceReflectAir: 0.06, surfaceReflectMed: 0.01 };
  }

  let qz = (-B + Math.sqrt(disc)) / (2 * A);
  let dot = qx * ax + qz * az;
  let gx = qx / (ne * ne) + D * dot * ax;
  let gz = qz / (ne * ne) + D * dot * az;
  if (gz <= 0) {
    qz = (-B - Math.sqrt(disc)) / (2 * A);
    dot = qx * ax + qz * az;
    gx = qx / (ne * ne) + D * dot * ax;
    gz = qz / (ne * ne) + D * dot * az;
  }

  const qzO = Math.sqrt(no * no - qx * qx);
  const xoMm = (dMm * qx) / qzO;
  const xeMm = (dMm * gx) / gz;
  const oAngleDeg = Math.atan2(qx, qzO) * RAD;
  const energyAngleDeg = Math.atan2(gx, gz) * RAD;
  const wavevecAngleDeg = Math.atan2(qx, qz) * RAD;
  const walkoffDeg = energyAngleDeg - wavevecAngleDeg;

  const cosTheta = (qx * ax + qz * az) / Math.hypot(qx, qz);
  const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
  const nEff = 1 / Math.sqrt((cosTheta * cosTheta) / (no * no) + (sinTheta * sinTheta) / (ne * ne));

  const nAvg = 0.5 * (no + ne);
  const surfaceReflectMed = Math.pow((nAvg - nm) / (nAvg + nm), 2);
  const surfaceReflectAir = Math.pow((nAvg - 1.0) / (nAvg + 1.0), 2);

  return {
    valid: true,
    xoMm,
    xeMm,
    separationMm: Math.abs(xeMm - xoMm),
    oAngleDeg,
    energyAngleDeg,
    wavevecAngleDeg,
    walkoffDeg,
    nEff,
    surfaceReflectMed,
    surfaceReflectAir
  };
}

/** C05: 菲涅耳反射 Rs, Rp 与布儒斯特角 */
export function solveFresnel(iDeg: number, n1 = 1.0, n2 = 1.5) {
  const sinR = (n1 * Math.sin(iDeg * DEG)) / n2;
  const brewsterDeg = Math.atan(n2 / n1) * RAD;
  if (Math.abs(sinR) >= 1) {
    return { rs: 1, rp: 1, dolp: 0, brewsterDeg, totalInternal: true };
  }
  const rRad = Math.asin(sinR);
  const ci = Math.cos(iDeg * DEG);
  const cr = Math.cos(rRad);
  const rsAmp = (n1 * ci - n2 * cr) / (n1 * ci + n2 * cr);
  const rpAmp = (n2 * ci - n1 * cr) / (n2 * ci + n1 * cr);
  const rs = rsAmp * rsAmp;
  const rp = rpAmp * rpAmp;
  const dolp = rs + rp > 1e-12 ? Math.abs(rs - rp) / (rs + rp) : 0;
  return { rs, rp, dolp, brewsterDeg, totalInternal: false };
}

/** C06: 色偏振光谱透射率与近似干涉色合成 */
export function solveChromaticSpectrum(gammaNm: number, alphaDeg = 45) {
  const sin2Alpha = Math.pow(Math.sin(2 * alphaDeg * DEG), 2);
  const wavelengths: number[] = [];
  const tCross: number[] = [];
  const tParallel: number[] = [];

  let rAcc = 0, gAcc = 0, bAcc = 0;
  let rPar = 0, gPar = 0, bPar = 0;
  let normR = 0, normG = 0, normB = 0;

  for (let wl = 400; wl <= 700; wl += 5) {
    wavelengths.push(wl);
    const tc = sin2Alpha * Math.pow(Math.sin((Math.PI * gammaNm) / wl), 2);
    const tp = 1 - tc;
    tCross.push(tc);
    tParallel.push(tp);

    // 简化高斯色匹配函数用于直观展示互补干涉色趋势
    const wr = Math.exp(-0.5 * Math.pow((wl - 610) / 42, 2)) + 0.18 * Math.exp(-0.5 * Math.pow((wl - 445) / 22, 2));
    const wg = Math.exp(-0.5 * Math.pow((wl - 545) / 38, 2));
    const wb = Math.exp(-0.5 * Math.pow((wl - 455) / 30, 2));
    rAcc += tc * wr; gAcc += tc * wg; bAcc += tc * wb;
    rPar += tp * wr; gPar += tp * wg; bPar += tp * wb;
    normR += wr; normG += wg; normB += wb;
  }

  const toHex = (r: number, g: number, b: number) => {
    const conv = (v: number) => Math.round(Math.max(0, Math.min(255, Math.pow(v, 0.82) * 255))).toString(16).padStart(2, "0");
    return `#${conv(r)}${conv(g)}${conv(b)}`;
  };

  return {
    wavelengths,
    tCross,
    tParallel,
    crossColorHex: toHex(rAcc / normR, gAcc / normG, bAcc / normB),
    parallelColorHex: toHex(rPar / normR, gPar / normG, bPar / normB)
  };
}

/** C07 & C08: 旋光色散与糖水管侧视周期明暗图样 */
export function solveOpticalRotation(specificRot650: number, lengthDm: number, concGml: number, phi0Deg = 0) {
  const rot650 = specificRot650 * lengthDm * concGml;
  const rot532 = rot650 * Math.pow(650 / 532, 2);
  const rot450 = rot650 * Math.pow(650 / 450, 2);
  const kappa532DegPerCm = rot532 / (lengthDm * 10);
  const period532Cm = Math.abs(kappa532DegPerCm) > 1e-6 ? 180 / Math.abs(kappa532DegPerCm) : 999;
  return { rot650, rot532, rot450, kappa532DegPerCm, period532Cm, phi0Deg };
}

/** C09, C10, C11: 颗粒尺寸参数 x、瑞利角偏振分布与比尔-朗伯消光 */
export function solveScatteringSuite(diameterNm: number, wavelengthNm = 550, nm = 1.33, scatterAngleDeg = 90, opticalDepthTau = 0.15) {
  const x = (Math.PI * nm * diameterNm) / wavelengthNm;
  const regime = x < 0.3 ? "严格瑞利区 (x < 0.3)" : x < 1.0 ? "瑞利—米氏过渡区 (需留意前向不对称)" : "米氏散射区 (x ≥ 1，偶极近似失效)";
  const th = scatterAngleDeg * DEG;
  const rayleighPhase = 1 + Math.cos(th) * Math.cos(th);
  const idealDoLP = Math.pow(Math.sin(th), 2) / rayleighPhase;
  // 光学厚度引起的简化退偏示意趋势
  const multiScatterFactor = Math.exp(-0.85 * opticalDepthTau);
  const effectiveDoLP = idealDoLP * multiScatterFactor;
  const transmittance = Math.exp(-opticalDepthTau);
  return { x, regime, rayleighPhase, idealDoLP, effectiveDoLP, transmittance };
}

/** C12: 激发态寿命 τ、肉眼/相机可见时长阈值 t_vis 与单帧曝光窗口积分 */
export function solveAfterglowDecay(tauMs = 55, ampGreen = 180, ampViolet = 65, thresholdS = 1.5, exposureMs = 16.7) {
  const tVisGreen = ampGreen > thresholdS ? tauMs * Math.log(ampGreen / thresholdS) : 0;
  const tVisViolet = ampViolet > thresholdS ? tauMs * Math.log(ampViolet / thresholdS) : 0;
  const integFactor = exposureMs > 0.01 ? (tauMs / exposureMs) * (1 - Math.exp(-exposureMs / tauMs)) : 1;
  return {
    tVisGreen,
    tVisViolet,
    deltaVisMs: tVisGreen - tVisViolet,
    integFactor
  };
}
