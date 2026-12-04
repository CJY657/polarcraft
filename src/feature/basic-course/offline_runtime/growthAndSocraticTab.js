// ============================================================================
// Tab 4: Brilliant Minimal Problem & Experiment Idea Studio
// ============================================================================

import { escapeHtml, formatInlineMathText, uiIcon } from "./mathAndHelpers.js";

const SOCRATIC_SCENARIOS = [
  {
    id: "soc-4red",
    tag: "四束红光",
    dilemma: "532nm 绿光打进水中冰洲石，为什么侧面看到四束红光？",
    hsSteps: [
      "入射绿光经双折射先分为 o 光与 e 光两束。",
      "两路绿光激发晶体微量杂质，经无辐射弛豫发出更长波长的红光。",
      "每路红光出射时再各分为正交偏振两路（2 × 2 = 4）；入射前加偏振片可退化为 2 束。",
    ],
    steps: [
      "532nm 绿光入射先经双折射分为空间分离的 o / e 两路激发光。",
      "杂质中心吸收高能绿光子，经斯托克斯位移发射红光（650nm 红光无法单光子激发）。",
      "每路发射红光再分解为两个正交偏振分量（2 × 2 = 4），起偏器旋转可验证退化为 2 路。",
    ],
    concepts: ["birefringence", "oe", "impurity", "stokes_shift", "malus"],
    hsPrompt: "在做绿光激光照射水中冰洲石实验时观察到四束红光，请按双折射分束、杂质发光与入射偏振对照三步帮我验证原理。",
    prompt: "针对 532nm 绿光激发冰洲石产生四束偏振红光，请区分入射双折射、斯托克斯位移与出射检偏分解，并给出单变量对照实验步骤。",
  },
  {
    id: "soc-afterglow",
    tag: "260ms 余晖",
    dilemma: "紫光余晖肉眼比绿光短约 100ms，说明发光寿命变短了吗？",
    hsSteps: [
      "肉眼可见时长受初始亮度影响，不等于真实的衰减半衰期。",
      "若紫光激发初始红光更暗，衰减相同快慢也会更早低于人眼阈值。",
      "需统一初始亮度并锁定慢动作曝光，对比亮度减半耗时。",
    ],
    steps: [
      "可见持续时间 t_vis 与本征寿命 τ 不同，受阈值公式 t_vis = τ·ln(A/S_th) 支配。",
      "若 τ 不变而初始亮度 A 减半，t_vis 自然缩短 τ·ln 2。",
      "应采用多波长并联共用 DLP 快门与锁曝光同框记录，拟合衰减斜率提取本征 τ。",
    ],
    concepts: ["lifetime", "visible", "exposure", "shutter", "control"],
    hsPrompt: "冰洲石绿光与紫光余晖可见时长相差约 100ms，请说明初始亮度和阈值如何影响可见时长，以及如何用手机慢动作公平对照。",
    prompt: "用 t_vis = τ·ln(A/S_th) 解释绿光/紫光可见余晖差异，并设计共用 DLP 快门与统一阈值的判别方案。",
  },
  {
    id: "soc-rupert",
    tag: "鲁伯特之泪",
    dilemma: "能根据偏振片下某一点的彩虹颜色直接读出内应力吗？",
    hsSteps: [
      "水滴曲面在空气中会产生强烈折射暗区，泡水或甘油后边缘才清晰。",
      "画面每一点的颜色是光线穿过整个立体水滴路径上所有应力层的累加。",
      "干涉色会随光程差周期重复，不能凭单点颜色直接报应力数值。",
    ],
    steps: [
      "平面光弹公式 Δn = C(σ₁−σ₂) 仅适用于均匀厚度薄板，不直接适用于高曲率水滴。",
      "需折射率匹配液消除边缘折射，且出射相位延迟为沿光路的积分。",
      "透射率 sin²(πΓ/λ) 存在多级次颜色重样，需结合单色光或旋转检偏反演。",
    ],
    concepts: ["chromatic", "retardance", "stress", "matching", "inverse"],
    hsPrompt: "偏振观察鲁伯特之泪时，为什么浸水后边缘更清晰，且不能根据单点颜色直接换算应力？",
    prompt: "分析曲面折射、路径相位积分与色偏振多级次重样对鲁伯特之泪应力反演的限制。",
  },
];

