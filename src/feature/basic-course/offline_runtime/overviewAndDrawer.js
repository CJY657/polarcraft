// ============================================================================
// Student-First Dual-Stage Drawer, Three-Path Onboarding, Prediction Hooks,
// Prerequisite Ladders, Mastery Quizzes & Dual-Stage Admin Console (V3.0)
// Warm Paper & Ink Studio Aesthetic — 100% preserved interactive contracts.
// ============================================================================

import {
  BRANCH_COLORS,
  UNIT_COLORS,
  escapeHtml,
  formatInlineMathText,
  renderLatexToHtml,
  uiIcon,
} from "./mathAndHelpers.js";
import { getConceptLesson } from "../data/lessons/index.js";
import { renderDirectoryInspectorHtml } from "./directoryCatalog.js";

/**
 * Render Khan Academy style detailed structured lesson inside right-hand concept drawer.
 */
function renderKhanAcademyLessonHtml(lesson, concept, isBeginner) {
  if (!lesson) return "";
  const leadText = isBeginner
    ? lesson.lead?.hs || concept.hs?.meaning || concept.meaning
    : lesson.lead?.undergrad || concept.meaning;
  const secondaryLead = isBeginner
    ? null
    : lesson.lead?.hs && lesson.lead.hs !== leadText
    ? lesson.lead.hs
    : null;

  const intuitionHtml =
    Array.isArray(lesson.intuition) && lesson.intuition.length > 0
      ? `
        <section class="ka-section" aria-label="物理直觉与核心图像">
          <div class="ka-section-head">
            <span class="ka-section-badge ka-badge--cobalt">1</span>
            <h4 class="ka-section-title">物理直觉与核心图像</h4>
          </div>
          <div class="ka-prose">
            ${lesson.intuition.map((p) => `<p>${formatInlineMathText(p)}</p>`).join("")}
          </div>
        </section>
      `
      : "";

  const formulas = Array.isArray(lesson.formulas) ? lesson.formulas : [];
  const formulasHtml =
    formulas.length > 0
      ? `
        <section class="ka-section" aria-label="核心公式与符号拆解">
          <div class="ka-section-head">
            <span class="ka-section-badge ka-badge--purple">2</span>
            <h4 class="ka-section-title">核心公式与符号拆解</h4>
          </div>
          <div class="ka-formula-stack">
            ${formulas
              .map((f) => {
                const formulaDisplay = f.latex
                  ? `<div class="ka-math-block">${renderLatexToHtml(f.latex, true)}</div>`
                  : f.plainMath
                  ? `<div class="ka-math-block">${formatInlineMathText(f.plainMath)}</div>`
                  : "";
                const symbolsHtml =
                  Array.isArray(f.symbols) && f.symbols.length > 0
                    ? `
                      <dl class="ka-symbol-list">
                        ${f.symbols
                          .map(
                            ([sym, desc]) => `
                          <div class="ka-symbol-row">
                            <dt class="ka-symbol-key">${renderLatexToHtml(sym, false)}</dt>
                            <dd class="ka-symbol-desc">${formatInlineMathText(desc)}</dd>
                          </div>
                        `
                          )
                          .join("")}
                      </dl>
                    `
                    : "";
                const noteHtml = f.intuition
                  ? `<div class="ka-formula-note"><span class="ka-formula-note-label">公式直觉</span>${formatInlineMathText(f.intuition)}</div>`
                  : "";
                return `
                  <div class="ka-formula-card">
                    ${f.title ? `<div class="ka-formula-title">${formatInlineMathText(f.title)}</div>` : ""}
                    ${formulaDisplay}
                    ${symbolsHtml}
                    ${noteHtml}
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>
      `
      : "";

  const steps = Array.isArray(lesson.steps) ? lesson.steps : [];
  const stepsHtml =
    steps.length > 0
      ? `
        <section class="ka-section" aria-label="分步推理思路">
          <div class="ka-section-head">
            <span class="ka-section-badge ka-badge--green">3</span>
            <h4 class="ka-section-title">分步推理思路</h4>
          </div>
          <ol class="ka-step-list">
            ${steps
              .map(
                (st, idx) => `
              <li class="ka-step-item">
                <span class="ka-step-num tabular-nums">${idx + 1}</span>
                <div class="ka-step-body">
                  <div class="ka-step-title">${formatInlineMathText(st.title)}</div>
                  <div class="ka-step-detail">${formatInlineMathText(st.detail)}</div>
                </div>
              </li>
            `
              )
              .join("")}
          </ol>
        </section>
      `
      : "";

  const ex = lesson.workedExample;
  const exampleHtml = ex
    ? `
      <section class="ka-section" aria-label="经典例题精讲">
        <div class="ka-section-head">
          <span class="ka-section-badge ka-badge--gold">4</span>
          <h4 class="ka-section-title">经典例题精讲</h4>
        </div>
        <div class="ka-example-card">
          <div class="ka-example-title">${formatInlineMathText(ex.title)}</div>
          <div class="ka-example-problem">
            <span class="ka-pill-tag">题目</span>
            <div>${formatInlineMathText(ex.problem)}</div>
          </div>
          <details class="ka-example-details" open>
            <summary>查看分步解析</summary>
            <ol class="ka-example-steps">
              ${(ex.steps || []).map((st) => `<li>${formatInlineMathText(st)}</li>`).join("")}
            </ol>
            <div class="ka-example-answer">
              <span class="ka-answer-label">结论</span>
              <div>${formatInlineMathText(ex.answer)}</div>
            </div>
          </details>
        </div>
      </section>
    `
    : "";

  const misconceptions = Array.isArray(lesson.misconceptions) ? lesson.misconceptions : [];
  const misconceptionsHtml =
    misconceptions.length > 0
      ? `
        <section class="ka-section" aria-label="常见误区辨析">
          <div class="ka-section-head">
            <span class="ka-section-badge ka-badge--red">5</span>
            <h4 class="ka-section-title">常见误区辨析</h4>
          </div>
          <div class="ka-misconception-list">
            ${misconceptions
              .map(
                (m) => `
              <div class="ka-misconception-card">
                <div class="ka-mc-row ka-mc-row--wrong">
                  <span class="ka-mc-tag">误区</span>
                  <div>${formatInlineMathText(m.wrong)}</div>
                </div>
                <div class="ka-mc-row ka-mc-row--right">
                  <span class="ka-mc-tag">正解</span>
                  <div>${formatInlineMathText(m.right)}</div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </section>
      `
      : "";

  const labHtml = lesson.labApplication
    ? `
      <div class="ka-lab-card">
        <div class="ka-lab-head">${uiIcon("flask", 14)} 实验关联与动手建议</div>
        <div class="ka-lab-body">${formatInlineMathText(lesson.labApplication)}</div>
      </div>
    `
    : "";

  return `
    <div class="ka-lesson" data-ka-concept="${escapeHtml(concept.id)}">
      <div class="ka-lead-card">
        <div class="ka-lead-kicker">${isBeginner ? "直观导读 · 中学版" : "核心定义 · 本科定量版"}</div>
        <div class="ka-lead-main">${formatInlineMathText(leadText)}</div>
        ${secondaryLead ? `<div class="ka-lead-sub">${formatInlineMathText(secondaryLead)}</div>` : ""}
      </div>
      ${intuitionHtml}
      ${formulasHtml}
      ${stepsHtml}
      ${exampleHtml}
      ${misconceptionsHtml}
      ${labHtml}
    </div>
  `;
}

/**
 * Render Right-Hand Inspector Drawer in Workbench (Differentiated: 中学版 vs 本科定量版)
 */
function renderAnswerMark(stateCls) {
  if (stateCls === "is-correct") return `<span class="quiz-option-mark">✓ 正确答案</span>`;
  if (stateCls === "is-wrong") return `<span class="quiz-option-mark">✕ 你的选择</span>`;
  return "";
}

export function renderDrawerContent(data, state) {
  const sel = state.selectedEntity || { kind: "welcome" };
  const isBeginner = state.audience === "beginner";
  const masteredSet = state.masteredSet || new Set();
  const predictionAnswers = state.predictionAnswers || {};
  const quizAnswers = state.quizAnswers || {};

  const photoMap = data.labPhotos || {};
  const resByCode = new Map(data.resources.map((r) => [r.code, r]));
  const conceptMap = new Map(data.concepts.map((c) => [c.id, c]));
  const qMap = new Map(data.questionCases.map((q) => [q.id, q]));

  const targetConcepts = isBeginner ? data.concepts.filter((c) => c.isCoreHs !== false) : data.concepts;
  const masteredCount = targetConcepts.filter((c) => masteredSet.has(c.id)).length;
  const totalTargetCount = targetConcepts.length;
  const pct = Math.min(100, Math.round((masteredCount / Math.max(1, totalTargetCount)) * 100));

  const progressWidgetHtml = `
    <div class="pc-progress-box">
      <div class="pc-progress-head">
        <span style="color:var(--clay-body);font-weight:500">${
          isBeginner ? "中学核心骨架进度" : "全课光学概念掌握进度"
        }</span>
        <span class="tabular-nums" style="color:var(--pc-jade-teal);font-weight:600">${masteredCount} / ${totalTargetCount} (${pct}%)</span>
      </div>
      <div class="pc-progress-track">
        <div class="pc-progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
  `;

  // -1. DIRECTORY CATEGORY / SUBCATEGORY OVERVIEW (大类 / 小类)
  if ((sel.kind === "directory-group" || sel.kind === "directory-subgroup") && state._directorySnapshot) {
    const dirView = renderDirectoryInspectorHtml(state._directorySnapshot, sel, state);
    if (dirView) return dirView;
  }

  // 0. DEFAULT WELCOME — BRILLIANT HOME CARD LAYOUT (b_home1.jpg)
  if (sel.kind === "welcome") {
    const topicTiles = [
      ["冰洲石", "I1", "冰洲石", "#2e5bff", `<polygon points="16,4 28,16 16,28 4,16" fill="#eef2ff" stroke="#2e5bff" stroke-width="2.2"/><line x1="6" y1="16" x2="26" y2="12" stroke="#2e5bff" stroke-width="2"/><line x1="6" y1="16" x2="26" y2="21" stroke="#e03e3e" stroke-width="2"/>`],
      ["反射偏振", "R1", "反射", "#26b84c", `<line x1="4" y1="24" x2="28" y2="24" stroke="#111" stroke-width="2"/><polyline points="6,8 16,24 26,8" fill="none" stroke="#26b84c" stroke-width="2.4" stroke-linecap="round"/>`],
      ["色偏振", "C1", "色偏振", "#e03e3e", `<rect x="5" y="7" width="13" height="18" rx="3" fill="#ffe4e6" stroke="#e03e3e" stroke-width="2"/><rect x="14" y="7" width="13" height="18" rx="3" fill="#fef3c7" stroke="#f59e0b" stroke-width="2" fill-opacity="0.8"/>`],
      ["旋光", "O1", "旋光", "#6b4eff", `<circle cx="16" cy="16" r="10" fill="#f3f0ff" stroke="#6b4eff" stroke-width="2.2"/><path d="M16 6 A10 10 0 0 1 25 20" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.5" fill="#6b4eff"/>`],
      ["散射", "S1", "散射", "#0ea5e9", `<circle cx="16" cy="16" r="5" fill="#0ea5e9"/><line x1="16" y1="4" x2="16" y2="8" stroke="#0ea5e9" stroke-width="2"/><line x1="16" y1="24" x2="16" y2="28" stroke="#0ea5e9" stroke-width="2"/><line x1="4" y1="16" x2="8" y2="16" stroke="#0ea5e9" stroke-width="2"/><line x1="24" y1="16" x2="28" y2="16" stroke="#0ea5e9" stroke-width="2"/>`],
      ["研究进阶", "A1", "前沿", "#d97706", `<rect x="6" y="18" width="5" height="9" rx="1.5" fill="#2e5bff"/><rect x="13.5" y="12" width="5" height="15" rx="1.5" fill="#26b84c"/><rect x="21" y="6" width="5" height="21" rx="1.5" fill="#f59e0b"/>`],
    ];
    const litDots = Math.min(6, Math.max(0, Math.round((masteredCount / Math.max(1, totalTargetCount)) * 6)));
    return {
      headerHtml: `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--br-ink);letter-spacing:-0.02em">开始探索</h3>
          <span class="tabular-nums" style="font-size:12.5px;font-weight:700;color:var(--br-muted)">${masteredCount} / ${totalTargetCount}</span>
        </div>
      `,
      bodyHtml: `
        <!-- Brilliant Streak & Progress Strip -->
        <div class="br-streak-card">
          <div>
            <div class="br-streak-num tabular-nums">
              <span>${masteredCount}</span>
              <span class="br-streak-bolt" style="width:22px;height:22px;font-size:12px">⚡</span>
            </div>
            <div style="font-size:12px;color:var(--br-muted);margin-top:4px">${isBeginner ? "中学核心" : "全课概念"} · ${pct}%</div>
          </div>
          <div class="br-streak-dots" aria-label="六大主题进度">
            ${[1, 2, 3, 4, 5, 6]
              .map((n) => `<span class="br-streak-dot ${n <= litDots ? "is-lit" : ""}">${n <= litDots ? "⚡" : n}</span>`)
              .join("")}
          </div>
        </div>

        ${
          !state.hideQuickSteps
            ? `<div class="wb-welcome-tips" id="wb-welcome-tips">
                 <span>点击节点查看详情 · <kbd class="bc-kbd-sm">⌘K</kbd> 搜索</span>
                 <button type="button" id="close-quick-steps" class="bc-trail-icon-close" style="width:22px;height:22px" aria-label="关闭提示">${uiIcon("x", 12)}</button>
               </div>`
            : ""
        }

        <!-- Brilliant Recommended Hero Card (b_home1.jpg) -->
        <div class="br-home-hero-card">
          <div class="br-rec-pill">推荐起点</div>
          <div style="font-size:20px;font-weight:900;color:var(--br-ink);letter-spacing:-0.025em;margin-bottom:2px">冰洲石双影与偏振</div>
          <div class="br-level-label" style="margin-bottom:16px">LEVEL 1</div>

          <div style="margin:0 auto 18px;width:136px;height:104px;display:flex;align-items:center;justify-content:center">
            ${
              photoMap.calcite_split_1
                ? `<img src="${photoMap.calcite_split_1.dataUri}" alt="冰洲石双影" style="width:136px;height:104px;object-fit:cover;border-radius:14px;border:2px solid var(--br-border)" />`
                : `<svg viewBox="0 0 120 96" width="120" height="96" aria-hidden="true">
                     <polygon points="34,18 90,18 76,78 20,78" fill="#eef2ff" stroke="#111" stroke-width="2.5"/>
                     <line x1="6" y1="48" x2="28" y2="48" stroke="#111" stroke-width="3" stroke-linecap="round"/>
                     <line x1="28" y1="48" x2="83" y2="38" stroke="#2e5bff" stroke-width="3"/>
                     <line x1="28" y1="48" x2="80" y2="62" stroke="#f5a623" stroke-width="3"/>
                     <line x1="83" y1="38" x2="114" y2="38" stroke="#2e5bff" stroke-width="3" stroke-linecap="round"/>
                     <line x1="80" y1="62" x2="114" y2="62" stroke="#f5a623" stroke-width="3" stroke-linecap="round"/>
                   </svg>`
            }
          </div>

          <button type="button" class="br-btn-cobalt" style="width:100%" data-open-question="I1">
            开始探索
          </button>
        </div>

        <!-- 6 Square Topic Icon Tiles (b_home1.jpg bottom strip) -->
        <div class="br-tile-strip">
          ${topicTiles
            .map(
              ([fam, qid, label, _color, svgInner]) => `
            <button type="button" class="br-topic-tile" data-expand-family="${fam}" data-open-q="${qid}">
              <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">${svgInner}</svg>
              <span class="br-topic-tile-label">${label}</span>
            </button>
          `
            )
            .join("")}
        </div>

        <!-- Single Compact Sandbox Shortcut -->
        <button type="button" class="pc-btn-secondary" style="width:100%;justify-content:space-between" data-goto-tab="sandbox">
          <span style="display:inline-flex;align-items:center;gap:8px">${uiIcon("sliders", 15)} 冰洲石交互沙盘</span>
          <span>→</span>
        </button>
      `,
    };
  }

  // 1. Experiment Step / Question View
  if (sel.kind === "step" || sel.kind === "question") {
    const stepObj = sel.kind === "step" ? data.experimentSteps.find((s) => s.id === sel.id) : null;
    const qId = stepObj ? stepObj.questionCaseId : sel.id;
    const qObj = qMap.get(qId) || data.questionCases[0];

    const photos = (stepObj ? stepObj.photoIds : qObj.photoIds)
      .map((pid) => photoMap[pid])
      .filter(Boolean);

    const resCodes = stepObj && stepObj.resourceCodes.length ? stepObj.resourceCodes : qObj.resourceCodes;
    const mediaItems = resCodes.map((c) => resByCode.get(c)).filter(Boolean);

    const allSortedLinks = [...qObj.links].sort((a, b) => b.stars - a.stars);
    const primaryLinks = isBeginner
      ? allSortedLinks.filter((l) => l.isCoreHs !== false)
      : allSortedLinks;
    const extraLinks = isBeginner
      ? allSortedLinks.filter((l) => l.isCoreHs === false)
      : [];

    const firstCalc = allSortedLinks.find((l) => l.calculatorId)?.calculatorId;

    const dispTitle = stepObj
      ? `${stepObj.id} ${stepObj.title}`
      : isBeginner && qObj.hs
      ? qObj.hs.title
      : qObj.title;
    const dispObs = isBeginner && qObj.hs ? qObj.hs.observation : qObj.observation;
    const dispQuestion = stepObj
      ? stepObj.question
      : isBeginner && qObj.hs
      ? qObj.hs.question
      : qObj.question;
    const dispAction = stepObj
      ? stepObj.action
      : isBeginner && qObj.hs
      ? qObj.hs.action
      : qObj.next;

    // Brilliant Tactile Interactive Prediction Card (b_lesson1.jpg)
    let predictionHtml = "";
    if (qObj.prediction) {
      const pred = qObj.prediction;
      const chosenIdx = predictionAnswers[qObj.id];
      const hasAnswered = chosenIdx !== undefined;
      const isCorrect = chosenIdx === pred.answerIdx;
      predictionHtml = `
        <div class="quiz-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="br-level-label">实验预测</span>
            ${
              hasAnswered
                ? `<span class="pc-badge ${isCorrect ? "pc-badge-forest" : "pc-badge-stars-3"}">${
                    isCorrect ? "✓ 正确" : "解析"
                  }</span>`
                : ""
            }
          </div>
          <div style="font-size:14.5px;font-weight:700;color:var(--br-ink);margin-bottom:4px;line-height:1.5">${escapeHtml(pred.question)}</div>
          <div>
            ${pred.options
              .map((opt, idx) => {
                const picked = chosenIdx === idx;
                const rightOpt = hasAnswered && idx === pred.answerIdx;
                const stateCls = rightOpt ? "is-correct" : picked && !isCorrect ? "is-wrong" : "";
                return `
                  <button type="button" data-predict-q="${qObj.id}" data-predict-idx="${idx}" class="quiz-option-btn ${stateCls}">
                    <span style="display:flex;align-items:center;gap:10px">
                      <span class="br-choice-key">${String.fromCharCode(65 + idx)}</span>
                      <span>${escapeHtml(opt)}</span>
                    </span>
                    ${renderAnswerMark(stateCls)}
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            hasAnswered
              ? `<div class="ui-static-box ui-static-box--forest" style="margin-top:12px;font-size:13px;line-height:1.58">
                   ${escapeHtml(pred.reveal)}
                 </div>`
              : ""
          }
        </div>
      `;
    }

    return {
      headerHtml: `
        <div class="wb-breadcrumb">
          <button type="button" class="crumb" data-back-welcome="1">← 返回</button>
          <span>/</span>
          <button type="button" class="crumb" data-expand-family="${escapeHtml(stepObj ? stepObj.branch : qObj.unit)}" data-open-q="${qObj.id}">${escapeHtml(qObj.unit)}</button>
          <span>/</span>
          <strong style="color:var(--br-ink);font-family:var(--font-mono)">${escapeHtml(stepObj ? stepObj.id : qObj.id)}</strong>
        </div>
        <h3 style="margin:0 0 12px;font-size:18px;font-weight:800;line-height:1.35;color:var(--br-ink);letter-spacing:-0.02em">
          ${escapeHtml(dispTitle)}
        </h3>
        <div class="wb-action-row">
          <button type="button" class="pc-btn-primary pc-btn-sm" data-project-to-kg="${qObj.id}">
            ${uiIcon("target", 13)} 点亮 ${primaryLinks.length} 个关联概念
          </button>
          ${
            qObj.unit === "冰洲石"
              ? `<button type="button" class="pc-btn-secondary pc-btn-sm" data-goto-tab="sandbox">${uiIcon("sliders", 13)} 光路沙盘</button>`
              : firstCalc
              ? `<button type="button" class="pc-btn-secondary pc-btn-sm" data-open-calc="${firstCalc}">${uiIcon("sliders", 13)} 交互模拟</button>`
              : ""
          }
        </div>
      `,
      bodyHtml: `
        ${
          photos.length
            ? `<div class="wb-photo-grid ${photos.length === 1 ? "wb-photo-grid--single" : ""}">
                 ${photos
                   .slice(0, 2)
                   .map(
                     (ph) => `
                   <div class="wb-photo-tile" data-lightbox-img="${ph.id}" title="点击放大">
                     <img src="${ph.dataUri}" alt="${escapeHtml(ph.caption)}" />
                   </div>
                 `
                   )
                   .join("")}
               </div>`
            : ""
        }

        <!-- Clean Brilliant Question + Observation Lead -->
        <div style="margin-bottom:16px">
          <div style="font-size:15.5px;font-weight:800;color:var(--br-ink);line-height:1.45;margin-bottom:8px">${escapeHtml(dispQuestion)}</div>
          <div style="font-size:13.5px;color:var(--br-body);line-height:1.62">${escapeHtml(dispObs)}</div>
        </div>

        ${predictionHtml}

        <!-- Clean Concept List (Zero Badge Pileup) -->
        <div class="wb-section">
          <div class="wb-section-heading">核心概念 (${primaryLinks.length})</div>
          <div style="display:grid;gap:4px">
            ${primaryLinks
              .map((lk) => {
                const isDone = masteredSet.has(lk.knowledge);
                const brColor = BRANCH_COLORS[lk.branch] || "#2e5bff";
                return `
                  <div class="ui-list-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px" data-select-concept="${lk.knowledge}">
                    <span style="font-weight:700;font-size:13.5px;color:var(--br-ink);display:inline-flex;align-items:center;gap:8px;min-width:0">
                      <span class="pc-dot" style="background:${isDone ? "var(--br-green)" : brColor}"></span>
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(lk.knowledgeName)}</span>
                    </span>
                    <span style="font-size:12px;font-weight:700;color:${isDone ? "var(--br-green)" : "var(--br-muted)"};flex-shrink:0">${isDone ? "✓" : "→"}</span>
                  </div>
                `;
              })
              .join("")}
          </div>

          ${
            extraLinks.length
              ? `<details class="ui-disclosure ui-disclosure--flush" style="margin-top:8px">
                   <summary>大学拓展概念 (${extraLinks.length})</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:2px;padding:6px 0">
                     ${extraLinks
                       .map(
                         (lk) => `
                       <div class="ui-list-row" style="display:flex;justify-content:space-between;align-items:center" data-select-concept="${lk.knowledge}">
                         <strong style="font-size:13px">${escapeHtml(lk.knowledgeName)}</strong>
                         <span style="font-size:12px;color:var(--br-muted)">→</span>
                       </div>
                     `
                       )
                       .join("")}
                   </div>
                 </details>`
              : ""
          }
        </div>

        <!-- Collapsed Next Action & Media -->
        <div class="wb-section" style="padding-top:8px">
          <details class="ui-disclosure ui-disclosure--flush">
            <summary>动手验证与延伸</summary>
            <div class="ui-disclosure-body" style="padding:8px 0 12px">
              <div style="font-size:13px;color:var(--br-body);line-height:1.6;margin-bottom:10px">${escapeHtml(dispAction)}</div>
              <button type="button" class="pc-btn-secondary pc-btn-sm" style="width:100%" data-plant-from="${
                stepObj ? stepObj.id : qObj.experimentSteps[0] || "E08"
              }">
                ${uiIcon("sprout", 13)} 记录新实验点子 →
              </button>
            </div>
          </details>

          ${
            mediaItems.length
              ? `<details class="ui-disclosure ui-disclosure--flush">
                   <summary>配套视频与课件 (${mediaItems.length})</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:2px;padding:6px 0;max-height:200px;overflow-y:auto">
                     ${mediaItems
                       .slice(0, 16)
                       .map(
                         (m) => `
                       <div class="ui-list-row" style="padding:7px 8px;display:flex;align-items:center;justify-content:space-between;gap:8px" data-open-media="${m.code}">
                         <span style="font-size:12.5px;font-weight:600;color:var(--br-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(m.title)}</span>
                         <span style="font-size:12px;color:var(--br-cobalt);font-weight:700;flex-shrink:0">打开</span>
                       </div>
                     `
                       )
                       .join("")}
                   </div>
                 </details>`
              : ""
          }
        </div>
      `,
    };
  }

  // 2. Granular Concept Card
  if (sel.kind === "concept") {
    const c = conceptMap.get(sel.id) || data.concepts[0];
    const hs = c.hs || {};
    const isMastered = masteredSet.has(c.id);
    const semEdges = data.knowledgeLinks.filter((r) => r.source === c.id || r.target === c.id);
    const calcObj = c.calculatorId ? data.calculators.find((x) => x.id === c.calculatorId) : null;

    const theoryMatch = data.theoryChapters.find((tc) => {
      if (c.branch === "各向异性传播" && tc.id === "theory_crystal") return true;
      if ((c.module === "偏振态的描述" || c.module === "偏振分析与调控") && tc.id === "theory_polarization") return true;
      if (c.branch === "原子与凝聚态物理" && tc.id === "theory_micro") return true;
      if (c.branch === "发光与光谱" && tc.id === "theory_decay") return true;
      if (c.branch === "光学检测" && tc.id === "theory_measurement") return true;
      if ((c.branch === "界面光学" || c.module === "线性延迟与光弹性") && tc.id === "theory_reflection_color") return true;
      if ((c.module === "自然旋光与磁光" || c.branch === "电磁散射") && tc.id === "theory_rotation_scattering") return true;
      return false;
    });

    const prereqList = (hs.prereqIds || []).map((pid) => conceptMap.get(pid)).filter(Boolean);

    let interactiveQuizHtml = "";
    if (c.mcQuiz) {
      const mcq = c.mcQuiz;
      const pickedIdx = quizAnswers[c.id];
      const answered = pickedIdx !== undefined;
      const right = pickedIdx === mcq.answerIdx;
      interactiveQuizHtml = `
        <div class="quiz-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="br-level-label" style="color:var(--br-green)">随堂自测</span>
            ${answered ? `<span class="pc-badge ${right ? "pc-badge-forest" : "pc-badge-crimson"}">${right ? "✓ 正确" : "再看看"}</span>` : ""}
          </div>
          <div style="font-size:14.5px;font-weight:700;color:var(--br-ink);margin-bottom:4px;line-height:1.5">${formatInlineMathText(mcq.question)}</div>
          <div>
            ${mcq.options
              .map((opt, idx) => {
                const isPicked = pickedIdx === idx;
                const isAns = answered && idx === mcq.answerIdx;
                const stateCls = isAns ? "is-correct" : isPicked && !right ? "is-wrong" : "";
                return `
                  <button type="button" data-quiz-concept="${c.id}" data-quiz-idx="${idx}" class="quiz-option-btn ${stateCls}">
                    <span style="display:flex;align-items:center;gap:10px">
                      <span class="br-choice-key">${String.fromCharCode(65 + idx)}</span>
                      <span>${formatInlineMathText(opt)}</span>
                    </span>
                    ${renderAnswerMark(stateCls)}
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            answered
              ? `<div class="ui-static-box ${right ? "ui-static-box--forest" : "ui-static-box--crimson"}" style="margin-top:12px;font-size:13px;line-height:1.58">
                   ${formatInlineMathText(mcq.explanation)}
                 </div>`
              : ""
          }
        </div>
      `;
    }

    const aiPromptToUse = isBeginner && hs.askAi ? hs.askAi : c.askAiPrompt;
    const lesson = getConceptLesson(c);
    const khanLessonHtml = renderKhanAcademyLessonHtml(lesson, c, isBeginner);

    return {
      headerHtml: `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
          <div class="wb-breadcrumb" style="margin:0">
            <button type="button" class="crumb" data-back-welcome="1">← 返回</button>
            <span>/</span>
            <button type="button" class="crumb" data-switch-view="kg-mindmap">${escapeHtml(c.branch)}</button>
          </div>
          <button type="button" data-toggle-mastery="${c.id}" class="pc-btn-secondary pc-btn-sm ${isMastered ? "is-active" : ""}" style="min-height:28px;padding:0 11px">
            ${isMastered ? "✓ 已掌握" : "标为已掌握"}
          </button>
        </div>
        <h3 style="margin:0 0 6px;font-size:19px;font-weight:900;color:var(--br-ink);letter-spacing:-0.02em">${escapeHtml(c.name)}</h3>
        ${hs.subtitle ? `<div style="font-size:12.5px;color:var(--br-muted);margin-bottom:10px">${escapeHtml(hs.subtitle)}</div>` : `<div style="height:4px"></div>`}
        <div class="wb-action-row">
          ${
            calcObj
              ? `<button type="button" class="pc-btn-primary pc-btn-sm" data-open-calc="${calcObj.id}">
                   ${uiIcon("sliders", 13)} 交互模拟 (${calcObj.id})
                 </button>`
              : ""
          }
          <button type="button" class="pc-btn-secondary pc-btn-sm" data-focus-galaxy="${c.id}">
            ${uiIcon("network", 13)} 关联邻域
          </button>
        </div>
      `,
      bodyHtml: `
        ${
          prereqList.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">
                 ${prereqList
                   .map(
                     (p) =>
                       `<button type="button" class="wiki-chip" data-select-concept="${p.id}">前置：${escapeHtml(p.name)}</button>`
                   )
                   .join("")}
               </div>`
            : ""
        }

        ${khanLessonHtml}

        ${interactiveQuizHtml}

        <div class="wb-section" style="padding-top:6px">
          <details class="ui-disclosure ui-disclosure--flush">
            <summary>适用边界与课程补充</summary>
            <div class="ui-disclosure-body" style="padding:8px 0 12px;display:grid;gap:8px">
              <div><strong>边界限制：</strong>${formatInlineMathText(c.limit || hs.pitfall || "")}</div>
              ${!isBeginner && c.tiers?.undergrad?.action ? `<div><strong>实验行动：</strong>${formatInlineMathText(c.tiers.undergrad.action)}</div>` : ""}
              ${!isBeginner && c.tiers?.research?.deep ? `<div><strong>进阶延伸：</strong>${formatInlineMathText(c.tiers.research.deep)}</div>` : ""}
            </div>
          </details>

          ${
            c.usedInQuestions.length
              ? `<details class="ui-disclosure ui-disclosure--flush">
                   <summary>相关实验 (${c.usedInQuestions.length})</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:2px;padding:6px 0">
                     ${c.usedInQuestions
                       .map(
                         (uq) => `
                       <div class="ui-list-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px" data-open-question="${uq.questionId}">
                         <strong style="font-size:13px">${uq.questionId} · ${escapeHtml(uq.questionTitle)}</strong>
                         <span style="font-size:12px;color:var(--br-cobalt);flex-shrink:0">→</span>
                       </div>
                     `
                       )
                       .join("")}
                   </div>
                 </details>`
              : ""
          }

          ${
            semEdges.length
              ? `<details class="ui-disclosure ui-disclosure--flush">
                   <summary>关联概念 (${semEdges.length})</summary>
                   <div class="ui-disclosure-body" style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 0 12px">
                     ${semEdges
                       .map((ed) => {
                         const otherId = ed.source === c.id ? ed.target : ed.source;
                         const other = conceptMap.get(otherId);
                         return `<button type="button" class="wiki-chip" data-select-concept="${otherId}">${escapeHtml(other ? other.name : otherId)}</button>`;
                       })
                       .join("")}
                   </div>
                 </details>`
              : ""
          }

          ${
            theoryMatch
              ? `<details class="ui-disclosure ui-disclosure--flush">
                   <summary>完整公式推导（${escapeHtml(theoryMatch.title || "理论讲义")}）</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:8px;padding:8px 0 12px">
                     ${theoryMatch.blocks
                       .filter((b) => b.type === "p" || b.type === "eq")
                       .slice(0, 8)
                       .map((b) =>
                         b.type === "eq"
                           ? `<div class="math-box">${renderLatexToHtml(b.tex, true)}<div class="math-caption">${formatInlineMathText(b.plain)}</div></div>`
                           : `<p style="margin:0;line-height:1.65">${formatInlineMathText(b.text)}</p>`
                       )
                       .join("")}
                   </div>
                 </details>`
              : ""
          }

          <details class="ui-disclosure ui-disclosure--flush">
            <summary>AI 助教提问词</summary>
            <div class="ui-disclosure-body" style="padding:8px 0 12px">
              <div style="font-size:12.5px;color:var(--br-body);line-height:1.6;margin-bottom:10px">“${escapeHtml(aiPromptToUse)}”</div>
              <button type="button" class="pc-btn-secondary pc-btn-sm" data-copy-prompt="${escapeHtml(aiPromptToUse)}">
                ${uiIcon("copy", 12)} 复制提问词
              </button>
            </div>
          </details>
        </div>
      `,
    };
  }

  // 3. Sprout / New Idea Node
  if (sel.kind === "sprout" || sel.kind === "custom-sprout") {
    if (sel.kind === "sprout") {
      const g = data.growthCandidates.find((x) => x.id === sel.id) || data.growthCandidates[0];
      return {
        headerHtml: `
          <div class="wb-breadcrumb"><button class="crumb" data-back-welcome="1">起始页</button> <span>/</span> <span>开放探索小课题</span></div>
          <h3 style="margin:0 0 8px;font-size:17px;font-weight:600;color:var(--clay-ink)">${escapeHtml(g.id)} · ${escapeHtml(g.title)}</h3>
          <span class="pc-badge pc-badge-forest">开放探究课题</span>
        `,
        bodyHtml: `
          <div class="ui-static-box ui-static-box--forest" style="margin-bottom:15px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-forest);margin-bottom:4px">核心研究问题</div>
            <div style="font-size:13.5px;font-weight:600;color:var(--clay-ink);line-height:1.55">${escapeHtml(g.question)}</div>
          </div>
          <div style="margin-bottom:15px">
            <div class="wb-section-heading">关联核心知识</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px">
              ${(g.knowledge || [])
                .map((kid) => {
                  const kc = conceptMap.get(kid);
                  return `<button class="wiki-chip" data-select-concept="${kid}">${escapeHtml(kc ? kc.name : kid)} →</button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="ui-static-box" style="margin-bottom:10px;font-size:13px;line-height:1.6">
            <strong style="color:var(--clay-ink)">第一步实验搭建：</strong>${escapeHtml(g.start)}
          </div>
          <div class="ui-static-box ui-static-box--amber" style="font-size:13px;line-height:1.6">
            <strong style="color:var(--pc-ochre)">不同结果分析：</strong>${escapeHtml(g.alternatives)}
          </div>
        `,
      };
    } else {
      const sp = (state.customSprouts || []).find((x) => x.id === sel.id);
      if (!sp) return { headerHtml: "<h3>新实验点子</h3>", bodyHtml: "" };
      const isPublic = sp.visibilityStatus === "approved_public";
      const isReturned = sp.visibilityStatus === "returned_with_feedback";
      return {
        headerHtml: `
          <div class="wb-breadcrumb"><button class="crumb" data-back-welcome="1">起始页</button> <span>/</span> <span>挂载于 ${escapeHtml(sp.parentStepId)}</span></div>
          <h3 style="margin:0 0 8px;font-size:17px;font-weight:600;color:var(--clay-ink)">${escapeHtml(sp.title)}</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <span class="pc-badge ${isPublic ? "pc-badge-forest" : isReturned ? "pc-badge-crimson" : ""}">
              ${
                isPublic
                  ? "已公开"
                  : isReturned
                  ? "已退回修改 · 仅本人可见"
                  : "个人草稿 · 仅本人可见"
              }
            </span>
            <span style="font-size:12px;color:var(--clay-muted)">提出人：${escapeHtml(sp.proposer || "同学")}</span>
          </div>
        `,
        bodyHtml: `
          <div style="display:grid;gap:10px;font-size:13px;line-height:1.6">
            ${
              sp.aiCheckHint
                ? `<div class="ui-static-box ui-static-box--amber">
                     <strong style="color:var(--pc-ochre)">物理核查提示：</strong><br/>${escapeHtml(sp.aiCheckHint)}
                   </div>`
                : ""
            }
            ${
              sp.teacherFeedback
                ? `<div class="ui-static-box ui-static-box--crimson">
                     <strong style="color:var(--pc-coral)">教师反馈：</strong><br/>${escapeHtml(sp.teacherFeedback)}
                   </div>`
                : ""
            }
            <div class="ui-static-box ui-static-box--forest"><strong>观察到的现象：</strong>${escapeHtml(sp.triggerObservation)}</div>
            <div class="ui-static-box"><strong>问题与猜想：</strong>${escapeHtml(sp.researchQuestion)}</div>
            <div class="ui-static-box"><strong>验证光路方案：</strong>${escapeHtml(sp.controlOpticalPath)}</div>
            <div class="ui-static-box"><strong>准备使用的器材：</strong>${escapeHtml(sp.lowCostGear)}</div>
            <div>
              <div class="wb-section-heading">关联知识点</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px">
                ${(sp.linkedConcepts || [])
                  .map((kid) => {
                    const kc = conceptMap.get(kid);
                    return `<button class="wiki-chip" data-select-concept="${kid}">${escapeHtml(kc ? kc.name : kid)} →</button>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>
        `,
      };
    }
  }

  // 4. Intermediate Branch / Family Node
  const node = sel.node || { name: "章节目录", children: [] };
  const leafConcepts = [];
  const childSteps = [];
  const collect = (n) => {
    if (n.nodeType === "concept") {
      const c = conceptMap.get(n.id);
      if (c) leafConcepts.push(c);
    }
    if (n.nodeType === "exp-step") {
      childSteps.push(n);
    }
    if (n.children) n.children.forEach(collect);
  };
  collect(node);

  return {
    headerHtml: `
      <div class="wb-breadcrumb"><button class="crumb" data-back-welcome="1">返回起始导航</button></div>
      <h3 style="margin:0;font-size:17.5px;font-weight:600;color:var(--clay-ink)">${escapeHtml(node.name)}</h3>
      ${node.subtitle ? `<div style="font-size:12.5px;color:var(--clay-muted);margin-top:4px">${escapeHtml(node.subtitle)}</div>` : ""}
    `,
    bodyHtml: `
      ${
        childSteps.length
          ? `<div>
               <div class="wb-section-heading">本主题包含 ${childSteps.length} 个实验步骤</div>
               <div style="display:grid;gap:8px">
                 ${childSteps
                   .map(
                     (st) => `
                   <div class="ui-list-row" data-select-step="${st.stepId}">
                     <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                       <strong style="font-size:13.5px;font-weight:600;color:var(--clay-ink)">${escapeHtml(st.name)}</strong>
                       <span style="font-size:12px;color:var(--pc-jade-teal);flex-shrink:0">查看 →</span>
                     </div>
                     <div style="font-size:12px;color:var(--clay-muted);margin-top:3px;line-height:1.48">${escapeHtml(st.subtitle || "")}</div>
                   </div>
                 `
                   )
                   .join("")}
               </div>
             </div>`
          : leafConcepts.length
          ? `<div>
               <div class="wb-section-heading">本分支包含 ${leafConcepts.length} 个知识点</div>
               <div style="display:flex;flex-wrap:wrap;gap:4px">
                 ${leafConcepts
                   .map((c) => `<button class="wiki-chip" data-select-concept="${c.id}">${masteredSet.has(c.id) ? "✓ " : ""}${escapeHtml(c.name)} →</button>`)
                   .join("")}
               </div>
             </div>`
          : ""
      }
    `,
  };
}

/**
 * Tab 4: Clean Editorial 30-Second Visual Guide & All-Experiments Gallery
 */
function renderCalciteFallbackDiagram(qId) {
  if (qId === "I6") {
    return `
      <svg viewBox="0 0 260 120" width="100%" height="100%" aria-hidden="true">
        <line x1="26" y1="96" x2="238" y2="96" stroke="#c8c0ae" stroke-width="1.2" />
        <line x1="26" y1="22" x2="26" y2="96" stroke="#c8c0ae" stroke-width="1.2" />
        <line x1="26" y1="80" x2="238" y2="80" stroke="#9a6210" stroke-width="1" stroke-dasharray="4 3" />
        <path d="M 28 32 Q 76 48, 134 72 T 232 91" fill="none" stroke="#1f7a4c" stroke-width="2.2" />
        <path d="M 28 54 Q 72 68, 120 82 T 212 93" fill="none" stroke="#6b4c9a" stroke-width="2" stroke-dasharray="5 3" />
        <circle cx="164" cy="80" r="3.5" fill="#1f7a4c" />
        <circle cx="112" cy="80" r="3.5" fill="#6b4c9a" />
        <text x="168" y="64" font-size="10" font-weight="600" fill="#1f7a4c">532nm 绿光</text>
        <text x="72" y="47" font-size="10" font-weight="600" fill="#6b4c9a">405nm 紫光</text>
        <text x="234" y="109" text-anchor="end" font-size="9.5" fill="#6a665f">同一 τ · 阈值截断 t_vis 差异</text>
      </svg>
    `;
  }
  if (qId === "I7") {
    return `
      <svg viewBox="0 0 260 120" width="100%" height="100%" aria-hidden="true">
        <line x1="18" y1="62" x2="242" y2="62" stroke="#1d6b63" stroke-width="1.8" stroke-dasharray="4 3" />
        <rect x="24" y="48" width="44" height="28" rx="5" fill="#1a3a3a" />
        <text x="46" y="66" text-anchor="middle" font-size="10" font-weight="600" fill="#fffaf0">光源</text>
        <rect x="92" y="34" width="16" height="56" rx="4" fill="#fbf4e4" stroke="#9a6210" stroke-width="1.6" />
        <text x="100" y="25" text-anchor="middle" font-size="9.5" font-weight="600" fill="#9a6210">DLP 快门</text>
        <rect x="132" y="42" width="44" height="40" rx="6" fill="#eaf5f2" stroke="#1d6b63" stroke-width="1.5" />
        <text x="154" y="66" text-anchor="middle" font-size="10" font-weight="600" fill="#1a3a3a">冰洲石</text>
        <rect x="198" y="44" width="42" height="36" rx="5" fill="#fffaf0" stroke="#1a3a3a" stroke-width="1.4" />
        <text x="219" y="66" text-anchor="middle" font-size="10" font-weight="600" fill="#1a3a3a">960fps</text>
        <text x="130" y="107" text-anchor="middle" font-size="9.5" fill="#6a665f">共用快门零点 · 规范化同步对照</text>
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 260 120" width="100%" height="100%" aria-hidden="true">
      <polygon points="88,28 178,28 158,92 68,92" fill="#eaf5f2" stroke="#1a3a3a" stroke-width="1.5" />
      <line x1="20" y1="60" x2="78" y2="60" stroke="#1a3a3a" stroke-width="2" />
      <line x1="78" y1="60" x2="168" y2="52" stroke="#1f4e79" stroke-width="2" />
      <line x1="78" y1="60" x2="164" y2="74" stroke="#b4432a" stroke-width="2" stroke-dasharray="5 3" />
      <line x1="168" y1="52" x2="238" y2="52" stroke="#1f4e79" stroke-width="2" />
      <line x1="164" y1="74" x2="238" y2="74" stroke="#b4432a" stroke-width="2" />
    </svg>
  `;
}

export function renderStudentGuideTab(data, state = {}) {
  const isBeginner = state.audience === "beginner";
  const calciteCases = data.questionCases.filter((q) => q.unit === "冰洲石");
  const masteredSet = state.masteredSet || new Set();
  const targetConcepts = isBeginner ? data.concepts.filter((c) => c.isCoreHs !== false) : data.concepts;
  const masteredCount = targetConcepts.filter((c) => masteredSet.has(c.id)).length;
  const totalTargetCount = targetConcepts.length;
  const pct = Math.min(100, Math.round((masteredCount / Math.max(1, totalTargetCount)) * 100));

  const coreCourses = [
    ["冰洲石", "I1", "冰洲石双折射", "12 步", true, `<polygon points="28,8 48,28 28,48 8,28" fill="#eef2ff" stroke="#2e5bff" stroke-width="3"/><line x1="10" y1="28" x2="46" y2="22" stroke="#2e5bff" stroke-width="3"/><line x1="10" y1="28" x2="46" y2="36" stroke="#f5a623" stroke-width="3"/>`],
    ["反射偏振", "R1", "反射偏振", "2 步", false, `<line x1="8" y1="42" x2="48" y2="42" stroke="#111" stroke-width="3"/><polyline points="12,14 28,42 44,14" fill="none" stroke="#26b84c" stroke-width="3.5" stroke-linecap="round"/>`],
    ["色偏振", "C1", "色偏振与应力", "4 步", false, `<rect x="10" y="12" width="22" height="32" rx="5" fill="#ffe4e6" stroke="#e03e3e" stroke-width="2.8"/><rect x="24" y="12" width="22" height="32" rx="5" fill="#fef3c7" stroke="#f59e0b" stroke-width="2.8" fill-opacity="0.85"/>`],
    ["旋光", "O1", "糖水旋光", "4 步", false, `<circle cx="28" cy="28" r="18" fill="#f3f0ff" stroke="#6b4eff" stroke-width="3"/><path d="M28 10 A18 18 0 0 1 44 36" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="28" r="4" fill="#6b4eff"/>`],
  ];

  const extCourses = [
    ["散射", "S1", "颗粒与天光散射", "3 步", false, `<circle cx="28" cy="28" r="9" fill="#0ea5e9"/><line x1="28" y1="8" x2="28" y2="15" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/><line x1="28" y1="41" x2="28" y2="48" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/><line x1="8" y1="28" x2="15" y2="28" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/><line x1="41" y1="28" x2="48" y2="28" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>`],
    ["研究进阶", "A1", "前沿偏振仪器", "2 步", false, `<rect x="11" y="30" width="8" height="16" rx="2" fill="#2e5bff"/><rect x="24" y="20" width="8" height="26" rx="2" fill="#26b84c"/><rect x="37" y="10" width="8" height="36" rx="2" fill="#f5a623"/>`],
  ];

  return `
    <div class="bc-container">
      <!-- Section 1: Brilliant Centered Path Hero + Horizontal Connected Level Cards (b_path1.jpg) -->
      <section class="br-path-hero">
        <div class="br-path-emblem" aria-hidden="true">
          <svg viewBox="0 0 72 72" width="68" height="68">
            <polygon points="36,8 62,56 10,56" fill="#eef2ff" stroke="#111111" stroke-width="3" stroke-linejoin="round"/>
            <line x1="4" y1="38" x2="25" y2="38" stroke="#111111" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="25" y1="38" x2="52" y2="31" stroke="#2e5bff" stroke-width="3.2"/>
            <line x1="25" y1="38" x2="54" y2="44" stroke="#f5a623" stroke-width="3.2"/>
            <line x1="52" y1="31" x2="68" y2="25" stroke="#2e5bff" stroke-width="3.2" stroke-linecap="round"/>
            <line x1="54" y1="44" x2="68" y2="50" stroke="#26b84c" stroke-width="3.2" stroke-linecap="round"/>
          </svg>
        </div>
        <h1 class="br-path-title">偏振光学</h1>
        <div class="br-path-meta tabular-nums">${calciteCases.length} 阶实证 · 6 大专题 · 已掌握 ${pct}%</div>

        <!-- Horizontal Connected Level Track with explicit scroll cue & navigation controls -->
        <div class="br-level-track-section">
          <div class="br-level-track-bar">
            <span class="br-level-track-hint tabular-nums">冰洲石主线 · 共 ${calciteCases.length} 阶（左右滑动查看全部）</span>
            <div class="br-level-scroll-controls" role="group" aria-label="浏览阶段卡片">
              <button type="button" class="br-level-scroll-btn" data-level-scroll="prev" aria-label="向左查看前置阶段">
                ${uiIcon("arrowLeft", 14)}
              </button>
              <button type="button" class="br-level-scroll-btn" data-level-scroll="next" aria-label="向右查看后续阶段">
                ${uiIcon("arrowRight", 14)}
              </button>
            </div>
          </div>
          <div class="br-level-track-wrap" data-can-prev="false" data-can-next="true">
            <div class="br-level-track" id="br-level-track">
              ${calciteCases
                .map((q, idx) => {
                  const t = (isBeginner && q.hs ? q.hs.title : q.title).split("：")[0];
                  const shortQ = isBeginner && q.hs ? q.hs.question : q.question;
                  const isFirst = idx === 0;
                  return `
                    <div class="br-level-node">
                      ${idx > 0 ? `<div class="br-level-connector" aria-hidden="true"></div>` : ""}
                      <button type="button" class="br-level-card ${isFirst ? "is-active" : ""}" data-open-question="${q.id}">
                        <div>
                          <div class="br-level-label">LEVEL ${idx + 1}</div>
                          <div class="br-level-card-title">${escapeHtml(t)}</div>
                          <div class="br-level-card-sub">${escapeHtml(shortQ)}</div>
                        </div>
                        <div class="pc-progress-track" style="height:5px;margin-top:14px">
                          <div class="pc-progress-fill" style="width:${isFirst ? Math.max(12, pct) : 0}%"></div>
                        </div>
                      </button>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        </div>

        <div class="br-path-cta-wrap">
          <button type="button" class="br-btn-black br-path-cta" data-open-question="I1">
            继续学习
          </button>
        </div>
      </section>

      <!-- Section 2: Brilliant Course Shelf Trays (b_courses2.jpg) -->
      <section class="bc-section">
        <div class="br-shelf-group">
          <div class="br-shelf-head">
            <h2 class="br-shelf-title">核心专题</h2>
          </div>
          <div class="br-shelf-tray">
            ${coreCourses
              .map(
                ([br, qid, title, steps, isCore, svgInner]) => `
              <button type="button" class="br-course-square" data-expand-family="${br}" data-open-q="${qid}">
                ${isCore ? `<span class="br-course-tag">主线</span>` : ""}
                <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">${svgInner}</svg>
                <div>
                  <div class="br-course-square-name">${title}</div>
                  <div class="br-course-square-meta tabular-nums">${steps}</div>
                </div>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="br-shelf-group">
          <div class="br-shelf-head">
            <h2 class="br-shelf-title">拓展与实践</h2>
          </div>
          <div class="br-shelf-tray">
            ${extCourses
              .map(
                ([br, qid, title, steps, _isCore, svgInner]) => `
              <button type="button" class="br-course-square" data-expand-family="${br}" data-open-q="${qid}">
                <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">${svgInner}</svg>
                <div>
                  <div class="br-course-square-name">${title}</div>
                  <div class="br-course-square-meta tabular-nums">${steps}</div>
                </div>
              </button>
            `
              )
              .join("")}
            <button type="button" class="br-course-square" data-goto-tab="sandbox">
              <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
                <rect x="8" y="14" width="40" height="28" rx="6" fill="#11131a"/>
                <line x1="14" y1="28" x2="42" y2="22" stroke="#26b84c" stroke-width="3"/>
                <line x1="14" y1="28" x2="42" y2="35" stroke="#f5a623" stroke-width="3"/>
              </svg>
              <div>
                <div class="br-course-square-name">交互实验沙盘</div>
                <div class="br-course-square-meta tabular-nums">12 组模型</div>
              </div>
            </button>
            <button type="button" class="br-course-square" data-goto-tab="growth">
              <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
                <circle cx="28" cy="24" r="12" fill="#fff8e1" stroke="#d97706" stroke-width="3"/>
                <line x1="22" y1="42" x2="34" y2="42" stroke="#111" stroke-width="3" stroke-linecap="round"/>
                <line x1="25" y1="47" x2="31" y2="47" stroke="#111" stroke-width="3" stroke-linecap="round"/>
              </svg>
              <div>
                <div class="br-course-square-name">自主探究提案</div>
                <div class="br-course-square-meta">3 个开放课题</div>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}

/**
 * Admin-Only Backend Tab (STRICTLY gated by role === 'admin' | 'super_admin')
 */
export function renderAdminReviewTab(data, state) {
  const customSprouts = state.customSprouts || [];
  const patches = state.appliedPatches || [];
  const hasDemoPatch = patches.some((p) => p.patchId === "auto-patch-lcd-20261130");
  return `
    <div class="bc-container">
      <!-- Section 1: Zero-Click Dual-Stage Automated 3-Tree Sync Console -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div style="max-width:740px">
            <h2 class="pc-display-md" style="margin:0">课件导入与图谱同步</h2>
            <p class="pc-subtitle">
              通过脚本 <code style="font-family:var(--font-mono);font-size:12px;background:var(--clay-surface-card);padding:1px 5px;border-radius:4px">sync_new_experiment_pipeline.py</code> 对新课件执行词表归并、双学段字段整理并同步到图谱与两棵树，支持按版本撤回。
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <label class="pc-btn-secondary" style="border-style:dashed;border-color:var(--pc-slate-teal)">
              ${uiIcon("upload", 14)} 选择本地课件测试导入
              <input id="admin-zero-click-file" type="file" accept=".pptx,.pdf,.md,.txt,.docx,.mp4" style="display:none" />
            </label>
            ${
              !hasDemoPatch
                ? `<button id="admin-sim-patch-btn" class="pc-btn-primary">
                     ${uiIcon("zap", 14)} 导入示例《液晶电光效应.pptx》
                   </button>`
                : `<button id="admin-revert-patch-btn" class="pc-btn-secondary" style="border-color:var(--pc-coral);color:var(--pc-coral)">
                     ${uiIcon("rotate", 14)} 撤回示例导入 (${patches.length})
                   </button>`
            }
          </div>
        </div>

        <div class="editorial-hairline-grid">
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-slate-teal);margin-bottom:6px">01</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">词表校验与同义归并</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">保持顶层学科目录结构不变；提取的概念与现有 66 个概念及别名比对，重复条目自动归并到已有节点。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-jade-teal);margin-bottom:6px">02</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">双学段字段补全</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">同步整理中学直观说明、前置概念与实验前预测，以及本科定量公式与概念自测题。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-ochre);margin-bottom:6px">03</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">即时同步与版本撤回</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">导入后同步更新关联图、实验学习树与 4 层知识树，同时保留导入记录以便随时撤回。</div>
          </div>
        </div>

        ${
          patches.length > 0
            ? `<div class="ui-table-wrap" style="margin-top:16px">
                 <table class="ui-table">
                   <thead>
                     <tr>
                       <th>课件来源</th>
                       <th>提交人</th>
                       <th>挂载映射</th>
                       <th style="width:128px">生效状态</th>
                       <th style="width:110px;text-align:right">操作</th>
                     </tr>
                   </thead>
                   <tbody>
                     ${patches
                       .map(
                         (p) => `
                       <tr>
                         <td style="font-weight:600;color:var(--clay-ink)">${escapeHtml(p.sourceCourseTitle)}</td>
                         <td style="color:var(--clay-muted)">${escapeHtml(p.uploadedBy || "主站课程管理员")}</td>
                         <td style="font-family:var(--font-mono);font-size:12px">${escapeHtml(p.step?.id || "-")} → ${escapeHtml(p.step?.parentTargetId || "-")}</td>
                         <td><span class="pc-status-inline"><span class="pc-dot" style="background:var(--pc-forest)"></span>双轨已生效</span></td>
                         <td style="text-align:right">
                           <button data-rollback-patch="${escapeHtml(p.patchId)}" class="pc-btn-secondary pc-btn-sm" style="color:var(--pc-coral);border-color:rgba(179,61,61,0.35)">
                             撤回此项
                           </button>
                         </td>
                       </tr>
                     `
                       )
                       .join("")}
                   </tbody>
                 </table>
               </div>`
            : ""
        }
      </section>

      <!-- Section 2: Four Dimensions Metadata (Architectural 4-Col Hairline Strip) -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">教研四维与证据边界元数据</h2>
            <p class="pc-subtitle">集中管理各实验问题的原始课件定位、陈述证据状态与学籍自动进位规则。</p>
          </div>
          <span class="pc-badge pc-badge-solid">仅管理员可见</span>
        </div>

        <div class="editorial-hairline-grid editorial-hairline-grid--4">
          ${data.meta.fourDimensions
            .map(
              (d) => `
            <div class="editorial-hairline-cell">
              <div style="font-weight:600;font-size:14px;color:var(--clay-ink);margin-bottom:5px">${escapeHtml(d.label)}</div>
              <div style="font-size:12.5px;color:var(--clay-muted);line-height:1.58">${escapeHtml(d.desc)}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>

      <!-- Section 3: Student Sprout Submissions Review Queue -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">学生实验提案审阅队列 <span class="tabular-nums" style="color:var(--clay-muted);font-weight:500">(${customSprouts.length})</span></h2>
            <p class="pc-subtitle">学生提交的实验提案默认仅提交者本人与教师可见，审核通过后对全班展示。</p>
          </div>
          <span class="pc-badge">待审队列</span>
        </div>

        ${
          customSprouts.length === 0
            ? `<div class="ui-static-box" style="font-size:13px;color:var(--clay-muted);line-height:1.6">
                 当前暂无学生提交的提案。学生在「实验探究」页提交后，教师可在此审核公开或附反馈退回。
               </div>`
            : `<div class="clay-card-white" style="padding:0 22px">
                 ${customSprouts
                   .map((sp, idx) => {
                     const st = sp.visibilityStatus || "private_draft";
                     const statusLabel =
                       st === "approved_public"
                         ? "已公开"
                         : st === "returned_with_feedback"
                         ? "已退回修改"
                         : "待审阅";
                     const dotColor =
                       st === "approved_public"
                         ? "var(--pc-forest)"
                         : st === "returned_with_feedback"
                         ? "var(--pc-coral)"
                         : "var(--pc-ochre)";
                     return `
                       <div style="padding:18px 0;${idx > 0 ? "border-top:1px solid var(--clay-line)" : ""}">
                         <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
                           <span style="font-weight:600;font-size:14.5px;color:var(--clay-ink)">${escapeHtml(sp.title)} <span style="font-weight:400;font-size:12.5px;color:var(--clay-muted)">· 挂于 ${sp.parentStepId} · ${escapeHtml(sp.ownerUsername || "student")} (${escapeHtml(sp.proposer)})</span></span>
                           <span class="pc-status-inline"><span class="pc-dot" style="background:${dotColor}"></span>${statusLabel}</span>
                         </div>
                         <div style="font-size:13px;color:var(--clay-body);margin-bottom:4px;line-height:1.58"><strong>触发观察：</strong>${escapeHtml(sp.triggerObservation)}</div>
                         <div style="font-size:13px;color:var(--clay-body);margin-bottom:4px;line-height:1.58"><strong>问题与猜想：</strong>${escapeHtml(sp.researchQuestion)}</div>
                         <div style="font-size:13px;color:var(--clay-body);margin-bottom:10px;line-height:1.58"><strong>验证方法与器材：</strong>${escapeHtml(sp.controlOpticalPath)} ｜ ${escapeHtml(sp.lowCostGear)}</div>
                         ${
                           sp.aiCheckHint
                             ? `<div class="ui-static-box ui-static-box--amber" style="padding:8px 11px;font-size:12px;color:#7c4d08;margin-bottom:8px"><strong>预检潜在误区：</strong>${escapeHtml(sp.aiCheckHint)}</div>`
                             : ""
                         }
                         ${
                           sp.teacherFeedback
                             ? `<div class="ui-static-box ui-static-box--crimson" style="padding:8px 11px;font-size:12px;color:#822424;margin-bottom:8px"><strong>已发出批注：</strong>${escapeHtml(sp.teacherFeedback)}</div>`
                             : ""
                         }
                         <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
                           <button data-approve-sprout="${escapeHtml(sp.id)}" class="pc-btn-primary pc-btn-primary--forest pc-btn-sm">
                             ${uiIcon("check", 13)} 批准公开
                           </button>
                           <button data-return-sprout="${escapeHtml(sp.id)}" class="pc-btn-secondary pc-btn-sm" style="color:var(--pc-coral);border-color:rgba(179,61,61,0.38)">
                             附反馈退回
                           </button>
                           <button data-delete-sprout="${escapeHtml(sp.id)}" class="pc-btn-secondary pc-btn-sm">
                             删除
                           </button>
                         </div>
                       </div>
                     `;
                   })
                   .join("")}
               </div>`
        }
      </section>

      <!-- Section 4: Source Evidence & Epistemic Status Audit Table (High-Data-Ink-Ratio) -->
      <section>
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">核心实验问题的原始材料定位与证据状态审计表</h2>
            <p class="pc-subtitle">核对每个实验案例的原始课件依据与当前教研证据定级（共 ${data.questionCases.length} 项）。</p>
          </div>
        </div>
        <div class="ui-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th style="width:72px">编号</th>
                <th>单元与标题</th>
                <th>原始材料依据定位</th>
                <th style="width:180px">证据审查状态</th>
              </tr>
            </thead>
            <tbody>
              ${data.questionCases
                .map((q) => {
                  const stText = String(q.state || "");
                  const stDot = /实拍|验证|确认|已测|直接/.test(stText)
                    ? "var(--pc-forest)"
                    : /假说|待|候选|探索|推理|未/.test(stText)
                    ? "var(--pc-ochre)"
                    : "var(--pc-jade-teal)";
                  return `
                <tr>
                  <td class="tabular-nums" style="font-family:var(--font-mono);font-weight:600;color:var(--pc-slate-teal)">${q.id}</td>
                  <td style="font-weight:500;color:var(--clay-ink)">${escapeHtml(q.unit)}｜${escapeHtml(q.title)}</td>
                  <td style="color:var(--clay-muted)">${escapeHtml(q.evidence)}</td>
                  <td><span class="pc-status-inline"><span class="pc-dot" style="background:${stDot}"></span>${escapeHtml(stText)}</span></td>
                </tr>
              `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}
