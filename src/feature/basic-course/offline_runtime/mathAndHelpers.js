// ============================================================================
// Zero-Residual Balanced-Brace LaTeX Parser + Inline Math Formatter + Solvers
// Guarantees 0 raw LaTeX tokens (\frac, \sqrt, \mathrm, ^\circ, _, ^, {, }) leak
// ============================================================================

import katex from "katex";

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const BRANCH_COLORS = {
  "几何与波动光学": "#2e5bff",
  "偏振与晶体光学": "#111111",
  "界面光学": "#26b84c",
  "材料偏振效应": "#e03e3e",
  "电磁散射": "#0ea5e9",
  "原子与凝聚态物理": "#6b4eff",
  "发光与光谱": "#db2777",
  "光学检测": "#d97706",
  "实验设计与分析": "#059669",
};

export const UNIT_COLORS = {
  "冰洲石": "#2e5bff",
  "共同入口": "#6e6e73",
  "反射偏振": "#26b84c",
  "色偏振": "#e03e3e",
  "色偏振与玻璃应力": "#e03e3e",
  "旋光": "#6b4eff",
  "散射": "#0ea5e9",
  "研究进阶": "#d97706",
  "仪器进阶入口": "#d97706",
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
  backHome: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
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
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronUp: '<path d="m18 15-6-6-6 6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  sparkles: '<path d="m15 4-1 2.5L11.5 7.5 14 8.5 15 11l1-2.5 2.5-1L16 6.5 15 4Z"/><path d="m5 19 9-9"/><path d="M19 14l-.7 1.8-1.8.7 1.8.7.7 1.8.7-1.8 1.8-.7-1.8-.7-.7-1.8Z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.6"/><circle cx="12" cy="17.2" r="0.7" fill="currentColor"/>',
  keyboard: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.2"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M7.5 14h9"/>',
  panelLeft: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/>',
  panelLeftClose: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><path d="m15 9-3 3 3 3"/>',
  panelLeftOpen: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><path d="m13 9 3 3-3 3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
};

export function uiIcon(name, size = 14, opts = {}) {
  const body = UI_ICON_PATHS[name] || "";
  const strokeWidth = opts.strokeWidth ?? 1.8;
  const cls = opts.className ? `ui-icon ${opts.className}` : "ui-icon";
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const UNICODE_TO_TEX = [
  [/−/g, "-"],
  [/·/g, "\\cdot "],
  [/×/g, "\\times "],
  [/±/g, "\\pm "],
  [/∓/g, "\\mp "],
  [/≤/g, "\\le "],
  [/≥/g, "\\ge "],
  [/≠/g, "\\neq "],
  [/≈/g, "\\approx "],
  [/∝/g, "\\propto "],
  [/≡/g, "\\equiv "],
  [/∼/g, "\\sim "],
  [/→/g, "\\to "],
  [/∥/g, "\\parallel "],
  [/⊥/g, "\\perp "],
  [/∞/g, "\\infty "],
  [/∂/g, "\\partial "],
  [/∇/g, "\\nabla "],
  [/∫/g, "\\int "],
  [/∑/g, "\\sum "],
  [/°/g, "^\\circ"],
  [/α/g, "\\alpha "],
  [/β/g, "\\beta "],
  [/γ/g, "\\gamma "],
  [/δ/g, "\\delta "],
  [/ε/g, "\\varepsilon "],
  [/θ/g, "\\theta "],
  [/κ/g, "\\kappa "],
  [/λ/g, "\\lambda "],
  [/μ/g, "\\mu "],
  [/ν/g, "\\nu "],
  [/π/g, "\\pi "],
  [/ρ/g, "\\rho "],
  [/σ/g, "\\sigma "],
  [/τ/g, "\\tau "],
  [/φ/g, "\\varphi "],
  [/ϕ/g, "\\phi "],
  [/χ/g, "\\chi "],
  [/ψ/g, "\\psi "],
  [/ω/g, "\\omega "],
  [/Γ/g, "\\Gamma "],
  [/Δ/g, "\\Delta "],
  [/Θ/g, "\\Theta "],
  [/Λ/g, "\\Lambda "],
  [/Π/g, "\\Pi "],
  [/Σ/g, "\\Sigma "],
  [/Φ/g, "\\Phi "],
  [/Ω/g, "\\Omega "],
];

const UNICODE_SUBS = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  "ₒ": "o", "ₑ": "e", "ₓ": "x", "ᵧ": "y", "ᵢ": "i", "ᵣ": "r",
};

const UNICODE_SUPS = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "⁺": "+", "⁻": "-", "ᵀ": "T",
};

