// ============================================================================
// Master PolariScope "基础课" Student-First Runtime Controller V2.2
// - Default opens into collision-free, cluster-guided「🌌 Obsidian 关联图」
// - Built-in「⚖️ 同屏对比模式」(Obsidian 关联图 × 实验学习树 / 4层知识树 实时联动对比)
// - Built-in「🧭 来时的路」(可回溯 · 可跳转 · 自动记录分叉的探索足迹树)
// ============================================================================

import { escapeHtml, uiIcon } from "./mathAndHelpers.js";
import { inferUserAcademicIdentity } from "./authAndIdentity.js";
import {
  DEMO_NEW_EXPERIMENT_PATCH,
  buildPatchedCourseData,
  buildZeroClickPatchFromUploadedFile,
  fetchLiveAutoPatches,
} from "./autoGraphUpdater.js";
import { MindMapEngine, ObsidianGalaxyEngine, buildLiveExpTree } from "./mindmapAndGraphViews.js";
import { renderAdminReviewTab, renderDrawerContent, renderStudentGuideTab } from "./overviewAndDrawer.js";
import { bindSandboxAndCalculators, renderSandboxAndCalcTab } from "./sandboxAndCalculators.js";
import { renderGrowthTab } from "./growthAndSocraticTab.js";
import { TrailTreeManager } from "./trailTreeManager.js";

const STORAGE_KEY = "polarcraft_basic_course_sprouts_v2";

const OFFLINE_MOCK_USERS = {
  student_promoted_college: {
    username: "student_2212",
    role: "student",
    registeredAt: "2024-09-10",
    gradeAtRegistration: "高二",
  },
  student_highschool: {
    username: "junior_01",
    role: "student",
    registeredAt: "2025-09-05",
    gradeAtRegistration: "初三",
  },
  site_admin: {
    username: "admin_teacher",
    role: "admin",
    registeredAt: "2023-09-01",
    gradeAtRegistration: "大一",
  },
};

