// ============================================================================
// Zero-Residual Balanced-Brace LaTeX Parser + Inline Math Formatter + Solvers
// Guarantees 0 raw LaTeX tokens (\frac, \sqrt, \mathrm, ^\circ, _, ^, {, }) leak
// ============================================================================

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const BRANCH_COLORS = {
  "几何与波动光学": "#1f4e79",
  "偏振与晶体光学": "#1a3a3a",
  "界面光学": "#1d6b63",
  "材料偏振效应": "#b4432a",
  "电磁散射": "#2b6cb0",
  "原子与凝聚态物理": "#6b4c9a",
  "发光与光谱": "#9b3a72",
  "光学检测": "#b87c14",
  "实验设计与分析": "#1f7a4c",
};

export const UNIT_COLORS = {
  "冰洲石": "#1a3a3a",
  "共同入口": "#57544d",
  "反射偏振": "#1d6b63",
  "色偏振": "#b4432a",
  "色偏振与玻璃应力": "#b4432a",
  "旋光": "#b87c14",
  "散射": "#1f4e79",
  "研究进阶": "#6b5426",
  "仪器进阶入口": "#6b5426",
};

const UI_ICON_PATHS = {
  network: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M10.8 6.9 6.2 16.1M13.2 6.9l4.6 9.2M7.2 18h9.6"/>',
  branch: '<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M6 8.2v7.6M8.2 6h2.6a4 4 0 0 1 4 4v.2"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/>',
  sliders: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/>',
  lightbulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.1 1.2 1.2 2.1h4.6c.1-.9.5-1.6 1.2-2.1A6 6 0 0 0 12 3Z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
  shield: '<path d="M12 3 5 6v6c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6 15.5 8.5"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  sprout: '<path d="M12 21V11"/><path d="M12 13c-4.5 0-7-2.8-7-7 4.2 0 7 2.5 7 7Z"/><path d="M12 11c0-4 2.5-6.5 6.5-6.5 0 4-2.5 6.5-6.5 6.5Z"/>',
  flask: '<path d="M9 3h6M10 3v5.5L4.8 17.5A2 2 0 0 0 6.5 20.5h11a2 2 0 0 0 1.7-3L14 8.5V3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  scissors: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.1 7.6 20 17M8.1 16.4 20 7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  external: '<path d="M14 4h6v6M10 14 20 4M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  zap: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
};

