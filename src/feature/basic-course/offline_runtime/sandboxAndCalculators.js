// ============================================================================
// Tab 3: Flagship 4D Calcite Optical Sandbox + All 12 Quantitative Calculators
// ============================================================================

import { DEG, PhysicsSolvers, escapeHtml, formatInlineMathText, renderLatexToHtml, uiIcon } from "./mathAndHelpers.js";

export function renderSandboxAndCalcTab(data, state) {
  const isBeginner = state.audience === "beginner";
  let activeCalcId = state.activeCalculatorId || (isBeginner ? "C02" : "C04");
  if (isBeginner && activeCalcId === "C04" && !state._userPickedCalc) {
    activeCalcId = "C02";
  }
  const calcFamFilter = state.calcFamilyFilter || "ALL";
  const filteredCalcs =
    calcFamFilter === "ALL"
      ? data.calculators
      : data.calculators.filter((c) => c.family === calcFamFilter);

  const primaryCalcs = isBeginner ? filteredCalcs.filter((c) => c.isHsFeatured) : filteredCalcs;
  const advancedCalcs = isBeginner ? filteredCalcs.filter((c) => !c.isHsFeatured) : [];

  return `
    <div class="bc-container">
      <!-- Top Flagship Darkroom Optical Bench: Calcite 4D + Guided Missions in HS Mode -->
      <div class="optics-stage" style="margin-bottom:32px" id="calcite-sandbox-root">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:16px">
          <div>
            <div style="font-family:var(--font-mono);font-size:12px;color:#38d1a7;font-weight:500;letter-spacing:0.03em;margin-bottom:5px">
              ${
                isBeginner
                  ? "中学互动光学暗室 · 旋转冰洲石、水浸消散射与红光余晖观察"
                  : "本科四维光学推演台 · 空间 × 偏振 × 光谱 × 时间与规范化对照光路"
              }
            </div>
            <h2 style="margin:0;font-size:21px;font-weight:600;color:#edf7f5;letter-spacing:-0.015em">
              ${isBeginner ? "冰洲石虚拟实验台（按下方 3 步动手观察）" : "冰洲石动态实验与规范化光路推演沙盘"}
            </h2>
          </div>

          <!-- 3 Optical Path Topologies Switcher -->
          <div class="optics-seg-bar">
            <button class="sb-topo-btn" data-topo="standard">
              ${isBeginner ? "基础实验光路" : "① 单池四维标准光路"}
            </button>
            <button class="sb-topo-btn" data-topo="series-temp">
              ${isBeginner ? "冷热同框对比光路" : "② 双温池串联对照光路 (T₁ ∥ T₂)"}
            </button>
            ${
              !isBeginner
                ? `<button class="sb-topo-btn" data-topo="parallel-wl">
                     ③ 多波长并联 + DLP 快门同步光路
                   </button>`
                : ""
            }
          </div>
        </div>

        ${
          isBeginner
            ? `
          <!-- 3-Step Guided Interactive Missions for High-School / First-Time Students -->
          <div class="sb-mission-bar">
            <span style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:#a7ead7">
              ${uiIcon("target", 14)} 3 步闯关观察（依次点击看光路变化）：
            </span>
            <div style="display:flex;flex-wrap:wrap;gap:7px">
              <button class="sb-mission-btn" data-sb-mission="1">
                第 1 步：空气打红光（散射雾 + 分两束）
              </button>
              <button class="sb-mission-btn" data-sb-mission="2">
                第 2 步：泡进清水（毛面散射立即减弱）
              </button>
              <button class="sb-mission-btn sb-mission-btn--primary" data-sb-mission="3">
                第 3 步：换绿光并断电（4 束红光与 260ms 余晖）
              </button>
            </div>
          </div>
        `
            : ""
        }

        <!-- Live SVG Optical Bench + End-Screen & Decay Readout -->
        <div style="display:grid;grid-template-columns:1.55fr 0.85fr;gap:14px;margin-bottom:14px" class="bc-hero-grid">
          <div style="background:#070c0e;border:1px solid rgba(214,232,228,0.12);border-radius:14px;padding:12px;position:relative;min-height:330px;display:flex;flex-direction:column;justify-content:space-between">
            <div id="sb-svg-stage" style="width:100%;height:285px"></div>
            <div id="sb-stage-caption" style="font-size:12px;color:#93aba5;padding:6px 6px 2px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-variant-numeric:tabular-nums"></div>
          </div>

          <!-- Right Readout: 2D Spot Screen + Millisecond Afterglow Oscilloscope -->
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="optics-control-card" style="flex:1;display:flex;gap:14px;align-items:center">
              <div id="sb-spot-screen" style="width:136px;height:136px;flex-shrink:0;background:#060a0c;border:1px solid rgba(214,232,228,0.14);border-radius:12px"></div>
              <div style="min-width:0;flex:1">
                <div style="font-size:12px;font-weight:600;color:#38d1a7;margin-bottom:5px">出射屏 / 侧视偏振图像</div>
                <div id="sb-spot-metrics" style="font-size:12px;color:#c7dcd6;line-height:1.6;font-variant-numeric:tabular-nums"></div>
              </div>
            </div>

            <div class="optics-control-card" style="flex:1">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                <span style="font-size:12px;font-weight:600;color:#e9b975">关光瞬态余晖与快门采样窗口</span>
                <button id="sb-cut-laser-btn" style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:7px;border:1px solid rgba(233,185,117,0.55);background:rgba(233,185,117,0.12);color:#f9deb3;font-size:12px;font-weight:500;cursor:pointer">
                  ${uiIcon("zap", 12)} 切断激光看 260ms 余晖衰减
                </button>
              </div>
              <div id="sb-decay-svg" style="width:100%;height:112px"></div>
            </div>
          </div>
        </div>

        <!-- Unified Darkroom Instrument Console Deck -->
        <div class="optics-console-deck">
          <div class="optics-console-cell">
            <div style="font-size:12px;font-weight:600;margin-bottom:9px;color:#dcebe7">1. 激发光源波长与环境介质</div>
            <div style="display:flex;gap:5px;margin-bottom:8px">
              <button class="sb-wl-btn" data-wl="650">650nm 红</button>
              <button class="sb-wl-btn" data-wl="532">532nm 绿</button>
              <button class="sb-wl-btn" data-wl="405">405nm 紫</button>
            </div>
            <div style="display:flex;gap:6px">
              <button class="sb-env-btn" data-env="air">空气裸放 (1.00)</button>
              <button class="sb-env-btn" data-env="water">水浸匹配 (1.33)</button>
            </div>
          </div>

          <div class="optics-console-cell">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;color:#c7dcd6">
              <span>2. 旋转冰洲石方位角 φ</span>
              <strong id="sb-val-rot" style="font-family:var(--font-mono);color:#38d1a7;font-variant-numeric:tabular-nums">35°</strong>
            </div>
            <input type="range" id="sb-sl-rot" class="pc-slider" min="0" max="360" step="1" value="35" style="margin-bottom:13px" />

            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;color:#c7dcd6">
              <span>激光入射倾角 i</span>
              <strong id="sb-val-inc" style="font-family:var(--font-mono);color:#38d1a7;font-variant-numeric:tabular-nums">14°</strong>
            </div>
            <input type="range" id="sb-sl-inc" class="pc-slider" min="-28" max="28" step="1" value="14" />
          </div>

          <div class="optics-console-cell">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;color:#c7dcd6">
              <span>3. 起偏器方向 α</span>
              <strong id="sb-val-pol" style="font-family:var(--font-mono);color:#e9c46a;font-variant-numeric:tabular-nums">45°</strong>
            </div>
            <input type="range" id="sb-sl-pol" class="pc-slider" min="0" max="180" step="1" value="45" style="margin-bottom:13px" />

            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;color:#c7dcd6">
              <span>检偏器旋转角 β</span>
              <strong id="sb-val-ana" style="font-family:var(--font-mono);color:#e9c46a;font-variant-numeric:tabular-nums">25°</strong>
            </div>
            <input type="range" id="sb-sl-ana" class="pc-slider" min="0" max="180" step="1" value="25" />
          </div>

          <div class="optics-console-cell">
            <div style="font-size:12px;font-weight:600;margin-bottom:7px;color:#dcebe7">4. 手机帧率 / DLP 液晶快门改造</div>
            <select id="sb-sel-shutter" style="width:100%;padding:7px 9px;border-radius:8px;background:#081013;color:#edf7f5;border:1px solid rgba(214,232,228,0.2);font-size:12px;margin-bottom:8px">
              <option value="30">普通录像 30fps (曝光 ~33ms · 跨关光零点模糊)</option>
              <option value="240">手机慢动作 240fps (曝光 ~4.2ms)</option>
              <option value="960" selected>旧旗舰 960fps + 70元DLP液晶眼镜快门 (推荐DIY)</option>
              <option value="7680">7680fps 超高速模式 / 光电二极管+示波器</option>
            </select>
            <div style="font-size:12px;color:#8fa8a2;line-height:1.5">
              注：演示参数用于阐明光路设计与仪器响应原理，不替代实测寿命。
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Section: Stage-Tailored Simulators & Quantitative Calculators -->
      <section id="calculators-suite-anchor">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">${
              isBeginner ? "拖动滑块观察偏振规律" : "全课程 12 组定量物理计算与动态曲线台"
            }</h2>
            <p class="pc-subtitle">${
              isBeginner ? "精选 6 组中学核心直观模拟器，实时观察角度、折射率与光强变化" : "涵盖 C01–C12 双折射、菲涅耳反射、色偏振、旋光色散与余晖拟合模型"
            }</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${["ALL", "冰洲石", "共同入口", "反射偏振", "色偏振", "旋光", "散射"]
              .map(
                (f) => `
              <button class="pc-btn-secondary pc-btn-sm ${calcFamFilter === f ? "is-active" : ""}" data-calc-fam="${f}">
                ${f === "ALL" ? (isBeginner ? "全部主题" : "全部 (12)") : f}
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="studio-split-panel">
          <!-- Left List of Simulators (Unified Split Sidebar Rail) -->
          <div class="studio-split-rail">
            ${primaryCalcs
              .map((c) => {
                const dispT = isBeginner && c.hsTitle ? c.hsTitle : c.title;
                return `
                  <div class="calc-rail-item ${c.id === activeCalcId ? "is-active" : ""}" data-pick-calc="${c.id}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px">
                      <span style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-jade-teal)">${c.code} · ${escapeHtml(c.family)}</span>
                      <span class="pc-badge ${isBeginner ? "pc-badge-stars-2" : c.isFlagship ? "pc-badge-stars-3" : ""}">${
                  isBeginner ? "直观模拟" : c.isFlagship ? "核心" : "定量"
                }</span>
                    </div>
                    <div style="font-weight:500;font-size:13.5px;line-height:1.4;color:var(--clay-ink)">${escapeHtml(dispT)}</div>
                  </div>
                `;
              })
              .join("")}

            ${
              advancedCalcs.length
                ? `<div style="margin-top:8px;padding:4px 4px 0">
                     <details class="ui-disclosure ui-disclosure--flush" ${advancedCalcs.some((x) => x.id === activeCalcId) ? "open" : ""}>
                       <summary style="font-size:12.5px;color:var(--clay-body)">
                         展开另外 ${advancedCalcs.length} 个大学选学计算器
                       </summary>
                       <div style="padding:6px 0 2px">
                         ${advancedCalcs
                           .map(
                             (c) => `
                           <div class="calc-rail-item ${c.id === activeCalcId ? "is-active" : ""}" data-pick-calc="${c.id}">
                             <div style="font-family:var(--font-mono);font-size:12px;font-weight:500;color:var(--clay-muted)">${c.code} · 大学选学</div>
                             <div style="font-weight:500;font-size:13px;margin-top:2px;color:var(--clay-ink)">${escapeHtml(c.hsTitle || c.title)}</div>
                           </div>
                         `
                           )
                           .join("")}
                       </div>
                     </details>
                   </div>`
                : ""
            }
          </div>

          <!-- Right Interactive Calculator Stage -->
          <div class="studio-split-stage" id="active-calc-panel"></div>
        </div>
      </section>
    </div>
  `;
}

/**
 * Mount interactive controllers for both the 4D Calcite Optical Sandbox and the active Calculator
 */
export function bindSandboxAndCalculators(rootEl, data, state, actions) {
  // 1. Setup 4D Calcite Optical Sandbox
  const sandboxEl = rootEl.querySelector("#calcite-sandbox-root");
  if (sandboxEl) {
    const sb = {
      topo: "standard", // 'standard' | 'series-temp' | 'parallel-wl'
      wl: 532,
      env: "water",
      rotDeg: 35,
      incDeg: 14,
      polDeg: 45,
      anaDeg: 25,
      fps: 960,
      laserOff: false,
      offElapsedMs: 0,
      rafId: null,
      lastTs: 0,
    };

    const svgStage = sandboxEl.querySelector("#sb-svg-stage");
    const captionEl = sandboxEl.querySelector("#sb-stage-caption");
    const spotScreen = sandboxEl.querySelector("#sb-spot-screen");
    const spotMetrics = sandboxEl.querySelector("#sb-spot-metrics");
    const decaySvg = sandboxEl.querySelector("#sb-decay-svg");
    const cutBtn = sandboxEl.querySelector("#sb-cut-laser-btn");

    const syncButtons = () => {
      sandboxEl.querySelectorAll(".sb-topo-btn").forEach((b) => {
        const on = b.getAttribute("data-topo") === sb.topo;
        b.classList.toggle("is-active", on);
        b.style.background = on ? "#38d1a7" : "transparent";
        b.style.color = on ? "#071214" : "#b8cdc7";
        b.style.fontWeight = on ? "600" : "500";
      });
      sandboxEl.querySelectorAll(".sb-wl-btn").forEach((b) => {
        const w = Number(b.getAttribute("data-wl"));
        const on = w === sb.wl;
        const borderC = w === 650 ? "rgba(239,68,68,0.58)" : w === 532 ? "rgba(34,197,94,0.58)" : "rgba(168,85,247,0.58)";
        const fillC = w === 650 ? "#dc2626" : w === 532 ? "#16a34a" : "#7e22ce";
        b.style.borderColor = on ? fillC : borderC;
        b.style.background = on ? fillC : "rgba(255,255,255,0.03)";
        b.style.color = on ? "#ffffff" : "#d3e4df";
        b.style.fontWeight = on ? "600" : "500";
      });
      sandboxEl.querySelectorAll(".sb-env-btn").forEach((b) => {
        const on = b.getAttribute("data-env") === sb.env;
        b.style.borderColor = on ? "#38d1a7" : "rgba(214,232,228,0.22)";
        b.style.background = on ? "rgba(56,209,167,0.2)" : "rgba(255,255,255,0.03)";
        b.style.color = on ? "#a9f4dc" : "#c7dcd6";
        b.style.fontWeight = on ? "600" : "500";
      });
    };

    const drawSandbox = () => {
      syncButtons();
      const nm = sb.env === "water" ? 1.33 : 1.0;
      const ray = PhysicsSolvers.solveUniaxialCrystalRay(sb.incDeg, 45, nm, 1.658, 1.486, 14);
      const malus = PhysicsSolvers.solveMalusDualBeam(sb.anaDeg, sb.rotDeg, 100, 2);

      // Compute afterglow factor if laser was cut
      const tau = 58; // teaching model ms
      const initAmp = sb.wl === 532 ? 190 : sb.wl === 405 ? 72 : 0;
      const decayFactor = !sb.laserOff ? 1.0 : Math.exp(-sb.offElapsedMs / tau);
      const beamOnAlpha = sb.laserOff ? 0.04 : 0.92;
      const fluorAlpha = initAmp > 0 ? Math.min(0.95, (initAmp / 190) * decayFactor) : 0;

      const beamHex = sb.wl === 650 ? "#ef4444" : sb.wl === 532 ? "#22c55e" : "#a855f7";

      if (sb.topo === "standard") {
        const scatterHalo = sb.env === "air" ? 0.48 : 0.08;
        const yIn = 142 - sb.incDeg * 1.1;
        const yO = 142 + ray.xoMm * 3.8;
        const yE = 142 + ray.xeMm * 3.8 - 18 * Math.sin(sb.rotDeg * DEG);

        svgStage.innerHTML = `
          <svg viewBox="0 0 680 280" width="100%" height="100%">
            <defs>
              <filter id="glow"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <!-- Optical rail -->
            <line x1="24" y1="252" x2="656" y2="252" stroke="#334155" stroke-width="4" />
            <text x="30" y="24" fill="#94a3b8" font-size="11.5" font-weight="600">规范化单池光路：激光源 → 起偏器 P → ${
              sb.env === "water" ? "纯水折射率匹配槽 + 冰洲石" : "空气中裸放冰洲石"
            } → 检偏器 A → DLP快门与探测器</text>

            <!-- Laser Emitter -->
            <rect x="26" y="${yIn - 14}" width="68" height="28" rx="6" fill="#1e293b" stroke="${beamHex}" stroke-width="1.6" />
            <text x="60" y="${yIn + 4}" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700">${sb.wl}nm</text>

            <!-- Polarizer P -->
            <rect x="138" y="88" width="10" height="108" rx="4" fill="#334155" stroke="#e9c46a" stroke-width="1.4" />
            <text x="143" y="78" text-anchor="middle" fill="#e9c46a" font-size="10.5">起偏 ${sb.polDeg}°</text>

            <!-- Water Cuvette (if water) -->
            ${
              sb.env === "water"
                ? `<rect x="232" y="68" width="176" height="152" rx="10" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="5 3" />
                   <text x="320" y="52" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="600">纯水折射率匹配池 (n=1.33 · 抑制散射)</text>`
                : `<text x="320" y="52" text-anchor="middle" fill="#f87171" font-size="11" font-weight="600">空气界面 (Δn大 · 粗糙面强散射眩光)</text>`
            }

            <!-- Water impurity faint cyan glow under 405nm -->
            ${
              sb.env === "water" && sb.wl === 405 && !sb.laserOff
                ? `<line x1="234" y1="${yIn}" x2="406" y2="${yIn}" stroke="#22d3ee" stroke-width="9" stroke-opacity="0.28" filter="url(#glow)" />
                   <text x="320" y="236" text-anchor="middle" fill="#22d3ee" font-size="10.5">405nm 激发水体微量杂质额外荧光</text>`
                : ""
            }

            <!-- Calcite Rhombohedron -->
            <polygon points="268,82 372,74 358,202 254,210" fill="rgba(226,232,240,0.14)" stroke="#cbd5e1" stroke-width="2" />
            <line x1="275" y1="196" x2="352" y2="92" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 3" />
            <text x="314" y="102" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-weight="700">冰洲石 (φ=${sb.rotDeg}°)</text>

            <!-- Surface Scattering Halo at Entry -->
            <circle cx="262" cy="${yIn}" r="${sb.env === "air" ? 24 : 9}" fill="${beamHex}" fill-opacity="${
              sb.laserOff ? 0 : scatterHalo
            }" filter="url(#glow)" />

            <!-- Incident Laser Beam -->
            <line x1="94" y1="${yIn}" x2="262" y2="${yIn}" stroke="${beamHex}" stroke-width="3.4" stroke-opacity="${beamOnAlpha}" filter="url(#glow)" />

            <!-- Split o-ray and e-ray inside & exiting crystal -->
            <line x1="262" y1="${yIn}" x2="365" y2="${yO}" stroke="${beamHex}" stroke-width="2.6" stroke-opacity="${beamOnAlpha}" />
            <line x1="262" y1="${yIn}" x2="365" y2="${yE}" stroke="${beamHex}" stroke-width="2.6" stroke-opacity="${beamOnAlpha}" stroke-dasharray="5 2" />

            <!-- 4 Red Luminescence Channels when excited by 532nm or 405nm! -->
            ${
              fluorAlpha > 0.015
                ? `
              <g filter="url(#glow)">
                <line x1="266" y1="${yIn}" x2="505" y2="${yO - 7}" stroke="#ff3b30" stroke-width="3.2" stroke-opacity="${
                  fluorAlpha * (malus.io / 102)
                }" />
                <line x1="266" y1="${yIn}" x2="505" y2="${yO + 7}" stroke="#ff6b5a" stroke-width="2.6" stroke-opacity="${
                  fluorAlpha * (malus.ie / 102)
                }" />
                <line x1="266" y1="${yIn}" x2="505" y2="${yE - 7}" stroke="#ff3b30" stroke-width="3.2" stroke-opacity="${
                  fluorAlpha * (malus.io / 102)
                }" />
                <line x1="266" y1="${yIn}" x2="505" y2="${yE + 7}" stroke="#ff6b5a" stroke-width="2.6" stroke-opacity="${
                  fluorAlpha * (malus.ie / 102)
                }" />
              </g>
              <text x="444" y="242" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="600">
                ${sb.laserOff ? `余晖衰减中 t = ${sb.offElapsedMs.toFixed(0)} ms` : "四束正交偏振红光荧光通道"}
              </text>
            `
                : ""
            }

            <!-- Transmitted Laser Beams to Analyzer & Screen -->
            <line x1="365" y1="${yO}" x2="625" y2="${yO}" stroke="${beamHex}" stroke-width="2.4" stroke-opacity="${
              beamOnAlpha * (malus.io / 102)
            }" />
            <line x1="365" y1="${yE}" x2="625" y2="${yE}" stroke="${beamHex}" stroke-width="2.4" stroke-opacity="${
              beamOnAlpha * (malus.ie / 102)
            }" />

            <!-- Analyzer A -->
            <rect x="505" y="76" width="10" height="132" rx="4" fill="#334155" stroke="#38d1a7" stroke-width="1.5" />
            <text x="510" y="66" text-anchor="middle" fill="#38d1a7" font-size="10.5">检偏 ${sb.anaDeg}°</text>

            <!-- DLP Shutter + Phone Camera -->
            <rect x="568" y="84" width="12" height="116" rx="3" fill="#1e1b4b" stroke="#a78bfa" stroke-width="1.4" />
            <text x="574" y="216" text-anchor="middle" fill="#c4b5fd" font-size="10">DLP快门</text>
            <rect x="625" y="74" width="22" height="136" rx="5" fill="#0f172a" stroke="#94a3b8" stroke-width="1.6" />
            <text x="636" y="226" text-anchor="middle" fill="#e2e8f0" font-size="10">${sb.fps}fps</text>
          </svg>
        `;
        captionEl.innerHTML = `
          <span>本征双折射间距 |x<sub>e</sub> − x<sub>o</sub>| = <strong style="color:#38d1a7">${ray.separationMm.toFixed(2)} mm</strong>（走离角 ${ray.walkoffDeg.toFixed(2)}°）</span>
          <span>界面单次反射率：空气 ${(ray.surfaceReflectAir * 100).toFixed(1)}% → 当前 <strong style="color:#38bdf8">${(ray.surfaceReflectMed * 100).toFixed(2)}%</strong></span>
        `;
      } else if (sb.topo === "series-temp") {
        // Dual-temperature series standardized bench (Teacher Ma's proud design!)
        svgStage.innerHTML = `
          <svg viewBox="0 0 680 280" width="100%" height="100%">
            <line x1="24" y1="252" x2="656" y2="252" stroke="#334155" stroke-width="4" />
            <text x="30" y="24" fill="#38d1a7" font-size="12" font-weight="700">
              马老师规范化光路①：双温水浴串联同框测温法（避免单块先后扔热水炸裂 & 彻底消除功率/关光零点漂移！）
            </text>
            <rect x="28" y="126" width="66" height="28" rx="6" fill="#1e293b" stroke="#22c55e" stroke-width="1.6" />
            <text x="61" y="144" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">532nm</text>

            <!-- Cell 1: T1 = 22C -->
            <rect x="148" y="74" width="156" height="132" rx="12" fill="rgba(56,189,248,0.13)" stroke="#38bdf8" stroke-width="1.6" />
            <text x="226" y="64" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="700">恒温水池 #1 (T₁ = 22°C 室温基准)</text>
            <polygon points="186,92 268,86 258,188 176,194" fill="rgba(255,255,255,0.14)" stroke="#cbd5e1" stroke-width="1.8" />

            <!-- Cell 2: T2 = 68C -->
            <rect x="352" y="74" width="156" height="132" rx="12" fill="rgba(251,146,60,0.14)" stroke="#fb923c" stroke-width="1.6" />
            <text x="430" y="64" text-anchor="middle" fill="#fdba74" font-size="11.5" font-weight="700">恒温水池 #2 (T₂ = 68°C 受控升温)</text>
            <polygon points="390,92 472,86 462,188 380,194" fill="rgba(255,255,255,0.14)" stroke="#cbd5e1" stroke-width="1.8" />

            <!-- Shared Laser + Simultaneous Side-View Red Afterglow -->
            <line x1="94" y1="140" x2="545" y2="140" stroke="#22c55e" stroke-width="3" stroke-opacity="${beamOnAlpha}" />
            <line x1="184" y1="138" x2="262" y2="132" stroke="#ff3b30" stroke-width="5" stroke-opacity="${Math.max(0.12, fluorAlpha)}" />
            <line x1="388" y1="138" x2="466" y2="132" stroke="#ff3b30" stroke-width="5" stroke-opacity="${Math.max(0.12, fluorAlpha * 0.96)}" />

            <!-- Top/Side Shared High-speed Phone Camera -->
            <rect x="256" y="216" width="148" height="26" rx="7" fill="#0f172a" stroke="#e9c46a" stroke-width="1.4" />
            <text x="330" y="233" text-anchor="middle" fill="#fde68a" font-size="10.5" font-weight="600">同一画面双 ROI 同步采集</text>
          </svg>
        `;
        captionEl.innerHTML = `
          <span>核心优势：<strong style="color:#e9c46a">同一束激光、同一次快门关断、同一帧传感器曝光</strong>，直接差分比较 T₁ 与 T₂ 余晖曲线！</span>
        `;
      } else {
        // Multi-wavelength parallel synchronized bench
        svgStage.innerHTML = `
          <svg viewBox="0 0 680 280" width="100%" height="100%">
            <line x1="24" y1="252" x2="656" y2="252" stroke="#334155" stroke-width="4" />
            <text x="30" y="24" fill="#c084fc" font-size="12" font-weight="700">
              马老师规范化光路②：绿光(532nm) ∥ 紫光(405nm) 并联共用快门光路（判别“紫光余晖短100ms”源于亮度阈值还是多能级通道）
            </text>

            <rect x="28" y="88" width="68" height="26" rx="6" fill="#1e293b" stroke="#22c55e" stroke-width="1.6" />
            <text x="62" y="105" text-anchor="middle" fill="#86efac" font-size="10.5" font-weight="700">532nm 绿</text>

            <rect x="28" y="166" width="68" height="26" rx="6" fill="#1e293b" stroke="#a855f7" stroke-width="1.6" />
            <text x="62" y="183" text-anchor="middle" fill="#d8b4fe" font-size="10.5" font-weight="700">405nm 紫</text>

            <!-- Shared Mechanical / DLP Chopper -->
            <rect x="156" y="70" width="14" height="142" rx="4" fill="#312e81" stroke="#a78bfa" stroke-width="1.8" />
            <text x="163" y="58" text-anchor="middle" fill="#c4b5fd" font-size="10.5" font-weight="700">共用同步斩波/DLP光阀</text>

            <!-- Shared Water Cuvette & Large Calcite Crystal -->
            <rect x="250" y="64" width="210" height="156" rx="12" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.5" />
            <polygon points="292,76 420,70 406,208 278,212" fill="rgba(255,255,255,0.14)" stroke="#cbd5e1" stroke-width="2" />
            <text x="352" y="145" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">同一块冰洲石不同高度并行穿过</text>

            <!-- Parallel Beams & Red Afterglows -->
            <line x1="96" y1="101" x2="540" y2="101" stroke="#22c55e" stroke-width="2.8" stroke-opacity="${beamOnAlpha}" />
            <line x1="96" y1="179" x2="540" y2="179" stroke="#a855f7" stroke-width="2.8" stroke-opacity="${beamOnAlpha}" />

            <line x1="290" y1="101" x2="412" y2="96" stroke="#ff3b30" stroke-width="5.5" stroke-opacity="${
              !sb.laserOff ? 0.92 : Math.exp(-sb.offElapsedMs / 58)
            }" />
            <line x1="290" y1="179" x2="412" y2="174" stroke="#ff3b30" stroke-width="5.5" stroke-opacity="${
              !sb.laserOff ? 0.55 : 0.55 * Math.exp(-sb.offElapsedMs / 58)
            }" />

            <rect x="556" y="76" width="76" height="130" rx="10" fill="#0f172a" stroke="#38d1a7" stroke-width="1.5" />
            <text x="594" y="136" text-anchor="middle" fill="#38d1a7" font-size="10.5" font-weight="700">窄带滤光片</text>
            <text x="594" y="154" text-anchor="middle" fill="#cbd5e1" font-size="10">+ 高速探测</text>
          </svg>
        `;
        captionEl.innerHTML = `
          <span>直接衔接候选新芽 <strong style="color:#38d1a7">G1（谱窗分辨衰减曲线）</strong>：严格对齐关断零点并调节光强使起始幅度一致，检验真实动力学！</span>
        `;
      }

      // Draw 2D Spot Screen (o-spot stationary at center, e-spot orbits as crystal rotates!)
      const orbitR = Math.min(38, 12 + ray.separationMm * 14);
      const ex = 68 + orbitR * Math.cos(sb.rotDeg * DEG);
      const ey = 68 + orbitR * Math.sin(sb.rotDeg * DEG);
      const oAlpha = Math.max(0.08, (malus.io / 102) * (sb.laserOff ? fluorAlpha : 1));
      const eAlpha = Math.max(0.08, (malus.ie / 102) * (sb.laserOff ? fluorAlpha : 1));
      const spotColor = sb.laserOff || sb.wl !== 650 ? (sb.laserOff ? "#ff3b30" : beamHex) : "#ef4444";

      spotScreen.innerHTML = `
        <svg viewBox="0 0 136 136" width="100%" height="100%">
          <circle cx="68" cy="68" r="${orbitR}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-dasharray="3 3" />
          <line x1="68" y1="8" x2="68" y2="128" stroke="rgba(255,255,255,0.06)" />
          <line x1="8" y1="68" x2="128" y2="68" stroke="rgba(255,255,255,0.06)" />
          <!-- Stationary o-ray spot -->
          <circle cx="68" cy="68" r="8.5" fill="${spotColor}" fill-opacity="${oAlpha}" />
          <text x="68" y="54" text-anchor="middle" fill="#cbd5e1" font-size="9.5">o光(不动)</text>
          <!-- Orbiting e-ray spot -->
          <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="8.5" fill="${spotColor}" fill-opacity="${eAlpha}" />
          <text x="${ex.toFixed(1)}" y="${(ey + 18).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="9.5">e光(绕转)</text>
        </svg>
      `;

      spotMetrics.innerHTML = `
        <div>• <strong>o 光相对强度：</strong>${malus.io.toFixed(1)}%</div>
        <div>• <strong>e 光相对强度：</strong>${malus.ie.toFixed(1)}%</div>
        <div>• <strong>四束红光机制：</strong>${
          sb.wl === 650
            ? "650nm 光子能量不足激发红光，仅双折射分两束"
            : "入射分 o/e 两路 × 发射正交检偏 = 4 路红光"
        }</div>
      `;

      // Draw Afterglow Decay & Camera Frame Sampling Mini-Plot
      const decayInfo = PhysicsSolvers.solveAfterglowDecay(58, 190, 72, 1.5, 1000 / sb.fps);
      const ptsG = [];
      const ptsV = [];
      for (let t = 0; t <= 320; t += 10) {
        const x = 28 + (t / 320) * 260;
        const yg = 92 - Math.min(1, Math.log(1 + 190 * Math.exp(-t / 58)) / Math.log(191)) * 76;
        const yv = 92 - Math.min(1, Math.log(1 + 72 * Math.exp(-t / 58)) / Math.log(191)) * 76;
        ptsG.push(`${x.toFixed(1)},${yg.toFixed(1)}`);
        ptsV.push(`${x.toFixed(1)},${yv.toFixed(1)}`);
      }
      const frameStepMs = Math.max(8, 1000 / sb.fps);
      const sampleTicks = [];
      for (let t = 0; t <= 320; t += frameStepMs) {
        if (sampleTicks.length > 36) break;
        const x = 28 + (t / 320) * 260;
        sampleTicks.push(`<line x1="${x.toFixed(1)}" y1="88" x2="${x.toFixed(1)}" y2="95" stroke="#a78bfa" stroke-width="1.2" />`);
      }
      const cursorX = 28 + (Math.min(320, sb.offElapsedMs) / 320) * 260;

      decaySvg.innerHTML = `
        <svg viewBox="0 0 300 110" width="100%" height="100%">
          <line x1="28" y1="92" x2="290" y2="92" stroke="#475569" />
          <line x1="28" y1="12" x2="28" y2="92" stroke="#475569" />
          <!-- Detection Threshold Line -->
          <line x1="28" y1="78" x2="290" y2="78" stroke="#e8b94a" stroke-dasharray="4 3" stroke-width="1" />
          <text x="286" y="22" text-anchor="end" fill="#e8b94a" font-size="10.2">可见阈值：绿≈${decayInfo.tVisGreen.toFixed(0)}ms · 紫≈${decayInfo.tVisViolet.toFixed(0)}ms</text>
          <polyline fill="none" stroke="#22c55e" stroke-width="2" points="${ptsG.join(" ")}" />
          <polyline fill="none" stroke="#c084fc" stroke-width="1.8" stroke-dasharray="4 2" points="${ptsV.join(" ")}" />
          ${sampleTicks.join("")}
          ${
            sb.laserOff
              ? `<line x1="${cursorX.toFixed(1)}" y1="12" x2="${cursorX.toFixed(1)}" y2="92" stroke="#f97316" stroke-width="1.8" />`
              : ""
          }
          <text x="32" y="106" fill="#94a3b8" font-size="10">0ms (关光零点)</text>
          <text x="288" y="106" text-anchor="end" fill="#c4b5fd" font-size="10">紫色刻度=相机采样点 (320ms)</text>
        </svg>
      `;
    };

    // Bind Sandbox Controls
    sandboxEl.querySelectorAll(".sb-topo-btn").forEach((b) =>
      b.addEventListener("click", () => {
        sb.topo = b.getAttribute("data-topo");
        drawSandbox();
      })
    );
    sandboxEl.querySelectorAll(".sb-wl-btn").forEach((b) =>
      b.addEventListener("click", () => {
        sb.wl = Number(b.getAttribute("data-wl"));
        sb.laserOff = false;
        sb.offElapsedMs = 0;
        drawSandbox();
      })
    );
    sandboxEl.querySelectorAll(".sb-env-btn").forEach((b) =>
      b.addEventListener("click", () => {
        sb.env = b.getAttribute("data-env");
        drawSandbox();
      })
    );

    const bindSlider = (id, valId, prop, unit = "°") => {
      const sl = sandboxEl.querySelector(id);
      const vl = sandboxEl.querySelector(valId);
      sl?.addEventListener("input", () => {
        sb[prop] = Number(sl.value);
        if (vl) vl.textContent = `${sb[prop]}${unit}`;
        drawSandbox();
      });
    };
    bindSlider("#sb-sl-rot", "#sb-val-rot", "rotDeg");
    bindSlider("#sb-sl-inc", "#sb-val-inc", "incDeg");
    bindSlider("#sb-sl-pol", "#sb-val-pol", "polDeg");
    bindSlider("#sb-sl-ana", "#sb-val-ana", "anaDeg");

    sandboxEl.querySelector("#sb-sel-shutter")?.addEventListener("change", (e) => {
      sb.fps = Number(e.target.value);
      drawSandbox();
    });

    cutBtn?.addEventListener("click", () => {
      if (sb.rafId) cancelAnimationFrame(sb.rafId);
      if (sb.wl === 650) sb.wl = 532; // Ensure green/violet so user sees red afterglow!
      sb.laserOff = true;
      sb.offElapsedMs = 0;
      sb.lastTs = performance.now();
      cutBtn.innerHTML = `${uiIcon("rotate", 12)} 正在慢放 260ms 余晖… (再次点击重放)`;

      const animateDecay = (now) => {
        if (!sandboxEl.isConnected) {
          sb.laserOff = false;
          sb.rafId = 0;
          return;
        }
        const dt = (now - sb.lastTs) * 0.12; // 8x slow-motion so human eye clearly watches 320ms!
        sb.lastTs = now;
        sb.offElapsedMs += dt;
        drawSandbox();
        if (sb.offElapsedMs < 330 && sb.laserOff) {
          sb.rafId = requestAnimationFrame(animateDecay);
        } else {
          sb.laserOff = false;
          sb.offElapsedMs = 0;
          cutBtn.innerHTML = `${uiIcon("zap", 12)} 切断激光看 260ms 余晖衰减`;
          drawSandbox();
        }
      };
      sb.rafId = requestAnimationFrame(animateDecay);
    });

    // Bind 3-Step Guided Missions in HS Mode!
    sandboxEl.querySelectorAll("[data-sb-mission]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = btn.getAttribute("data-sb-mission");
        if (m === "1") {
          sb.topo = "standard";
          sb.wl = 650;
          sb.env = "air";
          sb.laserOff = false;
          drawSandbox();
        } else if (m === "2") {
          sb.topo = "standard";
          sb.wl = 650;
          sb.env = "water";
          sb.laserOff = false;
          drawSandbox();
        } else if (m === "3") {
          sb.topo = "standard";
          sb.wl = 532;
          sb.env = "water";
          drawSandbox();
          cutBtn?.click();
        }
      });
    });

    drawSandbox();
  }

  // 2. Render & Bind Active Quantitative Calculator (C01-C12)
  const calcPanel = rootEl.querySelector("#active-calc-panel");
  if (!calcPanel) return;

  const isBeginner = state.audience === "beginner";
  let activeId = state.activeCalculatorId || (isBeginner ? "C02" : "C04");
  if (isBeginner && activeId === "C04" && !state._userPickedCalc) activeId = "C02";
  const calcMeta = data.calculators.find((x) => x.id === activeId) || data.calculators[0];
  const conceptMap = new Map(data.concepts.map((c) => [c.id, c]));

  const renderCalcWorkspace = () => {
    const dispTitle = isBeginner && calcMeta.hsTitle ? calcMeta.hsTitle : calcMeta.title;
    const dispSum = isBeginner && calcMeta.hsSummary ? calcMeta.hsSummary : calcMeta.summary;

    const missionBanner = calcMeta.hsMission
      ? `<div class="ui-static-box ui-static-box--forest" style="margin-bottom:14px;padding:10px 14px;font-size:13px;font-weight:500;color:#145233">
           ${escapeHtml(calcMeta.hsMission.replace(/^[🎯🔍💡🧪✨]+\s*/, ""))}
         </div>`
      : "";

    const formulaBlock = isBeginner
      ? `<details class="ui-disclosure ui-disclosure--flush" style="margin-bottom:16px">
           <summary>查看数学公式与适用边界</summary>
           <div class="ui-disclosure-body">
             <div class="math-box" style="margin:0">
               ${renderLatexToHtml(calcMeta.formulaLatex)}
               <div class="math-caption">物理假设与边界：${formatInlineMathText(calcMeta.caveat)}</div>
             </div>
           </div>
         </details>`
      : `<div class="math-box" style="margin-bottom:16px">
           ${renderLatexToHtml(calcMeta.formulaLatex)}
           <div class="math-caption">物理假设与边界：${formatInlineMathText(calcMeta.caveat)}</div>
         </div>`;

    const headerBlock = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <span class="pc-badge pc-badge-solid" style="margin-bottom:7px">${calcMeta.code} · ${escapeHtml(calcMeta.family)}</span>
          <h3 style="margin:0;font-size:19px;font-weight:600;color:var(--clay-ink);letter-spacing:-0.015em">${escapeHtml(dispTitle)}</h3>
        </div>
        <span class="pc-badge pc-badge-stars-2">${isBeginner ? "实时交互观察" : "教学模型复算 · 参数可调"}</span>
      </div>
      <p style="margin:0 0 12px;font-size:14px;color:var(--clay-body);line-height:1.65">${formatInlineMathText(dispSum)}</p>
      ${missionBanner}
      ${formulaBlock}
    `;

    const footerLinks = `
      <div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--clay-line);display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <span style="font-size:12px;font-weight:500;color:var(--clay-muted);margin-right:4px">双向跳转：</span>
        ${calcMeta.linkedConcepts
          .map((kid) => {
            const kc = conceptMap.get(kid);
            return `<button class="wiki-chip" data-jump-concept="${kid}">${uiIcon("book", 12)} ${escapeHtml(kc ? kc.name : kid)} →</button>`;
          })
          .join("")}
        ${calcMeta.linkedQuestions
          .map((qid) => `<button class="wiki-chip wiki-chip--warm" data-open-question="${qid}">实验问题 ${qid} →</button>`)
          .join("")}
      </div>
    `;

    calcPanel.innerHTML = `
      ${headerBlock}
      <div id="calc-dynamic-controls" style="display:grid;grid-template-columns:1fr 1.25fr;gap:18px;align-items:center" class="bc-hero-grid"></div>
      ${footerLinks}
    `;

    const dynBox = calcPanel.querySelector("#calc-dynamic-controls");
    mountSpecificCalculator(calcMeta.id, dynBox);

    calcPanel.querySelectorAll("[data-jump-concept]").forEach((btn) => {
      btn.addEventListener("click", () => actions.openConceptInWorkbench(btn.getAttribute("data-jump-concept")));
    });
    calcPanel.querySelectorAll("[data-open-question]").forEach((btn) => {
      btn.addEventListener("click", () => actions.openQuestionInWorkbench(btn.getAttribute("data-open-question")));
    });
  };

  renderCalcWorkspace();
}