export function renderGrowthTab(data, state) {
  const isBeginner = state.audience === "beginner";
  const activeSocId = state.activeSocraticId || SOCRATIC_SCENARIOS[0].id;
  const soc = SOCRATIC_SCENARIOS.find((s) => s.id === activeSocId) || SOCRATIC_SCENARIOS[0];
  const visibleSprouts = state.visibleCustomSprouts || [];
  const conceptMap = new Map(data.concepts.map((c) => [c.id, c]));
  const presetParent = state.presetPlantStepId || "E08";
  const stepsToRender = isBeginner ? soc.hsSteps : soc.steps;
  const promptToRender = isBeginner ? soc.hsPrompt : soc.prompt;

  return `
    <div class="bc-container bc-container--reading">
      <!-- Clean 2-Column Inquiry Studio (Container-Queried, Space-Grouped) -->
      <div class="growth-studio-wrap">
        <div class="growth-studio-grid">
          <!-- Left: Idea Composer (Required core fields first) + Phenomenon Hints -->
          <div class="growth-column">
            <section class="clay-card-white">
              <div class="growth-card-head">
                <div>
                  <h2 class="pc-display-md" style="margin:0">记录新实验点子</h2>
                  <p class="pc-subtitle">先记录核心观察与猜想，再按需补充实验对照与器材</p>
                </div>
              </div>

              <form id="sprout-form" class="growth-form">
                <div class="growth-form-group">
                  <label class="ui-field-label">标题 *
                    <input id="sp-title" class="ui-input" type="text" required placeholder="${
                      isBeginner ? "例：偏振观察矿泉水瓶受力条纹" : "例：不同产地冰洲石余晖衰减对比"
                    }" />
                  </label>

                  <label class="ui-field-label">观察现象 *
                    <input id="sp-trigger" class="ui-input" type="text" required placeholder="你看到了什么反常细节？" />
                  </label>

                  <label class="ui-field-label">问题与猜想 *
                    <textarea id="sp-question" class="ui-textarea" rows="3" required placeholder="想验证什么问题或猜想？"></textarea>
                  </label>
                </div>

                <div class="growth-form-group growth-form-group--secondary">
                  <div class="growth-group-label">实验上下文（选填）</div>
                  <div class="form-two-col">
                    <label class="ui-field-label">关联步骤
                      <select id="sp-parent" class="ui-select">
                        ${data.experimentSteps
                          .map(
                            (s) => `<option value="${s.id}" ${s.id === presetParent ? "selected" : ""}>${s.id} · ${escapeHtml(s.title)}</option>`
                          )
                          .join("")}
                      </select>
                    </label>
                    <label class="ui-field-label">昵称
                      <input id="sp-author" class="ui-input" type="text" placeholder="选填" />
                    </label>
                  </div>

                  <div class="form-two-col">
                    <label class="ui-field-label">对照方案
                      <input id="sp-path" class="ui-input" type="text" placeholder="选填" />
                    </label>
                    <label class="ui-field-label">器材
                      <input id="sp-gear" class="ui-input" type="text" placeholder="选填" />
                    </label>
                  </div>
                </div>

                <div class="growth-form-footer">
                  <label class="growth-checkbox-label">
                    <input id="sp-submit-review" type="checkbox" checked />
                    <span>同时提交教师审阅</span>
                  </label>

                  <div class="growth-action-row">
                    <button type="submit" class="br-btn-cobalt">保存到实验树</button>
                    <button type="button" id="sp-fill-demo" class="pc-btn-secondary pc-btn-sm">填入示例</button>
                    <button type="button" id="sp-export-json" class="pc-btn-secondary pc-btn-sm">${uiIcon("download", 13)} 导出</button>
                  </div>
                </div>
              </form>
            </section>

            <!-- Compact Interactive Phenomenon Hints -->
            <section class="clay-card-white">
              <div class="growth-card-head">
                <strong class="growth-section-title">常见实验疑难</strong>
                <div class="growth-pill-group">
                  ${SOCRATIC_SCENARIOS.map(
                    (s) => `
                    <button type="button" class="pc-btn-secondary pc-btn-sm ${s.id === activeSocId ? "is-active" : ""}" data-pick-soc="${s.id}">
                      ${escapeHtml(s.tag)}
                    </button>
                  `
                  ).join("")}
                </div>
              </div>

              <div class="growth-dilemma">${escapeHtml(soc.dilemma)}</div>

              <div class="growth-steps">
                ${stepsToRender
                  .map(
                    (st, i) => `
                  <div class="ui-static-box growth-step-row">
                    <span class="tabular-nums growth-step-num">${i + 1}</span>
                    <span>${formatInlineMathText(st)}</span>
                  </div>
                `
                  )
                  .join("")}
              </div>

              <div class="growth-socratic-footer">
                <div class="growth-chip-row">
                  ${soc.concepts
                    .map((cid) => {
                      const c = conceptMap.get(cid);
                      return `<button type="button" class="wiki-chip" data-select-concept="${cid}">${escapeHtml(c ? c.name : cid)}</button>`;
                    })
                    .join("")}
                </div>
                <button type="button" class="pc-btn-secondary pc-btn-sm" data-copy-prompt="${escapeHtml(promptToRender)}">
                  ${uiIcon("copy", 12)} 复制提问词
                </button>
              </div>
            </section>
          </div>

          <!-- Right: Open Inquiry Candidates + Visible Sprouts (Zero card-in-card borders) -->
          <div class="growth-column">
            <section class="clay-card-white">
              <div class="growth-card-head">
                <strong class="growth-section-title">开放课题</strong>
                <span class="pc-badge pc-badge-forest tabular-nums">${data.growthCandidates.length}</span>
              </div>
              <div class="growth-list">
                ${data.growthCandidates
                  .map(
                    (g) => `
                  <button type="button" class="growth-candidate-row" data-open-sprout="${g.id}">
                    <span class="growth-candidate-main">
                      <span class="growth-candidate-title">${escapeHtml(g.title)}</span>
                      <span class="growth-candidate-desc">${escapeHtml(g.question)}</span>
                    </span>
                    <span class="growth-row-arrow" aria-hidden="true">→</span>
                  </button>
                `
                  )
                  .join("")}
              </div>
            </section>

            <section class="clay-card-white">
              <div class="growth-card-head">
                <strong class="growth-section-title">我的点子 <span class="tabular-nums" style="color:var(--br-muted)">(${visibleSprouts.length})</span></strong>
                ${
                  visibleSprouts.length
                    ? `<button type="button" id="sp-clear-all" class="growth-clear-btn">清空</button>`
                    : ""
                }
              </div>
              ${
                visibleSprouts.length === 0
                  ? `<div class="ui-static-box" style="text-align:center;color:var(--br-muted)">暂无点子，完成左侧表单后将保存在这里</div>`
                  : `<div class="growth-list">
                       ${visibleSprouts
                         .map((sp) => {
                           const st = sp.visibilityStatus || "private_draft";
                           const statusTxt =
                             st === "approved_public"
                               ? "已公开"
                               : st === "returned_with_feedback"
                               ? "需修改"
                               : st === "pending_review"
                               ? "待审阅"
                               : "草稿";
                           const dotColor =
                             st === "approved_public"
                               ? "var(--br-green)"
                               : st === "returned_with_feedback"
                               ? "var(--br-red)"
                               : "var(--br-gold)";
                           return `
                             <div class="growth-sprout-row">
                               <div class="growth-sprout-head">
                                 <div class="growth-sprout-meta" data-open-custom-sprout="${sp.id}">
                                   <div class="growth-sprout-title">${escapeHtml(sp.title)}</div>
                                   <div class="growth-sprout-sub">
                                     <span class="pc-status-inline"><span class="pc-dot" style="background:${dotColor}"></span>${statusTxt}</span>
                                     <span class="tabular-nums" style="font-size:12px;color:var(--br-muted)">${sp.parentStepId}</span>
                                   </div>
                                 </div>
                                 <button type="button" class="pc-btn-secondary pc-btn-sm" style="flex-shrink:0" data-sync-vlab="${sp.id}">发往课题组</button>
                               </div>
                               ${
                                 sp.aiCheckHint
                                   ? `<div class="ui-static-box ui-static-box--amber" style="margin-top:8px;padding:7px 10px;font-size:12px">${escapeHtml(sp.aiCheckHint)}</div>`
                                   : ""
                               }
                             </div>
                           `;
                         })
                         .join("")}
                     </div>`
              }
            </section>
          </div>
        </div>
      </div>
    </div>
  `;
}
