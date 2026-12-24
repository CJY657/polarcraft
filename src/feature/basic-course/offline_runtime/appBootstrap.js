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
import { MindMapEngine, OBSIDIAN_GROUP_DEFS, ObsidianGalaxyEngine, buildLiveExpTree } from "./mindmapAndGraphViews.js";
import { renderAdminReviewTab, renderDrawerContent, renderStudentGuideTab } from "./overviewAndDrawer.js";
import { bindSandboxAndCalculators, renderSandboxAndCalcTab } from "./sandboxAndCalculators.js";
import { renderGrowthTab } from "./growthAndSocraticTab.js";
import { TrailTreeManager } from "./trailTreeManager.js";
import {
  buildTwoLevelDirectory,
  renderLeftDirectoryHtml,
  resolveEntityDirectoryPath,
} from "./directoryCatalog.js";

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

  const TIPS_DISMISSED_KEY = "polarcraft_bc_tips_dismissed_v1";
  let initialHideTips = false;
  try {
    initialHideTips = localStorage.getItem(TIPS_DISMISSED_KEY) === "1";
  } catch (_) {}

  const DRAWER_WIDTH_KEY = "polarcraft_bc_drawer_width_v1";
  const DEFAULT_DRAWER_WIDTH = 432;
  const MIN_DRAWER_WIDTH = 320;
  const MAX_DRAWER_WIDTH = 960;
  let initialDrawerWidth = DEFAULT_DRAWER_WIDTH;
  try {
    const savedW = Number(localStorage.getItem(DRAWER_WIDTH_KEY));
    if (Number.isFinite(savedW) && savedW >= MIN_DRAWER_WIDTH && savedW <= MAX_DRAWER_WIDTH) {
      initialDrawerWidth = Math.round(savedW);
    }
  } catch (_) {}

  const TRAIL_DOCK_HEIGHT_KEY = "polarcraft_bc_trail_dock_height_v1";
  const DEFAULT_TRAIL_DOCK_HEIGHT = 148;
  const TALL_TRAIL_DOCK_HEIGHT = 236;
  const MIN_TRAIL_DOCK_HEIGHT = 112;
  const MAX_TRAIL_DOCK_HEIGHT = 320;
  let initialTrailDockHeight = DEFAULT_TRAIL_DOCK_HEIGHT;
  try {
    const savedH = Number(localStorage.getItem(TRAIL_DOCK_HEIGHT_KEY));
    if (Number.isFinite(savedH) && savedH >= MIN_TRAIL_DOCK_HEIGHT && savedH <= MAX_TRAIL_DOCK_HEIGHT) {
      initialTrailDockHeight = Math.round(savedH);
    }
  } catch (_) {}

  // Phones open on the learning path with the directory closed; the graph is one tab away.
  const isPhone = window.matchMedia?.("(max-width: 720px)").matches === true;

  const DIR_COLLAPSED_KEY = "polarcraft_bc_dir_collapsed_v1";
  let initialDirCollapsed = isPhone;
  try {
    const savedCollapsed = localStorage.getItem(DIR_COLLAPSED_KEY);
    if (savedCollapsed !== null) initialDirCollapsed = savedCollapsed === "1";
  } catch (_) {}

  const state = {
    currentUser: initialUser,
    isAdmin: initialIdentity.isAdmin,
    inferredHint: initialIdentity.inferredGradeLabel,
    audience: initialIdentity.mode,
    activeTab: isPhone ? "guide" : "workbench",
    // DEFAULT IS OBSIDIAN GRAPH! Supports: 'obsidian-galaxy' | 'exp-mindmap' | 'kg-mindmap' | 'split-compare'
    graphView: "obsidian-galaxy",
    splitRightMode: "exp-mindmap", // In 'split-compare', right pane switches between 'exp-mindmap' and 'kg-mindmap'
    expFamilyFilter: "ALL",
    projectedQuestionId: null,
    galaxyMinStars: 1,
    galaxyShowSemantic: true,
    galaxyLocalOnly: false,
    hsCoreOnly: false,
    obsSettingsOpen: false,
    obsOpenSections: { filters: true, groups: false, display: false, forces: false },
    obsShowSprouts: true,
    obsColorByGroup: true,
    obsActiveGroup: null,
    obsActiveSubgroup: null,
    dirCollapsed: initialDirCollapsed,
    dirExpandedGroups: new Set(OBSIDIAN_GROUP_DEFS.map((g) => g.key)),
    dirFilterQuery: "",
    _directorySnapshot: null,
    obsShowArrows: false,
    obsTextFade: 0,
    obsNodeSize: 1.0,
    obsLinkThickness: 1.0,
    obsCenterForce: 0.35,
    obsRepelForce: 1.0,
    obsLinkForce: 0.7,
    obsLinkDistance: 88,
    searchQuery: "",
    selectedEntity: { kind: "welcome" },
    hideQuickSteps: initialHideTips,
    helpPopoverOpen: false,
    trailDockHeight: initialTrailDockHeight,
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
    drawerWidth: initialDrawerWidth,
  };

  let mindMapInstance = null;
  let galaxyInstance = null;
  let trailDragCleanup = null;
  let trailDockResizeCleanup = null;
  let paneResizeCleanup = null;
  let globalListenersCleanup = null;
  let destroyed = false;

  const saveDrawerWidth = () => {
    try {
      localStorage.setItem(DRAWER_WIDTH_KEY, String(state.drawerWidth));
    } catch (_) {}
  };

  const saveTrailDockHeight = () => {
    try {
      localStorage.setItem(TRAIL_DOCK_HEIGHT_KEY, String(state.trailDockHeight));
    } catch (_) {}
  };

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

  // Physics Sanity Hints on Student Submissions
  const diagnoseSproutMisconceptions = (title, trigger, question, path) => {
    const text = `${title} ${trigger} ${question} ${path}`;
    const hints = [];
    if (/螺旋轨迹|光束弯曲|光线拐弯|弯着走|S形/i.test(text)) {
      hints.push("均匀糖水中光束沿直线传播，侧面明暗条纹来自偏振面旋转与侧向偶极散射的角度选择性。");
    }
    if (/红光激发.*(绿光|紫光|蓝光)|长波激发短波/i.test(text)) {
      hints.push("常规单光子荧光遵循斯托克斯位移，入射光子能量需高于发射光子，红光一般无法单光子激发绿光或蓝光。");
    }
    if (/颜色直接(读出|算出|等于)应力|单点应力数值/i.test(text)) {
      hints.push("曲面样品（如鲁伯特之泪）的干涉色反映整条光路的相位积分，且存在多级重色，定值需结合厚度与应力分布反演。");
    }
    if (/(可见时间|看见时间|亮了多久).*(等于|就是).*寿命/i.test(text)) {
      hints.push("可见余晖时长受初始激发亮度与背景阈值影响，建议记录完整衰减曲线以拟合本征寿命 τ。");
    }
    if (/手机|拍照|录像/i.test(text) && !/锁.*曝光|同框|固定曝光|AE/i.test(text)) {
      hints.push("用手机比较亮度时，建议锁定曝光与白平衡（AE/AWB）或将对照组同框拍摄。");
    }
    return hints.join(" ");
  };

  const createStatusRegion = (className) => {
    const el = document.createElement("div");
    el.className = className;
    el.setAttribute("role", "status");
    return el;
  };
  // Re-attached after every re-render: screen readers only announce changes to an existing region.
  const toastEl = createStatusRegion("pc-toast");
  toastEl.id = "pc-toast";
  const announcerEl = createStatusRegion("bc-sr-only");

  const setStatusText = (el, msg) => {
    el.textContent = "";
    clearTimeout(el._textTimer);
    el._textTimer = setTimeout(() => {
      el.textContent = msg;
    }, 50);
  };

  const showToast = (msg) => {
    setStatusText(toastEl, msg);
    toastEl.style.opacity = "1";
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => {
      toastEl.style.opacity = "0";
    }, 2800);
  };

  // Re-rendering swaps out DOM nodes, which would drop keyboard users back to <body>.
  const captureFocus = () => {
    const el = document.activeElement;
    if (!el || el === hostEl || !hostEl.contains(el)) return null;
    // Refocusing a text field would reopen the phone keyboard.
    if (el.matches('textarea, input:not([type="range"], [type="checkbox"], [type="radio"])')) return null;
    const quote = (value) => `"${value.replace(/["\\]/g, "\\$&")}"`;
    const dataAttrs = [...el.attributes].filter((a) => a.name.startsWith("data-"));
    let selector = "";
    if (el.id) selector = `[id=${quote(el.id)}]`;
    else if (dataAttrs.length) {
      selector = el.tagName.toLowerCase() + dataAttrs.map((a) => `[${a.name}=${quote(a.value)}]`).join("");
    }
    return {
      el,
      selector,
      index: selector ? [...hostEl.querySelectorAll(selector)].indexOf(el) : -1,
      inDrawer: Boolean(el.closest(".wb-drawer")),
    };
  };

  const focusSnapshot = (snapshot) => {
    const matches = snapshot.selector ? hostEl.querySelectorAll(snapshot.selector) : [];
    const fallbacks = snapshot.inDrawer
      ? [".wb-drawer"]
      : [".wb-view-btn.is-active", "main h1, main h2", "main"];
    const candidates = [
      snapshot.el.isConnected ? snapshot.el : matches[snapshot.index] || matches[0],
      ...fallbacks.map((sel) => hostEl.querySelector(sel)),
    ];
    for (const target of candidates) {
      if (!target) continue;
      if (target.matches("main, h1, h2")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (document.activeElement === target) return;
    }
  };

  const restoreFocus = (snapshot) => {
    if (snapshot && !snapshot.el.isConnected) focusSnapshot(snapshot);
  };

  const describeAnswer = (idx, answerIdx) =>
    idx === answerIdx ? "回答正确。" : `回答错误，正确答案是 ${String.fromCharCode(65 + answerIdx)}。`;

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
    if (paneResizeCleanup) {
      paneResizeCleanup();
      paneResizeCleanup = null;
    }
    if (mindMapInstance) {
      mindMapInstance.destroy();
      mindMapInstance = null;
    }
    if (galaxyInstance) {
      galaxyInstance.destroy();
      galaxyInstance = null;
    }
  };

  function renderTrailSlotHtml() {
    // In workbench, #trail-bar-slot is permanently docked inside .wb-stage below the graph viewport.
    if (state.activeTab === "sandbox") {
      const returnHtml = trail.renderSandboxReturnHtml();
      return returnHtml ? `<div id="trail-bar-slot">${returnHtml}</div>` : "";
    }
    return "";
  }

  function applyTrailDockHeight(rawHeight, persist = false) {
    const stageEl = hostEl.querySelector(".wb-stage");
    const stageHeight = stageEl ? stageEl.getBoundingClientRect().height : 0;
    const maxAllowed =
      stageHeight > MIN_TRAIL_DOCK_HEIGHT + 240
        ? Math.min(MAX_TRAIL_DOCK_HEIGHT, Math.round(stageHeight - 240))
        : MAX_TRAIL_DOCK_HEIGHT;
    const clamped = Math.max(MIN_TRAIL_DOCK_HEIGHT, Math.min(maxAllowed, Math.round(rawHeight)));
    state.trailDockHeight = clamped;
    const shellEl = hostEl.querySelector(".wb-shell");
    if (shellEl) {
      shellEl.style.setProperty("--wb-trail-dock-height", `${clamped}px`);
    }
    const sizeBtn = hostEl.querySelector("#trail-dock-size-btn");
    if (sizeBtn) {
      const isTall = clamped >= 200;
      sizeBtn.setAttribute("aria-pressed", String(isTall));
      sizeBtn.setAttribute("title", isTall ? "恢复标准高度" : "加高导图区域");
      sizeBtn.innerHTML = `${uiIcon(isTall ? "chevronDown" : "chevronUp", 12)}<span>${isTall ? "标准" : "加高"}</span>`;
    }
    if (galaxyInstance && typeof galaxyInstance._resize === "function") {
      galaxyInstance._resize();
    }
    if (persist) saveTrailDockHeight();
  }

  function refreshTrailBarOnly() {
    const slot = hostEl.querySelector("#trail-bar-slot");
    if (!slot) return;
    const focused = captureFocus();
    if (state.activeTab === "workbench") {
      slot.innerHTML = trail.renderTrailBarHtml({
        dockTall: state.trailDockHeight >= 200,
      });
    } else if (state.activeTab === "sandbox") {
      slot.innerHTML = trail.renderSandboxReturnHtml();
    } else {
      slot.innerHTML = "";
    }
    bindTrailBarEvents();
    restoreFocus(focused);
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
    if (trailDockResizeCleanup) {
      trailDockResizeCleanup();
      trailDockResizeCleanup = null;
    }
    const slot = hostEl.querySelector("#trail-bar-slot");
    if (!slot) return;

    // Permanently docked 2D path tree SVG viewport pan & auto-center
    const svgVp = slot.querySelector("#trail-svg-viewport");
    if (svgVp) {
      const ax = Number(svgVp.getAttribute("data-active-x"));
      const ay = Number(svgVp.getAttribute("data-active-y"));
      if (!isNaN(ax) && ax > 0) {
        svgVp.scrollLeft = Math.max(0, ax - svgVp.clientWidth * 0.45);
      } else {
        svgVp.scrollLeft = svgVp.scrollWidth;
      }
      if (!isNaN(ay) && ay > 0) {
        svgVp.scrollTop = Math.max(0, ay - svgVp.clientHeight * 0.5);
      }

      let dragging = false;
      let sx = 0, sy = 0, sl = 0, st = 0;
      const onMouseMove = (e) => {
        if (!dragging) return;
        svgVp.scrollLeft = sl - (e.clientX - sx);
        svgVp.scrollTop = st - (e.clientY - sy);
      };
      const onMouseUp = () => {
        if (!dragging) return;
        dragging = false;
        svgVp.classList.remove("is-dragging");
      };
      svgVp.addEventListener("mousedown", (e) => {
        if (e.target.closest("[data-trail-jump]")) return;
        dragging = true;
        svgVp.classList.add("is-dragging");
        sx = e.clientX;
        sy = e.clientY;
        sl = svgVp.scrollLeft;
        st = svgVp.scrollTop;
      });
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
      trailDragCleanup = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };
    }

    // Vertical resize handle along top edge of docked trail panel
    const dockResizer = slot.querySelector("#trail-dock-resizer");
    if (dockResizer) {
      let resizing = false;
      let startY = 0;
      let startH = state.trailDockHeight;
      let prevCursor = "";
      let prevSelect = "";

      const startResize = (clientY) => {
        resizing = true;
        startY = clientY;
        const measured = slot.getBoundingClientRect().height;
        startH = measured > 0 ? measured : state.trailDockHeight;
        dockResizer.classList.add("is-active");
        prevCursor = document.body.style.cursor;
        prevSelect = document.body.style.userSelect;
        document.body.style.cursor = "row-resize";
        document.body.style.userSelect = "none";
      };

      const moveResize = (clientY) => {
        if (!resizing) return;
        const delta = startY - clientY;
        applyTrailDockHeight(startH + delta, false);
      };

      const endResize = () => {
        if (!resizing) return;
        resizing = false;
        dockResizer.classList.remove("is-active");
        document.body.style.cursor = prevCursor;
        document.body.style.userSelect = prevSelect;
        saveTrailDockHeight();
        if (galaxyInstance && typeof galaxyInstance._resize === "function") {
          galaxyInstance._resize();
        }
      };

      const onMouseDown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        startResize(e.clientY);
      };
      const onMouseMove = (e) => moveResize(e.clientY);
      const onTouchStart = (e) => {
        if (e.touches && e.touches.length > 0) startResize(e.touches[0].clientY);
      };
      const onTouchMove = (e) => {
        if (!resizing || !e.touches || e.touches.length === 0) return;
        e.preventDefault();
        moveResize(e.touches[0].clientY);
      };
      const onDblClick = () => {
        applyTrailDockHeight(DEFAULT_TRAIL_DOCK_HEIGHT, true);
        showToast("已恢复路径导图默认高度");
      };
      const onKeyDown = (e) => {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          applyTrailDockHeight(state.trailDockHeight + 20, true);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          applyTrailDockHeight(state.trailDockHeight - 20, true);
        } else if (e.key === "Home" || e.key === "0") {
          e.preventDefault();
          applyTrailDockHeight(DEFAULT_TRAIL_DOCK_HEIGHT, true);
        }
      };

      dockResizer.addEventListener("mousedown", onMouseDown);
      dockResizer.addEventListener("touchstart", onTouchStart, { passive: true });
      dockResizer.addEventListener("dblclick", onDblClick);
      dockResizer.addEventListener("keydown", onKeyDown);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", endResize);
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("touchend", endResize);

      trailDockResizeCleanup = () => {
        endResize();
        dockResizer.removeEventListener("mousedown", onMouseDown);
        dockResizer.removeEventListener("touchstart", onTouchStart);
        dockResizer.removeEventListener("dblclick", onDblClick);
        dockResizer.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", endResize);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", endResize);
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
    slot.querySelector("#trail-dock-size-btn")?.addEventListener("click", () => {
      const nextH = state.trailDockHeight >= 200 ? DEFAULT_TRAIL_DOCK_HEIGHT : TALL_TRAIL_DOCK_HEIGHT;
      applyTrailDockHeight(nextH, true);
    });
    slot.querySelector("#trail-prune-btn")?.addEventListener("click", () => {
      trail.pruneSideBranches();
      refreshTrailBarOnly();
      showToast("已保留当前主线");
    });
    slot.querySelector("#trail-reset-btn")?.addEventListener("click", () => {
      trail.resetToDefault();
      state.selectedEntity = { kind: "question", id: "I4" };
      renderApp();
      showToast("已重置探索足迹");
    });
    slot.querySelectorAll("[data-trail-jump]").forEach((el) => {
      const triggerJump = () => {
        const uid = el.getAttribute("data-trail-jump");
        const target = trail.jumpToUid(uid);
        if (target) {
          applyTrailJump(target);
          showToast(`已跳转到「${target.label}」`);
        }
      };
      el.addEventListener("click", triggerJump);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerJump();
        }
      });
    });
  }

  const selectAndTrackEntity = (kind, id, extraTitle = "") => {
    state.obsActiveGroup = null;
    state.obsActiveSubgroup = null;
    state.selectedEntity = { kind, id };
    state._pendingExpandNodeId = null;
    const res = trail.recordStep(kind, id, "workbench", extraTitle);
    if (res && res.status === "revisited" && res.node) {
      showToast(`已回到「${res.node.label}」`);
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
                  <strong>实验探究</strong>
                  <small>疑难线索推演与新实验提案</small>
                </button>
                <button class="pc-dropdown-link ${state.activeTab === "guide" ? "is-current" : ""}" data-goto-tab="guide">
                  <strong>课程导览</strong>
                  <small>学习步骤与六大实验主题总览</small>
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
    const hasQuery = Boolean(state.searchQuery && state.searchQuery.trim());
    const targetConcepts = state.audience === "beginner"
      ? data.concepts.filter((c) => c.isCoreHs !== false)
      : data.concepts;
    const masteredCount = targetConcepts.filter((c) => state.masteredSet.has(c.id)).length;
    return `
      <div class="bc-subnav">
        <div class="bc-subnav-inner">
          <div class="bc-subnav-lead">
            <button type="button" class="bc-home-btn" data-return-home title="返回 PolariScope 首页">
              ${uiIcon("backHome", 16, { strokeWidth: 2, className: "bc-home-btn-icon" })}
              <span>返回首页</span>
            </button>
            <div class="bc-tabs" role="tablist" aria-label="基础课导航">
            <button type="button" role="tab" aria-selected="${state.activeTab === "workbench"}" class="bc-tab ${state.activeTab === "workbench" ? "is-active" : ""}" data-goto-tab="workbench" title="探索：知识星图与双视图工作台">
              ${uiIcon("network", 15)}
              <span>探索</span>
            </button>
            <button type="button" role="tab" aria-selected="${state.activeTab === "guide"}" class="bc-tab ${state.activeTab === "guide" ? "is-active" : ""}" data-goto-tab="guide" title="路径：分阶段偏振光课程路径">
              ${uiIcon("book", 15)}
              <span>路径</span>
            </button>
            <button type="button" role="tab" aria-selected="${state.activeTab === "sandbox"}" class="bc-tab ${state.activeTab === "sandbox" ? "is-active" : ""}" data-goto-tab="sandbox" title="沙盘：偏振光学交互模拟器与计算器">
              ${uiIcon("sliders", 15)}
              <span>沙盘</span>
            </button>
            <button type="button" role="tab" aria-selected="${state.activeTab === "growth"}" class="bc-tab ${state.activeTab === "growth" ? "is-active" : ""}" data-goto-tab="growth" title="探究：苏格拉底追问与研究新芽提案">
              ${uiIcon("lightbulb", 15)}
              <span>探究</span>
            </button>
            ${
              state.isAdmin
                ? `<button type="button" role="tab" aria-selected="${state.activeTab === "admin"}" class="bc-tab ${state.activeTab === "admin" ? "is-active" : ""}" data-goto-tab="admin" title="教师审阅：审核学生提交的知识新芽">
                     ${uiIcon("shield", 15)}
                     <span>教师审阅</span>
                   </button>`
                : ""
            }
            </div>
          </div>

          <div class="bc-search-wrap">
            <span class="bc-search-icon">${uiIcon("search", 14)}</span>
            <input id="global-quick-search" class="bc-search-input" type="text" autocomplete="off" spellcheck="false"
                   value="${escapeHtml(state.searchQuery)}"
                   placeholder="搜索…"
                   aria-label="搜索实验、概念或模拟器"
                   aria-autocomplete="list"
                   aria-controls="global-search-results" />
            <kbd id="global-search-kbd" class="bc-kbd" style="${hasQuery ? "display:none" : ""}" aria-hidden="true">⌘K</kbd>
            <button type="button" id="global-search-clear" class="bc-search-clear" style="${hasQuery ? "" : "display:none"}" aria-label="清空搜索">
              ${uiIcon("x", 12)}
            </button>
            <div id="global-search-results" class="bc-search-dropdown" role="listbox" style="display:none"></div>
          </div>

          <div class="bc-subnav-controls">
            ${
              !standalone
                ? `<div class="pc-lens-group" role="group" aria-label="学段视角">
                     <button type="button" class="pc-lens-btn ${state.audience === "beginner" ? "is-active" : ""}" data-set-audience-stay="beginner">中学</button>
                     <button type="button" class="pc-lens-btn ${state.audience === "undergrad" ? "is-active" : ""}" data-set-audience-stay="undergrad">本科</button>
                   </div>`
                : ""
            }
            <button type="button" class="br-streak-pill tabular-nums" data-goto-tab="guide" title="已掌握概念">
              <span>${masteredCount}</span>
              <span class="br-streak-bolt">⚡</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  const OBS_DEFAULTS = {
    galaxyMinStars: 1,
    galaxyShowSemantic: true,
    galaxyLocalOnly: false,
    hsCoreOnly: false,
    obsShowSprouts: true,
    obsColorByGroup: true,
    obsActiveGroup: null,
    obsActiveSubgroup: null,
    obsShowArrows: false,
    obsTextFade: 0,
    obsNodeSize: 1.0,
    obsLinkThickness: 1.0,
    obsCenterForce: 0.35,
    obsRepelForce: 1.0,
    obsLinkForce: 0.7,
    obsLinkDistance: 88,
  };

  function getObsidianGroupCounts() {
    const counts = {};
    const isBeginner = state.audience === "beginner";
    for (const g of OBSIDIAN_GROUP_DEFS) counts[g.key] = 0;
    for (const q of data.questionCases) {
      if (isBeginner && q.isCoreHs === false && state.hsCoreOnly) continue;
      let k = "rotation_scat";
      if (q.id === "I1" || q.id === "I2" || q.id === "I3") k = "calcite_optics";
      else if (q.id === "I4" || q.id === "I5" || q.id === "I6") k = "luminescence";
      else if (q.id === "I7" || q.id === "A1") k = "measurement";
      else if (q.id === "R1") k = "reflection";
      else if (q.id === "C1" || q.id === "C2") k = "chromatic";
      counts[k] = (counts[k] || 0) + 1;
    }
    for (const c of data.concepts) {
      if (isBeginner && c.isCoreHs === false && state.hsCoreOnly) continue;
      const br = c.branch || "";
      const mod = c.module || "";
      let k = "rotation_scat";
      if (br === "偏振与晶体光学" || br === "几何与波动光学") k = "calcite_optics";
      else if (br === "原子与凝聚态物理" || br === "发光与光谱") k = "luminescence";
      else if (br === "光学检测" || br === "实验设计与分析") k = "measurement";
      else if (br === "界面光学") k = "reflection";
      else if (mod === "线性延迟与光弹性") k = "chromatic";
      counts[k] = (counts[k] || 0) + 1;
    }
    if (state.obsShowSprouts) {
      for (const g of data.growthCandidates) {
        const k = g.id === "G1" ? "luminescence" : g.id === "G2" ? "measurement" : "chromatic";
        counts[k] = (counts[k] || 0) + 1;
      }
      counts.luminescence = (counts.luminescence || 0) + (state.visibleCustomSprouts || []).length;
    }
    return counts;
  }

  function renderObsidianControlsHtml() {
    const groupCounts = getObsidianGroupCounts();
    const sec = state.obsOpenSections;

    const sliderRow = (id, label, min, max, step, val, displayVal) => `
      <div class="obs-slider-field">
        <div class="obs-slider-head">
          <label for="${id}">${label}</label>
          <span class="obs-slider-val tabular-nums" data-obs-val-for="${id}">${displayVal}</span>
        </div>
        <div class="obs-slider-track-wrap">
          <input id="${id}" class="obs-slider" type="range" min="${min}" max="${max}" step="${step}" value="${val}" />
          <span class="obs-slider-bubble tabular-nums" data-obs-bubble-for="${id}">${displayVal}</span>
        </div>
      </div>
    `;

    return `
      <div class="obs-floating-right">
        <div class="obs-top-actions" role="toolbar" aria-label="图谱控制">
          <button type="button" id="wb-obs-settings-toggle" class="obs-icon-btn ${state.obsSettingsOpen ? "is-active" : ""}" title="图谱设置" aria-label="图谱设置" aria-expanded="${state.obsSettingsOpen}" aria-controls="wb-obs-settings-panel">
            ${uiIcon("settings", 16)}
          </button>
          <button type="button" id="wb-obs-animate-quick" class="obs-icon-btn" title="动态演化" aria-label="动态演化">
            ${uiIcon("sparkles", 16)}
          </button>
        </div>

        <aside id="wb-obs-settings-panel" class="obs-settings-panel" role="region" aria-label="Obsidian 图谱设置" style="${state.obsSettingsOpen ? "" : "display:none"}">
          <!-- 1. Filters -->
          <div class="obs-accordion ${sec.filters ? "is-open" : ""}" data-obs-sec="filters">
            <div class="obs-accordion-header-row">
              <button type="button" class="obs-accordion-trigger" data-obs-toggle-sec="filters" aria-expanded="${sec.filters}">
                <span class="obs-chevron">${uiIcon(sec.filters ? "chevronDown" : "chevronRight", 13)}</span>
                <span>筛选</span>
              </button>
              <div class="obs-panel-tools">
                <button type="button" id="wb-obs-reset" class="obs-mini-icon-btn" title="恢复默认设置" aria-label="恢复默认设置">
                  ${uiIcon("rotate", 13)}
                </button>
                <button type="button" id="wb-obs-close" class="obs-mini-icon-btn" title="关闭设置" aria-label="关闭设置">
                  ${uiIcon("x", 14)}
                </button>
              </div>
            </div>
            <div class="obs-accordion-body" style="${sec.filters ? "" : "display:none"}">
              <div class="obs-filter-search">
                <span class="obs-filter-search-icon">${uiIcon("search", 13)}</span>
                <input id="wb-obs-filter-search" type="text" autocomplete="off" spellcheck="false"
                       value="${escapeHtml(state.searchQuery)}"
                       placeholder="搜索节点…" aria-label="在图谱中筛选节点" />
              </div>

              <label class="obs-switch-row">
                <span>仅看局部图谱</span>
                <span class="obs-switch">
                  <input id="wb-gal-local" type="checkbox" ${state.galaxyLocalOnly ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              <label class="obs-switch-row">
                <span>概念语义连线</span>
                <span class="obs-switch">
                  <input id="wb-obs-semantic" type="checkbox" ${state.galaxyShowSemantic ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              <label class="obs-switch-row">
                <span>开放探索新芽</span>
                <span class="obs-switch">
                  <input id="wb-obs-sprouts" type="checkbox" ${state.obsShowSprouts ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              <label class="obs-switch-row">
                <span>仅核心关联 (★★+)</span>
                <span class="obs-switch">
                  <input id="wb-obs-core-links" type="checkbox" ${state.galaxyMinStars >= 2 ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              ${
                state.audience === "beginner"
                  ? `<label class="obs-switch-row">
                       <span>仅中学核心节点</span>
                       <span class="obs-switch">
                         <input id="wb-gal-hscore" type="checkbox" ${state.hsCoreOnly ? "checked" : ""} />
                         <span class="obs-switch-track"></span>
                       </span>
                     </label>`
                  : ""
              }
            </div>
          </div>

          <!-- 2. Groups -->
          <div class="obs-accordion ${sec.groups ? "is-open" : ""}" data-obs-sec="groups">
            <div class="obs-accordion-header-row">
              <button type="button" class="obs-accordion-trigger" data-obs-toggle-sec="groups" aria-expanded="${sec.groups}">
                <span class="obs-chevron">${uiIcon(sec.groups ? "chevronDown" : "chevronRight", 13)}</span>
                <span>分组</span>
              </button>
            </div>
            <div class="obs-accordion-body" style="${sec.groups ? "" : "display:none"}">
              <label class="obs-switch-row" style="margin-bottom:6px">
                <span>按专题着色</span>
                <span class="obs-switch">
                  <input id="wb-obs-color-groups" type="checkbox" ${state.obsColorByGroup ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              <div class="obs-groups-list">
                ${OBSIDIAN_GROUP_DEFS.map((g) => {
                  const isActive = state.obsActiveGroup === g.key;
                  const swatch = g.colorLight;
                  return `
                    <button type="button" class="obs-group-row ${isActive ? "is-active" : ""}" data-obs-group="${g.key}">
                      <span class="obs-group-name">${escapeHtml(g.title)}</span>
                      <span class="obs-group-right">
                        <span class="obs-group-count tabular-nums">${groupCounts[g.key] || 0}</span>
                        <span class="obs-group-swatch" style="background:${swatch}"></span>
                      </span>
                    </button>
                  `;
                }).join("")}
              </div>

              ${
                state.obsActiveGroup
                  ? `<button type="button" id="wb-obs-clear-group" class="obs-violet-btn obs-violet-btn--ghost" style="margin-top:8px">显示全部分组</button>`
                  : ""
              }
            </div>
          </div>

          <!-- 3. Display -->
          <div class="obs-accordion ${sec.display ? "is-open" : ""}" data-obs-sec="display">
            <div class="obs-accordion-header-row">
              <button type="button" class="obs-accordion-trigger" data-obs-toggle-sec="display" aria-expanded="${sec.display}">
                <span class="obs-chevron">${uiIcon(sec.display ? "chevronDown" : "chevronRight", 13)}</span>
                <span>显示</span>
              </button>
            </div>
            <div class="obs-accordion-body" style="${sec.display ? "" : "display:none"}">
              <label class="obs-switch-row" style="margin-bottom:10px">
                <span>箭头</span>
                <span class="obs-switch">
                  <input id="wb-obs-arrows" type="checkbox" ${state.obsShowArrows ? "checked" : ""} />
                  <span class="obs-switch-track"></span>
                </span>
              </label>

              ${sliderRow("wb-obs-text-fade", "文字渐隐阈值", "-2", "2.5", "0.1", state.obsTextFade, Number(state.obsTextFade).toFixed(1))}
              ${sliderRow("wb-obs-node-size", "节点大小", "0.5", "2.2", "0.05", state.obsNodeSize, Number(state.obsNodeSize).toFixed(2))}
              ${sliderRow("wb-obs-link-thickness", "连线粗细", "0.4", "2.5", "0.05", state.obsLinkThickness, Number(state.obsLinkThickness).toFixed(2))}

              <button type="button" id="wb-obs-animate-btn" class="obs-violet-btn">
                动态演化
              </button>
            </div>
          </div>

          <!-- 4. Forces -->
          <div class="obs-accordion ${sec.forces ? "is-open" : ""}" data-obs-sec="forces">
            <div class="obs-accordion-header-row">
              <button type="button" class="obs-accordion-trigger" data-obs-toggle-sec="forces" aria-expanded="${sec.forces}">
                <span class="obs-chevron">${uiIcon(sec.forces ? "chevronDown" : "chevronRight", 13)}</span>
                <span>物理力</span>
              </button>
            </div>
            <div class="obs-accordion-body" style="${sec.forces ? "" : "display:none"}">
              ${sliderRow("wb-obs-center-force", "向心力", "0", "1", "0.05", state.obsCenterForce, Number(state.obsCenterForce).toFixed(2))}
              ${sliderRow("wb-obs-repel-force", "排斥力", "0.2", "2", "0.05", state.obsRepelForce, Number(state.obsRepelForce).toFixed(2))}
              ${sliderRow("wb-obs-link-force", "连接力", "0.1", "1.5", "0.05", state.obsLinkForce, Number(state.obsLinkForce).toFixed(2))}
              ${sliderRow("wb-obs-link-distance", "连接距离", "35", "220", "5", state.obsLinkDistance, String(Math.round(state.obsLinkDistance)))}
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  function getCurrentDirectory() {
    const dir = buildTwoLevelDirectory(data, state, getVisibleCustomSprouts());
    state._directorySnapshot = dir;
    return dir;
  }

  function hasActiveHighlightState() {
    return Boolean(
      state.obsActiveGroup ||
        state.obsActiveSubgroup ||
        state.projectedQuestionId ||
        (state.selectedEntity && state.selectedEntity.kind !== "welcome" && state.selectedEntity.kind !== "taxonomy")
    );
  }

  function getActiveHighlightMeta(directory) {
    const sel = state.selectedEntity || { kind: "welcome" };
    if (sel.kind === "question") {
      const q = data.questionCases.find((x) => x.id === sel.id);
      const loc = resolveEntityDirectoryPath(directory, data, sel);
      const g = loc.groupKey ? directory.groupsByKey.get(loc.groupKey) : null;
      return {
        label: q ? `${q.id} ${q.title.split("：")[0]}` : sel.id,
        color: g ? (g.colorLight) : "var(--obs-accent)",
      };
    }
    if (sel.kind === "concept") {
      const c = data.concepts.find((x) => x.id === sel.id);
      const loc = resolveEntityDirectoryPath(directory, data, sel);
      const g = loc.groupKey ? directory.groupsByKey.get(loc.groupKey) : null;
      return {
        label: c ? c.name : sel.id,
        color: g ? (g.colorLight) : "var(--obs-accent)",
      };
    }
    if (sel.kind === "step") {
      const st = data.experimentSteps.find((x) => x.id === sel.id);
      return {
        label: st ? `${st.id} ${st.title}` : sel.id,
        color: "var(--obs-accent)",
      };
    }
    if (sel.kind === "sprout" || sel.kind === "custom-sprout") {
      const g = data.growthCandidates.find((x) => x.id === sel.id);
      const sp = getVisibleCustomSprouts().find((x) => x.id === sel.id);
      return {
        label: g ? `${g.id} ${g.title.slice(0, 12)}` : sp ? sp.title.slice(0, 14) : sel.id,
        color: "#4ca65c",
      };
    }
    if (state.obsActiveSubgroup) {
      const sub = directory.subgroupMap.get(state.obsActiveSubgroup);
      if (sub) {
        return {
          label: `${sub.groupTitle} · ${sub.title}`,
          color: sub.colorLight,
        };
      }
    }
    if (state.obsActiveGroup) {
      const g = directory.groupsByKey.get(state.obsActiveGroup);
      if (g) {
        return {
          label: g.title,
          color: g.colorLight,
        };
      }
    }
    if (state.projectedQuestionId) {
      const pq = data.questionCases.find((q) => q.id === state.projectedQuestionId);
      return {
        label: pq ? `${pq.id} 关联概念` : state.projectedQuestionId,
        color: "var(--obs-accent)",
      };
    }
    return null;
  }

  function renderHighlightChipHtml(directory) {
    const meta = getActiveHighlightMeta(directory);
    if (!meta) return "";
    return `
      <div class="wb-highlight-chip" role="status" aria-live="polite">
        <span class="wb-highlight-dot" style="background:${meta.color}"></span>
        <span class="wb-highlight-text">高亮：${escapeHtml(meta.label)}</span>
        <button type="button" id="wb-clear-highlight-btn" class="wb-highlight-clear" data-clear-highlight="1" title="取消高亮（点击空白处或按 Esc）" aria-label="取消高亮">
          ${uiIcon("x", 12)}
          <span>取消高亮</span>
        </button>
      </div>
    `;
  }

  function renderCanvasHintHtml() {
    if (hasActiveHighlightState()) {
      return `点击空白处、再次点击当前节点或按 <kbd class="bc-kbd-sm">Esc</kbd> 取消高亮`;
    }
    return `点击左侧两层目录或画布节点高亮关联 · 拖拽平移 · 滚轮缩放`;
  }

  function renderWorkbenchTab() {
    const directory = getCurrentDirectory();
    const drawer = renderDrawerContent(data, state);
    const projQ = state.projectedQuestionId
      ? data.questionCases.find((q) => q.id === state.projectedQuestionId)
      : null;
    const isSplit = state.graphView === "split-compare";

    const showObsControls = state.graphView === "obsidian-galaxy" || state.graphView === "split-compare";

    return `
      <div class="wb-shell ${state.dirCollapsed ? "is-dir-collapsed" : ""}" style="--wb-drawer-width:${state.drawerWidth}px;--wb-trail-dock-height:${state.trailDockHeight}px">
        <aside class="wb-sidebar" id="wb-directory-sidebar" aria-label="两层知识目录" ${state.dirCollapsed ? 'aria-hidden="true"' : ""}>
          ${renderLeftDirectoryHtml(directory, data, state)}
        </aside>

        <div class="wb-stage" data-graph-view="${state.graphView}">
          <div class="wb-stage-main">
          <!-- Minimal Obsidian Floating View Switcher & Controls -->
          <div class="wb-toolbar">
            <div class="wb-toolbar-left">
              <button
                type="button"
                id="wb-dir-expand-btn"
                class="wb-hud-pill wb-dir-reopen-btn"
                style="${state.dirCollapsed ? "" : "display:none"}"
                title="展开左侧两层目录"
                aria-label="展开左侧两层目录"
              >
                ${uiIcon("panelLeftOpen", 15)}
                <span>目录</span>
              </button>

              <div class="wb-hud-pill">
                <button class="wb-view-btn ${state.graphView === "obsidian-galaxy" ? "is-active" : ""}" data-switch-view="obsidian-galaxy">星图</button>
                <button class="wb-view-btn ${state.graphView === "exp-mindmap" ? "is-active" : ""}" data-switch-view="exp-mindmap">实验树</button>
                <button class="wb-view-btn ${state.graphView === "kg-mindmap" ? "is-active" : ""}" data-switch-view="kg-mindmap">知识树</button>
                <button class="wb-view-btn ${state.graphView === "split-compare" ? "is-active" : ""}" data-switch-view="split-compare">对比</button>
              </div>

              ${
                state.graphView === "split-compare"
                  ? `<div class="wb-hud-pill">
                       <button class="wb-view-btn ${state.splitRightMode === "exp-mindmap" ? "is-active" : ""}" data-split-right="exp-mindmap">实验树</button>
                       <button class="wb-view-btn ${state.splitRightMode === "kg-mindmap" ? "is-active" : ""}" data-split-right="kg-mindmap">知识树</button>
                     </div>`
                  : state.graphView === "exp-mindmap"
                  ? `<div class="wb-hud-pill">
                       <select id="wb-exp-fam-select" class="wb-hud-select" aria-label="主题筛选">
                         <option value="ALL" ${state.expFamilyFilter === "ALL" ? "selected" : ""}>全部专题</option>
                         <option value="冰洲石" ${state.expFamilyFilter === "冰洲石" ? "selected" : ""}>冰洲石</option>
                         <option value="反射偏振" ${state.expFamilyFilter === "反射偏振" ? "selected" : ""}>反射偏振</option>
                         <option value="色偏振" ${state.expFamilyFilter === "色偏振" ? "selected" : ""}>色偏振</option>
                         <option value="旋光" ${state.expFamilyFilter === "旋光" ? "selected" : ""}>糖水旋光</option>
                         <option value="散射" ${state.expFamilyFilter === "散射" ? "selected" : ""}>散射</option>
                         <option value="研究进阶" ${state.expFamilyFilter === "研究进阶" ? "selected" : ""}>前沿</option>
                       </select>
                     </div>`
                  : state.graphView === "kg-mindmap"
                  ? `<div class="wb-hud-pill">
                       <select id="wb-kg-proj-select" class="wb-hud-select" style="max-width:200px" aria-label="按实验点亮">
                         <option value="">全部概念</option>
                         ${data.questionCases
                           .map(
                             (q) =>
                               `<option value="${q.id}" ${state.projectedQuestionId === q.id ? "selected" : ""}>${q.id} ${escapeHtml(q.unit)}</option>`
                           )
                           .join("")}
                       </select>
                       ${projQ ? `<button id="wb-clear-proj" class="wb-view-btn" style="color:var(--br-red)">×</button>` : ""}
                     </div>`
                  : ""
              }
              <div id="wb-highlight-chip-slot">${renderHighlightChipHtml(directory)}</div>
            </div>

            ${showObsControls ? renderObsidianControlsHtml() : ""}
          </div>

          <!-- Main Viewport -->
          ${
            isSplit
              ? `
            <div class="wb-split-grid">
              <div class="wb-split-pane">
                <div class="wb-split-bar">关联星图</div>
                <div id="wb-split-left" style="flex:1;position:relative;overflow:hidden"></div>
              </div>
              <div class="wb-split-pane">
                <div class="wb-split-bar">${state.splitRightMode === "exp-mindmap" ? "实验树" : "知识树"}</div>
                <div id="wb-split-right" style="flex:1;position:relative;overflow:hidden"></div>
              </div>
            </div>
          `
              : `<div class="wb-canvas-viewport" id="wb-viewport"></div>`
          }

          <div class="wb-bottom-hud">
            <div class="wb-help-anchor">
              <button type="button" class="wb-view-btn wb-help-btn ${state.helpPopoverOpen ? "is-active" : ""}" id="wb-help-trigger" title="快捷键 (?)" aria-label="图例与快捷键" aria-expanded="${state.helpPopoverOpen}" aria-haspopup="dialog">
                ${uiIcon("help", 16)}
              </button>

              <div id="wb-help-popover" class="wb-help-popover" role="dialog" aria-label="图例与快捷键" style="${state.helpPopoverOpen ? "" : "display:none"}">
                <div class="wb-help-popover-head">
                  <span>图例与快捷键</span>
                  <button type="button" id="wb-help-close" class="bc-trail-icon-close" aria-label="关闭">${uiIcon("x", 13)}</button>
                </div>
                <div class="wb-help-legend-grid">
                  <span><strong style="color:var(--obs-accent)">●</strong> 当前聚焦 / 悬停</span>
                  <span><strong style="color:#4e7ab5">●</strong> 专题分组节点</span>
                  <span><strong style="color:#4ca65c">◯</strong> 已掌握概念环</span>
                  <span><strong style="color:var(--obs-accent)">—</strong> 关联连线高亮</span>
                </div>
                <div class="wb-help-section">
                  <div class="wb-shortcut-list">
                    <div class="wb-shortcut-row"><span>搜索</span><span><kbd class="bc-kbd-sm">⌘K</kbd> / <kbd class="bc-kbd-sm">/</kbd></span></div>
                    <div class="wb-shortcut-row"><span>快捷键</span><span><kbd class="bc-kbd-sm">?</kbd></span></div>
                    <div class="wb-shortcut-row"><span>取消高亮 / 关闭浮层</span><span><kbd class="bc-kbd-sm">Esc</kbd> · 点空白</span></div>
                    <div class="wb-shortcut-row"><span>聚焦 / 适配</span><span>双击节点 · 双击空白</span></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="wb-canvas-hint" id="wb-canvas-hint">${renderCanvasHintHtml()}</div>

            <div class="wb-hud-pill" style="gap:2px">
              <button type="button" class="wb-view-btn" id="wb-zoom-out" title="缩小" aria-label="缩小">${uiIcon("minus", 14)}</button>
              <span class="wb-zoom-readout" id="wb-zoom-readout">100%</span>
              <button type="button" class="wb-view-btn" id="wb-zoom-in" title="放大" aria-label="放大">${uiIcon("plus", 14)}</button>
              <button type="button" class="wb-view-btn" id="wb-zoom-fit" title="适配" aria-label="居中适配">${uiIcon("maximize", 13)}</button>
            </div>
          </div>
          </div>

          <div id="trail-bar-slot" class="wb-trail-dock">
            ${trail.renderTrailBarHtml({
              dockTall: state.trailDockHeight >= 200,
            })}
          </div>
        </div>

        <aside class="wb-drawer" aria-label="节点详情" tabindex="-1">
          <div
            id="wb-pane-resizer"
            class="wb-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="拖拽调整左右两栏宽度占比"
            aria-valuemin="${MIN_DRAWER_WIDTH}"
            aria-valuemax="${MAX_DRAWER_WIDTH}"
            aria-valuenow="${state.drawerWidth}"
            title="拖拽调整左右宽度（双击恢复默认）"
            tabindex="0"
          ></div>
          <div class="wb-drawer-header">${drawer.headerHtml}</div>
          <div class="wb-drawer-body">${drawer.bodyHtml}</div>
        </aside>
      </div>
    `;
  }
  function refreshHighlightChromeOnly() {
    const directory = getCurrentDirectory();
    const chipSlot = hostEl.querySelector("#wb-highlight-chip-slot");
    if (chipSlot) {
      const focused = captureFocus();
      chipSlot.innerHTML = renderHighlightChipHtml(directory);
      bindDelegatedActions(chipSlot);
      restoreFocus(focused);
    }
    const hintEl = hostEl.querySelector("#wb-canvas-hint");
    if (hintEl) {
      hintEl.innerHTML = renderCanvasHintHtml();
    }
    hostEl.querySelectorAll("[data-obs-group]").forEach((row) => {
      row.classList.toggle("is-active", row.getAttribute("data-obs-group") === state.obsActiveGroup);
    });
  }

  function refreshDirectorySidebarOnly() {
    const sidebarEl = hostEl.querySelector("#wb-directory-sidebar");
    if (!sidebarEl) return;
    const prevScroll = sidebarEl.querySelector(".wb-dir-scroll")?.scrollTop || 0;
    const activeElId = document.activeElement?.id;
    const selStart = activeElId === "wb-dir-filter" ? document.activeElement.selectionStart : null;
    const selEnd = activeElId === "wb-dir-filter" ? document.activeElement.selectionEnd : null;

    const directory = getCurrentDirectory();
    const focused = captureFocus();
    sidebarEl.innerHTML = renderLeftDirectoryHtml(directory, data, state);
    const nextScrollEl = sidebarEl.querySelector(".wb-dir-scroll");
    if (nextScrollEl) nextScrollEl.scrollTop = prevScroll;
    bindDirectorySidebarEvents();
    restoreFocus(focused);

    if (activeElId === "wb-dir-filter") {
      const inputEl = sidebarEl.querySelector("#wb-dir-filter");
      if (inputEl) {
        inputEl.focus();
        if (selStart != null && selEnd != null) {
          try {
            inputEl.setSelectionRange(selStart, selEnd);
          } catch (_) {}
        }
      }
    }
  }

  function toggleDirectoryCollapsed(forceCollapsed = null) {
    state.dirCollapsed = forceCollapsed !== null ? Boolean(forceCollapsed) : !state.dirCollapsed;
    try {
      localStorage.setItem(DIR_COLLAPSED_KEY, state.dirCollapsed ? "1" : "0");
    } catch (_) {}
    const shellEl = hostEl.querySelector(".wb-shell");
    const sidebarEl = hostEl.querySelector("#wb-directory-sidebar");
    const reopenBtn = hostEl.querySelector("#wb-dir-expand-btn");
    if (shellEl) shellEl.classList.toggle("is-dir-collapsed", state.dirCollapsed);
    if (sidebarEl) sidebarEl.setAttribute("aria-hidden", String(state.dirCollapsed));
    if (reopenBtn) reopenBtn.style.display = state.dirCollapsed ? "" : "none";
    if (galaxyInstance && typeof galaxyInstance._resize === "function") {
      requestAnimationFrame(() => galaxyInstance?._resize());
    }
  }

  function clearGraphHighlight(opts = {}) {
    state.obsActiveGroup = null;
    state.obsActiveSubgroup = null;
    state.projectedQuestionId = null;
    state.selectedEntity = { kind: "welcome" };

    if (galaxyInstance) {
      galaxyInstance.updateConfig({
        selectedId: state.galaxyLocalOnly ? "I4" : null,
        activeGroupFilter: null,
        activeSubgroupNodeIds: null,
      });
      if (opts.fitView) galaxyInstance.fitToScreen();
    }
    if (mindMapInstance && mindMapInstance.currentRoot) {
      mindMapInstance.render(mindMapInstance.currentRoot, {
        mode: mindMapInstance.mode,
        selectedNodeId: null,
        projectedQuestion: null,
        searchQuery: state.searchQuery,
        audience: state.audience,
        masteredSet: state.masteredSet,
      });
    }
    refreshDrawerOnly();
    refreshDirectorySidebarOnly();
    refreshHighlightChromeOnly();
  }

  function selectDirectoryGroup(groupKey) {
    const directory = getCurrentDirectory();
    const g = directory.groupsByKey.get(groupKey);
    if (!g) return;

    if (
      state.obsActiveGroup === groupKey &&
      !state.obsActiveSubgroup &&
      state.selectedEntity?.kind === "directory-group"
    ) {
      clearGraphHighlight();
      return;
    }

    state.dirExpandedGroups.add(groupKey);
    state.obsActiveGroup = groupKey;
    state.obsActiveSubgroup = null;
    state.selectedEntity = { kind: "directory-group", id: groupKey };

    if (galaxyInstance) {
      galaxyInstance.updateConfig({
        selectedId: null,
        activeGroupFilter: groupKey,
        activeSubgroupNodeIds: null,
      });
      galaxyInstance.focusNodeSet(g.nodeIds);
    }
    refreshDrawerOnly();
    refreshDirectorySidebarOnly();
    refreshHighlightChromeOnly();
  }

  function selectDirectorySubgroup(subgroupKey) {
    const directory = getCurrentDirectory();
    const sub = directory.subgroupMap.get(subgroupKey);
    if (!sub) return;

    if (
      state.obsActiveSubgroup === subgroupKey &&
      state.selectedEntity?.kind === "directory-subgroup"
    ) {
      clearGraphHighlight();
      return;
    }

    state.dirExpandedGroups.add(sub.groupKey);
    state.obsActiveGroup = sub.groupKey;
    state.obsActiveSubgroup = subgroupKey;
    state.selectedEntity = { kind: "directory-subgroup", id: subgroupKey };

    if (galaxyInstance) {
      galaxyInstance.updateConfig({
        selectedId: null,
        activeGroupFilter: sub.groupKey,
        activeSubgroupNodeIds: sub.nodeIdSet,
      });
      galaxyInstance.focusNodeSet(sub.nodeIds);
    }
    refreshDrawerOnly();
    refreshDirectorySidebarOnly();
    refreshHighlightChromeOnly();
  }

  function bindDirectorySidebarEvents() {
    const sidebarEl = hostEl.querySelector("#wb-directory-sidebar");
    if (!sidebarEl) return;

    sidebarEl.querySelector("#wb-dir-collapse-btn")?.addEventListener("click", () => {
      toggleDirectoryCollapsed(true);
    });

    sidebarEl.querySelector("#wb-dir-toggle-all")?.addEventListener("click", () => {
      const directory = getCurrentDirectory();
      const allOpen = directory.groups.every((g) => state.dirExpandedGroups.has(g.key));
      if (allOpen) {
        state.dirExpandedGroups.clear();
      } else {
        directory.groups.forEach((g) => state.dirExpandedGroups.add(g.key));
      }
      refreshDirectorySidebarOnly();
    });

    sidebarEl.querySelector("#wb-dir-all-btn")?.addEventListener("click", () => {
      clearGraphHighlight({ fitView: true });
    });

    const filterInput = sidebarEl.querySelector("#wb-dir-filter");
    const filterClear = sidebarEl.querySelector("#wb-dir-filter-clear");
    filterInput?.addEventListener("input", (e) => {
      state.dirFilterQuery = e.target.value;
      refreshDirectorySidebarOnly();
    });
    filterClear?.addEventListener("click", () => {
      state.dirFilterQuery = "";
      refreshDirectorySidebarOnly();
      hostEl.querySelector("#wb-dir-filter")?.focus();
    });

    sidebarEl.querySelectorAll("[data-dir-toggle-group]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gKey = btn.getAttribute("data-dir-toggle-group");
        if (state.dirExpandedGroups.has(gKey)) state.dirExpandedGroups.delete(gKey);
        else state.dirExpandedGroups.add(gKey);
        refreshDirectorySidebarOnly();
      });
    });

    sidebarEl.querySelectorAll("[data-dir-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectDirectoryGroup(btn.getAttribute("data-dir-group"));
      });
    });

    sidebarEl.querySelectorAll("[data-dir-subgroup]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectDirectorySubgroup(btn.getAttribute("data-dir-subgroup"));
      });
    });
  }

  function handleGraphEntitySelection(kind, id, extraNode = null) {
    if (kind === "taxonomy") {
      state.selectedEntity = { kind: "taxonomy", id, node: extraNode };
    } else if (kind === "welcome") {
      state.selectedEntity = { kind: "welcome" };
      state.obsActiveGroup = null;
      state.obsActiveSubgroup = null;
    } else {
      state.obsActiveGroup = null;
      state.obsActiveSubgroup = null;
      selectAndTrackEntity(kind, id);
      const directory = getCurrentDirectory();
      const loc = resolveEntityDirectoryPath(directory, data, state.selectedEntity);
      if (loc.groupKey) {
        state.dirExpandedGroups.add(loc.groupKey);
      }
    }
    refreshDrawerOnly();
    refreshTrailBarOnly();
    refreshDirectorySidebarOnly();
    refreshHighlightChromeOnly();

    // Sync Mind-Map & Galaxy if both are mounted (e.g. in split-compare mode!)
    if (galaxyInstance) {
      const galId =
        kind === "welcome" || kind === "taxonomy"
          ? state.galaxyLocalOnly
            ? "I4"
            : null
          : kind === "step"
          ? data.experimentSteps.find((s) => s.id === id)?.questionCaseId || "I4"
          : id;
      galaxyInstance.updateConfig({
        selectedId: galId,
        activeGroupFilter: state.obsActiveGroup,
        activeSubgroupNodeIds: null,
      });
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
        searchQuery: state.searchQuery,
        audience: state.audience,
        masteredSet: state.masteredSet,
      });
      mindMapInstance.fitToScreen();
    }
  }

  const updateZoomReadout = (pct) => {
    const zEl = hostEl.querySelector("#wb-zoom-readout");
    if (zEl) zEl.textContent = `${pct}%`;
  };

  function mountMindMapInto(el, treeMode) {
    const mm = new MindMapEngine(el, {
      onZoomChange: updateZoomReadout,
      onClearHighlight: () => clearGraphHighlight(),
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
      searchQuery: state.searchQuery,
      audience: state.audience,
      masteredSet: state.masteredSet,
    });
    requestAnimationFrame(() => mm.fitToScreen(focusTargetId));
    return { mm, getTreeRoot };
  }

  function mountGalaxyInto(el) {
    const gal = new ObsidianGalaxyEngine(el, data, {
      onZoomChange: updateZoomReadout,
      onClearHighlight: () => clearGraphHighlight(),
      onSelectEntity: (gNode) => {
        if (gNode.kind === "question") handleGraphEntitySelection("question", gNode.id);
        else if (gNode.kind === "concept") handleGraphEntitySelection("concept", gNode.id);
        else if (gNode.kind === "sprout") handleGraphEntitySelection("sprout", gNode.id);
        else if (gNode.kind === "custom-sprout") handleGraphEntitySelection("custom-sprout", gNode.id);
      },
    });
    const selKind = state.selectedEntity?.kind;
    const focusId =
      !selKind || selKind === "welcome" || selKind === "taxonomy" || selKind === "directory-group" || selKind === "directory-subgroup"
        ? state.galaxyLocalOnly
          ? "I4"
          : null
        : selKind === "step"
        ? data.experimentSteps.find((s) => s.id === state.selectedEntity.id)?.questionCaseId || "I4"
        : state.selectedEntity?.id || null;

    const activeSubObj = state.obsActiveSubgroup
      ? getCurrentDirectory().subgroupMap.get(state.obsActiveSubgroup)
      : null;

    gal.updateConfig({
      customSprouts: getVisibleCustomSprouts(),
      audience: state.audience,
      hsCoreOnly: state.hsCoreOnly,
      masteredSet: state.masteredSet,
      minStars: state.galaxyMinStars,
      showSemanticEdges: state.galaxyShowSemantic,
      showSprouts: state.obsShowSprouts,
      localFocusOnly: state.galaxyLocalOnly,
      colorByGroup: state.obsColorByGroup,
      activeGroupFilter: state.obsActiveGroup,
      activeSubgroupNodeIds: activeSubObj ? activeSubObj.nodeIdSet : null,
      showArrows: state.obsShowArrows,
      textFadeThreshold: state.obsTextFade,
      nodeSizeScale: state.obsNodeSize,
      linkThickness: state.obsLinkThickness,
      centerForce: state.obsCenterForce,
      repelForce: state.obsRepelForce,
      linkForce: state.obsLinkForce,
      linkDistance: state.obsLinkDistance,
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
        mindMapInstance.render(getTreeRoot(), { mode: state.splitRightMode, audience: state.audience, masteredSet: state.masteredSet });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-expand-all")?.addEventListener("click", () => {
        mindMapInstance.collapsedIds.clear();
        mindMapInstance.render(getTreeRoot(), { mode: state.splitRightMode, audience: state.audience, masteredSet: state.masteredSet });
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
        mindMapInstance.render(getTreeRoot(), { mode: state.graphView });
        mindMapInstance.fitToScreen();
      });
      hostEl.querySelector("#wb-expand-all")?.addEventListener("click", () => {
        mindMapInstance.collapsedIds.clear();
        mindMapInstance.render(getTreeRoot(), { mode: state.graphView });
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
    const keptScrollTop = bodyEl.dataset.selection === selectionKey() ? bodyEl.scrollTop : 0;
    const focused = captureFocus();
    headerEl.innerHTML = d.headerHtml;
    bodyEl.innerHTML = d.bodyHtml;
    bodyEl.scrollTop = keptScrollTop;
    bindDelegatedActions(hostEl.querySelector(".wb-drawer"));
    restoreFocus(focused);
    syncDetailSheet();
  }

  function selectionKey() {
    const sel = state.selectedEntity;
    return sel && sel.kind !== "welcome" ? `${sel.kind}:${sel.id ?? ""}` : "";
  }

  let sheetKey = "";
  let sheetReturnFocus = null;

  // Below the stacked-layout breakpoint the drawer would sit off screen, so a selection turns it
  // into a bottom sheet and the graph shrinks to the space above it (see polarcraft-theme.css).
  function syncDetailSheet() {
    const shell = hostEl.querySelector(".wb-shell");
    const previousKey = sheetKey;
    sheetKey = shell ? selectionKey() : "";
    if (!shell) return;
    const bodyEl = shell.querySelector(".wb-drawer-body");
    if (bodyEl) bodyEl.dataset.selection = sheetKey;
    const wasOpen = shell.classList.contains("has-sheet");
    shell.classList.toggle("has-sheet", Boolean(sheetKey));
    if (window.matchMedia?.("(max-width: 1080px)").matches !== true) return;

    const drawer = shell.querySelector(".wb-drawer");
    if (!sheetKey) {
      const active = document.activeElement;
      if (previousKey && (active === document.body || drawer?.contains(active))) {
        if (sheetReturnFocus) focusSnapshot(sheetReturnFocus);
        else hostEl.querySelector(".wb-view-btn.is-active")?.focus({ preventScroll: true });
      }
      return;
    }
    if (!previousKey) {
      sheetReturnFocus = captureFocus();
      drawer?.focus({ preventScroll: true });
    }
    if (wasOpen && previousKey === sheetKey) return;

    requestAnimationFrame(() => {
      const stage = shell.querySelector(".wb-stage");
      if (!stage?.isConnected) return;
      const offset = parseFloat(hostEl.style.getPropertyValue("--bc-sticky-offset")) || 0;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: window.scrollY + stage.getBoundingClientRect().top - offset,
        behavior: reduceMotion ? "auto" : "smooth",
      });
      revealSelectionOnGraph();
    });
  }

  function revealSelectionOnGraph() {
    const sel = state.selectedEntity;
    if (galaxyInstance) {
      const directory = getCurrentDirectory();
      const nodeIds =
        sel?.kind === "directory-group"
          ? directory.groupsByKey.get(sel.id)?.nodeIds
          : sel?.kind === "directory-subgroup"
          ? directory.subgroupMap.get(sel.id)?.nodeIds
          : null;
      galaxyInstance.revealNode(nodeIds ? null : galaxyInstance.selectedId);
      if (nodeIds) galaxyInstance.focusNodeSet(nodeIds);
    }
    mindMapInstance?.fitToScreen(mindMapInstance.selectedNodeId);
  }

  function bindDelegatedActions(scopeEl) {
    if (!scopeEl) return;

    scopeEl.querySelectorAll("[data-return-home]").forEach((el) => {
      el.onclick = () => {
        if (typeof options.onNavigateHome === "function") {
          options.onNavigateHome();
        } else if (typeof window !== "undefined") {
          window.location.href = standalone ? mediaBaseUrl : "/";
        }
      };
    });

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

    scopeEl.querySelectorAll("[data-back-welcome], [data-clear-highlight]").forEach((el) => {
      el.onclick = () => {
        clearGraphHighlight();
      };
    });

    scopeEl.querySelectorAll("[data-dir-group]").forEach((el) => {
      if (el.closest("#wb-directory-sidebar")) return;
      el.onclick = () => {
        selectDirectoryGroup(el.getAttribute("data-dir-group"));
      };
    });

    scopeEl.querySelectorAll("[data-open-sprout]").forEach((el) => {
      el.onclick = () => {
        const gid = el.getAttribute("data-open-sprout");
        if (state.activeTab === "workbench") {
          handleGraphEntitySelection("sprout", gid);
        } else {
          selectAndTrackEntity("sprout", gid);
          state.activeTab = "workbench";
          renderApp();
        }
      };
    });

    scopeEl.querySelectorAll("[data-open-custom-sprout]").forEach((el) => {
      el.onclick = () => {
        const spId = el.getAttribute("data-open-custom-sprout");
        if (state.activeTab === "workbench") {
          handleGraphEntitySelection("custom-sprout", spId);
        } else {
          selectAndTrackEntity("custom-sprout", spId);
          state.activeTab = "workbench";
          renderApp();
        }
      };
    });

    scopeEl.querySelectorAll("#close-quick-steps").forEach((el) => {
      el.onclick = () => {
        state.hideQuickSteps = true;
        try {
          localStorage.setItem(TIPS_DISMISSED_KEY, "1");
        } catch (_) {}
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
      el.onclick = () => {
        const qid = el.getAttribute("data-open-question");
        if (state.activeTab === "workbench" && state.graphView === "obsidian-galaxy") {
          handleGraphEntitySelection("question", qid);
          galaxyInstance?.focusNode(qid);
        } else {
          actions.openQuestionInWorkbench(qid);
        }
      };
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
        const pred = data.questionCases.find((q) => q.id === qid)?.prediction;
        if (pred) setStatusText(announcerEl, describeAnswer(idx, pred.answerIdx));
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
              searchQuery: state.searchQuery,
              audience: state.audience,
              masteredSet: state.masteredSet,
            });
          }
          showToast(`回答正确，「${cObj.name}」已标记为已掌握。`);
        } else if (cObj?.mcQuiz) {
          setStatusText(announcerEl, describeAnswer(idx, cObj.mcQuiz.answerIdx));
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
            searchQuery: state.searchQuery,
            audience: state.audience,
            masteredSet: state.masteredSet,
          });
        }
        refreshDrawerOnly();
        refreshDirectorySidebarOnly();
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

    // [data-open-sprout] and [data-open-custom-sprout] are handled above in bindDelegatedActions
  }

  function openCalculatorFromSearch(calcId) {
    state.activeCalculatorId = calcId;
    state._userPickedCalc = true;
    state.calcFamilyFilter = "ALL";
    state.searchQuery = "";
    trail.recordStep("calculator", calcId, "sandbox");
    state.activeTab = "sandbox";
    renderApp();
    setTimeout(() => {
      hostEl.querySelector("#calculators-suite-anchor")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  function bindGlobalSearch() {
    const input = hostEl.querySelector("#global-quick-search");
    const drop = hostEl.querySelector("#global-search-results");
    const clearBtn = hostEl.querySelector("#global-search-clear");
    const kbdEl = hostEl.querySelector("#global-search-kbd");
    if (!input || !drop) return;

    let activeIdx = -1;
    let currentItems = [];

    const syncClearBadge = () => {
      const hasVal = Boolean(input.value.trim());
      if (clearBtn) clearBtn.style.display = hasVal ? "" : "none";
      if (kbdEl) kbdEl.style.display = hasVal ? "none" : "";
    };

    const closeDropdown = () => {
      drop.style.display = "none";
      activeIdx = -1;
    };

    const highlightItem = (nextIdx) => {
      const rows = drop.querySelectorAll("[data-search-idx]");
      if (!rows.length) {
        activeIdx = -1;
        return;
      }
      activeIdx = ((nextIdx % rows.length) + rows.length) % rows.length;
      rows.forEach((row, idx) => {
        const on = idx === activeIdx;
        row.classList.toggle("is-highlighted", on);
        row.setAttribute("aria-selected", String(on));
        if (on && typeof row.scrollIntoView === "function") {
          row.scrollIntoView({ block: "nearest" });
        }
      });
    };

    const activateItem = (item) => {
      if (!item) return;
      closeDropdown();
      if (item.kind === "step") {
        selectAndTrackEntity("step", item.id);
        state._pendingExpandNodeId = item.id;
        state.activeTab = "workbench";
        state.searchQuery = "";
        renderApp();
      } else if (item.kind === "question") {
        state.searchQuery = "";
        actions.openQuestionInWorkbench(item.id);
      } else if (item.kind === "concept") {
        state.searchQuery = "";
        actions.openConceptInWorkbench(item.id);
      } else if (item.kind === "calculator") {
        openCalculatorFromSearch(item.id);
      }
    };

    const renderSearchResults = (rawQuery, openEvenIfEmpty = false) => {
      const q = rawQuery.trim().toLowerCase();
      state.searchQuery = rawQuery;
      syncClearBadge();

      if (mindMapInstance) {
        mindMapInstance.render(mindMapInstance.currentRoot, {
          mode: mindMapInstance.mode,
          selectedNodeId: state.selectedEntity?.id,
          projectedQuestion: state.projectedQuestionId
            ? data.questionCases.find((x) => x.id === state.projectedQuestionId)
            : null,
          searchQuery: q,
        });
      }
      if (galaxyInstance) galaxyInstance.updateConfig({ searchQuery: q });

      if (!q && !openEvenIfEmpty) {
        closeDropdown();
        return;
      }

      const matchedSteps = q
        ? data.experimentSteps
            .filter(
              (s) =>
                s.title.toLowerCase().includes(q) ||
                s.question.toLowerCase().includes(q) ||
                s.branch.toLowerCase().includes(q) ||
                s.id.toLowerCase().includes(q) ||
                (s.questionCaseId && s.questionCaseId.toLowerCase().includes(q))
            )
            .slice(0, 5)
        : data.experimentSteps.filter((s) => ["E01", "E07", "E08"].includes(s.id)).slice(0, 3);

      const matchedConcepts = q
        ? data.concepts
            .filter(
              (c) =>
                c.name.toLowerCase().includes(q) ||
                c.branch.toLowerCase().includes(q) ||
                (c.hs?.subtitle && c.hs.subtitle.toLowerCase().includes(q)) ||
                (c.aliases || []).some((a) => a.toLowerCase().includes(q))
            )
            .slice(0, 5)
        : data.concepts.filter((c) => ["birefringence", "malus", "brewster"].includes(c.id)).slice(0, 3);

      const matchedCalcs = q
        ? data.calculators
            .filter(
              (c) =>
                c.id.toLowerCase().includes(q) ||
                (c.code && c.code.toLowerCase().includes(q)) ||
                c.title.toLowerCase().includes(q) ||
                (c.hsTitle && c.hsTitle.toLowerCase().includes(q)) ||
                (c.family && c.family.toLowerCase().includes(q)) ||
                (c.desc && c.desc.toLowerCase().includes(q))
            )
            .slice(0, 4)
        : data.calculators.filter((c) => ["C02", "C04", "C06"].includes(c.id)).slice(0, 3);

      currentItems = [];
      let groupsHtml = "";

      if (matchedSteps.length) {
        const rows = matchedSteps
          .map((s) => {
            const idx = currentItems.length;
            currentItems.push({ kind: "step", id: s.id });
            return `
              <button type="button" role="option" aria-selected="false" class="bc-cmd-item" data-search-idx="${idx}">
                <span class="bc-cmd-code">${escapeHtml(s.id)}</span>
                <span class="bc-cmd-main">
                  <span class="bc-cmd-title">${escapeHtml(s.title)}</span>
                  <span class="bc-cmd-sub">${escapeHtml(s.branch)} · ${escapeHtml(s.question.slice(0, 28))}${s.question.length > 28 ? "…" : ""}</span>
                </span>
                <span class="bc-cmd-tag">实验</span>
              </button>
            `;
          })
          .join("");
        groupsHtml += `<div class="bc-cmd-group"><div class="bc-cmd-group-label">${q ? "实验步骤" : "常用实验入口"}</div>${rows}</div>`;
      }

      if (matchedConcepts.length) {
        const rows = matchedConcepts
          .map((c) => {
            const idx = currentItems.length;
            currentItems.push({ kind: "concept", id: c.id });
            return `
              <button type="button" role="option" aria-selected="false" class="bc-cmd-item" data-search-idx="${idx}">
                <span class="bc-cmd-dot" style="background:var(--pc-prussian)"></span>
                <span class="bc-cmd-main">
                  <span class="bc-cmd-title">${escapeHtml(c.name)}</span>
                  <span class="bc-cmd-sub">${escapeHtml(c.domain)} / ${escapeHtml(c.branch)}</span>
                </span>
                <span class="bc-cmd-tag">概念</span>
              </button>
            `;
          })
          .join("");
        groupsHtml += `<div class="bc-cmd-group"><div class="bc-cmd-group-label">${q ? "光学概念" : "核心概念"}</div>${rows}</div>`;
      }

      if (matchedCalcs.length) {
        const rows = matchedCalcs
          .map((c) => {
            const idx = currentItems.length;
            currentItems.push({ kind: "calculator", id: c.id });
            const title = state.audience === "beginner" && c.hsTitle ? c.hsTitle : c.title;
            return `
              <button type="button" role="option" aria-selected="false" class="bc-cmd-item" data-search-idx="${idx}">
                <span class="bc-cmd-code bc-cmd-code--amber">${escapeHtml(c.code || c.id)}</span>
                <span class="bc-cmd-main">
                  <span class="bc-cmd-title">${escapeHtml(title)}</span>
                  <span class="bc-cmd-sub">${escapeHtml(c.family)} · 定量模拟器</span>
                </span>
                <span class="bc-cmd-tag">模拟</span>
              </button>
            `;
          })
          .join("");
        groupsHtml += `<div class="bc-cmd-group"><div class="bc-cmd-group-label">${q ? "物理模拟器 (C01–C12)" : "常用模拟器"}</div>${rows}</div>`;
      }

      if (!currentItems.length) {
        drop.innerHTML = `
          <div class="bc-cmd-empty">没有找到与「${escapeHtml(rawQuery.trim())}」匹配的实验、概念或模拟器</div>
        `;
      } else {
        drop.innerHTML = `
          <div class="bc-cmd-scroll">${groupsHtml}</div>
          <div class="bc-cmd-footer">
            <span><kbd class="bc-kbd-sm">↑</kbd><kbd class="bc-kbd-sm">↓</kbd> 选择</span>
            <span><kbd class="bc-kbd-sm">↵</kbd> 打开</span>
            <span><kbd class="bc-kbd-sm">Esc</kbd> 关闭</span>
          </div>
        `;
      }

      drop.style.display = "block";
      if (currentItems.length > 0) highlightItem(0);

      drop.querySelectorAll("[data-search-idx]").forEach((el) => {
        el.onmouseenter = () => {
          highlightItem(Number(el.getAttribute("data-search-idx")));
        };
        el.onclick = () => {
          const idx = Number(el.getAttribute("data-search-idx"));
          activateItem(currentItems[idx]);
        };
      });
    };

    input.oninput = () => renderSearchResults(input.value, false);
    input.onfocus = () => renderSearchResults(input.value, true);
    input.onkeydown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (drop.style.display === "none") renderSearchResults(input.value, true);
        else highlightItem(activeIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (drop.style.display === "none") renderSearchResults(input.value, true);
        else highlightItem(activeIdx - 1);
      } else if (e.key === "Enter") {
        if (drop.style.display !== "none" && activeIdx >= 0 && currentItems[activeIdx]) {
          e.preventDefault();
          activateItem(currentItems[activeIdx]);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeDropdown();
        input.blur();
      }
    };

    clearBtn?.addEventListener("click", () => {
      input.value = "";
      state.searchQuery = "";
      syncClearBadge();
      renderSearchResults("", true);
      input.focus();
    });
  }

  function bindGlobalOverlayListeners() {
    if (globalListenersCleanup) {
      globalListenersCleanup();
      globalListenersCleanup = null;
    }

    const onKeyDown = (e) => {
      const target = e.target;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      // Cmd/Ctrl + K always focuses global search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const searchInput = hostEl.querySelector("#global-quick-search");
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      // "/" focuses global search when not typing in a field
      if (!isEditable && e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const searchInput = hostEl.querySelector("#global-quick-search");
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      // "?" toggles canvas legend & shortcut popover on Workbench
      if (!isEditable && e.key === "?" && state.activeTab === "workbench") {
        e.preventDefault();
        state.helpPopoverOpen = !state.helpPopoverOpen;
        const pop = hostEl.querySelector("#wb-help-popover");
        const trig = hostEl.querySelector("#wb-help-trigger");
        if (pop) pop.style.display = state.helpPopoverOpen ? "" : "none";
        if (trig) {
          trig.classList.toggle("is-active", state.helpPopoverOpen);
          trig.setAttribute("aria-expanded", String(state.helpPopoverOpen));
        }
        return;
      }

      // Escape dismisses open popovers and dropdowns
      if (e.key === "Escape") {
        let handled = false;
        const drop = hostEl.querySelector("#global-search-results");
        if (drop && drop.style.display && drop.style.display !== "none") {
          drop.style.display = "none";
          handled = true;
        }

        if (state.helpPopoverOpen) {
          state.helpPopoverOpen = false;
          const pop = hostEl.querySelector("#wb-help-popover");
          const trig = hostEl.querySelector("#wb-help-trigger");
          if (pop) pop.style.display = "none";
          if (trig) {
            trig.classList.remove("is-active");
            trig.setAttribute("aria-expanded", "false");
          }
          handled = true;
        }
        if (state.obsSettingsOpen) {
          state.obsSettingsOpen = false;
          const panel = hostEl.querySelector("#wb-obs-settings-panel");
          const trig = hostEl.querySelector("#wb-obs-settings-toggle");
          if (panel) panel.style.display = "none";
          if (trig) {
            trig.classList.remove("is-active");
            trig.setAttribute("aria-expanded", "false");
          }
          handled = true;
        }
        if (!handled && state.activeTab === "workbench" && hasActiveHighlightState()) {
          clearGraphHighlight();
          handled = true;
        }
        if (handled) e.preventDefault();
      }
    };

    const onDocumentClick = (e) => {
      const target = e.target;
      const searchWrap = hostEl.querySelector(".bc-search-wrap");
      const drop = hostEl.querySelector("#global-search-results");
      if (drop && drop.style.display !== "none" && searchWrap && !searchWrap.contains(target)) {
        drop.style.display = "none";
      }


      if (state.helpPopoverOpen) {
        const helpAnchor = hostEl.querySelector(".wb-help-anchor");
        if (helpAnchor && !helpAnchor.contains(target)) {
          state.helpPopoverOpen = false;
          const pop = hostEl.querySelector("#wb-help-popover");
          const trig = hostEl.querySelector("#wb-help-trigger");
          if (pop) pop.style.display = "none";
          if (trig) {
            trig.classList.remove("is-active");
            trig.setAttribute("aria-expanded", "false");
          }
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onDocumentClick);
    globalListenersCleanup = () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onDocumentClick);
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
            <option value="student_promoted_college" ${activeMockKey === "student_promoted_college" ? "selected" : ""}>学生 A：2024 注册高二 → 当前匹配本科定量版</option>
            <option value="student_highschool" ${activeMockKey === "student_highschool" ? "selected" : ""}>学生 B：2025 注册初三 → 当前匹配中学版</option>
            <option value="site_admin" ${activeMockKey === "site_admin" ? "selected" : ""}>教师管理员账号（显示「教师审阅」页）</option>
          </select>
        </div>
      </footer>
    `;
  }

  function renderApp() {
    const focused = captureFocus();
    cleanupEngines();
    state.visibleCustomSprouts = getVisibleCustomSprouts();

    if (state.activeTab === "admin" && !state.isAdmin) {
      state.activeTab = "workbench";
    }
    if (state.activeTab !== "workbench") {
      state.helpPopoverOpen = false;
    }

    hostEl.setAttribute("data-active-tab", state.activeTab);

    let mainHtml = "";
    if (state.activeTab === "workbench") mainHtml = renderWorkbenchTab();
    else if (state.activeTab === "sandbox") mainHtml = renderSandboxAndCalcTab(data, state);
    else if (state.activeTab === "growth") mainHtml = renderGrowthTab(data, state);
    else if (state.activeTab === "guide") mainHtml = renderStudentGuideTab(data, state);
    else if (state.activeTab === "admin") mainHtml = renderAdminReviewTab(data, state);

    hostEl.innerHTML = `
      ${renderTopHeader()}
      ${renderSubnav()}
      ${renderTrailSlotHtml()}
      <main>${mainHtml}</main>
      ${renderOfflineRoleTester()}
    `;
    hostEl.append(toastEl, announcerEl);
    bindTrailBarEvents();
    bindDelegatedActions(hostEl);
    bindGlobalSearch();
    bindGlobalOverlayListeners();
    syncStickyChromeMetrics();
    bindLevelTrackScroll();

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

  function bindWorkbenchResizer() {
    if (paneResizeCleanup) {
      paneResizeCleanup();
      paneResizeCleanup = null;
    }
    const shellEl = hostEl.querySelector(".wb-shell");
    const resizerEl = hostEl.querySelector("#wb-pane-resizer");
    if (!shellEl || !resizerEl) return;

    const clampWidth = (rawWidth) => {
      const shellWidth = shellEl.getBoundingClientRect().width;
      const sidebarWidth = state.dirCollapsed ? 0 : 248;
      const reservedLeft = sidebarWidth + 280;
      const maxAllowed =
        shellWidth > MIN_DRAWER_WIDTH + reservedLeft
          ? Math.min(MAX_DRAWER_WIDTH, Math.round(shellWidth - reservedLeft))
          : MAX_DRAWER_WIDTH;
      return Math.max(MIN_DRAWER_WIDTH, Math.min(maxAllowed, Math.round(rawWidth)));
    };

    const applyWidth = (w, persist = false) => {
      const clamped = clampWidth(w);
      state.drawerWidth = clamped;
      shellEl.style.setProperty("--wb-drawer-width", `${clamped}px`);
      resizerEl.setAttribute("aria-valuenow", String(clamped));
      if (galaxyInstance && typeof galaxyInstance._resize === "function") {
        galaxyInstance._resize();
      }
      if (persist) saveDrawerWidth();
    };

    let dragging = false;
    let startX = 0;
    let startWidth = state.drawerWidth;
    let prevBodyCursor = "";
    let prevUserSelect = "";

    const beginDrag = (clientX) => {
      dragging = true;
      startX = clientX;
      const drawerEl = shellEl.querySelector(".wb-drawer");
      const measured = drawerEl ? drawerEl.getBoundingClientRect().width : 0;
      startWidth = measured > 0 ? measured : state.drawerWidth;
      shellEl.classList.add("is-resizing");
      resizerEl.classList.add("is-active");
      prevBodyCursor = document.body.style.cursor;
      prevUserSelect = document.body.style.userSelect;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    };

    const moveDrag = (clientX) => {
      if (!dragging) return;
      const isRtl = typeof getComputedStyle === "function" && getComputedStyle(shellEl).direction === "rtl";
      const delta = isRtl ? clientX - startX : startX - clientX;
      applyWidth(startWidth + delta, false);
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      shellEl.classList.remove("is-resizing");
      resizerEl.classList.remove("is-active");
      document.body.style.cursor = prevBodyCursor;
      document.body.style.userSelect = prevUserSelect;
      saveDrawerWidth();
      if (galaxyInstance && typeof galaxyInstance._resize === "function") {
        galaxyInstance._resize();
      }
    };

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      beginDrag(e.clientX);
    };

    const onMouseMove = (e) => {
      moveDrag(e.clientX);
    };

    const onTouchStart = (e) => {
      if (!e.touches || e.touches.length === 0) return;
      beginDrag(e.touches[0].clientX);
    };

    const onTouchMove = (e) => {
      if (!dragging || !e.touches || e.touches.length === 0) return;
      e.preventDefault();
      moveDrag(e.touches[0].clientX);
    };

    const onDblClick = () => {
      applyWidth(DEFAULT_DRAWER_WIDTH, true);
      showToast("已恢复默认面板宽度");
    };

    const onKeyDown = (e) => {
      const isRtl = typeof getComputedStyle === "function" && getComputedStyle(shellEl).direction === "rtl";
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        applyWidth(state.drawerWidth + (isRtl ? -24 : 24), true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        applyWidth(state.drawerWidth + (isRtl ? 24 : -24), true);
      } else if (e.key === "Home" || e.key === "0") {
        e.preventDefault();
        applyWidth(DEFAULT_DRAWER_WIDTH, true);
      }
    };

    resizerEl.addEventListener("mousedown", onMouseDown);
    resizerEl.addEventListener("touchstart", onTouchStart, { passive: true });
    resizerEl.addEventListener("dblclick", onDblClick);
    resizerEl.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", endDrag);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", endDrag);

    paneResizeCleanup = () => {
      endDrag();
      resizerEl.removeEventListener("mousedown", onMouseDown);
      resizerEl.removeEventListener("touchstart", onTouchStart);
      resizerEl.removeEventListener("dblclick", onDblClick);
      resizerEl.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", endDrag);
    };
  }

    if (state.activeTab === "workbench") {
      mountWorkbenchEngines();
      bindWorkbenchResizer();
      bindDirectorySidebarEvents();

      hostEl.querySelector("#wb-dir-expand-btn")?.addEventListener("click", () => {
        toggleDirectoryCollapsed(false);
      });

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
        const nextSel =
          state.galaxyLocalOnly && !galaxyInstance?.selectedId
            ? "I4"
            : !state.galaxyLocalOnly && state.selectedEntity?.kind === "welcome"
            ? null
            : galaxyInstance?.selectedId;
        galaxyInstance?.updateConfig({
          localFocusOnly: state.galaxyLocalOnly,
          selectedId: nextSel,
        });
        galaxyInstance?.fitToScreen();
      });
      const syncObsPanelVisibility = () => {
        const panel = hostEl.querySelector("#wb-obs-settings-panel");
        const trig = hostEl.querySelector("#wb-obs-settings-toggle");
        if (panel) panel.style.display = state.obsSettingsOpen ? "" : "none";
        if (trig) {
          trig.classList.toggle("is-active", state.obsSettingsOpen);
          trig.setAttribute("aria-expanded", String(state.obsSettingsOpen));
        }
      };

      hostEl.querySelector("#wb-obs-settings-toggle")?.addEventListener("click", (e) => {
        e.stopPropagation();
        state.obsSettingsOpen = !state.obsSettingsOpen;
        syncObsPanelVisibility();
      });

      hostEl.querySelector("#wb-obs-close")?.addEventListener("click", () => {
        state.obsSettingsOpen = false;
        syncObsPanelVisibility();
      });

      hostEl.querySelector("#wb-obs-reset")?.addEventListener("click", () => {
        Object.assign(state, OBS_DEFAULTS);
        state.searchQuery = "";
        renderApp();
        showToast("已恢复图谱默认参数");
      });

      const triggerObsAnimate = () => {
        if (galaxyInstance) {
          galaxyInstance.replayAnimation();
          showToast("正在重新演化知识关联网络");
        }
      };
      hostEl.querySelector("#wb-obs-animate-quick")?.addEventListener("click", triggerObsAnimate);
      hostEl.querySelector("#wb-obs-animate-btn")?.addEventListener("click", triggerObsAnimate);

      hostEl.querySelectorAll("[data-obs-toggle-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const secKey = btn.getAttribute("data-obs-toggle-sec");
          state.obsOpenSections[secKey] = !state.obsOpenSections[secKey];
          const acc = btn.closest(".obs-accordion");
          const body = acc?.querySelector(".obs-accordion-body");
          const chev = btn.querySelector(".obs-chevron");
          const isOpen = state.obsOpenSections[secKey];
          acc?.classList.toggle("is-open", isOpen);
          btn.setAttribute("aria-expanded", String(isOpen));
          if (body) body.style.display = isOpen ? "" : "none";
          if (chev) chev.innerHTML = uiIcon(isOpen ? "chevronDown" : "chevronRight", 13);
        });
      });

      hostEl.querySelector("#wb-obs-filter-search")?.addEventListener("input", (e) => {
        const val = e.target.value;
        state.searchQuery = val;
        const globalInput = hostEl.querySelector("#global-quick-search");
        if (globalInput && globalInput.value !== val) globalInput.value = val;
        galaxyInstance?.updateConfig({ searchQuery: val });
      });

      hostEl.querySelector("#wb-obs-semantic")?.addEventListener("change", (e) => {
        state.galaxyShowSemantic = e.target.checked;
        galaxyInstance?.updateConfig({ showSemanticEdges: state.galaxyShowSemantic });
      });

      hostEl.querySelector("#wb-obs-sprouts")?.addEventListener("change", (e) => {
        state.obsShowSprouts = e.target.checked;
        galaxyInstance?.updateConfig({ showSprouts: state.obsShowSprouts });
      });

      hostEl.querySelector("#wb-obs-core-links")?.addEventListener("change", (e) => {
        state.galaxyMinStars = e.target.checked ? 2 : 1;
        galaxyInstance?.updateConfig({ minStars: state.galaxyMinStars });
      });

      hostEl.querySelector("#wb-obs-color-groups")?.addEventListener("change", (e) => {
        state.obsColorByGroup = e.target.checked;
        galaxyInstance?.updateConfig({ colorByGroup: state.obsColorByGroup });
      });

      hostEl.querySelectorAll("[data-obs-group]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const gKey = btn.getAttribute("data-obs-group");
          if (state.obsActiveGroup === gKey && !state.obsActiveSubgroup) {
            clearGraphHighlight();
          } else {
            selectDirectoryGroup(gKey);
          }
        });
      });

      hostEl.querySelector("#wb-obs-clear-group")?.addEventListener("click", () => {
        clearGraphHighlight({ fitView: true });
      });

      hostEl.querySelector("#wb-obs-arrows")?.addEventListener("change", (e) => {
        state.obsShowArrows = e.target.checked;
        galaxyInstance?.updateConfig({ showArrows: state.obsShowArrows });
      });

      const bindObsSlider = (id, stateKey, configKey, formatFn) => {
        const input = hostEl.querySelector(`#${id}`);
        if (!input) return;
        const valEl = hostEl.querySelector(`[data-obs-val-for="${id}"]`);
        const bubbleEl = hostEl.querySelector(`[data-obs-bubble-for="${id}"]`);

        const positionBubble = () => {
          const min = Number(input.min);
          const max = Number(input.max);
          const cur = Number(input.value);
          const pct = max > min ? ((cur - min) / (max - min)) * 100 : 0;
          if (bubbleEl) {
            bubbleEl.style.left = `calc(${pct}% + ${8 - pct * 0.16}px)`;
          }
        };
        positionBubble();

        input.addEventListener("input", () => {
          const num = Number(input.value);
          state[stateKey] = num;
          const formatted = formatFn(num);
          if (valEl) valEl.textContent = formatted;
          if (bubbleEl) bubbleEl.textContent = formatted;
          positionBubble();
          galaxyInstance?.updateConfig({ [configKey]: num });
        });
      };

      bindObsSlider("wb-obs-text-fade", "obsTextFade", "textFadeThreshold", (v) => v.toFixed(1));
      bindObsSlider("wb-obs-node-size", "obsNodeSize", "nodeSizeScale", (v) => v.toFixed(2));
      bindObsSlider("wb-obs-link-thickness", "obsLinkThickness", "linkThickness", (v) => v.toFixed(2));
      bindObsSlider("wb-obs-center-force", "obsCenterForce", "centerForce", (v) => v.toFixed(2));
      bindObsSlider("wb-obs-repel-force", "obsRepelForce", "repelForce", (v) => v.toFixed(2));
      bindObsSlider("wb-obs-link-force", "obsLinkForce", "linkForce", (v) => v.toFixed(2));
      bindObsSlider("wb-obs-link-distance", "obsLinkDistance", "linkDistance", (v) => String(Math.round(v)));
      hostEl.querySelector("#wb-help-trigger")?.addEventListener("click", (e) => {
        e.stopPropagation();
        state.helpPopoverOpen = !state.helpPopoverOpen;
        const pop = hostEl.querySelector("#wb-help-popover");
        const trig = hostEl.querySelector("#wb-help-trigger");
        if (pop) pop.style.display = state.helpPopoverOpen ? "" : "none";
        if (trig) {
          trig.classList.toggle("is-active", state.helpPopoverOpen);
          trig.setAttribute("aria-expanded", String(state.helpPopoverOpen));
        }
      });
      hostEl.querySelector("#wb-help-close")?.addEventListener("click", () => {
        state.helpPopoverOpen = false;
        const pop = hostEl.querySelector("#wb-help-popover");
        const trig = hostEl.querySelector("#wb-help-trigger");
        if (pop) pop.style.display = "none";
        if (trig) {
          trig.classList.remove("is-active");
          trig.setAttribute("aria-expanded", "false");
        }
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
        hostEl.querySelector("#sp-author").value = "高一同学";
        hostEl.querySelector("#sp-title").value = "糖水让激光束弯成螺旋轨迹的测量";
        hostEl.querySelector("#sp-trigger").value = "激光进入长糖水管后从侧面看到一节亮一节暗，推测光线在糖水中沿螺旋轨迹弯曲前进";
        hostEl.querySelector("#sp-question").value = "猜想糖分子使光线弯曲成螺旋轨迹，计划用手机对侧面拍照测量螺旋半径。";
        hostEl.querySelector("#sp-path").value = "用手机直接对糖水管侧面拍照";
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
            ? "已保存至实验树，并附上物理核查提示"
            : "已保存至我的实验树"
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
        a.download = `我的实验提案_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        showToast("已导出实验提案 JSON 文件");
      });

      hostEl.querySelector("#sp-clear-all")?.addEventListener("click", () => {
        state.customSprouts = [];
        saveSprouts();
        renderApp();
        showToast("已清空本地记录");
      });

      hostEl.querySelectorAll("[data-sync-vlab]").forEach((b) => {
        b.onclick = () => {
          const sp = state.customSprouts.find((x) => x.id === b.getAttribute("data-sync-vlab"));
          if (sp && options.onPublishToVirtualLab) {
            options.onPublishToVirtualLab(sp);
          } else {
            window.open(`${mediaBaseUrl}/lab/explore`, "_blank", "noopener");
            showToast("已打开虚拟课题组");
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
        showToast("已加载示例课件并更新图谱");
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
        const newPatch = buildZeroClickPatchFromUploadedFile(baseRawData, f.name, snippet, "课程教师");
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
        showToast(`已导入《${f.name}》并更新图谱`);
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
          showToast(`已撤回导入记录 (${pid})`);
        });
      });

      hostEl.querySelectorAll("[data-approve-sprout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-approve-sprout");
          const sp = state.customSprouts.find((x) => x.id === sid);
          if (sp) {
            sp.visibilityStatus = "approved_public";
            sp.teacherFeedback = "";
            saveSprouts();
            renderApp();
            showToast(`已批准公开「${sp.title}」`);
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
              "建议先核对关联概念，并补充单变量对照方案后再提交公开。";
            saveSprouts();
            renderApp();
            showToast("已附反馈退回");
          }
        });
      });

      hostEl.querySelectorAll("[data-delete-sprout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-delete-sprout");
          state.customSprouts = state.customSprouts.filter((x) => x.id !== sid);
          saveSprouts();
          renderApp();
          showToast("已删除该条提交");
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
        showToast("已撤回全部示例导入，恢复初始图谱");
      });
    }

    restoreFocus(focused);
    syncDetailSheet();
  }

  let stickyObserverCleanup = null;

  function syncStickyChromeMetrics() {
    if (stickyObserverCleanup) {
      stickyObserverCleanup();
      stickyObserverCleanup = null;
    }
    const updateMetrics = () => {
      const siteHeader = !standalone ? document.querySelector("header") : hostEl.querySelector(".pc-topbar");
      const subnavEl = hostEl.querySelector(".bc-subnav");
      const headerH = siteHeader ? Math.round(siteHeader.getBoundingClientRect().height) : 0;
      const subnavH = subnavEl ? Math.round(subnavEl.getBoundingClientRect().height) : 58;
      if (headerH > 0) {
        hostEl.style.setProperty("--bc-header-h", `${headerH}px`);
      }
      const totalSticky = Math.max(58, (standalone ? headerH : headerH || 65) + subnavH);
      hostEl.style.setProperty("--bc-sticky-offset", `${totalSticky}px`);
      if (document.documentElement) {
        document.documentElement.style.setProperty("--bc-sticky-offset", `${totalSticky + 12}px`);
      }
    };
    updateMetrics();
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => updateMetrics());
      const siteHeader = !standalone ? document.querySelector("header") : hostEl.querySelector(".pc-topbar");
      const subnavEl = hostEl.querySelector(".bc-subnav");
      if (siteHeader) ro.observe(siteHeader);
      if (subnavEl) ro.observe(subnavEl);
      stickyObserverCleanup = () => ro.disconnect();
    } else {
      window.addEventListener("resize", updateMetrics);
      stickyObserverCleanup = () => window.removeEventListener("resize", updateMetrics);
    }
  }

  function bindLevelTrackScroll() {
    const track = hostEl.querySelector("#br-level-track");
    const wrap = hostEl.querySelector(".br-level-track-wrap");
    if (!track || !wrap) return;
    const prevBtn = hostEl.querySelector('[data-level-scroll="prev"]');
    const nextBtn = hostEl.querySelector('[data-level-scroll="next"]');
    const syncEdges = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const pos = Math.abs(track.scrollLeft);
      const canPrev = pos > 4;
      const canNext = maxScroll - pos > 4;
      wrap.setAttribute("data-can-prev", String(canPrev));
      wrap.setAttribute("data-can-next", String(canNext));
      if (prevBtn) prevBtn.disabled = !canPrev;
      if (nextBtn) nextBtn.disabled = !canNext;
    };
    const scrollByStep = (dir) => {
      const isRtl = typeof getComputedStyle === "function" && getComputedStyle(track).direction === "rtl";
      const step = Math.max(240, Math.round(track.clientWidth * 0.72));
      const signed = (isRtl ? -dir : dir) * step;
      if (typeof track.scrollBy === "function") {
        track.scrollBy({ left: signed, behavior: "smooth" });
      } else {
        track.scrollLeft += signed;
      }
    };
    prevBtn?.addEventListener("click", () => scrollByStep(-1));
    nextBtn?.addEventListener("click", () => scrollByStep(1));
    track.addEventListener("scroll", syncEdges, { passive: true });
    syncEdges();
  }

  renderApp();

  // Fetch any newly uploaded course patches from server on startup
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
      if (trailDockResizeCleanup) {
        trailDockResizeCleanup();
        trailDockResizeCleanup = null;
      }
      if (paneResizeCleanup) {
        paneResizeCleanup();
        paneResizeCleanup = null;
      }
      if (stickyObserverCleanup) {
        stickyObserverCleanup();
        stickyObserverCleanup = null;
      }
      if (document.documentElement) {
        document.documentElement.style.removeProperty("--bc-sticky-offset");
      }
      if (globalListenersCleanup) {
        globalListenersCleanup();
        globalListenersCleanup = null;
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