function mountSpecificCalculator(calcId, host) {
  if (calcId === "C04") {
    const p = { iDeg: 20, axisDeg: 45, nm: 1.0, dMm: 10 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">入射角 i: <strong id="v-i" style="font-family:var(--font-mono);color:var(--clay-ink)">20°</strong>
          <input type="range" id="s-i" class="pc-slider" min="0" max="45" value="20" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">光轴与法线夹角 θ<sub>axis</sub>: <strong id="v-ax" style="font-family:var(--font-mono);color:var(--clay-ink)">45°</strong>
          <input type="range" id="s-ax" class="pc-slider" min="0" max="90" value="45" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">晶体厚度 d: <strong id="v-d" style="font-family:var(--font-mono);color:var(--clay-ink)">10 mm</strong>
          <input type="range" id="s-d" class="pc-slider" min="2" max="30" value="10" /></label>
        <div style="display:flex;gap:8px;margin-top:2px">
          <button id="b-air" class="pc-btn-primary pc-btn-sm" style="flex:1">空气 (n=1.00)</button>
          <button id="b-wat" class="pc-btn-secondary pc-btn-sm" style="flex:1">纯水 (n=1.33)</button>
        </div>
        <div id="out-c04" style="font-size:12.5px;color:var(--clay-body);line-height:1.65;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-c04" class="calc-plot-box"></div>
    `;
    const syncEnvBtns = () => {
      const bAir = host.querySelector("#b-air");
      const bWat = host.querySelector("#b-wat");
      if (bAir && bWat) {
        bAir.className = p.nm === 1.0 ? "pc-btn-primary pc-btn-sm" : "pc-btn-secondary pc-btn-sm";
        bWat.className = p.nm > 1.1 ? "pc-btn-primary pc-btn-sm" : "pc-btn-secondary pc-btn-sm";
      }
    };
    const update = () => {
      syncEnvBtns();
      const r = PhysicsSolvers.solveUniaxialCrystalRay(p.iDeg, p.axisDeg, p.nm, 1.66, 1.49, p.dMm);
      host.querySelector("#out-c04").innerHTML = `
        <div>• 有效非常光折射率 <strong>n<sub>eff</sub> = ${r.nEff.toFixed(4)}</strong></div>
        <div>• 晶体内部 e 光能流角 <strong>θ<sub>S</sub> = ${r.energyAngleDeg.toFixed(2)}°</strong>（走离角 ρ = ${r.walkoffDeg.toFixed(2)}°）</div>
        <div>• 出射面双光束横向间距 <strong>|x<sub>e</sub> − x<sub>o</sub>| = ${r.separationMm.toFixed(3)} mm</strong></div>
      `;
      const xO = 150 + r.xoMm * 7;
      const xE = 150 + r.xeMm * 7;
      host.querySelector("#plot-c04").innerHTML = `
        <svg viewBox="0 0 360 210" width="100%">
          <rect x="70" y="65" width="220" height="80" fill="rgba(29,107,99,0.12)" stroke="#1a3a3a" stroke-width="1.6" rx="4" />
          <line x1="${150 - p.iDeg * 1.4}" y1="15" x2="150" y2="65" stroke="#0a0a0a" stroke-width="2.2" />
          <line x1="150" y1="65" x2="${xO.toFixed(1)}" y2="145" stroke="#1f4e79" stroke-width="2.2" />
          <line x1="150" y1="65" x2="${xE.toFixed(1)}" y2="145" stroke="#b4432a" stroke-width="2.2" stroke-dasharray="5 3" />
          <line x1="${xO.toFixed(1)}" y1="145" x2="${(xO + p.iDeg * 1.4).toFixed(1)}" y2="195" stroke="#1f4e79" stroke-width="2.2" />
          <line x1="${xE.toFixed(1)}" y1="145" x2="${(xE + p.iDeg * 1.4).toFixed(1)}" y2="195" stroke="#b4432a" stroke-width="2.2" />
          <text x="80" y="53" font-size="11" fill="#1a3a3a" font-weight="600">环境折射率 n = ${p.nm.toFixed(2)} · 平行板外两束平行但平移分离</text>
          <text x="275" y="185" font-size="11" fill="#1f4e79" font-weight="600">— o光</text>
          <text x="318" y="185" font-size="11" fill="#b4432a" font-weight="600">-- e能流</text>
        </svg>
      `;
    };
    host.querySelector("#s-i").oninput = (e) => { p.iDeg = +e.target.value; host.querySelector("#v-i").textContent = p.iDeg + "°"; update(); };
    host.querySelector("#s-ax").oninput = (e) => { p.axisDeg = +e.target.value; host.querySelector("#v-ax").textContent = p.axisDeg + "°"; update(); };
    host.querySelector("#s-d").oninput = (e) => { p.dMm = +e.target.value; host.querySelector("#v-d").textContent = p.dMm + " mm"; update(); };
    host.querySelector("#b-air").onclick = () => { p.nm = 1.0; update(); };
    host.querySelector("#b-wat").onclick = () => { p.nm = 1.33; update(); };
    update();
    return;
  }

  if (calcId === "C05") {
    const p = { iDeg: 56, n2: 1.5 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">入射角 i: <strong id="v-i" style="font-family:var(--font-mono);color:var(--clay-ink)">56°</strong>
          <input type="range" id="s-i" class="pc-slider" min="0" max="88" value="56" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">介质折射率 n₂ (水 1.33 / 玻璃 1.50 / 冰洲石均值 1.57): <strong id="v-n2" style="font-family:var(--font-mono);color:var(--clay-ink)">1.50</strong>
          <input type="range" id="s-n2" class="pc-slider" min="1.2" max="2.2" step="0.01" value="1.50" /></label>
        <div id="out-c05" style="font-size:12.5px;color:var(--clay-body);line-height:1.65;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-c05" class="calc-plot-box"></div>
    `;
    const update = () => {
      const cur = PhysicsSolvers.solveFresnel(p.iDeg, 1.0, p.n2);
      host.querySelector("#out-c05").innerHTML = `
        <div>• 布儒斯特角 <strong>θ<sub>B</sub> = ${cur.brewsterDeg.toFixed(2)}°</strong></div>
        <div>• 当前 R<sub>s</sub> = <strong>${(cur.rs * 100).toFixed(2)}%</strong>，R<sub>p</sub> = <strong>${(cur.rp * 100).toFixed(3)}%</strong></div>
        <div>• 反射光线偏振度 <strong>DoLP = ${(cur.dolp * 100).toFixed(1)}%</strong></div>
      `;
      const ptsS = [], ptsP = [];
      for (let a = 0; a <= 89; a += 2) {
        const f = PhysicsSolvers.solveFresnel(a, 1.0, p.n2);
        const x = 35 + (a / 90) * 300;
        ptsS.push(`${x.toFixed(1)},${(180 - f.rs * 155).toFixed(1)}`);
        ptsP.push(`${x.toFixed(1)},${(180 - f.rp * 155).toFixed(1)}`);
      }
      const bx = 35 + (cur.brewsterDeg / 90) * 300;
      const cx = 35 + (p.iDeg / 90) * 300;
      host.querySelector("#plot-c05").innerHTML = `
        <svg viewBox="0 0 355 205" width="100%">
          <line x1="35" y1="180" x2="335" y2="180" stroke="#9b9484" />
          <line x1="35" y1="20" x2="35" y2="180" stroke="#9b9484" />
          <line x1="${bx.toFixed(1)}" y1="20" x2="${bx.toFixed(1)}" y2="180" stroke="#1f7a4c" stroke-dasharray="4 3" />
          <text x="${bx.toFixed(1)}" y="15" text-anchor="middle" font-size="10.5" fill="#1f7a4c" font-weight="600">布儒斯特角 ${cur.brewsterDeg.toFixed(1)}°</text>
          <polyline fill="none" stroke="#1a3a3a" stroke-width="2.2" points="${ptsS.join(" ")}" />
          <polyline fill="none" stroke="#b4432a" stroke-width="2.2" points="${ptsP.join(" ")}" />
          <line x1="${cx.toFixed(1)}" y1="20" x2="${cx.toFixed(1)}" y2="180" stroke="#b87c14" stroke-width="1.5" />
          <text x="64" y="38" font-size="11" fill="#1a3a3a" font-weight="600">— Rs (垂直入射面分量)</text>
          <text x="64" y="55" font-size="11" fill="#b4432a" font-weight="600">— Rp (平行入射面分量 · 布儒斯特角处归零)</text>
        </svg>
      `;
    };
    host.querySelector("#s-i").oninput = (e) => { p.iDeg = +e.target.value; host.querySelector("#v-i").textContent = p.iDeg + "°"; update(); };
    host.querySelector("#s-n2").oninput = (e) => { p.n2 = +e.target.value; host.querySelector("#v-n2").textContent = p.n2.toFixed(2); update(); };
    update();
    return;
  }

  if (calcId === "C06") {
    const p = { gamma: 275, alpha: 45 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">光程差 Γ = Δn·d: <strong id="v-g" style="font-family:var(--font-mono);color:var(--clay-ink)">275 nm</strong>
          <input type="range" id="s-g" class="pc-slider" min="0" max="1200" step="5" value="275" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">样品快轴方位角 α: <strong id="v-a" style="font-family:var(--font-mono);color:var(--clay-ink)">45°</strong>
          <input type="range" id="s-a" class="pc-slider" min="0" max="90" step="1" value="45" /></label>
        <div id="out-c06" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px"></div>
      </div>
      <div id="plot-c06" class="calc-plot-box"></div>
    `;
    const update = () => {
      const sp = PhysicsSolvers.solveChromaticSpectrum(p.gamma, p.alpha);
      host.querySelector("#out-c06").innerHTML = `
        <div style="padding:10px;border-radius:10px;background:${sp.crossColorHex};color:#fff;text-shadow:0 1px 2px rgba(0,0,0,0.65);font-size:12px;font-weight:600;text-align:center;border:1px solid rgba(0,0,0,0.12)">正交检偏合成色 T⊥</div>
        <div style="padding:10px;border-radius:10px;background:${sp.parallelColorHex};color:#fff;text-shadow:0 1px 2px rgba(0,0,0,0.65);font-size:12px;font-weight:600;text-align:center;border:1px solid rgba(0,0,0,0.12)">平行检偏互补色 T∥</div>
      `;
      const ptsC = sp.wavelengths.map((wl, idx) => `${(35 + ((wl - 400) / 300) * 300).toFixed(1)},${(178 - sp.tCross[idx] * 148).toFixed(1)}`);
      const ptsP = sp.wavelengths.map((wl, idx) => `${(35 + ((wl - 400) / 300) * 300).toFixed(1)},${(178 - sp.tParallel[idx] * 148).toFixed(1)}`);
      host.querySelector("#plot-c06").innerHTML = `
        <svg viewBox="0 0 355 205" width="100%">
          <line x1="35" y1="178" x2="335" y2="178" stroke="#9b9484" />
          <line x1="35" y1="24" x2="35" y2="178" stroke="#9b9484" />
          <polyline fill="none" stroke="#b4432a" stroke-width="2.2" points="${ptsC.join(" ")}" />
          <polyline fill="none" stroke="#1a3a3a" stroke-width="2" stroke-dasharray="5 3" points="${ptsP.join(" ")}" />
          <text x="35" y="196" font-size="10.5" fill="#6a655c">400nm (紫)</text>
          <text x="185" y="196" text-anchor="middle" font-size="10.5" fill="#6a655c">550nm (绿)</text>
          <text x="335" y="196" text-anchor="end" font-size="10.5" fill="#6a655c">700nm (红)</text>
          <text x="45" y="38" font-size="11" font-weight="600" fill="#b4432a">— 正交检偏谱 T⊥(λ)</text>
          <text x="190" y="38" font-size="11" font-weight="600" fill="#1a3a3a">-- 平行检偏谱 T∥(λ)</text>
        </svg>
      `;
    };
    host.querySelector("#s-g").oninput = (e) => { p.gamma = +e.target.value; host.querySelector("#v-g").textContent = p.gamma + " nm"; update(); };
    host.querySelector("#s-a").oninput = (e) => { p.alpha = +e.target.value; host.querySelector("#v-a").textContent = p.alpha + "°"; update(); };
    update();
    return;
  }

  if (calcId === "C12") {
    const p = { tau: 50, ampG: 200, ampV: 100, sth: 1.0, expT: 16 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">本征寿命 τ (两组相同): <strong id="v-tau" style="font-family:var(--font-mono);color:var(--clay-ink)">50 ms</strong>
          <input type="range" id="s-tau" class="pc-slider" min="15" max="120" value="50" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">条件 A 起始幅度 A₁: <strong id="v-ag" style="font-family:var(--font-mono);color:var(--clay-ink)">200</strong>
          <input type="range" id="s-ag" class="pc-slider" min="20" max="400" value="200" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">条件 B 起始幅度 A₂: <strong id="v-av" style="font-family:var(--font-mono);color:var(--clay-ink)">100</strong>
          <input type="range" id="s-av" class="pc-slider" min="10" max="400" value="100" /></label>
        <label style="font-size:12.5px;font-weight:500;color:var(--clay-body)">单帧曝光时间 T: <strong id="v-et" style="font-family:var(--font-mono);color:var(--clay-ink)">16 ms</strong>
          <input type="range" id="s-et" class="pc-slider" min="1" max="60" value="16" /></label>
        <div id="out-c12" style="font-size:12.5px;color:var(--clay-body);line-height:1.6;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-c12" class="calc-plot-box"></div>
    `;
    const update = () => {
      const r = PhysicsSolvers.solveAfterglowDecay(p.tau, p.ampG, p.ampV, p.sth, p.expT);
      host.querySelector("#out-c12").innerHTML = `
        <div>• 条件 A 可见时长 <strong>t<sub>vis1</sub> = ${r.tVisGreen.toFixed(1)} ms</strong>；条件 B <strong>t<sub>vis2</sub> = ${r.tVisViolet.toFixed(1)} ms</strong></div>
        <div style="color:var(--pc-ochre);font-weight:600">• 尽管本征寿命 τ 完全相等，可见时长仍相差 ${Math.abs(r.deltaVisMs).toFixed(1)} ms</div>
        <div>• 相机曝光窗口幅度积分因子：<strong>${r.integFactor.toFixed(3)}</strong></div>
      `;
      const pts1 = [], pts2 = [];
      for (let t = 0; t <= 320; t += 8) {
        const x = 35 + (t / 320) * 300;
        const y1 = 176 - (Math.log(Math.max(0.5, p.ampG * Math.exp(-t / p.tau))) / Math.log(450)) * 145;
        const y2 = 176 - (Math.log(Math.max(0.5, p.ampV * Math.exp(-t / p.tau))) / Math.log(450)) * 145;
        pts1.push(`${x.toFixed(1)},${Math.min(182, y1).toFixed(1)}`);
        pts2.push(`${x.toFixed(1)},${Math.min(182, y2).toFixed(1)}`);
      }
      host.querySelector("#plot-c12").innerHTML = `
        <svg viewBox="0 0 355 205" width="100%">
          <line x1="35" y1="176" x2="335" y2="176" stroke="#9b9484" />
          <line x1="35" y1="24" x2="35" y2="176" stroke="#9b9484" />
          <polyline fill="none" stroke="#1f7a4c" stroke-width="2.2" points="${pts1.join(" ")}" />
          <polyline fill="none" stroke="#6b4c9a" stroke-width="2.2" stroke-dasharray="5 3" points="${pts2.join(" ")}" />
          <text x="44" y="38" font-size="10.5" font-weight="600" fill="#1f7a4c">半对数坐标 ln I(t)：斜率相同 (-1/τ)，截距不同导致过阈值时刻不同</text>
        </svg>
      `;
    };
    host.querySelector("#s-tau").oninput = (e) => { p.tau = +e.target.value; host.querySelector("#v-tau").textContent = p.tau + " ms"; update(); };
    host.querySelector("#s-ag").oninput = (e) => { p.ampG = +e.target.value; host.querySelector("#v-ag").textContent = p.ampG; update(); };
    host.querySelector("#s-av").oninput = (e) => { p.ampV = +e.target.value; host.querySelector("#v-av").textContent = p.ampV; update(); };
    host.querySelector("#s-et").oninput = (e) => { p.expT = +e.target.value; host.querySelector("#v-et").textContent = p.expT + " ms"; update(); };
    update();
    return;
  }

  if (calcId === "C03") {
    const p = { h: 60, v: 40, p45: 70, m45: 30, l: 50, r: 50 };
    host.innerHTML = `
      <div class="calc-ctrl-box" style="grid-template-columns:1fr 1fr;gap:9px">
        <label style="font-size:12px;color:var(--clay-body)">I<sub>H</sub> (水平): <strong id="vh" style="font-family:var(--font-mono);color:var(--clay-ink)">60</strong><input type="range" id="sh" class="pc-slider" min="0" max="100" value="60"/></label>
        <label style="font-size:12px;color:var(--clay-body)">I<sub>V</sub> (竖直): <strong id="vv" style="font-family:var(--font-mono);color:var(--clay-ink)">40</strong><input type="range" id="sv" class="pc-slider" min="0" max="100" value="40"/></label>
        <label style="font-size:12px;color:var(--clay-body)">I<sub>45°</sub>: <strong id="vp" style="font-family:var(--font-mono);color:var(--clay-ink)">70</strong><input type="range" id="sp" class="pc-slider" min="0" max="100" value="70"/></label>
        <label style="font-size:12px;color:var(--clay-body)">I<sub>135°</sub>: <strong id="vm" style="font-family:var(--font-mono);color:var(--clay-ink)">30</strong><input type="range" id="sm" class="pc-slider" min="0" max="100" value="30"/></label>
        <label style="font-size:12px;color:var(--clay-body)">I<sub>L</sub> (左旋): <strong id="vl" style="font-family:var(--font-mono);color:var(--clay-ink)">50</strong><input type="range" id="sl" class="pc-slider" min="0" max="100" value="50"/></label>
        <label style="font-size:12px;color:var(--clay-body)">I<sub>R</sub> (右旋): <strong id="vr" style="font-family:var(--font-mono);color:var(--clay-ink)">50</strong><input type="range" id="sr" class="pc-slider" min="0" max="100" value="50"/></label>
        <div id="out-c03" style="grid-column:1/-1;font-size:12.5px;color:var(--clay-body);line-height:1.6;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-c03" class="calc-plot-box"></div>
    `;
    const update = () => {
      const st = PhysicsSolvers.solveStokes6Channel(p.h, p.v, p.p45, p.m45, p.l, p.r);
      host.querySelector("#out-c03").innerHTML = `
        <div>• Stokes = <strong>(${st.s0.toFixed(0)}, ${st.s1.toFixed(1)}, ${st.s2.toFixed(1)}, ${st.s3.toFixed(1)})</strong></div>
        <div>• <strong>DoLP = ${(st.dolp * 100).toFixed(1)}%</strong> · 总偏振度 <strong>DoP = ${(st.dop * 100).toFixed(1)}%</strong> · 方位角 ${st.azimuthDeg.toFixed(1)}°</div>
      `;
      const px = 175 + st.nx * 72;
      const py = 105 - st.ny * 72 - st.nz * 25;
      host.querySelector("#plot-c03").innerHTML = `
        <svg viewBox="0 0 350 205" width="100%">
          <circle cx="175" cy="105" r="74" fill="rgba(26,58,58,0.045)" stroke="#1a3a3a" stroke-width="1.5" />
          <ellipse cx="175" cy="105" rx="74" ry="26" fill="none" stroke="#9b9484" stroke-dasharray="4 3" />
          <line x1="175" y1="25" x2="175" y2="185" stroke="#c5beaf" stroke-dasharray="3 3" />
          <line x1="175" y1="105" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#b4432a" stroke-width="2.2" />
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="#b4432a" />
          <text x="175" y="18" text-anchor="middle" font-size="10.5" fill="#1a3a3a" font-weight="600">庞加莱球状态空间（球内点 = 部分偏振态）</text>
        </svg>
      `;
    };
    for (const [sid, vid, key] of [["#sh","#vh","h"],["#sv","#vv","v"],["#sp","#vp","p45"],["#sm","#vm","m45"],["#sl","#vl","l"],["#sr","#vr","r"]]) {
      host.querySelector(sid).oninput = (e) => { p[key] = +e.target.value; host.querySelector(vid).textContent = p[key]; update(); };
    }
    update();
    return;
  }

  // Generic interactive handlers for C01, C02, C07, C08, C09, C10, C11
  if (calcId === "C07" || calcId === "C08") {
    const p = { spec: 66.5, lenDm: 4.0, conc: 0.15, phi0: 0 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;color:var(--clay-body)">管长 l: <strong id="vl" style="font-family:var(--font-mono);color:var(--clay-ink)">4.0 dm (40cm)</strong><input type="range" id="sl" class="pc-slider" min="0.5" max="10" step="0.5" value="4.0"/></label>
        <label style="font-size:12.5px;color:var(--clay-body)">糖液浓度 c: <strong id="vc" style="font-family:var(--font-mono);color:var(--clay-ink)">0.15 g/mL</strong><input type="range" id="sc" class="pc-slider" min="0.02" max="0.5" step="0.01" value="0.15"/></label>
        <label style="font-size:12.5px;color:var(--clay-body)">起偏器旋转角 φ₀: <strong id="vp" style="font-family:var(--font-mono);color:var(--clay-ink)">0°</strong><input type="range" id="sp" class="pc-slider" min="0" max="180" value="0"/></label>
        <div id="out-rot" style="font-size:12.5px;color:var(--clay-body);line-height:1.6;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-rot" style="background:#0c1417;border:1px solid rgba(255,255,255,0.1);border-radius:var(--radius-md);padding:14px"></div>
    `;
    const update = () => {
      const r = PhysicsSolvers.solveOpticalRotation(p.spec, p.lenDm, p.conc, p.phi0);
      host.querySelector("#out-rot").innerHTML = `
        <div>• 端口总旋光角：650nm红 <strong>${r.rot650.toFixed(1)}°</strong> · 532nm绿 <strong>${r.rot532.toFixed(1)}°</strong> · 450nm蓝 <strong>${r.rot450.toFixed(1)}°</strong></div>
        <div>• 绿光侧视明暗空间周期 <strong>L = ${r.period532Cm.toFixed(1)} cm</strong>（转起偏片条纹沿管平移）</div>
      `;
      let stops = [];
      for (let k = 0; k <= 40; k++) {
        const zCm = (k / 40) * (p.lenDm * 10);
        const ir = Math.round(255 * Math.pow(Math.sin((p.phi0 + (r.rot650 / (p.lenDm * 10)) * zCm) * DEG), 2));
        const ig = Math.round(255 * Math.pow(Math.sin((p.phi0 + (r.rot532 / (p.lenDm * 10)) * zCm) * DEG), 2));
        const ib = Math.round(255 * Math.pow(Math.sin((p.phi0 + (r.rot450 / (p.lenDm * 10)) * zCm) * DEG), 2));
        stops.push(`<stop offset="${(k * 2.5).toFixed(1)}%" stop-color="rgb(${ir},${ig},${ib})" />`);
      }
      host.querySelector("#plot-rot").innerHTML = `
        <svg viewBox="0 0 350 185" width="100%">
          <defs><linearGradient id="sugar-grad" x1="0%" y1="0%" x2="100%" y2="0%">${stops.join("")}</linearGradient></defs>
          <text x="16" y="28" fill="#dcebe7" font-size="11" font-weight="600">长糖水管白光侧向偶极散射彩虹带模拟（非螺旋轨迹）</text>
          <rect x="18" y="64" width="314" height="58" rx="29" fill="url(#sugar-grad)" stroke="rgba(214,232,228,0.35)" stroke-width="1.6" />
          <text x="18" y="150" fill="#8fa8a2" font-size="10.5">z = 0 cm 入射端</text>
          <text x="332" y="150" text-anchor="end" fill="#8fa8a2" font-size="10.5">z = ${(p.lenDm * 10).toFixed(0)} cm 出射端</text>
        </svg>
      `;
    };
    host.querySelector("#sl").oninput = (e) => { p.lenDm = +e.target.value; host.querySelector("#vl").textContent = `${p.lenDm.toFixed(1)} dm`; update(); };
    host.querySelector("#sc").oninput = (e) => { p.conc = +e.target.value; host.querySelector("#vc").textContent = `${p.conc.toFixed(2)} g/mL`; update(); };
    host.querySelector("#sp").oninput = (e) => { p.phi0 = +e.target.value; host.querySelector("#vp").textContent = `${p.phi0}°`; update(); };
    update();
    return;
  }

  if (calcId === "C09" || calcId === "C10" || calcId === "C11") {
    const p = { diam: 60, angle: 90, tau: 0.12 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;color:var(--clay-body)">颗粒直径 D: <strong id="vd" style="font-family:var(--font-mono);color:var(--clay-ink)">60 nm</strong><input type="range" id="sd" class="pc-slider" min="10" max="800" step="10" value="60"/></label>
        <label style="font-size:12.5px;color:var(--clay-body)">散射观察角 Θ: <strong id="va" style="font-family:var(--font-mono);color:var(--clay-ink)">90°</strong><input type="range" id="sa" class="pc-slider" min="0" max="180" value="90"/></label>
        <label style="font-size:12.5px;color:var(--clay-body)">光学厚度 τ<sub>ext</sub> = NσL: <strong id="vt" style="font-family:var(--font-mono);color:var(--clay-ink)">0.12</strong><input type="range" id="st" class="pc-slider" min="0.01" max="2.5" step="0.02" value="0.12"/></label>
        <div id="out-sca" style="font-size:12.5px;color:var(--clay-body);line-height:1.6;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-sca" class="calc-plot-box"></div>
    `;
    const update = () => {
      const r = PhysicsSolvers.solveScatteringSuite(p.diam, 550, 1.33, p.angle, p.tau);
      host.querySelector("#out-sca").innerHTML = `
        <div>• 尺寸参数 <strong>x = ${r.x.toFixed(3)}</strong> → <strong>${r.regime}</strong></div>
        <div>• 单次瑞利 DoLP = <strong>${(r.idealDoLP * 100).toFixed(1)}%</strong>；含浓度退偏有效 DoLP ≈ <strong>${(r.effectiveDoLP * 100).toFixed(1)}%</strong></div>
        <div>• 准直透射率 T = exp(−τ<sub>ext</sub>) = <strong>${(r.transmittance * 100).toFixed(1)}%</strong></div>
      `;
      const pts = [];
      for (let a = 0; a <= 180; a += 4) {
        const s = PhysicsSolvers.solveScatteringSuite(p.diam, 550, 1.33, a, p.tau);
        pts.push(`${(35 + (a / 180) * 300).toFixed(1)},${(176 - s.effectiveDoLP * 142).toFixed(1)}`);
      }
      const cx = 35 + (p.angle / 180) * 300;
      host.querySelector("#plot-sca").innerHTML = `
        <svg viewBox="0 0 355 205" width="100%">
          <line x1="35" y1="176" x2="335" y2="176" stroke="#9b9484" />
          <line x1="35" y1="24" x2="35" y2="176" stroke="#9b9484" />
          <polyline fill="none" stroke="#1f4e79" stroke-width="2.3" points="${pts.join(" ")}" />
          <line x1="${cx.toFixed(1)}" y1="24" x2="${cx.toFixed(1)}" y2="176" stroke="#b4432a" stroke-dasharray="4 3" />
          <text x="185" y="196" text-anchor="middle" font-size="10.5" fill="#6a655c">散射角 Θ (0° 前向 → 90° 正侧向峰值偏振 → 180° 背向)</text>
        </svg>
      `;
    };
    host.querySelector("#sd").oninput = (e) => { p.diam = +e.target.value; host.querySelector("#vd").textContent = p.diam + " nm"; update(); };
    host.querySelector("#sa").oninput = (e) => { p.angle = +e.target.value; host.querySelector("#va").textContent = p.angle + "°"; update(); };
    host.querySelector("#st").oninput = (e) => { p.tau = +e.target.value; host.querySelector("#vt").textContent = p.tau.toFixed(2); update(); };
    update();
    return;
  }

  // C01 & C02
  if (calcId === "C01") {
    const p = { iDeg: 30, dMm: 10, n2: 1.5 };
    host.innerHTML = `
      <div class="calc-ctrl-box">
        <label style="font-size:12.5px;color:var(--clay-body)">玻璃倾角 i: <strong id="vi" style="font-family:var(--font-mono);color:var(--clay-ink)">30°</strong><input type="range" id="si" class="pc-slider" min="0" max="70" value="30"/></label>
        <label style="font-size:12.5px;color:var(--clay-body)">平板厚度 d: <strong id="vd" style="font-family:var(--font-mono);color:var(--clay-ink)">10 mm</strong><input type="range" id="sd" class="pc-slider" min="2" max="30" value="10"/></label>
        <div id="out-c01" style="font-size:12.5px;color:var(--clay-body);line-height:1.65;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
      </div>
      <div id="plot-c01" class="calc-plot-box"></div>
    `;
    const update = () => {
      const r = PhysicsSolvers.solveThickPlateShift(p.iDeg, p.dMm, 1.0, p.n2);
      host.querySelector("#out-c01").innerHTML = `
        <div>• 折射角 r = <strong>${r.rDeg.toFixed(2)}°</strong></div>
        <div>• 单像侧向平移量 Δx = <strong>${r.shiftMm.toFixed(3)} mm</strong>（法线入射 i=0° 时 Δx=0，平转玻璃像绝不绕转）</div>
      `;
      const shiftPx = r.shiftMm * 8;
      host.querySelector("#plot-c01").innerHTML = `
        <svg viewBox="0 0 350 195" width="100%">
          <rect x="85" y="65" width="180" height="65" fill="rgba(31,78,121,0.11)" stroke="#1f4e79" stroke-width="1.6" rx="4" />
          <line x1="${155 - p.iDeg}" y1="15" x2="155" y2="65" stroke="#0a0a0a" stroke-width="2.2" />
          <line x1="155" y1="65" x2="${(155 + shiftPx).toFixed(1)}" y2="130" stroke="#1f4e79" stroke-width="2.2" />
          <line x1="${(155 + shiftPx).toFixed(1)}" y1="130" x2="${(155 + shiftPx + p.iDeg).toFixed(1)}" y2="180" stroke="#0a0a0a" stroke-width="2.2" />
          <text x="175" y="52" text-anchor="middle" font-size="11" font-weight="600" fill="#1f4e79">各向同性厚玻璃对照：仅单一平移，无双折射分束</text>
        </svg>
      `;
    };
    host.querySelector("#si").oninput = (e) => { p.iDeg = +e.target.value; host.querySelector("#vi").textContent = p.iDeg + "°"; update(); };
    host.querySelector("#sd").oninput = (e) => { p.dMm = +e.target.value; host.querySelector("#vd").textContent = p.dMm + " mm"; update(); };
    update();
    return;
  }

  // Default C02 Malus Dual Beam
  const p = { beta: 30, b: 3 };
  host.innerHTML = `
    <div class="calc-ctrl-box">
      <label style="font-size:12.5px;color:var(--clay-body)">检偏片旋转角 β: <strong id="vb" style="font-family:var(--font-mono);color:var(--clay-ink)">30°</strong><input type="range" id="sb" class="pc-slider" min="0" max="180" value="30"/></label>
      <label style="font-size:12.5px;color:var(--clay-body)">背景漏光 / 偏置 b: <strong id="voff" style="font-family:var(--font-mono);color:var(--clay-ink)">3</strong><input type="range" id="soff" class="pc-slider" min="0" max="25" value="3"/></label>
      <div id="out-c02" style="font-size:12.5px;color:var(--clay-body);line-height:1.65;padding-top:8px;border-top:1px dashed var(--clay-line-strong);font-variant-numeric:tabular-nums"></div>
    </div>
    <div id="plot-c02" class="calc-plot-box"></div>
  `;
  const update = () => {
    const r = PhysicsSolvers.solveMalusDualBeam(p.beta, 0, 100, p.b);
    host.querySelector("#out-c02").innerHTML = `
      <div>• o 光通道读数 <strong>I<sub>o</sub> = ${r.io.toFixed(1)}</strong> · e 光通道读数 <strong>I<sub>e</sub> = ${r.ie.toFixed(1)}</strong></div>
      <div>• 两像峰值严格相差 90°，总和 I<sub>o</sub> + I<sub>e</sub> = ${(r.io + r.ie).toFixed(1)} 近似守恒</div>
    `;
    const ptsO = [], ptsE = [];
    for (let a = 0; a <= 180; a += 4) {
      const m = PhysicsSolvers.solveMalusDualBeam(a, 0, 100, p.b);
      const x = 35 + (a / 180) * 300;
      ptsO.push(`${x.toFixed(1)},${(176 - (m.io / 130) * 145).toFixed(1)}`);
      ptsE.push(`${x.toFixed(1)},${(176 - (m.ie / 130) * 145).toFixed(1)}`);
    }
    const cx = 35 + (p.beta / 180) * 300;
    host.querySelector("#plot-c02").innerHTML = `
      <svg viewBox="0 0 355 205" width="100%">
        <line x1="35" y1="176" x2="335" y2="176" stroke="#9b9484" />
        <polyline fill="none" stroke="#1a3a3a" stroke-width="2.2" points="${ptsO.join(" ")}" />
        <polyline fill="none" stroke="#b4432a" stroke-width="2.2" points="${ptsE.join(" ")}" />
        <line x1="${cx.toFixed(1)}" y1="24" x2="${cx.toFixed(1)}" y2="176" stroke="#b87c14" stroke-width="1.6" />
        <text x="50" y="36" font-size="11" font-weight="600" fill="#1a3a3a">— o光强度: b + I₀cos²β</text>
        <text x="205" y="36" font-size="11" font-weight="600" fill="#b4432a">— e光强度: b + I₀sin²β</text>
      </svg>
    `;
  };
  host.querySelector("#sb").oninput = (e) => { p.beta = +e.target.value; host.querySelector("#vb").textContent = p.beta + "°"; update(); };
  host.querySelector("#soff").oninput = (e) => { p.b = +e.target.value; host.querySelector("#voff").textContent = p.b; update(); };
  update();
}