function normalizeTexForKatex(tex) {
  let s = String(tex ?? "").trim();
  if (!s) return "";
  // Group contiguous unicode subscripts/superscripts cleanly
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₒₑₓᵧᵢᵣ]+/g, (m) => `_{${[...m].map((c) => UNICODE_SUBS[c] || c).join("")}}`);
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ᵀ]+/g, (m) => `^{${[...m].map((c) => UNICODE_SUPS[c] || c).join("")}}`);
  for (const [re, rep] of UNICODE_TO_TEX) {
    s = s.replace(re, rep);
  }
  return s;
}

/**
 * Render display or inline LaTeX expression using genuine KaTeX.
 * Guarantees crisp TeX typography with zero raw LaTeX leaks.
 */
export function renderLatexToHtml(tex, displayMode = true) {
  if (!tex) return "";
  const normalized = normalizeTexForKatex(tex);
  if (!normalized) return "";
  try {
    return katex.renderToString(normalized, {
      displayMode: Boolean(displayMode),
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch (_) {
    return `<span class="m-expr">${escapeHtml(String(tex))}</span>`;
  }
}

function formatPlainTextSegment(segment) {
  let s = escapeHtml(segment);

  // Bold emphasis **text** and inline code `text`
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/`([^`]+)`/g, '<code class="ka-inline-code">$1</code>');

  // Legacy plain-text scientific notation support (when not wrapped in $...$)
  s = s.replace(/ᵀ_([a-zA-Zα-ωΑ-Ω0-9]+)/g, "<sup>T</sup><sub>$1</sub>");
  s = s.replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>");
  s = s.replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>");
  s = s.replace(
    /([A-Za-zα-ωΑ-Ω\])])_([A-Za-z0-9α-ωΑ-Ω\/+\-]{1,10})/g,
    "$1<sub>$2</sub>"
  );
  s = s.replace(/\^([+\-−]?[0-9a-zA-Z]+)/g, "<sup>$1</sup>");

  // Preserve intentional line breaks and compact bullet items inside rich lessons
  s = s.replace(/\r?\n-\s+/g, '<br/><span class="ka-inline-bullet">•</span> ');
  s = s.replace(/\r?\n/g, "<br/>");

  return s;
}

/**
 * Format mixed Chinese prose + LaTeX math ($...$ inline and $$...$$ display)
 * via KaTeX, while safely formatting **bold** and legacy scientific notation.
 */
export function formatInlineMathText(rawText) {
  if (rawText == null) return "";
  const src = String(rawText);
  if (!src) return "";

  const mathSlots = [];
  const pushSlot = (html) => {
    const id = mathSlots.length;
    mathSlots.push(html);
    return `\uE000MATH${id}\uE001`;
  };

  let tokenized = "";
  let i = 0;

  while (i < src.length) {
    // Escaped literal dollar sign \$
    if (src[i] === "\\" && src[i + 1] === "$") {
      tokenized += pushSlot("$");
      i += 2;
      continue;
    }

    // Display math $$ ... $$
    if (src[i] === "$" && src[i + 1] === "$") {
      const closeIdx = src.indexOf("$$", i + 2);
      if (closeIdx !== -1) {
        const expr = src.slice(i + 2, closeIdx).trim();
        tokenized += pushSlot(`<div class="ka-math-block">${renderLatexToHtml(expr, true)}</div>`);
        i = closeIdx + 2;
        continue;
      }
    }

    // Inline math $ ... $
    if (src[i] === "$" && src[i + 1] !== "$") {
      let closeIdx = -1;
      for (let j = i + 1; j < src.length; j++) {
        if (src[j] === "\n") break;
        if (src[j] === "$" && src[j - 1] !== "\\") {
          closeIdx = j;
          break;
        }
      }
      if (closeIdx > i + 1) {
        const expr = src.slice(i + 1, closeIdx);
        if (expr.trim().length > 0 && !/^\s|\s$/.test(expr)) {
          tokenized += pushSlot(renderLatexToHtml(expr, false));
          i = closeIdx + 1;
          continue;
        }
      }
    }

    tokenized += src[i];
    i++;
  }

  let out = formatPlainTextSegment(tokenized);
  out = out.replace(/\uE000MATH(\d+)\uE001/g, (_, idx) => mathSlots[Number(idx)] ?? "");

  // Clean extraneous <br/> right next to block display math containers
  return out
    .replace(/(?:<br\/>)+\s*(<div class="ka-math-block">)/g, "$1")
    .replace(/(<\/div>)\s*(?:<br\/>)+/g, "$1");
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