export function mountBasicCourseApp(hostEl, baseRawData, options = {}) {
  const standalone = options.standalone !== false;
  const mediaBaseUrl = options.mediaBaseUrl || "https://polarcraft.fun";

  let appliedPatches = [];
  let data = buildPatchedCourseData(baseRawData, appliedPatches);

  let savedSprouts = [];
  try {
    savedSprouts = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (_) {
    savedSprouts = [];
  }

  const MASTERY_KEY = "polarcraft_basic_course_mastery_v3";
  let savedMastery = [];
  try {
    savedMastery = JSON.parse(localStorage.getItem(MASTERY_KEY) || "[]");
  } catch (_) {
    savedMastery = [];
  }

  let activeMockKey = "student_promoted_college";
  const initialUser = options.currentUser !== undefined ? options.currentUser : OFFLINE_MOCK_USERS[activeMockKey];
  const initialIdentity = inferUserAcademicIdentity(initialUser);
  const trail = new TrailTreeManager(data);

  const state = {
    currentUser: initialUser,
    isAdmin: initialIdentity.isAdmin,
    inferredHint: initialIdentity.inferredGradeLabel,
    audience: initialIdentity.mode,
    activeTab: "workbench",
    // DEFAULT IS OBSIDIAN GRAPH! Supports: 'obsidian-galaxy' | 'exp-mindmap' | 'kg-mindmap' | 'split-compare'
    graphView: "obsidian-galaxy",
    splitRightMode: "exp-mindmap", // In 'split-compare', right pane switches between 'exp-mindmap' and 'kg-mindmap'
    canvasTheme: "paper",
    expFamilyFilter: "ALL",
    projectedQuestionId: null,
    galaxyMinStars: 1,
    galaxyShowSemantic: true,
    galaxyLocalOnly: false,
    hsCoreOnly: false,
    searchQuery: "",
    selectedEntity: { kind: "welcome" },
    hideQuickSteps: false,
    activeCalculatorId: "C04",
    _userPickedCalc: false,
    calcFamilyFilter: "ALL",
    activeSocraticId: "soc-4red",
    presetPlantStepId: "E08",
    customSprouts: savedSprouts,
    masteredSet: new Set(savedMastery),
    predictionAnswers: {},
    quizAnswers: {},
    appliedPatches: appliedPatches,
    savedExpCollapsed: null,
    savedKgCollapsed: null,
  };

  let mindMapInstance = null;
  let galaxyInstance = null;
  let trailDragCleanup = null;
  let destroyed = false;

  const saveMastery = () => {
    try {
      localStorage.setItem(MASTERY_KEY, JSON.stringify([...state.masteredSet]));
    } catch (_) {}
  };

  const saveSprouts = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.customSprouts));
    } catch (_) {}
  };

  // Multi-User Privacy & Anti-Pollution Isolation:
  // Ordinary students ONLY see their own private/pending sprouts OR teacher-approved public sprouts!
  const getVisibleCustomSprouts = () => {
    const myName = state.currentUser?.username || "guest";
    return (state.customSprouts || []).filter(
      (sp) => sp.visibilityStatus === "approved_public" || sp.ownerUsername === myName
    );
  };

  // Physics Misconception Pre-Check (Gentle Guardrail on Student Submissions)
  const diagnoseSproutMisconceptions = (title, trigger, question, path) => {
    const text = `${title} ${trigger} ${question} ${path}`;
    const hints = [];
    if (/螺旋轨迹|光束弯曲|光线拐弯|弯着走|S形/i.test(text)) {
      hints.push("均匀糖水折射率处处相同，激光束本身是走直线的！侧面明暗条纹源于偏振面旋转与横波偶极侧向散射选择性，并非光线走弯路哦。");
    }
    if (/红光激发.*(绿光|紫光|蓝光)|长波激发短波/i.test(text)) {
      hints.push("常规单光子激发遵循斯托克斯位移（短波高能光子激发长波低能光），普通红光单光子能量不足以跨越绿光/蓝光能级门槛。");
    }
    if (/颜色直接(读出|算出|等于)应力|单点应力数值/i.test(text)) {
      hints.push("三维曲面样品（如鲁伯特之泪）的颜色是整条光路的相位积分且存在多级干涉重色，不能把单像素颜色直接当成局部点应力数值。");
    }
    if (/(可见时间|看见时间|亮了多久).*(等于|就是).*寿命/i.test(text)) {
      hints.push("肉眼可见余晖时长 t_vis 同时受初始激发亮度 A 与背景阈值影响，不能直接等同于微观本征衰减寿命 τ，建议测完整衰减斜率。");
    }
    if (/手机|拍照|录像/i.test(text) && !/锁.*曝光|同框|固定曝光|AE/i.test(text)) {
      hints.push("使用手机拍摄对比亮度时，记得锁定自动曝光（AE/AWB）或把对照组并排放在同一画面同框拍摄，防止手机自动调亮暗造成假象！");
    }
    return hints.join(" ");
  };

  const showToast = (msg) => {
    let t = hostEl.querySelector("#pc-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "pc-toast";
      t.className = "pc-toast";
      hostEl.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.style.opacity = "0";
    }, 2800);
  };

  const rememberCollapseState = () => {
    if (!mindMapInstance) return;
    if (mindMapInstance.mode === "exp-mindmap") {
      state.savedExpCollapsed = new Set(mindMapInstance.collapsedIds);
    } else if (mindMapInstance.mode === "kg-mindmap") {
      state.savedKgCollapsed = new Set(mindMapInstance.collapsedIds);
    }
  };

  const cleanupEngines = () => {
    rememberCollapseState();
    if (mindMapInstance) {
      mindMapInstance.destroy();
      mindMapInstance = null;
    }
    if (galaxyInstance) {
      galaxyInstance.destroy();
      galaxyInstance = null;
    }
  };

  function refreshTrailBarOnly() {
    const slot = hostEl.querySelector("#trail-bar-slot");
    if (!slot) return;
    slot.innerHTML = trail.renderTrailBarHtml();
    bindTrailBarEvents();
  }

  function applyTrailJump(tNode) {
    if (!tNode) return;
    if (tNode.kind === "calculator") {
      state.activeCalculatorId = tNode.id;
      state.calcFamilyFilter = "ALL";
      state.activeTab = "sandbox";
      renderApp();
      return;
    }
    if (tNode.kind === "sandbox") {
      state.activeTab = "sandbox";
      renderApp();
      return;
    }
    state.selectedEntity = { kind: tNode.kind, id: tNode.id };
    state.activeTab = "workbench";
    if (tNode.kind === "concept") {
      state._pendingExpandNodeId = tNode.id;
    } else if (tNode.kind === "question") {
      const q = data.questionCases.find((x) => x.id === tNode.id);
      if (q && q.experimentSteps && q.experimentSteps[0]) state._pendingExpandNodeId = q.experimentSteps[0];
    } else if (tNode.kind === "step") {
      state._pendingExpandNodeId = tNode.id;
    }
    renderApp();
  }

  function bindTrailBarEvents() {
    if (trailDragCleanup) {
      trailDragCleanup();
      trailDragCleanup = null;
    }
    const slot = hostEl.querySelector("#trail-bar-slot");
    if (!slot) return;

    // Auto-scroll active node into center of the capped 2D trail viewport + support drag-to-pan!
    const vp = slot.querySelector("#trail-scroll-viewport");
    if (vp) {
      const ax = Number(vp.getAttribute("data-active-x"));
      const ay = Number(vp.getAttribute("data-active-y"));
      if (!isNaN(ax) && ax > 0) {
        vp.scrollLeft = Math.max(0, ax - vp.clientWidth * 0.45);
      } else {
        vp.scrollLeft = vp.scrollWidth;
      }
      if (!isNaN(ay) && ay > 0) {
        vp.scrollTop = Math.max(0, ay - vp.clientHeight * 0.5);
      }

      let dragging = false;
      let sx = 0, sy = 0, sl = 0, st = 0;
      const onMouseMove = (e) => {
        if (!dragging) return;
        vp.scrollLeft = sl - (e.clientX - sx);
        vp.scrollTop = st - (e.clientY - sy);
      };
      const onMouseUp = () => {
        dragging = false;
      };
      vp.addEventListener("mousedown", (e) => {
        if (e.target.closest("[data-trail-jump]")) return;
        dragging = true;
        sx = e.clientX;
        sy = e.clientY;
        sl = vp.scrollLeft;
        st = vp.scrollTop;
      });
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
      trailDragCleanup = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };
    }

    slot.querySelector("#trail-back-btn")?.addEventListener("click", () => {
      const prev = trail.stepBack();
      if (prev) applyTrailJump(prev);
    });
    slot.querySelector("#trail-origin-btn")?.addEventListener("click", () => {
      const orig = trail.jumpToOrigin();
      if (orig) applyTrailJump(orig);
    });
    slot.querySelector("#trail-toggle-trunk-btn")?.addEventListener("click", () => {
      trail.onlyMainTrunk = !trail.onlyMainTrunk;
      refreshTrailBarOnly();
    });
    slot.querySelector("#trail-prune-btn")?.addEventListener("click", () => {
      trail.pruneSideBranches();
      refreshTrailBarOnly();
      showToast("已清理历史旁支，仅保留当前主线。");
    });
    slot.querySelector("#trail-reset-btn")?.addEventListener("click", () => {
      trail.resetToDefault();
      state.selectedEntity = { kind: "question", id: "I4" };
      renderApp();
      showToast("已重置「来时的路」探索足迹");
    });
    slot.querySelectorAll("[data-trail-jump]").forEach((el) => {
      el.addEventListener("click", () => {
        const uid = el.getAttribute("data-trail-jump");
        const target = trail.jumpToUid(uid);
        if (target) {
          applyTrailJump(target);
          showToast(`已定位至「${target.label}」，继续探索将从此节点分叉。`);
        }
      });
    });
  }

  const selectAndTrackEntity = (kind, id, extraTitle = "") => {
    state.selectedEntity = { kind, id };
    state._pendingExpandNodeId = null;
    const res = trail.recordStep(kind, id, "workbench", extraTitle);
    if (res && res.status === "revisited" && res.node) {
      showToast(`↺ 已回到之前看过的「${res.node.label}」（自动归位不重复建点）`);
    }
  };

  const actions = {
    openConceptInWorkbench(conceptId) {
      selectAndTrackEntity("concept", conceptId);
      state.activeTab = "workbench";
      state._pendingExpandNodeId = conceptId;
      renderApp();
    },
    openQuestionInWorkbench(questionId) {
      selectAndTrackEntity("question", questionId);
      state.activeTab = "workbench";
      const q = data.questionCases.find((x) => x.id === questionId);
      if (q && q.experimentSteps && q.experimentSteps[0]) {
        state._pendingExpandNodeId = q.experimentSteps[0];
      }
      renderApp();
    },
  };

  function openMediaLightbox(mediaItem, photoObj) {
    const modal = document.createElement("div");
    modal.className = "pc-modal-backdrop";

    let bodyContent = "";
    if (photoObj) {
      bodyContent = `
        <div style="padding:20px;text-align:center;background:#0d1115">
          <img src="${photoObj.dataUri}" alt="${escapeHtml(photoObj.caption)}" style="max-width:100%;max-height:68vh;border-radius:12px" />
        </div>
        <div style="padding:14px 20px;font-size:13.5px;color:var(--clay-body)">
          <strong>${escapeHtml(photoObj.caption)}</strong> · <span style="color:var(--clay-muted)">${escapeHtml(photoObj.credit)}</span>
        </div>
      `;
    } else if (mediaItem) {
      const url = mediaItem.absoluteUrl || "";
      const pdfUrl = mediaItem.previewPdfUrl || "";
      if (mediaItem.type === "video") {
        bodyContent = `
          <div style="background:#0b0d10;padding:16px;text-align:center">
            <video controls autoplay style="max-width:100%;max-height:62vh;border-radius:12px" src="${escapeHtml(url)}"></video>
          </div>
          <div style="padding:14px 20px;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <span>所属实验课程：《${escapeHtml(mediaItem.course)}》</span>
            <a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="pc-btn-secondary" style="text-decoration:none">在新窗口打开原视频 ↗</a>
          </div>
        `;
      } else if (mediaItem.type === "image") {
        bodyContent = `
          <div style="background:#0b0d10;padding:16px;text-align:center">
            <img src="${escapeHtml(url)}" alt="${escapeHtml(mediaItem.title)}" style="max-width:100%;max-height:64vh;border-radius:12px" />
          </div>
          <div style="padding:14px 20px;font-size:12.5px;display:flex;justify-content:space-between;align-items:center">
            <span><strong>${escapeHtml(mediaItem.title)}</strong></span>
            <a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="pc-btn-secondary" style="text-decoration:none">查看主站原图 ↗</a>
          </div>
        `;
      } else {
        const frameTarget = pdfUrl || url;
        bodyContent = `
          <div style="height:65vh;background:#1e293b">
            <iframe src="${escapeHtml(frameTarget)}" style="width:100%;height:100%;border:none" title="${escapeHtml(mediaItem.title)}"></iframe>
          </div>
          <div style="padding:14px 20px;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <span><strong>${escapeHtml(mediaItem.title)}</strong>（需联网加载主站课件）</span>
            <a href="${escapeHtml(frameTarget)}" target="_blank" rel="noopener" class="pc-btn-primary" style="text-decoration:none">在主站打开 ↗</a>
          </div>
        `;
      }
    }

    modal.innerHTML = `
      <div class="pc-modal-card">
        <div style="padding:13px 20px;border-bottom:1px solid var(--clay-line);display:flex;justify-content:space-between;align-items:center;background:var(--clay-surface-soft)">
          <strong style="font-size:14.5px;font-weight:600">${escapeHtml(photoObj ? photoObj.caption : mediaItem.title)}</strong>
          <button id="close-modal-btn" class="pc-btn-secondary pc-btn-sm">关闭</button>
        </div>
        ${bodyContent}
      </div>
    `;
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.id === "close-modal-btn") modal.remove();
    });
    hostEl.appendChild(modal);
  }

  function renderTopHeader() {
    if (!standalone) return "";
    return `
      <header class="pc-topbar">
        <div class="pc-topbar-inner">
          <a href="${mediaBaseUrl}" target="_blank" rel="noopener" class="pc-brand">
            <div class="pc-brand-logo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                <circle cx="12" cy="12" r="9" opacity="0.48"/>
                <path d="M3 12c3-4.6 6-4.6 9 0s6 4.6 9 0"/>
                <line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2 2"/>
              </svg>
            </div>
            <div class="pc-brand-title">
              <strong>PolariScope</strong>
              <span>偏振实验平台</span>
            </div>
          </a>

          <nav class="pc-nav">
            <div class="pc-nav-item">
              <span class="pc-nav-btn">学习 <small style="opacity:0.6">▾</small></span>
              <div class="pc-dropdown">
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/experiments" target="_blank" rel="noopener"><strong>经典实验 ↗</strong><small>课程视频与实验课件</small></a>
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/units" target="_blank" rel="noopener"><strong>实验单元 ↗</strong><small>四大偏振光学实验单元</small></a>
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/applications" target="_blank" rel="noopener"><strong>前沿应用 ↗</strong><small>偏振荧光仪与缪勒显微镜</small></a>
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/chronicles" target="_blank" rel="noopener"><strong>历史时间线 ↗</strong><small>穿越偏振光三百年历史</small></a>
              </div>
            </div>

            <div class="pc-nav-item">
              <span class="pc-nav-btn">探索 <small style="opacity:0.6">▾</small></span>
              <div class="pc-dropdown">
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/demos" target="_blank" rel="noopener"><strong>计算模拟 ↗</strong><small>3D偏振光路与立体实验书</small></a>
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/devices" target="_blank" rel="noopener"><strong>偏振挑战 ↗</strong><small>冰洲石双影迷案互动挑战</small></a>
              </div>
            </div>

            <div class="pc-nav-item">
              <button class="pc-nav-btn is-active" data-goto-tab="workbench">
                基础课 <small style="opacity:0.6">▾</small>
              </button>
              <div class="pc-dropdown">
                <button class="pc-dropdown-link ${state.activeTab === "workbench" ? "is-current" : ""}" data-goto-tab="workbench">
                  <strong>Obsidian 图谱与双树对比</strong>
                  <small>默认关联图 · 支持实验树与知识树同屏对照</small>
                </button>
                <button class="pc-dropdown-link ${state.activeTab === "sandbox" ? "is-current" : ""}" data-goto-tab="sandbox">
                  <strong>光路沙盘与公式模拟</strong>
                  <small>冰洲石余晖慢放 + 12 组物理模拟器</small>
                </button>
                <button class="pc-dropdown-link ${state.activeTab === "growth" ? "is-current" : ""}" data-goto-tab="growth">
                  <strong>卡壳锦囊与新实验点子</strong>
                  <small>3 步启发追问 + 往学习树种新分支</small>
                </button>
                <button class="pc-dropdown-link ${state.activeTab === "guide" ? "is-current" : ""}" data-goto-tab="guide">
                  <strong>30秒使用指南与全课总览</strong>
                  <small>快速了解 6 大实验主题</small>
                </button>
              </div>
            </div>

            <div class="pc-nav-item">
              <span class="pc-nav-btn">社区 <small style="opacity:0.6">▾</small></span>
              <div class="pc-dropdown">
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/gallery" target="_blank" rel="noopener"><strong>成果展示 ↗</strong><small>历届学生海报、PPT与作品</small></a>
                <a class="pc-dropdown-link" href="${mediaBaseUrl}/lab/explore" target="_blank" rel="noopener"><strong>虚拟课题组 ↗</strong><small>自组织小课题与伙伴协作</small></a>
              </div>
            </div>

            <a class="pc-nav-btn" href="${mediaBaseUrl}/quiz" target="_blank" rel="noopener">测验</a>
          </nav>

          <div class="pc-header-right">
            <span class="pc-grade-hint" title="根据注册时间与当时所填年级自动进位推算，也可自由切换">
              ${escapeHtml(state.inferredHint)}
            </span>
            <div class="pc-lens-group" role="group" aria-label="学段视角切换">
              <button class="pc-lens-btn ${state.audience === "beginner" ? "is-active" : ""}" data-set-audience-stay="beginner">中学版</button>
              <button class="pc-lens-btn ${state.audience === "undergrad" ? "is-active" : ""}" data-set-audience-stay="undergrad">本科定量版</button>
            </div>
            ${
              state.isAdmin
                ? `<button class="pc-btn-secondary pc-btn-sm" data-goto-tab="admin">
                     ${uiIcon("shield", 13)} 教师后台
                   </button>`
                : ""
            }
          </div>
        </div>
      </header>
    `;
  }

  function renderSubnav() {
    return `
      <div class="bc-subnav">
        <div class="bc-subnav-inner">
          <div class="bc-tabs" role="tablist">
            <button class="bc-tab ${state.activeTab === "workbench" ? "is-active" : ""}" data-goto-tab="workbench">
              ${uiIcon("network", 14)}
              <span>图谱与脑图主台</span>
            </button>
            <button class="bc-tab ${state.activeTab === "sandbox" ? "is-active" : ""}" data-goto-tab="sandbox">
              ${uiIcon("sliders", 14)}
              <span>光路沙盘与公式模拟</span>
              <span class="bc-tab-tag tabular-nums">12组</span>
            </button>
            <button class="bc-tab ${state.activeTab === "growth" ? "is-active" : ""}" data-goto-tab="growth">
              ${uiIcon("lightbulb", 14)}
              <span>卡壳锦囊与新点子</span>
            </button>
            <button class="bc-tab ${state.activeTab === "guide" ? "is-active" : ""}" data-goto-tab="guide">
              ${uiIcon("book", 14)}
              <span>30秒指南</span>
            </button>
            ${
              state.isAdmin
                ? `<button class="bc-tab ${state.activeTab === "admin" ? "is-active" : ""}" data-goto-tab="admin">
                     ${uiIcon("shield", 14)}
                     <span>教师审阅后台</span>
                   </button>`
                : ""
            }
          </div>

          <div class="bc-subnav-controls">
            ${
              !standalone
                ? `<div class="pc-lens-group">
                     <button class="pc-lens-btn ${state.audience === "beginner" ? "is-active" : ""}" data-set-audience-stay="beginner">中学版</button>
                     <button class="pc-lens-btn ${state.audience === "undergrad" ? "is-active" : ""}" data-set-audience-stay="undergrad">本科定量版</button>
                   </div>`
                : ""
            }
            <div class="bc-search-wrap">
              <span class="bc-search-icon">${uiIcon("search", 14)}</span>
              <input id="global-quick-search" class="bc-search-input" type="search" value="${escapeHtml(state.searchQuery)}"
                     placeholder="搜索实验或概念（如 余晖、双折射）…" />
              <div id="global-search-dropdown" class="bc-search-dropdown"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderWorkbenchTab() {
    const drawer = renderDrawerContent(data, state);
    const projQ = state.projectedQuestionId
      ? data.questionCases.find((q) => q.id === state.projectedQuestionId)
      : null;
    const isSplit = state.graphView === "split-compare";

    return `
      ${
        !state.hideQuickSteps
          ? `
        <div class="bc-QuickSteps">
          <div class="bc-QuickSteps-inner">
            <div class="bc-quick-steps-row">
              <span><span class="bc-quick-num">1</span><strong>关联图</strong>：六边形为实验问题，圆点为知识点，点击节点在右侧检视详情</span>
              <span class="bc-quick-sep" style="color:var(--clay-line-strong)">·</span>
              <span><span class="bc-quick-num">2</span><strong>视图切换</strong>：支持实验树、4层知识树与同屏实时联动</span>
              <span class="bc-quick-sep" style="color:var(--clay-line-strong)">·</span>
              <span><span class="bc-quick-num">3</span><strong>探索足迹</strong>：上方记录每步点击，随时回溯或分叉</span>
            </div>
            <button id="close-quick-steps" class="pc-btn-secondary pc-btn-sm" style="min-height:26px;padding:2px 9px;border-color:transparent;background:transparent;color:var(--clay-muted);flex-shrink:0">
              收起 ${uiIcon("x", 12)}
            </button>
          </div>
        </div>
      `
          : ""
      }

      <div class="wb-shell" data-canvas-theme="${state.canvasTheme}">
        <div class="wb-stage">
          <!-- Floating Studio View Switcher & Contextual Filters -->
          <div class="wb-toolbar">
            <div class="wb-hud-pill">
              <button class="wb-view-btn ${state.graphView === "obsidian-galaxy" ? "is-active" : ""}" data-switch-view="obsidian-galaxy">
                ${uiIcon("network", 13)} Obsidian 关联图
              </button>
              <button class="wb-view-btn ${state.graphView === "exp-mindmap" ? "is-active" : ""}" data-switch-view="exp-mindmap">
                ${uiIcon("branch", 13)} 实验学习树
              </button>
              <button class="wb-view-btn ${state.graphView === "kg-mindmap" ? "is-active" : ""}" data-switch-view="kg-mindmap">
                ${uiIcon("layers", 13)} 4层知识树
              </button>
              <button class="wb-view-btn ${state.graphView === "split-compare" ? "is-active" : ""}" data-switch-view="split-compare">
                ${uiIcon("columns", 13)} 同屏对比
              </button>
            </div>

            <div class="wb-hud-pill wb-hud-filters">
              ${
                state.graphView === "obsidian-galaxy"
                  ? `
                ${
                  state.audience === "beginner"
                    ? `<label class="wb-hud-check wb-hud-check--forest">
                         <input type="checkbox" id="wb-gal-hscore" ${state.hsCoreOnly ? "checked" : ""} /> 仅看中学30核心
                       </label>`
                    : ""
                }
                <label class="wb-hud-check">
                  <input type="checkbox" id="wb-gal-local" ${state.galaxyLocalOnly ? "checked" : ""} /> 仅看周边1跳
                </label>
                <span class="wb-hud-divider"></span>
                <select id="wb-gal-stars" class="wb-hud-select">
                  <option value="1" ${state.galaxyMinStars === 1 ? "selected" : ""}>全部连线</option>
                  <option value="2" ${state.galaxyMinStars === 2 ? "selected" : ""}>重要及以上 (★★+)</option>
                  <option value="3" ${state.galaxyMinStars === 3 ? "selected" : ""}>仅必看核心 (★★★)</option>
                </select>
              `
                  : state.graphView === "split-compare"
                  ? `
                <span style="font-size:12px;color:var(--graph-node-sub);white-space:nowrap">右栏对比</span>
                <button class="wb-view-btn ${state.splitRightMode === "exp-mindmap" ? "is-active" : ""}" data-split-right="exp-mindmap" style="padding:4px 9px">实验学习树</button>
                <button class="wb-view-btn ${state.splitRightMode === "kg-mindmap" ? "is-active" : ""}" data-split-right="kg-mindmap" style="padding:4px 9px">4层知识树</button>
              `
                  : state.graphView === "exp-mindmap"
                  ? `
                <span style="font-size:12px;color:var(--graph-node-sub);white-space:nowrap">主题筛选</span>
                <select id="wb-exp-fam-select" class="wb-hud-select">
                  <option value="ALL" ${state.expFamilyFilter === "ALL" ? "selected" : ""}>全部 6 大实验主题</option>
                  <option value="冰洲石" ${state.expFamilyFilter === "冰洲石" ? "selected" : ""}>冰洲石实验 (12步)</option>
                  <option value="反射偏振" ${state.expFamilyFilter === "反射偏振" ? "selected" : ""}>反射偏振 (2步)</option>
                  <option value="色偏振" ${state.expFamilyFilter === "色偏振" ? "selected" : ""}>色偏振与鲁伯特之泪 (4步)</option>
                  <option value="旋光" ${state.expFamilyFilter === "旋光" ? "selected" : ""}>糖水旋光 (4步)</option>
                  <option value="散射" ${state.expFamilyFilter === "散射" ? "selected" : ""}>颗粒散射与天光 (3步)</option>
                  <option value="研究进阶" ${state.expFamilyFilter === "研究进阶" ? "selected" : ""}>前沿仪器入口 (2步)</option>
                </select>
              `
                  : `
                <span style="font-size:12px;color:var(--graph-node-sub);white-space:nowrap">按实验点亮</span>
                <select id="wb-kg-proj-select" class="wb-hud-select" style="max-width:220px">
                  <option value="">浏览全部知识树</option>
                  ${data.questionCases
                    .map(
                      (q) =>
                        `<option value="${q.id}" ${state.projectedQuestionId === q.id ? "selected" : ""}>${q.id} ${escapeHtml(q.unit)}｜${escapeHtml(q.title.split("：")[0])}</option>`
                    )
                    .join("")}
                </select>
                ${
                  projQ
                    ? `<button id="wb-clear-proj" class="wb-view-btn" style="padding:4px 8px;color:var(--pc-coral)">清除点亮</button>`
                    : ""
                }
              `
              }
            </div>
          </div>

          <!-- Main Viewport (Single OR Side-by-Side Split Compare) -->
          ${
            isSplit
              ? `
            <div class="wb-split-grid">
              <div class="wb-split-pane">
                <div class="wb-split-bar">左视图 · Obsidian 跨学科关联图</div>
                <div id="wb-split-left" style="flex:1;position:relative;overflow:hidden"></div>
              </div>
              <div class="wb-split-pane">
                <div class="wb-split-bar">
                  ${
                    state.splitRightMode === "exp-mindmap"
                      ? "右视图 · 实验学习树（参数演进脉络）"
                      : "右视图 · 4层学科知识树（概念归属目录）"
                  }
                </div>
                <div id="wb-split-right" style="flex:1;position:relative;overflow:hidden"></div>
              </div>
            </div>
          `
              : `<div class="wb-canvas-viewport" id="wb-viewport"></div>`
          }

          <div class="wb-bottom-hud">
            <div class="wb-hud-pill" style="padding:6px 12px;font-size:12px;color:var(--graph-node-sub);gap:12px;flex-wrap:wrap">
              ${
                state.graphView === "obsidian-galaxy"
                  ? `<span style="display:inline-flex;align-items:center;gap:4px;color:var(--graph-node-ink);font-weight:500"><span style="color:var(--pc-slate-teal)">⬢</span> 实验问题</span>
                     <span style="display:inline-flex;align-items:center;gap:4px"><span style="color:var(--pc-jade-teal)">●</span> 66个知识点</span>
                     <span style="color:var(--pc-ochre);font-weight:500">— ★★★ 核心连线</span>
                     <span>点击图形或文字查看详解</span>`
                  : state.graphView === "split-compare"
                  ? `<span>双图实时联动：点击左侧任意节点，右侧树自动展开定位</span>`
                  : `<span>点击节点查看详解 · 点击右侧「+展开」逐层打开下级分支</span>`
              }
            </div>

            <div class="wb-hud-pill" style="gap:2px">
              ${
                state.graphView === "exp-mindmap" || state.graphView === "kg-mindmap" || isSplit
                  ? `<button class="wb-view-btn" id="wb-collapse-trunks">收起主干</button>
                     <button class="wb-view-btn" id="wb-expand-all">全部展开</button>
                     <span class="wb-hud-divider"></span>`
                  : ""
              }
              <button class="wb-view-btn" id="wb-zoom-in" title="放大" aria-label="放大">${uiIcon("plus", 14)}</button>
              <button class="wb-view-btn" id="wb-zoom-out" title="缩小" aria-label="缩小">${uiIcon("minus", 14)}</button>
              <button class="wb-view-btn" id="wb-zoom-fit" title="居中适配">${uiIcon("maximize", 13)} 适配</button>
              <span class="wb-hud-divider"></span>
              <button class="wb-view-btn" id="wb-toggle-theme">
                ${state.canvasTheme === "paper" ? `${uiIcon("moon", 13)} 暗室` : `${uiIcon("sun", 13)} 暖纸`}
              </button>
            </div>
          </div>
        </div>

        <aside class="wb-drawer">
          <div class="wb-drawer-header">${drawer.headerHtml}</div>
          <div class="wb-drawer-body">${drawer.bodyHtml}</div>
        </aside>
      </div>
    `;
  }
  function handleGraphEntitySelection(kind, id, extraNode = null) {
    if (kind === "taxonomy") {
      state.selectedEntity = { kind: "taxonomy", id, node: extraNode };
    } else if (kind === "welcome") {
      state.selectedEntity = { kind: "welcome" };
    } else {
      selectAndTrackEntity(kind, id);
    }
    refreshDrawerOnly();
    refreshTrailBarOnly();

    // Sync Mind-Map & Galaxy if both are mounted (e.g. in split-compare mode!)
    if (galaxyInstance) {
      const galId =
        kind === "step"
          ? data.experimentSteps.find((s) => s.id === id)?.questionCaseId || "I4"
          : id;
      galaxyInstance.updateConfig({ selectedId: galId });
    }
    if (mindMapInstance) {
      const treeRoot = mindMapInstance.currentRoot;
      let targetTreeId = id;
      if (mindMapInstance.mode === "exp-mindmap" && kind === "question") {
        const q = data.questionCases.find((x) => x.id === id);
        if (q && q.experimentSteps && q.experimentSteps[0]) targetTreeId = q.experimentSteps[0];
      }
      if (mindMapInstance.mode === "kg-mindmap" && kind === "question") {
        const pq = data.questionCases.find((x) => x.id === id);
        if (pq) {
          mindMapInstance.setCollapsedToDepth(treeRoot, 2);
          mindMapInstance.expandForSpotlight(treeRoot, new Set(pq.links.map((l) => l.knowledge)));
          mindMapInstance.render(treeRoot, {
            mode: "kg-mindmap",
            selectedNodeId: id,
            projectedQuestion: pq,
            canvasTheme: state.canvasTheme,
            searchQuery: state.searchQuery,
            audience: state.audience,
            masteredSet: state.masteredSet,
          });
          mindMapInstance.fitToScreen();
          return;
        }
      }
      mindMapInstance.expandPathToNode(treeRoot, targetTreeId);
      mindMapInstance.render(treeRoot, {
        mode: mindMapInstance.mode,
        selectedNodeId: targetTreeId,
        projectedQuestion: state.projectedQuestionId
          ? data.questionCases.find((q) => q.id === state.projectedQuestionId)
          : null,
        canvasTheme: state.canvasTheme,
        searchQuery: state.searchQuery,
        audience: state.audience,
        masteredSet: state.masteredSet,
      });
      mindMapInstance.fitToScreen();
    }
  }

  function mountMindMapInto(el, treeMode) {
    const mm = new MindMapEngine(el, {
      onSelectNode: (node) => {
        if (node.nodeType === "concept") handleGraphEntitySelection("concept", node.id);
        else if (node.nodeType === "exp-step" || node.nodeType === "exp-common") handleGraphEntitySelection("step", node.stepId);
        else if (node.nodeType === "exp-sprout") handleGraphEntitySelection("sprout", node.growthId);
        else if (node.nodeType === "exp-custom-sprout") handleGraphEntitySelection("custom-sprout", node.customSproutId);
        else if (node.id === "exp-root" || node.id === "kg-root") handleGraphEntitySelection("welcome", "welcome");
        else handleGraphEntitySelection("taxonomy", node.id, node);
      },
    });

    const getTreeRoot = () =>
      treeMode === "exp-mindmap"
        ? buildLiveExpTree(data.experimentMindMap, getVisibleCustomSprouts(), state.expFamilyFilter, state.audience)
        : data.knowledgeMindMap;

    const resolveActiveQuestionForKg = () => {
      if (state.projectedQuestionId) {
        return data.questionCases.find((q) => q.id === state.projectedQuestionId) || null;
      }
      if (state.selectedEntity?.kind === "question") {
        return data.questionCases.find((q) => q.id === state.selectedEntity.id) || null;
      }
      if (state.selectedEntity?.kind === "step") {
        const st = data.experimentSteps.find((s) => s.id === state.selectedEntity.id);
        if (st && st.questionCaseId) {
          return data.questionCases.find((q) => q.id === st.questionCaseId) || null;
        }
      }
      return null;
    };

    const pq = treeMode === "kg-mindmap" ? resolveActiveQuestionForKg() : null;
    const root = getTreeRoot();
    if (treeMode === "exp-mindmap") {
      if (state.expFamilyFilter !== "ALL") mm.collapsedIds.clear();
      else if (state.savedExpCollapsed) mm.collapsedIds = new Set(state.savedExpCollapsed);
      else mm.setCollapsedToDepth(root, 1);
    } else {
      if (pq) {
        mm.setCollapsedToDepth(root, 2);
        mm.expandForSpotlight(root, new Set(pq.links.map((l) => l.knowledge)));
      } else if (state.savedKgCollapsed) {
        mm.collapsedIds = new Set(state.savedKgCollapsed);
      } else {
        mm.setCollapsedToDepth(root, 2);
      }
    }

    let focusTargetId = state.selectedEntity?.id || null;
    if (state._pendingExpandNodeId) {
      focusTargetId = state._pendingExpandNodeId;
      mm.expandPathToNode(root, state._pendingExpandNodeId);
      state._pendingExpandNodeId = null;
    } else if (state.selectedEntity && state.selectedEntity.kind !== "welcome" && state.selectedEntity.kind !== "taxonomy") {
      let autoId = state.selectedEntity.id;
      if (treeMode === "exp-mindmap" && state.selectedEntity.kind === "question") {
        const q = data.questionCases.find((x) => x.id === autoId);
        if (q && q.experimentSteps && q.experimentSteps[0]) autoId = q.experimentSteps[0];
      }
      focusTargetId = autoId;
      mm.expandPathToNode(root, autoId);
    }

    mm.render(root, {
      mode: treeMode,
      selectedNodeId: focusTargetId,
      projectedQuestion: pq,
      canvasTheme: state.canvasTheme,
      searchQuery: state.searchQuery,
      audience: state.audience,
      masteredSet: state.masteredSet,
    });
    requestAnimationFrame(() => mm.fitToScreen(focusTargetId));
    return { mm, getTreeRoot };
  }

  function mountGalaxyInto(el) {
    const gal = new ObsidianGalaxyEngine(el, data, {
      onSelectEntity: (gNode) => {
        if (gNode.kind === "question") handleGraphEntitySelection("question", gNode.id);
        else if (gNode.kind === "concept") handleGraphEntitySelection("concept", gNode.id);
        else if (gNode.kind === "sprout") handleGraphEntitySelection("sprout", gNode.id);
        else if (gNode.kind === "custom-sprout") handleGraphEntitySelection("custom-sprout", gNode.id);
      },
    });
    const focusId =
      state.selectedEntity?.kind === "welcome"
        ? "I4"
        : state.selectedEntity?.kind === "step"
        ? data.experimentSteps.find((s) => s.id === state.selectedEntity.id)?.questionCaseId || "I4"
        : state.selectedEntity?.id || "I4";

    gal.updateConfig({
      customSprouts: getVisibleCustomSprouts(),
      canvasTheme: state.canvasTheme,
      audience: state.audience,
      hsCoreOnly: state.hsCoreOnly,
      masteredSet: state.masteredSet,
      minStars: state.galaxyMinStars,
      showSemanticEdges: state.galaxyShowSemantic,
      localFocusOnly: state.galaxyLocalOnly,
      selectedId: focusId,
      searchQuery: state.searchQuery,
    });
    requestAnimationFrame(() => gal.fitToScreen());
    return gal;
  }

  function mountWorkbenchEngines() {
    if (state.graphView === "split-compare") {
      const leftEl = hostEl.querySelector("#wb-split-left");
      const rightEl = hostEl.querySelector("#wb-split-right");
      if (!leftEl || !rightEl) return;
      galaxyInstance = mountGalaxyInto(leftEl);
      const { mm, getTreeRoot } = mountMindMapInto(rightEl, state.splitRightMode);
      mindMapInstance = mm;

      hostEl.querySelector("#wb-collapse-trunks")?.addEventListener("click", () => {
        mindMapInstance.setCollapsedToDepth(getTreeRoot(), state.splitRightMode === "exp-mindmap" ? 1 : 2);
        mindMapInstance.render(getTreeRoot(), { mode: state.splitRightMode, canvasTheme: state.canvasTheme, audience: state.audience, masteredSet: state.masteredSet });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-expand-all")?.addEventListener("click", () => {
        mindMapInstance.collapsedIds.clear();
        mindMapInstance.render(getTreeRoot(), { mode: state.splitRightMode, canvasTheme: state.canvasTheme, audience: state.audience, masteredSet: state.masteredSet });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-zoom-in")?.addEventListener("click", () => {
        galaxyInstance.zoomBy(1.15);
        mindMapInstance.zoomBy(1.15);
      });
      hostEl.querySelector("#wb-zoom-out")?.addEventListener("click", () => {
        galaxyInstance.zoomBy(0.86);
        mindMapInstance.zoomBy(0.86);
      });
      hostEl.querySelector("#wb-zoom-fit")?.addEventListener("click", () => {
        galaxyInstance.fitToScreen();
        mindMapInstance.fitToScreen();
      });
      return;
    }

    const viewport = hostEl.querySelector("#wb-viewport");
    if (!viewport) return;

    if (state.graphView === "exp-mindmap" || state.graphView === "kg-mindmap") {
      const { mm, getTreeRoot } = mountMindMapInto(viewport, state.graphView);
      mindMapInstance = mm;
      hostEl.querySelector("#wb-collapse-trunks")?.addEventListener("click", () => {
        mindMapInstance.setCollapsedToDepth(getTreeRoot(), state.graphView === "exp-mindmap" ? 1 : 2);
        mindMapInstance.render(getTreeRoot(), { mode: state.graphView, canvasTheme: state.canvasTheme });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-expand-all")?.addEventListener("click", () => {
        mindMapInstance.collapsedIds.clear();
        mindMapInstance.render(getTreeRoot(), { mode: state.graphView, canvasTheme: state.canvasTheme });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-zoom-in")?.addEventListener("click", () => mindMapInstance.zoomBy(1.18));
      hostEl.querySelector("#wb-zoom-out")?.addEventListener("click", () => mindMapInstance.zoomBy(0.84));
      hostEl.querySelector("#wb-zoom-fit")?.addEventListener("click", () => mindMapInstance.fitToScreen());
    } else {
      galaxyInstance = mountGalaxyInto(viewport);
      hostEl.querySelector("#wb-zoom-in")?.addEventListener("click", () => galaxyInstance.zoomBy(1.18));
      hostEl.querySelector("#wb-zoom-out")?.addEventListener("click", () => galaxyInstance.zoomBy(0.84));
      hostEl.querySelector("#wb-zoom-fit")?.addEventListener("click", () => galaxyInstance.fitToScreen());
    }
  }

  function refreshDrawerOnly() {
    const headerEl = hostEl.querySelector(".wb-drawer-header");
    const bodyEl = hostEl.querySelector(".wb-drawer-body");
    if (!headerEl || !bodyEl) return;
    const d = renderDrawerContent(data, state);
    headerEl.innerHTML = d.headerHtml;
    bodyEl.innerHTML = d.bodyHtml;
    bodyEl.scrollTop = 0;
    bindDelegatedActions(hostEl.querySelector(".wb-drawer"));
  }

  function bindDelegatedActions(scopeEl) {
    if (!scopeEl) return;

    scopeEl.querySelectorAll("[data-goto-tab]").forEach((el) => {
      el.onclick = () => {
        const nextTab = el.getAttribute("data-goto-tab");
        if (nextTab === "admin" && !state.isAdmin) return;
        if (nextTab === "sandbox") {
          trail.recordStep("sandbox", "calcite-4d", "sandbox");
        }
        state.activeTab = nextTab;
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-back-welcome]").forEach((el) => {
      el.onclick = () => {
        state.selectedEntity = { kind: "welcome" };
        refreshDrawerOnly();
      };
    });

    scopeEl.querySelectorAll("[data-quick-start-calcite]").forEach((el) => {
      el.onclick = () => {
        selectAndTrackEntity("question", "I4");
        state._pendingExpandNodeId = "E07";
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-expand-family]").forEach((el) => {
      el.onclick = () => {
        const br = el.getAttribute("data-expand-family");
        const qid = el.getAttribute("data-open-q") || "I1";
        state.expFamilyFilter = br;
        state.graphView = "exp-mindmap";
        selectAndTrackEntity("question", qid);
        state.activeTab = "workbench";
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-set-audience-stay]").forEach((el) => {
      el.onclick = () => {
        state.audience = el.getAttribute("data-set-audience-stay");
        renderApp();
        showToast(`已切换为「${state.audience === "beginner" ? "中学版（直觉优先）" : "本科定量版（含完整公式推演）"}」`);
      };
    });

    scopeEl.querySelectorAll("[data-open-question]").forEach((el) => {
      el.onclick = () => actions.openQuestionInWorkbench(el.getAttribute("data-open-question"));
    });

    scopeEl.querySelectorAll("[data-select-step]").forEach((el) => {
      el.onclick = () => {
        const sid = el.getAttribute("data-select-step");
        selectAndTrackEntity("step", sid);
        state._pendingExpandNodeId = sid;
        state.activeTab = "workbench";
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-select-concept]").forEach((el) => {
      el.onclick = (ev) => {
        ev.stopPropagation();
        const cid = el.getAttribute("data-select-concept");
        if (state.activeTab === "workbench") {
          handleGraphEntitySelection("concept", cid);
        } else {
          actions.openConceptInWorkbench(cid);
        }
      };
    });

    scopeEl.querySelectorAll("[data-jump-concept]").forEach((el) => {
      el.onclick = () => actions.openConceptInWorkbench(el.getAttribute("data-jump-concept"));
    });

    scopeEl.querySelectorAll("[data-switch-view]").forEach((el) => {
      el.onclick = () => {
        rememberCollapseState();
        state.graphView = el.getAttribute("data-switch-view");
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-split-right]").forEach((el) => {
      el.onclick = () => {
        rememberCollapseState();
        state.splitRightMode = el.getAttribute("data-split-right");
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-project-to-kg]").forEach((el) => {
      el.onclick = () => {
        rememberCollapseState();
        state.projectedQuestionId = el.getAttribute("data-project-to-kg");
        if (state.graphView === "split-compare") {
          state.splitRightMode = "kg-mindmap";
        } else {
          state.graphView = "kg-mindmap";
        }
        renderApp();
        showToast("已在 4 层知识树中按 ★★★ / ★★ 点亮关联知识点。");
      };
    });

    scopeEl.querySelectorAll("[data-focus-galaxy]").forEach((el) => {
      el.onclick = () => {
        rememberCollapseState();
        const targetId = el.getAttribute("data-focus-galaxy");
        state.graphView = "obsidian-galaxy";
        state.galaxyLocalOnly = true;
        if (data.concepts.some((c) => c.id === targetId)) {
          selectAndTrackEntity("concept", targetId);
        } else {
          selectAndTrackEntity("question", targetId);
        }
        renderApp();
      };
    });

    // Interactive 10-second Prediction Choices & 15-second Concept Quiz + Mastery Badges!
    scopeEl.querySelectorAll("[data-predict-q]").forEach((btn) => {
      btn.onclick = () => {
        const qid = btn.getAttribute("data-predict-q");
        const idx = Number(btn.getAttribute("data-predict-idx"));
        state.predictionAnswers[qid] = idx;
        refreshDrawerOnly();
      };
    });

    scopeEl.querySelectorAll("[data-quiz-concept]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.getAttribute("data-quiz-concept");
        const idx = Number(btn.getAttribute("data-quiz-idx"));
        state.quizAnswers[cid] = idx;
        const cObj = data.concepts.find((c) => c.id === cid);
        if (cObj && cObj.mcQuiz && idx === cObj.mcQuiz.answerIdx) {
          state.masteredSet.add(cid);
          saveMastery();
          galaxyInstance?.updateConfig({ masteredSet: state.masteredSet });
          if (mindMapInstance) {
            mindMapInstance.render(mindMapInstance.currentRoot, {
              mode: mindMapInstance.mode,
              selectedNodeId: state.selectedEntity?.id,
              canvasTheme: state.canvasTheme,
              searchQuery: state.searchQuery,
              audience: state.audience,
              masteredSet: state.masteredSet,
            });
          }
          showToast(`回答正确，「${cObj.name}」已标记为已掌握。`);
        }
        refreshDrawerOnly();
      };
    });

    scopeEl.querySelectorAll("[data-toggle-mastery]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.getAttribute("data-toggle-mastery");
        if (state.masteredSet.has(cid)) state.masteredSet.delete(cid);
        else state.masteredSet.add(cid);
        saveMastery();
        galaxyInstance?.updateConfig({ masteredSet: state.masteredSet });
        if (mindMapInstance) {
          mindMapInstance.render(mindMapInstance.currentRoot, {
            mode: mindMapInstance.mode,
            selectedNodeId: state.selectedEntity?.id,
            canvasTheme: state.canvasTheme,
            searchQuery: state.searchQuery,
            audience: state.audience,
            masteredSet: state.masteredSet,
          });
        }
        refreshDrawerOnly();
      };
    });

    scopeEl.querySelectorAll("[data-open-calc]").forEach((el) => {
      el.onclick = () => {
        const calcId = el.getAttribute("data-open-calc");
        state.activeCalculatorId = calcId;
        state._userPickedCalc = true;
        state.calcFamilyFilter = "ALL";
        trail.recordStep("calculator", calcId, "sandbox");
        state.activeTab = "sandbox";
        renderApp();
        setTimeout(() => {
          hostEl.querySelector("#calculators-suite-anchor")?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      };
    });

    scopeEl.querySelectorAll("[data-plant-from]").forEach((el) => {
      el.onclick = () => {
        state.presetPlantStepId = el.getAttribute("data-plant-from");
        state.activeTab = "growth";
        renderApp();
        setTimeout(() => {
          hostEl.querySelector("#sprout-form")?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      };
    });

    scopeEl.querySelectorAll("[data-copy-prompt]").forEach((el) => {
      el.onclick = () => {
        const txt = el.getAttribute("data-copy-prompt") || "";
        navigator.clipboard?.writeText(txt).catch(() => {});
        showToast("已复制提问词，可直接粘贴给 AI 助教。");
      };
    });

    scopeEl.querySelectorAll("[data-lightbox-img]").forEach((el) => {
      el.onclick = () => {
        const ph = data.labPhotos[el.getAttribute("data-lightbox-img")];
        if (ph) openMediaLightbox(null, ph);
      };
    });

    scopeEl.querySelectorAll("[data-open-media]").forEach((el) => {
      el.onclick = () => {
        const m = data.resources.find((r) => r.code === el.getAttribute("data-open-media"));
        if (m) openMediaLightbox(m, null);
      };
    });

    scopeEl.querySelectorAll("[data-open-sprout]").forEach((el) => {
      el.onclick = () => {
        const gid = el.getAttribute("data-open-sprout");
        selectAndTrackEntity("sprout", gid);
        state.graphView = "exp-mindmap";
        state.expFamilyFilter = "ALL";
        state._pendingExpandNodeId = gid;
        state.activeTab = "workbench";
        renderApp();
      };
    });

    scopeEl.querySelectorAll("[data-open-custom-sprout]").forEach((el) => {
      el.onclick = () => {
        const cid = el.getAttribute("data-open-custom-sprout");
        const sp = state.customSprouts.find((x) => x.id === cid);
        selectAndTrackEntity("custom-sprout", cid, sp ? sp.title : cid);
        state.graphView = "exp-mindmap";
        state.expFamilyFilter = "ALL";
        state._pendingExpandNodeId = cid;
        state.activeTab = "workbench";
        renderApp();
      };
    });
  }

  function bindGlobalSearch() {
    const input = hostEl.querySelector("#global-quick-search");
    const drop = hostEl.querySelector("#global-search-dropdown");
    if (!input || !drop) return;

    input.oninput = () => {
      const q = input.value.trim().toLowerCase();
      state.searchQuery = q;
      if (mindMapInstance) {
        mindMapInstance.render(mindMapInstance.currentRoot, {
          mode: mindMapInstance.mode,
          selectedNodeId: state.selectedEntity?.id,
          projectedQuestion: state.projectedQuestionId
            ? data.questionCases.find((x) => x.id === state.projectedQuestionId)
            : null,
          canvasTheme: state.canvasTheme,
          searchQuery: q,
        });
      }
      if (galaxyInstance) galaxyInstance.updateConfig({ searchQuery: q });

      if (!q) {
        drop.style.display = "none";
        return;
      }

      const matchedConcepts = data.concepts
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.branch.toLowerCase().includes(q) ||
            (c.aliases || []).some((a) => a.toLowerCase().includes(q))
        )
        .slice(0, 6);

      const matchedSteps = data.experimentSteps
        .filter((s) => s.title.toLowerCase().includes(q) || s.question.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))
        .slice(0, 5);

      if (!matchedConcepts.length && !matchedSteps.length) {
        drop.innerHTML = `<div style="padding:10px;font-size:12.5px;color:var(--clay-muted)">没有找到匹配的实验或概念</div>`;
      } else {
        drop.innerHTML = `
          ${matchedSteps
            .map(
              (s) => `
            <div class="pc-dropdown-link" data-search-step="${s.id}">
              <strong><span>${s.id} ${escapeHtml(s.title)}</span><span style="color:var(--clay-faint);font-weight:400">实验 →</span></strong>
              <small>${escapeHtml(s.branch)} · ${escapeHtml(s.question.slice(0, 32))}…</small>
            </div>
          `
            )
            .join("")}
          ${matchedConcepts
            .map(
              (c) => `
            <div class="pc-dropdown-link" data-search-concept="${c.id}">
              <strong><span>${escapeHtml(c.name)}</span><span style="color:var(--clay-faint);font-weight:400">概念 →</span></strong>
              <small>${escapeHtml(c.domain)} / ${escapeHtml(c.branch)}</small>
            </div>
          `
            )
            .join("")}
        `;
      }
      drop.style.display = "block";

      drop.querySelectorAll("[data-search-step]").forEach((el) => {
        el.onclick = () => {
          const sid = el.getAttribute("data-search-step");
          selectAndTrackEntity("step", sid);
          state._pendingExpandNodeId = sid;
          state.activeTab = "workbench";
          state.searchQuery = "";
          renderApp();
        };
      });
      drop.querySelectorAll("[data-search-concept]").forEach((el) => {
        el.onclick = () => {
          const cid = el.getAttribute("data-search-concept");
          state.searchQuery = "";
          actions.openConceptInWorkbench(cid);
        };
      });
    };
  }

  function renderOfflineRoleTester() {
    if (!standalone || options.currentUser !== undefined) return "";
    return `
      <footer class="offline-role-bar">
        <div class="offline-role-inner">
          <span style="display:inline-flex;align-items:center;gap:6px">
            ${uiIcon("flask", 13)}
            <span>离线预览 · 账号身份模拟</span>
          </span>
          <select id="offline-mock-role-select" class="offline-role-select">
            <option value="student_promoted_college" ${activeMockKey === "student_promoted_college" ? "selected" : ""}>普通用户A：2024注册填高二 → 自动推算大一（本科定量版）</option>
            <option value="student_highschool" ${activeMockKey === "student_highschool" ? "selected" : ""}>普通用户B：2025注册填初三 → 自动推算高一（中学版）</option>
            <option value="site_admin" ${activeMockKey === "site_admin" ? "selected" : ""}>网站管理员账号（解锁右上角「教师审阅后台」）</option>
          </select>
        </div>
      </footer>
    `;
  }

  function renderApp() {
    cleanupEngines();
    state.visibleCustomSprouts = getVisibleCustomSprouts();

    if (state.activeTab === "admin" && !state.isAdmin) {
      state.activeTab = "workbench";
    }

    let mainHtml = "";
    if (state.activeTab === "workbench") mainHtml = renderWorkbenchTab();
    else if (state.activeTab === "sandbox") mainHtml = renderSandboxAndCalcTab(data, state);
    else if (state.activeTab === "growth") mainHtml = renderGrowthTab(data, state);
    else if (state.activeTab === "guide") mainHtml = renderStudentGuideTab(data, state);
    else if (state.activeTab === "admin") mainHtml = renderAdminReviewTab(data, state);

    hostEl.innerHTML = `
      ${renderTopHeader()}
      ${renderSubnav()}
      <div id="trail-bar-slot">${trail.renderTrailBarHtml()}</div>
      <main>${mainHtml}</main>
      ${renderOfflineRoleTester()}
    `;
    bindTrailBarEvents();
    bindDelegatedActions(hostEl);
    bindGlobalSearch();

    hostEl.querySelector("#close-quick-steps")?.addEventListener("click", () => {
      state.hideQuickSteps = true;
      renderApp();
    });

    hostEl.querySelector("#offline-mock-role-select")?.addEventListener("change", (e) => {
      activeMockKey = e.target.value;
      const mockUser = OFFLINE_MOCK_USERS[activeMockKey];
      const ident = inferUserAcademicIdentity(mockUser);
      state.currentUser = mockUser;
      state.isAdmin = ident.isAdmin;
      state.inferredHint = ident.inferredGradeLabel;
      state.audience = ident.mode;
      trail.resetToDefault();
      if (!state.isAdmin && state.activeTab === "admin") state.activeTab = "workbench";
      if (state.selectedEntity?.kind === "custom-sprout") {
        const vis = getVisibleCustomSprouts();
        if (!vis.some((s) => s.id === state.selectedEntity.id)) {
          state.selectedEntity = { kind: "welcome" };
        }
      }
      renderApp();
      showToast(
        state.isAdmin
          ? "已切换为管理员身份，右上角已解锁「教师审阅后台」。"
          : `已切换为普通学生身份：${ident.inferredGradeLabel}`
      );
    });

    if (state.activeTab === "workbench") {
      mountWorkbenchEngines();

      hostEl.querySelector("#wb-exp-fam-select")?.addEventListener("change", (e) => {
        state.expFamilyFilter = e.target.value;
        state.savedExpCollapsed = null;
        renderApp();
      });
      hostEl.querySelector("#wb-kg-proj-select")?.addEventListener("change", (e) => {
        state.projectedQuestionId = e.target.value || null;
        state.savedKgCollapsed = null;
        renderApp();
      });
      hostEl.querySelector("#wb-clear-proj")?.addEventListener("click", () => {
        state.projectedQuestionId = null;
        state.savedKgCollapsed = null;
        renderApp();
      });
      hostEl.querySelector("#wb-gal-hscore")?.addEventListener("change", (e) => {
        state.hsCoreOnly = e.target.checked;
        galaxyInstance?.updateConfig({ hsCoreOnly: state.hsCoreOnly });
        galaxyInstance?.fitToScreen();
      });
      hostEl.querySelector("#wb-gal-local")?.addEventListener("change", (e) => {
        state.galaxyLocalOnly = e.target.checked;
        galaxyInstance?.updateConfig({ localFocusOnly: state.galaxyLocalOnly });
        galaxyInstance?.fitToScreen();
      });
      hostEl.querySelector("#wb-gal-stars")?.addEventListener("change", (e) => {
        state.galaxyMinStars = Number(e.target.value);
        galaxyInstance?.updateConfig({ minStars: state.galaxyMinStars });
      });
      hostEl.querySelector("#wb-toggle-theme")?.addEventListener("click", () => {
        rememberCollapseState();
        state.canvasTheme = state.canvasTheme === "paper" ? "dark" : "paper";
        renderApp();
      });
    }

    if (state.activeTab === "sandbox") {
      bindSandboxAndCalculators(hostEl, data, state, actions);
      hostEl.querySelectorAll("[data-calc-fam]").forEach((b) => {
        b.onclick = () => {
          state.calcFamilyFilter = b.getAttribute("data-calc-fam");
          const list =
            state.calcFamilyFilter === "ALL"
              ? data.calculators
              : data.calculators.filter((c) => c.family === state.calcFamilyFilter);
          if (list.length && !list.some((c) => c.id === state.activeCalculatorId)) {
            state.activeCalculatorId = list[0].id;
          }
          renderApp();
        };
      });
      hostEl.querySelectorAll("[data-pick-calc]").forEach((b) => {
        b.onclick = () => {
          const cid = b.getAttribute("data-pick-calc");
          state.activeCalculatorId = cid;
          state._userPickedCalc = true;
          trail.recordStep("calculator", cid, "sandbox");
          renderApp();
        };
      });
    }

    if (state.activeTab === "growth") {
      hostEl.querySelectorAll("[data-pick-soc]").forEach((b) => {
        b.onclick = () => {
          state.activeSocraticId = b.getAttribute("data-pick-soc");
          renderApp();
        };
      });

      hostEl.querySelector("#sp-fill-demo")?.addEventListener("click", () => {
        hostEl.querySelector("#sp-parent").value = "E08";
        hostEl.querySelector("#sp-author").value = "偏振探索第2小组";
        hostEl.querySelector("#sp-title").value = "四束红光偏振通道各自的余晖衰减快慢是否一样？";
        hostEl.querySelector("#sp-trigger").value = "绿光激发冰洲石出现四束正交偏振红光，好奇晶体各向异性环境会不会影响不同偏振方向的发光衰减";
        hostEl.querySelector("#sp-question").value = "问题：o偏振与e偏振红光的衰减曲线有没有差异？猜想A：来自同一激发态，衰减快慢相同；猜想B：不同格位中心偏振与寿命不同。";
        hostEl.querySelector("#sp-path").value = "水浸冰洲石 + 锁死曝光双路同框进入960fps手机+DLP快门";
        hostEl.querySelector("#sp-gear").value = "532nm激光笔、偏振分束棱镜、DLP 3D眼镜快门、高帧率手机";
      });

      hostEl.querySelector("#sp-fill-wrong-demo")?.addEventListener("click", () => {
        hostEl.querySelector("#sp-parent").value = "E19";
        hostEl.querySelector("#sp-author").value = "高一新同学小李";
        hostEl.querySelector("#sp-title").value = "糖水让激光束弯成螺旋轨迹的测量";
        hostEl.querySelector("#sp-trigger").value = "激光打进长糖水管从侧面看一节亮一节暗，我觉得是光线在糖水里弯着走S形螺旋轨迹";
        hostEl.querySelector("#sp-question").value = "我猜糖分子有引力把光线拉弯成了螺旋轨迹，想用手机拍照量螺旋半径！";
        hostEl.querySelector("#sp-path").value = "直接拿手机对着侧面拍照";
        hostEl.querySelector("#sp-gear").value = "激光笔、糖水管、手机";
      });

      hostEl.querySelector("#sprout-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const parentStepId = hostEl.querySelector("#sp-parent").value;
        const proposer = hostEl.querySelector("#sp-author").value.trim() || "探索同学";
        const title = hostEl.querySelector("#sp-title").value.trim();
        const triggerObservation = hostEl.querySelector("#sp-trigger").value.trim();
        const researchQuestion = hostEl.querySelector("#sp-question").value.trim();
        const controlOpticalPath = hostEl.querySelector("#sp-path").value.trim() || "待设计单一变量对照光路";
        const lowCostGear = hostEl.querySelector("#sp-gear").value.trim() || "基础偏振器材 + 手机传感器";
        const submitForReview = Boolean(hostEl.querySelector("#sp-submit-review")?.checked);

        const aiCheckHint = diagnoseSproutMisconceptions(title, triggerObservation, researchQuestion, controlOpticalPath);

        const parentObj = data.experimentSteps.find((s) => s.id === parentStepId);
        const linkedConcepts = parentObj
          ? parentObj.conceptLinks.slice(0, 4).map((l) => l.knowledge)
          : ["control", "lifetime", "shutter"];

        const newSprout = {
          id: `SP-${Date.now().toString().slice(-5)}`,
          ownerUsername: state.currentUser?.username || "guest",
          visibilityStatus: submitForReview ? "pending_review" : "private_draft",
          aiCheckHint,
          teacherFeedback: "",
          parentStepId,
          title,
          triggerObservation,
          researchQuestion,
          competingHypotheses: researchQuestion,
          controlOpticalPath,
          lowCostGear,
          linkedConcepts,
          proposer,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        state.customSprouts.push(newSprout);
        saveSprouts();

        selectAndTrackEntity("custom-sprout", newSprout.id, newSprout.title);
        state.expFamilyFilter = "ALL";
        state.graphView = "split-compare";
        state.splitRightMode = "exp-mindmap";
        state.savedExpCollapsed = null;
        state._pendingExpandNodeId = newSprout.id;
        state.activeTab = "workbench";
        renderApp();
        showToast(
          aiCheckHint
            ? "已存为仅自己可见草稿，并附上物理误区预检提醒。"
            : "已存入你的专属实验树（审核公开前仅自己可见）。"
        );
      });

      hostEl.querySelector("#sp-export-json")?.addEventListener("click", () => {
        const payload = {
          schema: "polarcraft-psrt-inheritance-v2.2",
          exportedAt: new Date().toISOString(),
          customSprouts: state.customSprouts,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `我的新实验分支提案_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        showToast("已导出实验分支提案 JSON 文件。");
      });

      hostEl.querySelector("#sp-clear-all")?.addEventListener("click", () => {
        state.customSprouts = [];
        saveSprouts();
        renderApp();
        showToast("已清空本机新增分支记录");
      });

      hostEl.querySelectorAll("[data-sync-vlab]").forEach((b) => {
        b.onclick = () => {
          const sp = state.customSprouts.find((x) => x.id === b.getAttribute("data-sync-vlab"));
          if (sp && options.onPublishToVirtualLab) {
            options.onPublishToVirtualLab(sp);
          } else {
            window.open(`${mediaBaseUrl}/lab/explore`, "_blank", "noopener");
            showToast("已打开主站「虚拟课题组」，接入主站后将直连新建课题接口！");
          }
        };
      });
    }

    if (state.activeTab === "admin") {
      hostEl.querySelector("#admin-sim-patch-btn")?.addEventListener("click", () => {
        if (!appliedPatches.some((p) => p.patchId === DEMO_NEW_EXPERIMENT_PATCH.patchId)) {
          appliedPatches = [...appliedPatches, DEMO_NEW_EXPERIMENT_PATCH];
        }
        state.appliedPatches = appliedPatches;
        data = buildPatchedCourseData(baseRawData, appliedPatches);
        trail.data = data;
        selectAndTrackEntity("question", "L1");
        state.graphView = "split-compare";
        state.splitRightMode = "exp-mindmap";
        state.savedExpCollapsed = null;
        state.savedKgCollapsed = null;
        state._pendingExpandNodeId = "E27";
        state.activeTab = "workbench";
        renderApp();
        showToast("已模拟上传课件并自动同步至全部三棵树。");
      });

      hostEl.querySelector("#admin-zero-click-file")?.addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        let snippet = "";
        if (/\.(txt|md|json|csv)$/i.test(f.name)) {
          try {
            snippet = (await f.text()).slice(0, 600);
          } catch (_) {}
        }
        const newPatch = buildZeroClickPatchFromUploadedFile(baseRawData, f.name, snippet, "课程管理员（上传即时触发）");
        appliedPatches = [...appliedPatches, newPatch];
        state.appliedPatches = appliedPatches;
        data = buildPatchedCourseData(baseRawData, appliedPatches);
        trail.data = data;
        selectAndTrackEntity("question", newPatch.questionCase.id);
        state.graphView = "split-compare";
        state.splitRightMode = "exp-mindmap";
        state.savedExpCollapsed = null;
        state.savedKgCollapsed = null;
        state._pendingExpandNodeId = newPatch.step.id;
        state.activeTab = "workbench";
        renderApp();
        showToast(`《${f.name}》已完成去重与自动入图，并同步更新三棵树。`);
      });

      hostEl.querySelectorAll("[data-rollback-patch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pid = btn.getAttribute("data-rollback-patch");
          appliedPatches = appliedPatches.filter((p) => p.patchId !== pid);
          state.appliedPatches = appliedPatches;
          data = buildPatchedCourseData(baseRawData, appliedPatches);
          trail.data = data;
          trail.resetToDefault();
          state.selectedEntity = { kind: "welcome" };
          renderApp();
          showToast(`↩ 已秒级回滚自动入图记录 (${pid})`);
        });
      });

      // Teacher Moderation Actions for Student Sprout Submissions!
      hostEl.querySelectorAll("[data-approve-sprout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-approve-sprout");
          const sp = state.customSprouts.find((x) => x.id === sid);
          if (sp) {
            sp.visibilityStatus = "approved_public";
            sp.teacherFeedback = "";
            saveSprouts();
            renderApp();
            showToast(`已批准「${sp.title}」全站公开展示。`);
          }
        });
      });

      hostEl.querySelectorAll("[data-return-sprout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-return-sprout");
          const sp = state.customSprouts.find((x) => x.id === sid);
          if (sp) {
            sp.visibilityStatus = "returned_with_feedback";
            sp.teacherFeedback =
              sp.aiCheckHint ||
              "思路很有探索精神！但目前猜想与光学基本事实有偏差，建议先核对关联的基础概念卡并补充单一变量对照实验后再申请公开。";
            saveSprouts();
            renderApp();
            showToast("已附批注私密退回给该学生。");
          }
        });
      });

      hostEl.querySelectorAll("[data-delete-sprout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-delete-sprout");
          state.customSprouts = state.customSprouts.filter((x) => x.id !== sid);
          saveSprouts();
          renderApp();
          showToast("已删除该条学生提交记录。");
        });
      });

      hostEl.querySelector("#admin-revert-patch-btn")?.addEventListener("click", () => {
        appliedPatches = [];
        state.appliedPatches = [];
        data = buildPatchedCourseData(baseRawData, []);
        trail.data = data;
        trail.resetToDefault();
        state.selectedEntity = { kind: "welcome" };
        renderApp();
        showToast("↩ 已撤回全部模拟自动入图，恢复初始图谱");
      });
    }
  }

  renderApp();

  // Online Zero-Click Auto-Sync: Silently fetch any newly uploaded course patches from server on startup!
  fetchLiveAutoPatches(mediaBaseUrl).then((remotePatches) => {
    if (destroyed) return;
    if (Array.isArray(remotePatches) && remotePatches.length > 0) {
      appliedPatches = remotePatches;
      state.appliedPatches = appliedPatches;
      data = buildPatchedCourseData(baseRawData, appliedPatches);
      trail.data = data;
      renderApp();
    }
  });

  return {
    destroy() {
      destroyed = true;
      if (trailDragCleanup) {
        trailDragCleanup();
        trailDragCleanup = null;
      }
      const activeToast = hostEl.querySelector("#pc-toast");
      if (activeToast && activeToast._timer) {
        clearTimeout(activeToast._timer);
      }
      cleanupEngines();
      hostEl.innerHTML = "";
    },
  };
}
