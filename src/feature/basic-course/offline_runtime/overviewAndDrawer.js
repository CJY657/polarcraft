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

/**
 * Render Right-Hand Inspector Drawer in Workbench (Differentiated: 中学版 vs 本科定量版)
 */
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

  // 0. DEFAULT WELCOME & THREE-PATH STUDENT ONBOARDING
  if (sel.kind === "welcome") {
    return {
      headerHtml: `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
          <span class="pc-badge pc-badge-stars-2">${
            isBeginner ? "中学直觉探索版" : "本科定量推演版"
          }</span>
          <span class="tabular-nums" style="font-size:12px;color:var(--clay-muted)">${
            isBeginner ? "30 个核心骨架 · 5 大主线" : "66 个概念 · 27 步实验"
          }</span>
        </div>
        <h3 style="margin:0;font-size:17px;font-weight:600;color:var(--clay-ink);letter-spacing:-0.015em">选择你的探索起点</h3>
      `,
      bodyHtml: `
        ${progressWidgetHtml}

        <!-- Three Student Scenario Routes -->
        <div style="margin-bottom:18px;display:grid;gap:10px">
          <!-- Route 1: First-time explorer -->
          <div class="ui-action-card" data-open-question="I1">
            <div style="display:flex;gap:12px;align-items:center">
              ${
                photoMap.calcite_split_1
                  ? `<img src="${photoMap.calcite_split_1.dataUri}" alt="冰洲石双影" style="width:72px;height:58px;object-fit:cover;border-radius:8px;flex-shrink:0;border:1px solid var(--clay-line)" />`
                  : ""
              }
              <div style="min-width:0;flex:1">
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-jade-teal);margin-bottom:2px">01 · 零基础入门</div>
                <div style="font-weight:600;font-size:14px;color:var(--clay-ink);margin-bottom:2px">从「一行字变两行」开始边猜边玩 →</div>
                <div style="font-size:12px;color:var(--clay-muted);line-height:1.48">无需公式基础，顺着冰洲石双影一路探索到四束红光。</div>
              </div>
            </div>
          </div>

          <!-- Route 2: Phenomenon lookup -->
          <div class="ui-static-box ui-static-box--amber">
            <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-ochre);font-weight:600;margin-bottom:4px">02 · 实验现象速查</div>
            <div style="font-size:13px;font-weight:500;color:var(--clay-ink);margin-bottom:8px">正在做实验，看到了反常现象想立刻查原因</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px">
              <button class="wiki-chip" data-open-question="I4">绿光激发四束红光 →</button>
              <button class="wiki-chip" data-open-question="I5">关光后红光余晖 260ms →</button>
              <button class="wiki-chip" data-open-question="C1">透明胶带现彩虹 →</button>
              <button class="wiki-chip" data-open-question="O2">糖水管侧面斑马彩带 →</button>
              <button class="wiki-chip" data-open-question="R1">偏振片消除玻璃反光 →</button>
              <button class="wiki-chip" data-open-question="S2">90° 天空偏振明暗 →</button>
            </div>
          </div>

          <!-- Route 3: Open inquiry -->
          <div class="ui-action-card" data-goto-tab="growth">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div>
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-forest);margin-bottom:2px">03 · 开放探究</div>
                <div style="font-weight:600;font-size:13.5px;color:var(--clay-ink)">查看 3 个开放候选小课题，或记录新实验点子</div>
              </div>
              <span style="color:var(--clay-muted);flex-shrink:0">→</span>
            </div>
          </div>
        </div>

        <!-- Interactive Simulators Quick Entry -->
        <div class="wb-section">
          <div class="wb-section-heading">互动实验与对比视图</div>
          <div style="display:grid;gap:2px">
            <div class="ui-list-row" data-goto-tab="sandbox">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px">
                <strong style="font-size:13.5px;font-weight:600;color:var(--clay-ink);display:inline-flex;align-items:center;gap:6px">
                  ${uiIcon("sliders", 14)} 冰洲石动态光路台与余晖慢放
                </strong>
                <span class="pc-badge pc-badge-stars-2">打开</span>
              </div>
              <div style="font-size:12px;color:var(--clay-muted);line-height:1.48">${
                isBeginner
                  ? "含 3 步新手引导：旋转冰洲石、泡水消散射、切绿光看红光余晖。"
                  : "支持单池四维、双温串联对照与多波长并联快门光路推演。"
              }</div>
            </div>

            <div class="ui-list-row" data-switch-view="split-compare">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <strong style="font-size:13.5px;font-weight:600;color:var(--clay-ink);display:inline-flex;align-items:center;gap:6px">
                  ${uiIcon("columns", 14)} 开启「关联图 × 学习树」同屏对比
                </strong>
                <span style="font-size:12px;color:var(--pc-jade-teal);font-weight:500">切换 →</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Jump to All Themes -->
        <div class="wb-section">
          <div class="wb-section-heading">按六大实验主题展开</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
            ${[
              ["冰洲石", "I1", "冰洲石", "12步"],
              ["反射偏振", "R1", "反射偏振", "2步"],
              ["色偏振", "C1", "色偏振与应力", "4步"],
              ["旋光", "O1", "糖水旋光", "4步"],
              ["散射", "S1", "颗粒与天光", "3步"],
              ["研究进阶", "A1", isBeginner ? "科研选学" : "前沿仪器", "2步"],
            ]
              .map(
                ([fam, qid, label, count]) => `
              <button class="pc-btn-secondary pc-btn-sm" style="justify-content:space-between;padding:7px 10px" data-expand-family="${fam}" data-open-q="${qid}">
                <span style="display:inline-flex;align-items:center;gap:6px">
                  <span class="pc-dot" style="background:${UNIT_COLORS[fam] || "#1a3a3a"}"></span>
                  <span>${label}</span>
                </span>
                <span class="tabular-nums" style="color:var(--clay-muted)">${count}</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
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

    // 10-Second Interactive Prediction Card (Uxcel-style crisp option rows)
    let predictionHtml = "";
    if (qObj.prediction) {
      const pred = qObj.prediction;
      const chosenIdx = predictionAnswers[qObj.id];
      const hasAnswered = chosenIdx !== undefined;
      const isCorrect = chosenIdx === pred.answerIdx;
      predictionHtml = `
        <div class="ui-quiz-panel ui-quiz-panel--predict">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="pc-badge pc-badge-stars-3">10秒先猜一猜</span>
            ${
              hasAnswered
                ? `<span style="font-size:12px;font-weight:600;color:${isCorrect ? "var(--pc-forest)" : "var(--pc-ochre)"}">${
                    isCorrect ? "回答正确" : "查看揭秘"
                  }</span>`
                : `<span style="font-size:12px;color:var(--clay-muted)">先直觉判断，再看揭秘</span>`
            }
          </div>
          <div style="font-size:13.5px;font-weight:600;color:var(--clay-ink);margin-bottom:10px;line-height:1.5">${escapeHtml(pred.question)}</div>
          <div style="display:grid;gap:6px">
            ${pred.options
              .map((opt, idx) => {
                const picked = chosenIdx === idx;
                const rightOpt = hasAnswered && idx === pred.answerIdx;
                const stateCls = rightOpt ? "is-correct" : picked && !isCorrect ? "is-wrong" : "";
                return `
                  <button data-predict-q="${qObj.id}" data-predict-idx="${idx}" class="ui-quiz-opt ${stateCls}">
                    <span class="ui-quiz-letter">${String.fromCharCode(65 + idx)}</span>
                    <span>${escapeHtml(opt)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            hasAnswered
              ? `<div class="ui-static-box ui-static-box--forest" style="margin-top:10px;padding:10px 12px;font-size:12.5px;color:var(--clay-body);line-height:1.58">
                   <strong style="color:var(--pc-forest)">实验揭秘：</strong>${escapeHtml(pred.reveal)}
                 </div>`
              : ""
          }
        </div>
      `;
    }

    return {
      headerHtml: `
        <div class="wb-breadcrumb">
          <button class="crumb" data-back-welcome="1">起始页</button>
          <span>/</span>
          <button class="crumb" data-expand-family="${escapeHtml(stepObj ? stepObj.branch : qObj.unit)}" data-open-q="${qObj.id}">${escapeHtml(qObj.unit)}</button>
          <span>/</span>
          <strong style="color:var(--clay-ink);font-family:var(--font-mono)">${escapeHtml(stepObj ? stepObj.id : qObj.id)}</strong>
          ${
            isBeginner && qObj.isCoreHs === false
              ? `<span class="pc-badge">大学选学</span>`
              : ""
          }
        </div>
        <h3 style="margin:0 0 10px;font-size:17px;font-weight:600;line-height:1.36;color:var(--clay-ink);letter-spacing:-0.015em">
          ${escapeHtml(dispTitle)}
        </h3>
        <div style="display:flex;flex-wrap:wrap;gap:7px">
          <button class="pc-btn-primary pc-btn-sm" data-project-to-kg="${qObj.id}">
            ${uiIcon("target", 13)} 在知识树点亮 ${primaryLinks.length} 个关联点
          </button>
          ${
            qObj.unit === "冰洲石"
              ? `<button class="pc-btn-secondary pc-btn-sm" data-goto-tab="sandbox">${uiIcon("sliders", 13)} 打开光路模拟</button>`
              : firstCalc
              ? `<button class="pc-btn-secondary pc-btn-sm" data-open-calc="${firstCalc}">${uiIcon("sliders", 13)} 打开互动模拟</button>`
              : ""
          }
        </div>
      `,
      bodyHtml: `
        ${
          photos.length
            ? `<div class="wb-section wb-section--first" style="margin-bottom:14px">
                 <div class="wb-section-heading"><span>实验现象实拍</span><span style="font-weight:400">点击放大</span></div>
                 <div style="display:grid;grid-template-columns:${photos.length > 1 ? "1fr 1fr" : "1fr"};gap:8px">
                   ${photos
                     .slice(0, 2)
                     .map(
                       (ph) => `
                     <div class="wb-photo-tile" data-lightbox-img="${ph.id}">
                       <img src="${ph.dataUri}" alt="${escapeHtml(ph.caption)}" />
                       <div class="wb-photo-caption">
                         <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(ph.caption)}</span>
                         <span style="color:var(--pc-jade-teal);flex-shrink:0;font-weight:500">放大</span>
                       </div>
                     </div>
                   `
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }

        <!-- Observation & Core Question (Flat non-nested editorial note) -->
        <div class="ui-static-box" style="margin-bottom:15px">
          <div style="font-size:12px;font-weight:600;color:var(--pc-slate-teal);margin-bottom:5px">实验观察</div>
          <div style="font-size:13.5px;color:var(--clay-body);line-height:1.6">${escapeHtml(dispObs)}</div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--clay-line-strong)">
            <div style="font-size:12px;font-weight:600;color:var(--pc-jade-teal);margin-bottom:3px">核心探究问题</div>
            <div style="font-size:13.5px;font-weight:600;color:var(--clay-ink);line-height:1.5">${escapeHtml(dispQuestion)}</div>
          </div>
        </div>

        ${predictionHtml}

        <!-- Clickable Concept Rows (Flush inspector list, zero card-in-card) -->
        <div class="wb-section">
          <div class="wb-section-heading">
            <span>${isBeginner ? "关联的中学核心概念" : "关联光学知识点"}</span>
            <span class="tabular-nums" style="font-weight:400">${primaryLinks.length} 项 · 点击学习</span>
          </div>
          <div style="display:grid;gap:2px">
            ${primaryLinks
              .map((lk) => {
                const isDone = masteredSet.has(lk.knowledge);
                const cObj = conceptMap.get(lk.knowledge);
                const subHint = isBeginner && cObj?.hs?.subtitle ? ` · ${cObj.hs.subtitle}` : "";
                const roleTxt = isBeginner && cObj?.hs?.meaning ? cObj.hs.meaning : lk.role;
                const brColor = BRANCH_COLORS[lk.branch] || "#1a3a3a";
                return `
                  <div class="ui-list-row ${isDone ? "is-done" : ""}" data-select-concept="${lk.knowledge}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
                      <span style="font-weight:600;font-size:13.5px;color:var(--clay-ink);display:inline-flex;align-items:center;gap:7px">
                        <span class="pc-dot" style="background:${brColor}"></span>
                        <span>${escapeHtml(lk.knowledgeName)}${escapeHtml(subHint)}</span>
                      </span>
                      <div style="display:flex;gap:4px;align-items:center;flex-shrink:0">
                        ${isDone ? `<span class="pc-badge pc-badge-forest">✓ 已掌握</span>` : ""}
                        ${lk.calculatorId ? `<span class="pc-badge">可模拟</span>` : ""}
                        <span class="pc-badge pc-badge-stars-${lk.stars}">${
                  lk.stars === 3 ? "★★★ 必看" : lk.stars === 2 ? "★★ 重要" : "★ 拓展"
                }</span>
                      </div>
                    </div>
                    <div style="font-size:12.5px;color:var(--clay-body);margin-bottom:5px;line-height:1.5">${escapeHtml(roleTxt)}</div>
                    <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px">
                      <span style="color:var(--clay-muted)">${escapeHtml(lk.branch)} / ${escapeHtml(lk.module)}</span>
                      <span style="color:var(--pc-jade-teal);font-weight:500">${isBeginner ? "白话图解" : "定量详解"} →</span>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>

          ${
            extraLinks.length
              ? `<details class="ui-disclosure ui-disclosure--flush" style="margin-top:8px">
                   <summary>展开 ${extraLinks.length} 个大学选学台阶概念</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:2px;padding-left:0;padding-right:0">
                     ${extraLinks
                       .map(
                         (lk) => `
                       <div class="ui-list-row" style="margin:0;width:100%" data-select-concept="${lk.knowledge}">
                         <div style="display:flex;justify-content:space-between;align-items:center">
                           <strong style="font-size:13px;font-weight:600;color:var(--clay-ink)">${escapeHtml(lk.knowledgeName)}</strong>
                           <span style="font-size:12px;color:var(--clay-muted)">大学选学 →</span>
                         </div>
                         <div style="font-size:12px;color:var(--clay-muted);margin-top:3px">${escapeHtml(lk.role)}</div>
                       </div>
                     `
                       )
                       .join("")}
                   </div>
                 </details>`
              : ""
          }
        </div>

        <!-- Next Experiment Action + Plant New Idea -->
        <div class="wb-section">
          <div class="ui-static-box ui-static-box--forest">
            <div style="font-size:12px;font-weight:600;color:var(--pc-forest);margin-bottom:4px">动手验证建议</div>
            <div style="font-size:13px;color:var(--clay-body);margin-bottom:11px;line-height:1.58">${escapeHtml(dispAction)}</div>
            <button class="pc-btn-secondary pc-btn-sm" style="width:100%" data-plant-from="${
              stepObj ? stepObj.id : qObj.experimentSteps[0] || "E08"
            }">
              ${uiIcon("sprout", 13)} 观察到不同现象？记下我的新实验点子 →
            </button>
          </div>
        </div>

        <!-- Companion Videos & Slides -->
        ${
          mediaItems.length
            ? `<div class="wb-section">
                 <div class="wb-section-heading"><span>配套实验视频与课件</span><span class="tabular-nums" style="font-weight:400">${mediaItems.length} 项</span></div>
                 <div style="display:grid;gap:2px;max-height:220px;overflow-y:auto;padding-right:2px">
                   ${mediaItems
                     .slice(0, 16)
                     .map(
                       (m) => `
                     <div class="ui-list-row" style="margin:0;width:100%;padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px" data-open-media="${m.code}">
                       <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;display:flex;align-items:center;gap:7px">
                         <span class="pc-badge ${m.type === "video" ? "pc-badge-crimson" : "pc-badge-stars-2"}">${
                           m.type === "video" ? "视频" : m.type === "pptx" ? "课件" : "实拍"
                         }</span>
                         <span style="font-weight:500;color:var(--clay-ink);overflow:hidden;text-overflow:ellipsis">${escapeHtml(m.title)}</span>
                       </div>
                       <span style="font-size:12px;font-weight:500;color:var(--pc-jade-teal);flex-shrink:0">打开 →</span>
                     </div>
                   `
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }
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
    const prereqBannerHtml =
      prereqList.length > 0
        ? `<div style="background:var(--clay-surface-soft);border:1px solid var(--clay-line);border-radius:10px;padding:9px 12px;margin-bottom:14px">
             <div style="font-size:12px;font-weight:500;color:var(--clay-muted);margin-bottom:6px">前置基础概念</div>
             <div style="display:flex;flex-wrap:wrap;gap:4px">
               ${prereqList
                 .map(
                   (p) =>
                     `<button class="wiki-chip" style="margin:0" data-select-concept="${p.id}">
                        ${masteredSet.has(p.id) ? "✓ " : ""}${escapeHtml(p.name)}${isBeginner && p.hs?.subtitle ? ` · ${escapeHtml(p.hs.subtitle)}` : ""} →
                      </button>`
                 )
                 .join("")}
             </div>
           </div>`
        : "";

    let interactiveQuizHtml = "";
    if (c.mcQuiz) {
      const mcq = c.mcQuiz;
      const pickedIdx = quizAnswers[c.id];
      const answered = pickedIdx !== undefined;
      const right = pickedIdx === mcq.answerIdx;
      interactiveQuizHtml = `
        <div class="ui-quiz-panel ui-quiz-panel--mastery">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="pc-badge pc-badge-forest">15秒自测闯关</span>
            <button data-toggle-mastery="${c.id}" class="pc-btn-secondary pc-btn-sm ${isMastered ? "is-active" : ""}" style="min-height:26px;padding:2px 9px">
              ${isMastered ? "✓ 已掌握" : "标为已懂"}
            </button>
          </div>
          <div style="font-size:13.5px;font-weight:600;color:var(--clay-ink);margin-bottom:10px;line-height:1.5">${formatInlineMathText(mcq.question)}</div>
          <div style="display:grid;gap:6px">
            ${mcq.options
              .map((opt, idx) => {
                const isPicked = pickedIdx === idx;
                const isAns = answered && idx === mcq.answerIdx;
                const stateCls = isAns ? "is-correct" : isPicked && !right ? "is-wrong" : "";
                return `
                  <button data-quiz-concept="${c.id}" data-quiz-idx="${idx}" class="ui-quiz-opt ${stateCls}">
                    <span class="ui-quiz-letter">${String.fromCharCode(65 + idx)}</span>
                    <span>${formatInlineMathText(opt)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            answered
              ? `<div style="margin-top:10px;padding:9px 11px;border-radius:9px;background:var(--exp-sheet);border:1px solid ${
                  right ? "rgba(31,122,76,0.25)" : "rgba(179,61,61,0.25)"
                };font-size:12.5px;color:${right ? "var(--pc-forest)" : "var(--pc-coral)"};line-height:1.55">
                   <strong>${right ? "回答正确（已在三棵树点亮已掌握）：" : "再核对一下："}</strong>${formatInlineMathText(mcq.explanation)}
                 </div>`
              : ""
          }
        </div>
      `;
    }

    const aiPromptToUse = isBeginner && hs.askAi ? hs.askAi : c.askAiPrompt;

    return {
      headerHtml: `
        <div class="wb-breadcrumb">
          <button class="crumb" data-back-welcome="1">起始页</button>
          <span>/</span>
          <button class="crumb" data-switch-view="kg-mindmap">${escapeHtml(c.branch)}</button>
          <span>/</span>
          <span>${escapeHtml(c.module)}</span>
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:600;color:var(--clay-ink);letter-spacing:-0.015em">${escapeHtml(c.name)}</h3>
            ${
              isBeginner && hs.subtitle
                ? `<div style="font-size:12.5px;font-weight:500;color:var(--pc-jade-teal);margin-top:3px">直觉概括：${escapeHtml(hs.subtitle)}</div>`
                : ""
            }
          </div>
          <div style="display:flex;gap:5px;align-items:center;flex-shrink:0">
            ${isMastered ? `<span class="pc-badge pc-badge-forest">✓ 已掌握</span>` : ""}
            <span class="pc-badge ${isBeginner && c.isCoreHs === false ? "" : "pc-badge-stars-2"}">${
        isBeginner ? (c.isCoreHs === false ? "大学选学" : "中学核心") : "本科定量卡"
      }</span>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:7px">
          ${
            calcObj
              ? `<button class="pc-btn-primary pc-btn-sm" data-open-calc="${calcObj.id}">
                   ${uiIcon("sliders", 13)} ${isBeginner ? "拖动滑块看现象" : "打开定量计算器"} (${calcObj.id})
                 </button>`
              : ""
          }
          <button class="pc-btn-secondary pc-btn-sm" data-focus-galaxy="${c.id}">
            ${uiIcon("network", 13)} 查看关联邻域
          </button>
        </div>
      `,
      bodyHtml: `
        ${prereqBannerHtml}

        ${
          isBeginner
            ? `
          ${
            c.isCoreHs === false
              ? `<div class="ui-static-box" style="margin-bottom:13px;font-size:12.5px;color:var(--clay-body)">
                   此概念属于大学光学进阶内容，中学阶段不要求掌握公式推导，先用下方直觉图像建立印象即可。
                 </div>`
              : ""
          }
          <div class="ui-static-box ui-static-box--forest" style="margin-bottom:13px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-forest);margin-bottom:5px">一句话看懂它是什么</div>
            <div style="font-size:14px;font-weight:600;color:var(--clay-ink);margin-bottom:8px;line-height:1.55">${formatInlineMathText(
              hs.meaning || c.meaning
            )}</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.58"><strong>实验用途：</strong>${formatInlineMathText(hs.use || c.use)}</div>
          </div>

          <div class="wb-section" style="margin-top:0;padding-top:12px;margin-bottom:13px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-prussian);margin-bottom:5px">生活比喻与高中物理图像</div>
            <div style="font-size:13.5px;line-height:1.65;color:var(--clay-body)">${formatInlineMathText(
              hs.analogy || c.tiers.beginner.hook
            )}</div>
          </div>

          <div class="ui-static-box ui-static-box--amber" style="margin-bottom:14px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-ochre);margin-bottom:4px">实验易混点</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.58">${formatInlineMathText(hs.pitfall || c.limit)}</div>
          </div>

          <details class="ui-disclosure ui-disclosure--flush" style="margin-bottom:14px">
            <summary>展开大学严谨定义与定量公式</summary>
            <div class="ui-disclosure-body" style="padding-left:4px;padding-right:4px">
              <p style="margin:0 0 8px"><strong>严谨定义：</strong>${formatInlineMathText(c.meaning)}</p>
              <p style="margin:0 0 8px">${formatInlineMathText(c.tiers.undergrad.explain)}</p>
              ${c.tiers.undergrad.math ? `<div class="math-box" style="font-size:14px">${formatInlineMathText(c.tiers.undergrad.math)}</div>` : ""}
            </div>
          </details>
        `
            : `
          <div class="ui-static-box" style="margin-bottom:13px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-slate-teal);margin-bottom:5px">物理定义与实验功能</div>
            <div style="font-size:14px;font-weight:600;color:var(--clay-ink);margin-bottom:8px;line-height:1.55">${formatInlineMathText(c.meaning)}</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.58"><strong>定量实验角色：</strong>${formatInlineMathText(c.use)}</div>
          </div>

          <div class="wb-section" style="margin-top:0;padding-top:12px;margin-bottom:13px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-prussian);margin-bottom:5px">物理机制与定量关系</div>
            <div style="font-size:13.5px;margin-bottom:8px;line-height:1.65;color:var(--clay-body)">${formatInlineMathText(c.tiers.undergrad.explain)}</div>
            ${c.tiers.undergrad.math ? `<div class="math-box" style="font-size:14.5px">${formatInlineMathText(c.tiers.undergrad.math)}</div>` : ""}
          </div>

          <div class="ui-static-box ui-static-box--amber" style="margin-bottom:14px">
            <div style="font-size:12px;font-weight:600;color:var(--pc-ochre);margin-bottom:4px">适用前提与反例边界</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.58">${formatInlineMathText(c.limit)}</div>
          </div>

          ${
            hs.analogy
              ? `<details class="ui-disclosure ui-disclosure--flush" style="margin-bottom:14px">
                   <summary>展开直觉几何类比</summary>
                   <div class="ui-disclosure-body" style="padding-left:4px;padding-right:4px">${formatInlineMathText(hs.analogy)}</div>
                 </details>`
              : ""
          }
        `
        }

        ${interactiveQuizHtml}

        <!-- Backlinks to Experiments -->
        <div class="wb-section">
          <div class="wb-section-heading">应用本概念的实验</div>
          ${
            c.usedInQuestions.length
              ? `<div style="display:grid;gap:2px">
                   ${c.usedInQuestions
                     .map(
                       (uq) => `
                     <div class="ui-list-row" data-open-question="${uq.questionId}">
                       <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px">
                         <strong style="font-size:13px;font-weight:600;color:var(--clay-ink)"><span style="font-family:var(--font-mono);color:var(--pc-jade-teal)">${uq.questionId}</span> · ${escapeHtml(uq.questionTitle)}</strong>
                         <span style="font-size:12px;color:var(--pc-jade-teal);flex-shrink:0">查看 →</span>
                       </div>
                       <div style="color:var(--clay-muted);font-size:12px;line-height:1.48">${escapeHtml(uq.role)}</div>
                     </div>
                   `
                     )
                     .join("")}
                 </div>`
              : `<div style="font-size:12.5px;color:var(--clay-muted)">本概念作为上层光学共同基础支撑保留。</div>`
          }
        </div>

        <!-- Related Neighboring Concepts -->
        ${
          semEdges.length
            ? `<div class="wb-section">
                 <div class="wb-section-heading">关联概念跳转</div>
                 <div style="display:flex;flex-wrap:wrap;gap:4px">
                   ${semEdges
                     .map((ed) => {
                       const otherId = ed.source === c.id ? ed.target : ed.source;
                       const other = conceptMap.get(otherId);
                       return `<button class="wiki-chip" data-select-concept="${otherId}" title="${escapeHtml(ed.reason)}">
                         <span>${escapeHtml(ed.type)}：${escapeHtml(other ? other.name : otherId)}</span><span>→</span>
                       </button>`;
                     })
                     .join("")}
                 </div>
               </div>`
            : ""
        }

        ${
          theoryMatch && !isBeginner
            ? `<div class="wb-section">
                 <details class="ui-disclosure ui-disclosure--flush">
                   <summary>展开公式推导：《${escapeHtml(theoryMatch.title)}》</summary>
                   <div class="ui-disclosure-body" style="display:grid;gap:8px;padding-left:4px;padding-right:4px">
                     ${theoryMatch.blocks
                       .filter((b) => b.type === "p" || b.type === "eq")
                       .slice(0, 6)
                       .map((b) =>
                         b.type === "eq"
                           ? `<div class="math-box">${renderLatexToHtml(b.tex)}<div class="math-caption">${formatInlineMathText(b.plain)}</div></div>`
                           : `<p style="margin:0;line-height:1.6">${formatInlineMathText(b.text)}</p>`
                       )
                       .join("")}
                   </div>
                 </details>
               </div>`
            : ""
        }

        ${
          !isBeginner
            ? `<div class="wb-section" style="font-size:12.5px;color:var(--clay-muted)">
                 <strong style="color:var(--clay-body)">衔接高校课程：</strong>
                 ${(c.courseEntries || ["大学物理", "光学"]).map((ce) => `《${escapeHtml(ce)}》`).join("、")}
               </div>`
            : ""
        }

        <!-- Copy AI Prompt (Flat tonal inset, zero card-in-card) -->
        <div class="wb-section">
          <div class="ui-static-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <span style="font-size:12px;font-weight:600;color:var(--clay-ink)">${
                isBeginner ? "AI 助教对话提示词（高中视角）" : "AI 深度推演提问词"
              }</span>
              <button class="pc-btn-primary pc-btn-sm" data-copy-prompt="${escapeHtml(aiPromptToUse)}">
                ${uiIcon("copy", 12)} 复制
              </button>
            </div>
            <div style="font-size:12.5px;color:var(--clay-body);line-height:1.6">
              “${escapeHtml(aiPromptToUse)}”
            </div>
          </div>
        </div>

        <!-- Extra Open-Ended Self-Check Questions -->
        ${
          !isBeginner && c.quizzes && c.quizzes.length
            ? `<div class="wb-section">
                 <div class="wb-section-heading">进阶开放思考题</div>
                 <div>
                   ${c.quizzes
                     .map(
                       (qz) => `
                     <details class="ui-disclosure ui-disclosure--flush">
                       <summary>Q${qz.index}. ${formatInlineMathText(qz.question)}</summary>
                       <div class="ui-disclosure-body" style="color:var(--pc-forest);padding-left:4px;padding-right:4px">
                         <strong>参考要点：</strong>${formatInlineMathText(qz.answer)}
                       </div>
                     </details>
                   `
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }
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
          <span class="pc-badge pc-badge-forest">开放候选小课题 · 无预设标准答案</span>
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
                  ? "已核准全站公开"
                  : isReturned
                  ? "已退回指正 · 仅己见"
                  : "私人待验草稿 · 仅己见"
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
                     <strong style="color:var(--pc-ochre)">物理误区预检提醒：</strong><br/>${escapeHtml(sp.aiCheckHint)}
                   </div>`
                : ""
            }
            ${
              sp.teacherFeedback
                ? `<div class="ui-static-box ui-static-box--crimson">
                     <strong style="color:var(--pc-coral)">教师私密批注：</strong><br/>${escapeHtml(sp.teacherFeedback)}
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
  const photoMap = data.labPhotos || {};
  const calciteCases = data.questionCases.filter((q) => q.unit === "冰洲石");

  return `
    <div class="bc-container">
      <!-- Section 1: 30-Second Visual Guide (Editorial Hairline Columns) -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">按需查图，顺着「观察 → 预测 → 原理 → 模拟」四步探索</h2>
            <p class="pc-subtitle">无需死记硬背公式，先从你手头正在做的实验现象切入，随时按学段切换深度。</p>
          </div>
          <span class="pc-badge pc-badge-stars-2">${isBeginner ? "当前：中学直觉版" : "当前：本科定量版"}</span>
        </div>

        <div class="editorial-hairline-grid" style="margin-bottom:18px">
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-slate-teal);font-weight:600;margin-bottom:7px">01</div>
            <div style="font-size:15.5px;font-weight:600;color:var(--clay-ink);margin-bottom:6px">点开现象先猜一猜</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.65">在关联图或脑图里点开正在做的实验，先花 10 秒完成右侧顶部的直觉预测，再往下查看物理揭秘。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-jade-teal);font-weight:600;margin-bottom:7px">02</div>
            <div style="font-size:15.5px;font-weight:600;color:var(--clay-ink);margin-bottom:6px">按学段阅读概念卡</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.65">右上角随时切换「中学版（30 个核心骨架）」与「本科定量版（66 个完整概念）」，遇到跳跃可点前置卡补齐。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;color:var(--pc-ochre);font-weight:600;margin-bottom:7px">03</div>
            <div style="font-size:15.5px;font-weight:600;color:var(--clay-ink);margin-bottom:6px">自测点亮与延伸探究</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.65">答对卡片自测题即可在三棵树点亮「已掌握」，在模拟器里拉动滑块验证，有新观察可种下自己的实验分支。</div>
          </div>
        </div>

        <div class="ui-static-box" style="font-size:13px;color:var(--clay-body);line-height:1.65">
          <strong style="color:var(--pc-slate-teal)">动手实验前三问：</strong>
          （1）我把「亲眼看到的现象」和「猜测的原因」分开写了吗？
          （2）我画清楚光源、样品和观察角度了吗？
          （3）对比拍摄时做到「锁定自动曝光、每次只改一个变量」了吗？
        </div>
      </section>

      <!-- Section 2: Visual Storyline of Calcite 7 Stages (Media-Unified Gallery) -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">冰洲石实验 7 步演进路线</h2>
            <p class="pc-subtitle">从肉眼双影出发，经水浸消散射与绿光激发，一路推进至 260ms 余晖测量与同步快门光路。</p>
          </div>
          <button class="pc-btn-primary" data-goto-tab="sandbox">${uiIcon("sliders", 14)} 打开冰洲石动态光路台</button>
        </div>

        <div class="guide-story-grid">
          ${calciteCases
            .map((q, idx) => {
              const firstPhoto = q.photoIds && q.photoIds[0] ? photoMap[q.photoIds[0]] : null;
              const t = isBeginner && q.hs ? q.hs.title : q.title;
              const qtxt = isBeginner && q.hs ? q.hs.question : q.question;
              return `
                <div class="guide-story-card" data-open-question="${q.id}">
                  <div class="guide-story-media ${firstPhoto ? "" : "guide-story-media--diagram"}">
                    <span class="guide-story-step-tag tabular-nums">0${idx + 1} · ${q.id}</span>
                    ${
                      firstPhoto
                        ? `<img src="${firstPhoto.dataUri}" alt="${escapeHtml(t)}" />`
                        : renderCalciteFallbackDiagram(q.id)
                    }
                  </div>
                  <div class="guide-story-body">
                    <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:6px;line-height:1.4">${escapeHtml(t)}</div>
                    <p style="margin:0 0 12px;font-size:12.5px;color:var(--clay-muted);line-height:1.58;flex:1">${escapeHtml(qtxt)}</p>
                    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--clay-surface-card);font-size:12px">
                      <span class="tabular-nums" style="color:var(--clay-muted)">${q.links.length} 个关联概念</span>
                      <span style="color:var(--pc-jade-teal);font-weight:600">进入图谱详解 →</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </section>

      <!-- Section 3: All 6 Experiment Themes (Architectural 3x2 Hairline Matrix) -->
      <section>
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">全课程六大实验主题</h2>
            <p class="pc-subtitle">点击任一主题，直接在工作台实验学习树中展开对应分支与实拍案例。</p>
          </div>
        </div>
        <div class="editorial-matrix-grid">
          ${[
            ["冰洲石", "I1", "冰洲石实验", "12步", "双像重演、正交检偏、激光分束与浸水匹配、绿光激发四束红光、260ms余晖与快门光路改造"],
            ["反射偏振", "R1", "反射偏振", "2步", "玻璃与水面反光的偏振特性、布儒斯特角消光与偏振墨镜去眩光原理"],
            ["色偏振", "C1", "色偏振与鲁伯特之泪", "4步", "透明薄膜显色、钢化与受热玻璃热应力条纹、鲁伯特之泪断尾高速观测"],
            ["旋光", "O1", "糖水旋光与彩虹管", "4步", "手性糖溶液旋光角测浓度、长管侧面周期彩虹带与旋光色散"],
            ["散射", "S1", "颗粒物散射与天光", "3步", "纳米微球粒径与瑞利/米氏散射光谱、90°天空偏振带与仿生导航"],
            ["研究进阶", "A1", "颗粒物前沿仪器入口", "2步", "衔接进阶课：水体微塑料/海藻偏振荧光单颗粒检测与缪勒显微成像"],
          ]
            .map(
              ([br, qid, title, steps, desc]) => `
            <div class="editorial-matrix-cell editorial-matrix-cell--interactive" data-expand-family="${br}" data-open-q="${qid}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <strong style="font-size:15px;font-weight:600;color:var(--clay-ink);display:inline-flex;align-items:center;gap:8px">
                  <span class="pc-dot" style="width:8px;height:8px;background:${UNIT_COLORS[br] || "#1a3a3a"}"></span>
                  <span>${title}</span>
                </strong>
                <span class="pc-badge tabular-nums">${steps} →</span>
              </div>
              <p style="margin:0;font-size:13px;color:var(--clay-muted);line-height:1.6">${desc}</p>
            </div>
          `
            )
            .join("")}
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
            <h2 class="pc-display-md" style="margin:0">课件自动双版本入图引擎</h2>
            <p class="pc-subtitle">
              后台脚本 <code style="font-family:var(--font-mono);font-size:12px;background:var(--clay-surface-card);padding:1px 5px;border-radius:4px">sync_new_experiment_pipeline.py</code> 自动执行词表防重归并、双学段字段补齐与三树同步上架，并支持事后一键回滚。
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <label class="pc-btn-secondary" style="border-style:dashed;border-color:var(--pc-slate-teal)">
              ${uiIcon("upload", 14)} 选择本地课件实测自动入图
              <input id="admin-zero-click-file" type="file" accept=".pptx,.pdf,.md,.txt,.docx,.mp4" style="display:none" />
            </label>
            ${
              !hasDemoPatch
                ? `<button id="admin-sim-patch-btn" class="pc-btn-primary">
                     ${uiIcon("zap", 14)} 模拟上传《液晶电光效应.pptx》
                   </button>`
                : `<button id="admin-revert-patch-btn" class="pc-btn-secondary" style="border-color:var(--pc-coral);color:var(--pc-coral)">
                     ${uiIcon("rotate", 14)} 撤回全部模拟入图 (${patches.length})
                   </button>`
            }
          </div>
        </div>

        <div class="editorial-hairline-grid">
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-slate-teal);margin-bottom:6px">01</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">词表锁死与同义归并</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">锁死顶层学科目录；提取的新概念自动与 66 个标准概念及别名库比对，近义词自动合并到已有 ID。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-jade-teal);margin-bottom:6px">02</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">双学段字段自动补齐</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">同步生成中学生活类比、白话副标题、前置概念梯次，以及本科定量公式、10 秒预测题与 15 秒自测题。</div>
          </div>
          <div class="editorial-hairline-cell">
            <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-ochre);margin-bottom:6px">03</div>
            <div style="font-weight:600;font-size:14.5px;color:var(--clay-ink);margin-bottom:5px">秒级上架与版本回滚</div>
            <div style="font-size:13px;color:var(--clay-body);line-height:1.6">上传完成即刻同步至 Obsidian 关联图、实验学习树与 4 层知识树，同时留存快照支持随时撤回。</div>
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
            <h2 class="pc-display-md" style="margin:0">学生新实验点子隔离审核池 <span class="tabular-nums" style="color:var(--clay-muted);font-weight:500">(${customSprouts.length})</span></h2>
            <p class="pc-subtitle">学生提交的新点子默认物理隔离，批准全站公开前仅提交者本人与管理员可见。</p>
          </div>
          <span class="pc-badge">隔离审核队列</span>
        </div>

        ${
          customSprouts.length === 0
            ? `<div class="ui-static-box" style="font-size:13px;color:var(--clay-muted);line-height:1.6">
                 当前暂无学生提交的点子。学生在「卡壳锦囊与新点子」提交后默认仅本人可见，在此供教师审核是否全站公开或私密退回指正。
               </div>`
            : `<div class="clay-card-white" style="padding:0 22px">
                 ${customSprouts
                   .map((sp, idx) => {
                     const st = sp.visibilityStatus || "private_draft";
                     const statusLabel =
                       st === "approved_public"
                         ? "已公开展示"
                         : st === "returned_with_feedback"
                         ? "已私密退回纠偏"
                         : "隔离待审";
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
                             ${uiIcon("check", 13)} 科学无误 · 批准公开
                           </button>
                           <button data-return-sprout="${escapeHtml(sp.id)}" class="pc-btn-secondary pc-btn-sm" style="color:var(--pc-coral);border-color:rgba(179,61,61,0.38)">
                             附批注私密退回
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