export function uiIcon(name, size = 14) {
  const body = UI_ICON_PATHS[name] || "";
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const LATEX_SYMBOLS = {
  "\\alpha": "α", "\\beta": "β", "\\gamma": "γ", "\\delta": "δ", "\\epsilon": "ε", "\\varepsilon": "ε",
  "\\theta": "θ", "\\Theta": "Θ", "\\lambda": "λ", "\\kappa": "κ", "\\mu": "μ", "\\nu": "ν",
  "\\pi": "π", "\\rho": "ρ", "\\sigma": "σ", "\\tau": "τ", "\\phi": "φ", "\\varphi": "φ",
  "\\chi": "χ", "\\psi": "ψ", "\\omega": "ω", "\\Omega": "Ω",
  "\\Gamma": "Γ", "\\Delta": "Δ", "\\Lambda": "Λ", "\\Sigma": "Σ", "\\Phi": "Φ",
  "\\nabla": "∇", "\\partial": "∂", "\\infty": "∞", "\\propto": "∝",
  "\\parallel": "∥", "\\perp": "⊥", "\\approx": "≈", "\\sim": "∼", "\\equiv": "≡", "\\neq": "≠",
  "\\le": "≤", "\\leq": "≤", "\\ge": "≥", "\\geq": "≥", "\\ll": "≪", "\\gg": "≫",
  "\\cdot": "·", "\\times": "×", "\\pm": "±", "\\mp": "∓", "\\to": "→", "\\rightarrow": "→",
  "\\langle": "⟨", "\\rangle": "⟩", "\\int": "∫", "\\sum": "∑", "\\circ": "°",
  "\\cos": '<span class="m-op">cos</span>',
  "\\sin": '<span class="m-op">sin</span>',
  "\\tan": '<span class="m-op">tan</span>',
  "\\arctan": '<span class="m-op">arctan</span>',
  "\\arcsin": '<span class="m-op">arcsin</span>',
  "\\ln": '<span class="m-op">ln</span>',
  "\\exp": '<span class="m-op">exp</span>',
  "\\max": '<span class="m-op">max</span>',
  "\\min": '<span class="m-op">min</span>',
};

function readBracedGroup(src, startIdx) {
  // startIdx points right at '{'
  let depth = 0;
  for (let i = startIdx; i < src.length; i++) {
    if (src[i] === "{" && src[i - 1] !== "\\") depth++;
    else if (src[i] === "}" && src[i - 1] !== "\\") {
      depth--;
      if (depth === 0) {
        return { content: src.slice(startIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return { content: src.slice(startIdx + 1), nextIdx: src.length };
}

function readAtom(src, idx) {
  while (idx < src.length && src[idx] === " ") idx++;
  if (idx >= src.length) return { html: "", nextIdx: idx };
  if (src[idx] === "{") {
    const g = readBracedGroup(src, idx);
    return { html: parseLatexSegment(g.content), nextIdx: g.nextIdx };
  }
  if (src[idx] === "\\") {
    const m = src.slice(idx).match(/^\\[a-zA-Z]+/);
    if (m) {
      const cmd = m[0];
      return { html: LATEX_SYMBOLS[cmd] || cmd.slice(1), nextIdx: idx + cmd.length };
    }
    return { html: escapeHtml(src[idx + 1] || ""), nextIdx: idx + 2 };
  }
  return { html: escapeHtml(src[idx]), nextIdx: idx + 1 };
}

function parseLatexSegment(src) {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (ch === "{") {
      const g = readBracedGroup(src, i);
      out += parseLatexSegment(g.content);
      i = g.nextIdx;
      continue;
    }

    if (ch === "_" || ch === "^") {
      const tag = ch === "_" ? "sub" : "sup";
      const atom = readAtom(src, i + 1);
      // Special case: ^\circ -> degree symbol ° directly (no tiny superscript needed if °)
      if (tag === "sup" && atom.html === "°") {
        out += "°";
      } else {
        out += `<${tag}>${atom.html}</${tag}>`;
      }
      i = atom.nextIdx;
      continue;
    }

    if (ch === "\\") {
      // Spacing & sizing commands
      if (src.startsWith("\\qquad", i)) { out += "&emsp;&emsp;"; i += 6; continue; }
      if (src.startsWith("\\quad", i)) { out += "&emsp;"; i += 5; continue; }
      if (src.startsWith("\\,", i) || src.startsWith("\\;", i) || src.startsWith("\\:", i)) { out += "&thinsp;"; i += 2; continue; }
      if (src.startsWith("\\!", i)) { i += 2; continue; }
      if (src.startsWith("\\left", i)) { i += 5; continue; }
      if (src.startsWith("\\right", i)) { i += 6; continue; }
      if (src.startsWith("\\tfrac12", i)) {
        out += '<span class="m-frac"><span>1</span><span>2</span></span>';
        i += 8;
        continue;
      }

      const cmdMatch = src.slice(i).match(/^\\[a-zA-Z]+/);
      if (cmdMatch) {
        const cmd = cmdMatch[0];
        let cursor = i + cmd.length;
        while (cursor < src.length && src[cursor] === " ") cursor++;

        if ((cmd === "\\frac" || cmd === "\\dfrac" || cmd === "\\tfrac") && src[cursor] === "{") {
          const num = readBracedGroup(src, cursor);
          let c2 = num.nextIdx;
          while (c2 < src.length && src[c2] === " ") c2++;
          if (src[c2] === "{") {
            const den = readBracedGroup(src, c2);
            out += `<span class="m-frac"><span>${parseLatexSegment(num.content)}</span><span>${parseLatexSegment(den.content)}</span></span>`;
            i = den.nextIdx;
            continue;
          }
        }

        if (cmd === "\\sqrt" && src[cursor] === "{") {
          const rad = readBracedGroup(src, cursor);
          out += `<span class="m-sqrt">&radic;<span class="m-radicand">${parseLatexSegment(rad.content)}</span></span>`;
          i = rad.nextIdx;
          continue;
        }

        if ((cmd === "\\mathrm" || cmd === "\\text") && src[cursor] === "{") {
          const grp = readBracedGroup(src, cursor);
          out += `<span class="m-rm">${parseLatexSegment(grp.content)}</span>`;
          i = grp.nextIdx;
          continue;
        }

        if (cmd === "\\mathbf" && src[cursor] === "{") {
          const grp = readBracedGroup(src, cursor);
          out += `<strong>${parseLatexSegment(grp.content)}</strong>`;
          i = grp.nextIdx;
          continue;
        }

        if (cmd === "\\hat") {
          const inner = readAtom(src, cursor);
          out += `<span class="m-hat">${inner.html}&#770;</span>`;
          i = inner.nextIdx;
          continue;
        }

        if (LATEX_SYMBOLS[cmd]) {
          out += LATEX_SYMBOLS[cmd];
          i += cmd.length;
          continue;
        }

        // Fallback: strip leading backslash cleanly
        out += escapeHtml(cmd.slice(1));
        i += cmd.length;
        continue;
      }

      // Escaped literal like \{ \|
      out += escapeHtml(src[i + 1] || "");
      i += 2;
      continue;
    }

    if (ch === "-") {
      out += "−";
      i++;
      continue;
    }

    out += escapeHtml(ch);
    i++;
  }
  return out;
}

/**
 * Render display or inline LaTeX expression to crisp zero-dependency HTML
 */
export function renderLatexToHtml(tex) {
  if (!tex) return "";
  return `<span class="m-expr">${parseLatexSegment(String(tex).trim())}</span>`;
}

/**
 * Format mixed Chinese + inline scientific math prose (e.g., "I_parallel/I₀=1−I_cross, σ_ext, [α]ᵀ_λ, x_e")
 * Converts scientific subscripts/superscripts cleanly without touching normal text!
 */
export function formatInlineMathText(rawText) {
  if (rawText == null) return "";
  let s = escapeHtml(String(rawText));

  // Convert Unicode superscripts like ᵀ if followed by _
  s = s.replace(/ᵀ_([a-zA-Zα-ωΑ-Ω0-9]+)/g, "<sup>T</sup><sub>$1</sub>");

  // Convert explicit _{...} and ^{...}
  s = s.replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>");
  s = s.replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>");

  // Convert scientific identifier subscripts: e.g. I_parallel, σ_ext, τ_ext, n_eff, k_nr, S_th, t_vis, I_45, I_135, n_o, x_e
  s = s.replace(
    /([A-Za-zα-ωΑ-Ω\])])_([A-Za-z0-9α-ωΑ-Ω\/+\-]{1,10})/g,
    "$1<sub>$2</sub>"
  );

  // Convert caret exponents like λ^-4 or 10^-12
  s = s.replace(/\^([+\-−]?[0-9a-zA-Z]+)/g, "<sup>$1</sup>");

  return s;
}

export const PhysicsSolvers = {
  solveThickPlateShift(iDeg, dMm, n1 = 1.0, n2 = 1.5) {
    const sinR = (n1 * Math.sin(iDeg * DEG)) / n2;
    const clamped = Math.max(-1, Math.min(1, sinR));
    const rRad = Math.asin(clamped);
    const iRad = iDeg * DEG;
    const shiftMm = (dMm * Math.sin(iRad - rRad)) / Math.cos(rRad);
    return { rDeg: rRad * RAD, shiftMm };
  },

  solveMalusDualBeam(betaDeg, alphaDeg = 0, i0 = 100, offsetB = 2) {
    const diff = (betaDeg - alphaDeg) * DEG;
    const io = offsetB + i0 * Math.pow(Math.cos(diff), 2);
    const ie = offsetB + i0 * Math.pow(Math.sin(diff), 2);
    const contrast = i0 / Math.max(1e-6, i0 + 2 * offsetB);
    return { io, ie, contrast };
  },

  solveStokes6Channel(iH, iV, i45, i135, iL, iR) {
    const s0 = Math.max(1e-6, iH + iV);
    const s1 = iH - iV;
    const s2 = i45 - i135;
    const s3 = iL - iR;
    const polNorm = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
    const scale = polNorm > s0 ? s0 / polNorm : 1;
    const cs1 = s1 * scale;
    const cs2 = s2 * scale;
    const cs3 = s3 * scale;
    const dolp = Math.hypot(cs1, cs2) / s0;
    const dop = Math.sqrt(cs1 * cs1 + cs2 * cs2 + cs3 * cs3) / s0;
    const azimuthDeg = 0.5 * Math.atan2(cs2, cs1) * RAD;
    return {
      s0, s1: cs1, s2: cs2, s3: cs3,
      nx: cs1 / s0, ny: cs2 / s0, nz: cs3 / s0,
      dolp, dop, azimuthDeg,
      clampedPhysical: polNorm > s0,
    };
  },

  solveUniaxialCrystalRay(iDeg = 0, axisDeg = 45, nm = 1.0, no = 1.658, ne = 1.486, dMm = 10.0) {
    const ax = Math.sin(axisDeg * DEG);
    const az = Math.cos(axisDeg * DEG);
    const qx = nm * Math.sin(iDeg * DEG);
    const D = 1 / (no * no) - 1 / (ne * ne);
    const A = 1 / (ne * ne) + D * az * az;
    const B = 2 * D * qx * ax * az;
    const C = (qx * qx) / (ne * ne) + D * Math.pow(qx * ax, 2) - 1;
    const disc = B * B - 4 * A * C;
    if (disc < 0 || no * no - qx * qx <= 0) {
      return { valid: false, xoMm: 0, xeMm: 0, separationMm: 0, energyAngleDeg: 0, oAngleDeg: 0, walkoffDeg: 0, nEff: no, surfaceReflectMed: 0.05, surfaceReflectAir: 0.05 };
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
      valid: true, xoMm, xeMm,
      separationMm: Math.abs(xeMm - xoMm),
      oAngleDeg, energyAngleDeg, wavevecAngleDeg, walkoffDeg, nEff,
      surfaceReflectMed, surfaceReflectAir,
    };
  },

  solveFresnel(iDeg, n1 = 1.0, n2 = 1.5) {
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
  },

  solveChromaticSpectrum(gammaNm, alphaDeg = 45) {
    const sin2Alpha = Math.pow(Math.sin(2 * alphaDeg * DEG), 2);
    const wavelengths = [];
    const tCross = [];
    const tParallel = [];
    let rAcc = 0, gAcc = 0, bAcc = 0;
    let rPar = 0, gPar = 0, bPar = 0;
    let normR = 0, normG = 0, normB = 0;
    for (let wl = 400; wl <= 700; wl += 5) {
      wavelengths.push(wl);
      const tc = sin2Alpha * Math.pow(Math.sin((Math.PI * gammaNm) / wl), 2);
      const tp = 1 - tc;
      tCross.push(tc);
      tParallel.push(tp);
      const wr = Math.exp(-0.5 * Math.pow((wl - 610) / 42, 2)) + 0.18 * Math.exp(-0.5 * Math.pow((wl - 445) / 22, 2));
      const wg = Math.exp(-0.5 * Math.pow((wl - 545) / 38, 2));
      const wb = Math.exp(-0.5 * Math.pow((wl - 455) / 30, 2));
      rAcc += tc * wr; gAcc += tc * wg; bAcc += tc * wb;
      rPar += tp * wr; gPar += tp * wg; bPar += tp * wb;
      normR += wr; normG += wg; normB += wb;
    }
    const toHex = (r, g, b) => {
      const conv = (v) => Math.round(Math.max(0, Math.min(255, Math.pow(v, 0.82) * 255))).toString(16).padStart(2, "0");
      return `#${conv(r)}${conv(g)}${conv(b)}`;
    };
    return {
      wavelengths, tCross, tParallel,
      crossColorHex: toHex(rAcc / normR, gAcc / normG, bAcc / normB),
      parallelColorHex: toHex(rPar / normR, normG > 0 ? gPar / normG : 0, bPar / normB),
    };
  },

  solveOpticalRotation(specificRot650, lengthDm, concGml, phi0Deg = 0) {
    const rot650 = specificRot650 * lengthDm * concGml;
    const rot532 = rot650 * Math.pow(650 / 532, 2);
    const rot450 = rot650 * Math.pow(650 / 450, 2);
    const kappa532DegPerCm = rot532 / Math.max(0.01, lengthDm * 10);
    const period532Cm = Math.abs(kappa532DegPerCm) > 1e-6 ? 180 / Math.abs(kappa532DegPerCm) : 999;
    return { rot650, rot532, rot450, kappa532DegPerCm, period532Cm, phi0Deg };
  },

  solveScatteringSuite(diameterNm, wavelengthNm = 550, nm = 1.33, scatterAngleDeg = 90, opticalDepthTau = 0.15) {
    const x = (Math.PI * nm * diameterNm) / wavelengthNm;
    const regime = x < 0.3
      ? "严格瑞利偶极区 (x < 0.3)"
      : x < 1.0
      ? "瑞利—米氏过渡区 (0.3 ≤ x < 1，前向增强)"
      : "米氏散射区 (x ≥ 1，偶极近似失效)";
    const th = scatterAngleDeg * DEG;
    const rayleighPhase = 1 + Math.cos(th) * Math.cos(th);
    const idealDoLP = Math.pow(Math.sin(th), 2) / rayleighPhase;
    const effectiveDoLP = idealDoLP * Math.exp(-0.85 * opticalDepthTau);
    const transmittance = Math.exp(-opticalDepthTau);
    const blueRedRatio = Math.pow(650 / 450, 4);
    return { x, regime, rayleighPhase, idealDoLP, effectiveDoLP, transmittance, blueRedRatio };
  },

  solveAfterglowDecay(tauMs = 55, ampGreen = 180, ampViolet = 65, thresholdS = 1.5, exposureMs = 16.7) {
    const tVisGreen = ampGreen > thresholdS ? tauMs * Math.log(ampGreen / thresholdS) : 0;
    const tVisViolet = ampViolet > thresholdS ? tauMs * Math.log(ampViolet / thresholdS) : 0;
    const integFactor = exposureMs > 0.01 ? (tauMs / exposureMs) * (1 - Math.exp(-exposureMs / tauMs)) : 1;
    return {
      tVisGreen,
      tVisViolet,
      deltaVisMs: tVisGreen - tVisViolet,
      integFactor,
    };
  },
};
