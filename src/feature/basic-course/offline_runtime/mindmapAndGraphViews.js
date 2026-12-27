// ============================================================================
// High-Contrast, Collision-Free Obsidian Graph + Default-Collapsed Mind-Maps V2.2
// - Obsidian Galaxy is now organized into 6 spacious thematic regions with
//   bounding-box label anti-collision so ZERO text overlaps on default load!
// - Mind-Maps start cleanly collapsed at top trunks with unmistakable "+展开" pills
// ============================================================================

import { BRANCH_COLORS, UNIT_COLORS, escapeHtml } from "./mathAndHelpers.js";

const LEGACY_ACCENT_MAP = {
  "#e9c46a": "#b87c14",
  "#f4a261": "#b86b24",
  "#e76f51": "#b4432a",
  "#2a9d8f": "#1d6b63",
  "#264653": "#1a3a3a",
  "#1e4250": "#1a3a3a",
  "#2563eb": "#1f4e79",
  "#dc2626": "#b4432a",
  "#059669": "#1f7a4c",
  "#d97706": "#b87c14",
};

function normalizeAccent(color, fallback = "#1a3a3a") {
  if (!color) return fallback;
  const key = String(color).trim().toLowerCase();
  return LEGACY_ACCENT_MAP[key] || color;
}

function countAllDescendants(node) {
  if (!node.children || node.children.length === 0) return 0;
  let total = 0;
  for (const ch of node.children) {
    if (
      ch.nodeType === "concept" ||
      ch.nodeType === "exp-step" ||
      ch.nodeType === "exp-sprout" ||
      ch.nodeType === "exp-custom-sprout"
    ) {
      total += 1;
    }
    total += countAllDescendants(ch);
  }
  return total || node.children.length;
}

export function buildLiveExpTree(baseTree, customSprouts = [], familyFilter = "ALL", audience = "undergrad") {
  const clone = JSON.parse(JSON.stringify(baseTree));
  clone.name = audience === "beginner" ? "偏振实验探索树（中学骨架）" : "偏振实验学习树";
  clone.subtitle =
    audience === "beginner"
      ? "5 大实验主线 + 1 条科研选学"
      : "点击节点查看详情，右侧按钮展开分支";
  if (familyFilter !== "ALL") {
    clone.children = clone.children.filter(
      (ch) => ch.branchKey === familyFilter || (familyFilter === "冰洲石" && ch.id === "E00")
    );
  }
  const attachSprouts = (node) => {
    if (node.stepId) {
      for (const sp of customSprouts) {
        if (sp.parentStepId === node.stepId) {
          const isPublic = sp.visibilityStatus === "approved_public";
          const isReturned = sp.visibilityStatus === "returned_with_feedback";
          node.children = node.children || [];
          node.children.push({
            id: sp.id,
            name: `${isPublic ? "精选 · " : isReturned ? "待改 · " : "私有 · "}${sp.title}`,
            subtitle: isPublic ? `全站公开探究 · ${sp.researchQuestion}` : `仅本人可见 · ${sp.researchQuestion}`,
            edgeReason: isPublic ? "经教师审核公开的学生探究分支" : "学生个人私有猜想（未公开）",
            status: isPublic ? "公开探究分支" : "私有待验草稿",
            nodeType: "exp-custom-sprout",
            color: isPublic ? "#1f7a4c" : isReturned ? "#b33d3d" : "#1f4e79",
            customSproutId: sp.id,
            children: [],
          });
        }
      }
    }
    if (node.children) node.children.forEach(attachSprouts);
  };
  attachSprouts(clone);
  return clone;
}

// Touch contacts jitter, so a tap may drift this far before it counts as a drag.
const TOUCH_TAP_SLOP = 8;
// Radius that gives a 44px touch target around small graph nodes.
const TOUCH_HIT_RADIUS = 22;

function pinchGeometry(pointers, rect) {
  const [a, b] = [...pointers.values()];
  return {
    midX: (a.x + b.x) / 2 - rect.left,
    midY: (a.y + b.y) / 2 - rect.top,
    dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
  };
}

function startPinch(pointers, rect, view) {
  const { midX, midY, dist } = pinchGeometry(pointers, rect);
  return { dist, scale: view.scale, worldX: (midX - view.tx) / view.scale, worldY: (midY - view.ty) / view.scale };
}

// Zooms with two fingers while keeping the point under their midpoint fixed.
function applyPinch(pinch, pointers, rect, view, minScale, maxScale) {
  const { midX, midY, dist } = pinchGeometry(pointers, rect);
  view.scale = Math.max(minScale, Math.min(maxScale, (pinch.scale * dist) / pinch.dist));
  view.tx = midX - pinch.worldX * view.scale;
  view.ty = midY - pinch.worldY * view.scale;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export class MindMapEngine {
  constructor(viewportEl, options) {
    this.viewportEl = viewportEl;
    this.options = options;
    this.collapsedIds = new Set();
    this.scale = 1.0;
    this.tx = 40;
    this.ty = 40;
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };
    this.currentRoot = null;
    this.mode = "exp-mindmap";
    this.selectedNodeId = null;
    this.projectedQuestion = null;
    this.searchQuery = "";

    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.svg.setAttribute("width", "100%");
    this.svg.setAttribute("height", "100%");
    this.svg.style.display = "block";
    this.gRoot = document.createElementNS("http://www.w3.org/2000/svg", "g");
    this.svg.appendChild(this.gRoot);
    this.viewportEl.innerHTML = "";
    this.viewportEl.appendChild(this.svg);

    this._bindEvents();
  }

  _bindEvents() {
    this._pointers = new Map();
    this._pinch = null;
    this.svg.addEventListener("pointerdown", (e) => {
      const onCard = Boolean(e.target.closest("[data-mm-interactive='1']"));
      // Cards fill most of a phone screen, so touch may pan from them; a drag never fires their click.
      if (e.pointerType === "mouse" && onCard) return;
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pointers.size === 2) {
        this.isPanning = false;
        this._pinch = startPinch(this._pointers, this.svg.getBoundingClientRect(), this);
        return;
      }
      this.isPanning = true;
      this._panOnCard = onCard;
      this._panOrigin = { x: e.clientX, y: e.clientY };
      this._panMoved = false;
      this.panStart = { x: e.clientX - this.tx, y: e.clientY - this.ty };
    });
    this._onWinMove = (e) => {
      if (this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pinch) {
        applyPinch(this._pinch, this._pointers, this.svg.getBoundingClientRect(), this, 0.32, 2.2);
        this._applyTransform();
        return;
      }
      if (!this.isPanning) return;
      if (this._panOrigin && Math.hypot(e.clientX - this._panOrigin.x, e.clientY - this._panOrigin.y) > 5) {
        this._panMoved = true;
      }
      this.tx = e.clientX - this.panStart.x;
      this.ty = e.clientY - this.panStart.y;
      this._applyTransform();
    };
    this._onWinUp = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pinch) {
        if (this._pointers.size < 2) this._pinch = null;
        this.isPanning = false;
        return;
      }
      if (
        e.type === "pointerup" &&
        this.isPanning &&
        !this._panMoved &&
        !this._panOnCard &&
        (this.selectedNodeId || this.projectedQuestion)
      ) {
        if (this.options.onClearHighlight) {
          this.options.onClearHighlight();
        }
      }
      this.isPanning = false;
      this._panMoved = false;
    };
    window.addEventListener("pointermove", this._onWinMove);
    window.addEventListener("pointerup", this._onWinUp);
    window.addEventListener("pointercancel", this._onWinUp);

    this.svg.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = this.svg.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        const nextScale = Math.max(0.32, Math.min(2.2, this.scale * factor));
        this.tx = mx - ((mx - this.tx) / this.scale) * nextScale;
        this.ty = my - ((my - this.ty) / this.scale) * nextScale;
        this.scale = nextScale;
        this._applyTransform();
      },
      { passive: false }
    );
  }

  destroy() {
    window.removeEventListener("pointermove", this._onWinMove);
    window.removeEventListener("pointerup", this._onWinUp);
    window.removeEventListener("pointercancel", this._onWinUp);
  }

  _applyTransform() {
    this.gRoot.setAttribute(
      "transform",
      `translate(${this.tx.toFixed(1)}, ${this.ty.toFixed(1)}) scale(${this.scale.toFixed(3)})`
    );
    if (this.options.onZoomChange) {
      this.options.onZoomChange(Math.round(this.scale * 100));
    }
  }

  setCollapsedToDepth(root, maxDepth) {
    this.collapsedIds.clear();
    const walk = (n, depth) => {
      if (n.children && n.children.length > 0) {
        if (depth >= maxDepth) {
          this.collapsedIds.add(n.id);
        }
        n.children.forEach((c) => walk(c, depth + 1));
      }
    };
    walk(root, 0);
  }

  expandPathToNode(root, targetId) {
    const walk = (n) => {
      if (
        n.id === targetId ||
        n.stepId === targetId ||
        n.questionCaseId === targetId ||
        n.growthId === targetId ||
        n.customSproutId === targetId
      ) {
        return true;
      }
      let found = false;
      for (const ch of n.children || []) {
        if (walk(ch)) found = true;
      }
      if (found) this.collapsedIds.delete(n.id);
      return found;
    };
    walk(root);
  }

  expandForSpotlight(root, activeLeafIds) {
    const hasMatch = (n) => {
      let hit = activeLeafIds.has(n.id);
      for (const ch of n.children || []) {
        if (hasMatch(ch)) hit = true;
      }
      if (hit) this.collapsedIds.delete(n.id);
      else if (n.level >= 2 && n.children && n.children.length > 0) this.collapsedIds.add(n.id);
      return hit;
    };
    hasMatch(root);
  }

  zoomBy(factor) {
    const rect = this.viewportEl.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const next = Math.max(0.32, Math.min(2.2, this.scale * factor));
    this.tx = cx - ((cx - this.tx) / this.scale) * next;
    this.ty = cy - ((cy - this.ty) / this.scale) * next;
    this.scale = next;
    this._applyTransform();
  }

  fitToScreen(focusNodeId = null) {
    if (!this._lastBounds) return;
    const rect = this.viewportEl.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;
    const padX = 34;
    const padY = 56;
    const bw = Math.max(260, this._lastBounds.maxX - this._lastBounds.minX);
    const bh = Math.max(220, this._lastBounds.maxY - this._lastBounds.minY);
    const sx = (rect.width - padX * 2) / bw;
    const sy = (rect.height - padY * 2) / bh;

    // CRITICAL: Enforce a large readable minimum scale so tree text NEVER shrinks into tiny unreadable font!
    const isNarrowSplit = rect.width < 620;
    const minReadableScale = isNarrowSplit ? 0.74 : 0.86;
    this.scale = Math.max(minReadableScale, Math.min(1.08, Math.min(sx, sy)));

    // If a specific node is targeted (or tree exceeds viewport at readable scale), center smoothly on that node/top-left!
    let targetItem =
      (focusNodeId && this._nodePosMap && this._nodePosMap.get(focusNodeId)) ||
      (this.selectedNodeId && this._nodePosMap && this._nodePosMap.get(this.selectedNodeId)) ||
      null;
    if (!targetItem && this.projectedQuestion && this._nodePosMap) {
      for (const lk of this.projectedQuestion.links || []) {
        if (this._nodePosMap.has(lk.knowledge)) {
          targetItem = this._nodePosMap.get(lk.knowledge);
          break;
        }
      }
    }

    if (targetItem && (bw * this.scale > rect.width - padX || bh * this.scale > rect.height - padY)) {
      this.tx = Math.min(
        padX - this._lastBounds.minX * this.scale,
        Math.max(rect.width - this._lastBounds.maxX * this.scale - padX, rect.width * 0.45 - (targetItem.x + targetItem.w / 2) * this.scale)
      );
      this.ty = Math.min(
        padY - this._lastBounds.minY * this.scale,
        Math.max(rect.height - this._lastBounds.maxY * this.scale - padY, rect.height * 0.5 - targetItem.y * this.scale)
      );
    } else {
      this.tx = Math.max(26, (rect.width - bw * this.scale) / 2 - this._lastBounds.minX * this.scale);
      this.ty = Math.max(padY, (rect.height - bh * this.scale) / 2 - this._lastBounds.minY * this.scale);
    }
    this._applyTransform();
  }

  fitOverviewBirdseye() {
    if (!this._lastBounds) return;
    const rect = this.viewportEl.getBoundingClientRect();
    const padX = 34;
    const padY = 56;
    const bw = Math.max(260, this._lastBounds.maxX - this._lastBounds.minX);
    const bh = Math.max(220, this._lastBounds.maxY - this._lastBounds.minY);
    const sx = (rect.width - padX * 2) / bw;
    const sy = (rect.height - padY * 2) / bh;
    this.scale = Math.max(0.42, Math.min(1.06, Math.min(sx, sy)));
    this.tx = Math.max(26, (rect.width - bw * this.scale) / 2 - this._lastBounds.minX * this.scale);
    this.ty = Math.max(padY, (rect.height - bh * this.scale) / 2 - this._lastBounds.minY * this.scale);
    this._applyTransform();
  }

  render(root, config = {}) {
    this.currentRoot = root;
    this.mode = config.mode || this.mode;
    this.selectedNodeId = config.selectedNodeId ?? this.selectedNodeId;
    this.projectedQuestion = config.projectedQuestion ?? null;
    this.searchQuery = (config.searchQuery || "").trim().toLowerCase();
    this.audience = config.audience || "undergrad";
    this.masteredSet = config.masteredSet || new Set();
    const isBeginner = this.audience === "beginner";

    const starByConcept = new Map();
    const ancestorLit = new Set();
    if (this.mode === "kg-mindmap" && this.projectedQuestion) {
      for (const lk of this.projectedQuestion.links || []) {
        starByConcept.set(lk.knowledge, lk);
      }
      const markAncestors = (n) => {
        let any = starByConcept.has(n.id);
        for (const ch of n.children || []) {
          if (markAncestors(ch)) any = true;
        }
        if (any) ancestorLit.add(n.id);
        return any;
      };
      markAncestors(root);
    }

    const STEP_X = this.mode === "kg-mindmap" ? 342 : 368;
    const NODE_W = this.mode === "kg-mindmap" ? [258, 250, 264, 264, 276] : [278, 294, 290, 290, 290];
    const ROW_GAP = this.mode === "kg-mindmap" ? 78 : 94;

    let leafCursor = 0;
    const layoutNodes = [];
    const layoutEdges = [];
    const nodePosById = new Map();

    const assignLayout = (node, depth, parentLayout) => {
      const w = NODE_W[Math.min(depth, NODE_W.length - 1)];
      const h = this.mode === "kg-mindmap" ? (depth === 0 ? 78 : 64) : depth === 0 ? 82 : 74;
      const x = depth * STEP_X;
      const isCollapsed = this.collapsedIds.has(node.id);
      const visibleChildren = !isCollapsed && node.children ? node.children : [];

      const item = {
        node,
        depth,
        x,
        y: 0,
        w,
        h,
        isCollapsed,
        totalChildren: node.children ? node.children.length : 0,
        descendantCount: countAllDescendants(node),
      };
      layoutNodes.push(item);

      let y = 0;
      if (visibleChildren.length === 0) {
        y = leafCursor * ROW_GAP;
        leafCursor += 1;
      } else {
        const childYs = visibleChildren.map((ch) => assignLayout(ch, depth + 1, item));
        y = (childYs[0] + childYs[childYs.length - 1]) / 2;
      }
      item.y = y;
      nodePosById.set(node.id, item);
      if (node.stepId && !nodePosById.has(node.stepId)) nodePosById.set(node.stepId, item);
      if (node.questionCaseId && !nodePosById.has(node.questionCaseId)) nodePosById.set(node.questionCaseId, item);
      if (node.growthId && !nodePosById.has(node.growthId)) nodePosById.set(node.growthId, item);
      if (node.customSproutId && !nodePosById.has(node.customSproutId)) nodePosById.set(node.customSproutId, item);

      if (parentLayout) {
        layoutEdges.push({ source: parentLayout, target: item });
      }
      return y;
    };

    assignLayout(root, 0, null);
    this._nodePosMap = nodePosById;

    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const it of layoutNodes) {
      const extraRight = it.totalChildren > 0 ? 76 : 24;
      minX = Math.min(minX, it.x);
      minY = Math.min(minY, it.y - it.h / 2);
      maxX = Math.max(maxX, it.x + it.w + extraRight);
      maxY = Math.max(maxY, it.y + it.h / 2);
    }
    this._lastBounds = { minX, minY, maxX, maxY };

    const parts = [];
    parts.push(`
      <defs>
        <marker id="mm-loop-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#b4432a" />
        </marker>
        <style>
          .mm-card-group:hover rect.mm-card-main {
            stroke: ${"#1a3a3a"} !important;
            stroke-width: 2px !important;
          }
          .mm-toggle-pill:hover rect {
            filter: brightness(1.06);
          }
        </style>
      </defs>
    `);

    for (const ed of layoutEdges) {
      const sx = ed.source.x + ed.source.w + (ed.source.totalChildren > 0 ? 44 : 0);
      const sy = ed.source.y;
      const tx = ed.target.x;
      const ty = ed.target.y;
      const cx1 = sx + (tx - sx) * 0.46;
      const cx2 = sx + (tx - sx) * 0.54;

      const tNode = ed.target.node;
      const isSprout = tNode.nodeType === "exp-sprout" || tNode.nodeType === "exp-custom-sprout";
      const inSpotlight = this.projectedQuestion ? ancestorLit.has(tNode.id) : true;
      const starInfo = starByConcept.get(tNode.id);

      let stroke = normalizeAccent(tNode.color || BRANCH_COLORS[tNode.branch || tNode.name], "#a8a08e");
      let strokeWidth = ed.target.depth === 1 ? 1.85 : 1.4;
      let opacity = inSpotlight ? (0.65) : 0.25;

      if (starInfo) {
        stroke = starInfo.stars === 3 ? "#b87c14" : starInfo.stars === 2 ? "#1d6b63" : "#6b4c9a";
        strokeWidth = starInfo.stars === 3 ? 2.5 : 1.9;
        opacity = 0.95;
      }

      parts.push(
        `<path d="M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ty}, ${tx} ${ty}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-opacity="${opacity}" ${
          isSprout ? 'stroke-dasharray="6 4"' : ""
        } /><circle cx="${tx}" cy="${ty}" r="2.6" fill="${stroke}" fill-opacity="${Math.min(1, opacity + 0.15)}" />`
      );
    }

    if (this.mode === "exp-mindmap" && nodePosById.has("E12") && nodePosById.has("E08")) {
      const n12 = nodePosById.get("E12");
      const n08 = nodePosById.get("E08");
      const sx = n12.x + n12.w * 0.5;
      const sy = n12.y + n12.h / 2;
      const tx = n08.x + n08.w * 0.5;
      const ty = n08.y + n08.h / 2;
      const dropY = Math.max(sy, ty) + 60;
      parts.push(`
        <path d="M ${sx} ${sy} C ${sx} ${dropY}, ${tx} ${dropY}, ${tx} ${ty + 5}"
              fill="none" stroke="#b4432a" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#mm-loop-arrow)" />
        <g transform="translate(${(sx + tx) / 2 - 122}, ${dropY - 13})">
          <rect width="244" height="24" rx="12" fill="${"#fdf3ef"}" stroke="#b4432a" stroke-width="1.2" />
          <text x="122" y="15.5" text-anchor="middle" font-size="11.5" font-weight="600" fill="${"#8f311c"}">
            ↺ 装置升级反哺：快门改造后重测余晖
          </text>
        </g>
      `);
    }

    for (const it of layoutNodes) {
      const n = it.node;
      const topY = it.y - it.h / 2;
      const isSelected =
        this.selectedNodeId === n.id ||
        (n.stepId && this.selectedNodeId === n.stepId) ||
        (n.questionCaseId && this.selectedNodeId === n.questionCaseId);

      const starInfo = starByConcept.get(n.id);
      const inSpotlight = this.projectedQuestion ? ancestorLit.has(n.id) : true;
      const matchesSearch =
        !this.searchQuery ||
        n.name.toLowerCase().includes(this.searchQuery) ||
        (n.subtitle && n.subtitle.toLowerCase().includes(this.searchQuery));

      const accent = normalizeAccent(
        n.color ||
          BRANCH_COLORS[n.branch || n.name] ||
          (n.domain === "物理学" ? "#1a3a3a" : n.domain === "实验测量与工程" ? "#b87c14" : "#1f7a4c")
      );

      const isRoot = it.depth === 0;
      const isSprout = n.nodeType === "exp-sprout" || n.nodeType === "exp-custom-sprout";
      const isSteppingStone = isBeginner && !isRoot && n.isCoreHs === false;
      const isMastered =
        this.masteredSet.has(n.id) ||
        (n.stepId && this.masteredSet.has(n.stepId)) ||
        (n.questionCaseId && this.masteredSet.has(n.questionCaseId));

      const baseOpacity = !matchesSearch ? 0.45 : !inSpotlight ? 0.72 : isSteppingStone && !isSelected ? 0.74 : 1.0;

      let bgFill = isRoot ? "#111111" : isSteppingStone ? "#f7f7f7" : "#ffffff";
      let textFill = isRoot ? "#ffffff" : isSteppingStone ? "#6e6e73" : "#111111";
      let subFill = isRoot ? "rgba(255,255,255,0.75)" : isSteppingStone ? "#8e8e93" : "#6e6e73";
      let strokeColor = isSelected
        ? "#b4432a"
        : starInfo
        ? starInfo.stars === 3
          ? "#b87c14"
          : "#1d6b63"
        : isMastered
        ? "#1f7a4c"
        : isSprout
        ? "#1f7a4c"
        : isSteppingStone
        ? "#d3ccbd"
        : "#dcd5c5";
      let strokeW = isSelected ? 2.2 : starInfo ? 2.0 : isMastered ? 1.8 : 1.15;

      if (starInfo) {
        bgFill = starInfo.stars === 3 ? "#fef9ee" : "#eff7f5";
      } else if (isSelected && !isRoot) {
        bgFill = "#fdf4f2";
      } else if (isMastered && !isRoot) {
        bgFill = "#f1f9f4";
      }

      const rawDisplayName =
        isRoot && this.mode === "kg-mindmap" && isBeginner
          ? "中学偏振知识骨架"
          : n.name;
      const titleClipped = rawDisplayName.length > 14 ? rawDisplayName.slice(0, 13) + "…" : rawDisplayName;

      let subText = "";
      if (isRoot && this.mode === "kg-mindmap" && isBeginner) {
        subText = "30 个核心必学 + 36 个大学选学台阶";
      } else if (this.mode === "kg-mindmap" && n.nodeType === "concept") {
        if (isBeginner && n.hsSubtitle) {
          subText = isSteppingStone ? `选学 · ${n.hsSubtitle}` : n.hsSubtitle;
        } else {
          subText = `点击查看详解${n.calculatorId ? " · 含模拟" : ""}`;
        }
      } else if (this.mode === "kg-mindmap" && it.totalChildren > 0 && isBeginner && n.hsCoreCount !== undefined) {
        subText =
          n.hsCoreCount > 0
            ? `中学核心 ${n.hsCoreCount} 项 · 共 ${it.descendantCount} 项`
            : `大学选学进阶 · 共 ${it.descendantCount} 项`;
      } else if (n.subtitle) {
        subText = n.subtitle.length > 18 ? n.subtitle.slice(0, 17) + "…" : n.subtitle;
      } else if (it.totalChildren > 0) {
        subText = `内含 ${it.descendantCount} 个条目`;
      } else {
        subText = "点击查看详情";
      }
      if (subText.length > 19) subText = subText.slice(0, 18) + "…";

      parts.push(`
        <g transform="translate(${it.x}, ${topY})" opacity="${baseOpacity}">
          ${
            isSelected || (starInfo && starInfo.stars === 3)
              ? `<rect x="-4" y="-4" width="${it.w + 8}" height="${it.h + 8}" rx="15" fill="${
                  isSelected ? "rgba(180,67,42,0.12)" : "rgba(184,124,20,0.14)"
                }" />`
              : ""
          }
          <rect x="0" y="1.5" width="${it.w}" height="${it.h}" rx="10" fill="${"rgba(10,10,10,0.032)"}" />

          <g class="mm-card-group" data-mm-interactive="1" data-node-click="${escapeHtml(n.id)}" style="cursor:pointer">
            <rect class="mm-card-main" width="${it.w}" height="${it.h}" rx="10" fill="${bgFill}" stroke="${strokeColor}" stroke-width="${strokeW}" ${
              isSprout || isSteppingStone ? 'stroke-dasharray="5 3"' : ""
            } />
            ${!isRoot ? `<circle cx="15" cy="${subText ? 23.5 : it.h / 2}" r="3.5" fill="${isSteppingStone ? "#b5ae9f" : accent}" />` : ""}

            <text x="${isRoot ? 16 : 25}" y="${subText ? 28.5 : it.h / 2 + 5}" font-size="${isRoot ? 16 : 14.5}" font-weight="600" fill="${textFill}">${escapeHtml(titleClipped)}</text>
            ${
              subText
                ? `<text x="${isRoot ? 16 : 25}" y="${it.h - 13.5}" font-size="12" font-weight="400" fill="${subFill}">${escapeHtml(subText)}</text>`
                : ""
            }

            ${
              starInfo
                ? `<g transform="translate(${it.w - 64}, 8)">
                     <rect width="56" height="20" rx="6" fill="${starInfo.stars === 3 ? "#b87c14" : "#1d6b63"}" />
                     <text x="28" y="13.5" text-anchor="middle" font-size="11" font-weight="600" fill="#ffffff">${
                       starInfo.stars === 3 ? "★★★" : starInfo.stars === 2 ? "★★" : "★"
                     }</text>
                   </g>`
                : isMastered && !isRoot
                ? `<g transform="translate(${it.w - 60}, 8)">
                     <rect width="52" height="20" rx="6" fill="#1f7a4c" />
                     <text x="26" y="13.5" text-anchor="middle" font-size="11" font-weight="600" fill="#ffffff">已掌握</text>
                   </g>`
                : isSteppingStone
                ? `<g transform="translate(${it.w - 50}, 8)">
                     <rect width="42" height="20" rx="6" fill="${"#efeae0"}" stroke="${"#d3ccbd"}" stroke-width="1" />
                     <text x="21" y="13.5" text-anchor="middle" font-size="11" font-weight="500" fill="${"#6a655c"}">选学</text>
                   </g>`
                : n.isFlagship && it.depth === 1
                ? `<g transform="translate(${it.w - 66}, 8)">
                     <rect width="58" height="20" rx="6" fill="#f7eedc" stroke="rgba(168,108,18,0.35)" stroke-width="1" />
                     <text x="29" y="13.5" text-anchor="middle" font-size="11" font-weight="600" fill="#8b5a0c">推荐起点</text>
                   </g>`
                : !isRoot
                ? `<text x="${it.w - 14}" y="${it.h / 2 + 5}" text-anchor="middle" font-size="15" font-weight="500" fill="${
                    "#9b9484"
                  }">›</text>`
                : ""
            }
          </g>

          ${
            it.totalChildren > 0
              ? `<g class="mm-toggle-pill" data-mm-interactive="1" data-node-toggle="${escapeHtml(n.id)}" transform="translate(${it.w + 6}, ${
                  it.h / 2 - 12
                })" style="cursor:pointer">
                   <title>${it.isCollapsed ? `展开 ${it.descendantCount} 项` : "收起分支"}</title>
                   <rect width="36" height="24" rx="12" fill="${it.isCollapsed ? accent : "#faf5e8"}" stroke="${
                     it.isCollapsed ? accent : "#d5cebe"
                   }" stroke-width="1.1" />
                   <text x="18" y="16" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="600" fill="${
                     it.isCollapsed ? "#ffffff" : "#3a3a3a"
                   }">${it.isCollapsed ? `+${it.descendantCount}` : "−"}</text>
                 </g>`
              : ""
          }
        </g>
      `);
    }

    this.gRoot.innerHTML = parts.join("");
    this._applyTransform();

    this.gRoot.querySelectorAll("[data-node-click]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = el.getAttribute("data-node-click");
        const found = layoutNodes.find((x) => x.node.id === id);
        if (!found) return;

        if (found.isCollapsed && found.totalChildren > 0) {
          this.collapsedIds.delete(id);
          for (const ch of found.node.children || []) {
            if (ch.children && ch.children.length > 0 && ch.level >= 2) {
              this.collapsedIds.add(ch.id);
            }
          }
          this.render(this.currentRoot, config);
          this.fitToScreen(id);
        }

        if (this.options.onSelectNode) {
          this.options.onSelectNode(found.node);
        }
      });
    });

    this.gRoot.querySelectorAll("[data-node-toggle]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = el.getAttribute("data-node-toggle");
        const wasCollapsed = this.collapsedIds.has(id);
        if (wasCollapsed) this.collapsedIds.delete(id);
        else this.collapsedIds.add(id);
        this.render(this.currentRoot, config);
        this.fitToScreen(wasCollapsed ? id : null);
      });
    });
  }
}

/**
 * Authentic Obsidian Graph View Thematic Group Definitions
 * Muted editorial palette modeled on Obsidian's Groups color swatches
 */
export const OBSIDIAN_GROUP_DEFS = [
  {
    key: "calcite_optics",
    title: "冰洲石双折射",
    zoneTitle: "冰洲石双折射与偏振",
    cx: -260,
    cy: -165,
    colorLight: "#4e7ab5",
    tintLight: "rgba(78, 122, 181, 0.055)",
    strokeLight: "rgba(78, 122, 181, 0.24)",
  },
  {
    key: "luminescence",
    title: "红光与余晖",
    zoneTitle: "激发红光与 260ms 余晖",
    cx: -270,
    cy: 165,
    colorLight: "#c75b5b",
    tintLight: "rgba(199, 91, 91, 0.055)",
    strokeLight: "rgba(199, 91, 91, 0.24)",
  },
  {
    key: "measurement",
    title: "快门与测量",
    zoneTitle: "高速快门与对照方法",
    cx: 0,
    cy: 225,
    colorLight: "#c9a24b",
    tintLight: "rgba(201, 162, 75, 0.062)",
    strokeLight: "rgba(201, 162, 75, 0.28)",
  },
  {
    key: "reflection",
    title: "界面反射",
    zoneTitle: "界面反射与折射匹配",
    cx: 10,
    cy: -215,
    colorLight: "#4ca65c",
    tintLight: "rgba(76, 166, 92, 0.055)",
    strokeLight: "rgba(76, 166, 92, 0.24)",
  },
  {
    key: "chromatic",
    title: "色偏振",
    zoneTitle: "色偏振与鲁伯特之泪",
    cx: 275,
    cy: -150,
    colorLight: "#8b5cf6",
    tintLight: "rgba(139, 92, 246, 0.052)",
    strokeLight: "rgba(139, 92, 246, 0.24)",
  },
  {
    key: "rotation_scat",
    title: "旋光与散射",
    zoneTitle: "糖水旋光与天光散射",
    cx: 275,
    cy: 155,
    colorLight: "#3d9ca8",
    tintLight: "rgba(61, 156, 168, 0.055)",
    strokeLight: "rgba(61, 156, 168, 0.24)",
  },
];

const CLUSTER_SECTORS = Object.fromEntries(
  OBSIDIAN_GROUP_DEFS.map((g) => [g.key, g])
);

export function resolveClusterKey(item, kind) {
  if (kind === "question") {
    if (item.id === "I1" || item.id === "I2" || item.id === "I3") return "calcite_optics";
    if (item.id === "I4" || item.id === "I5" || item.id === "I6") return "luminescence";
    if (item.id === "I7" || item.id === "A1") return "measurement";
    if (item.id === "R1") return "reflection";
    if (item.id === "C1" || item.id === "C2") return "chromatic";
    return "rotation_scat";
  }
  if (kind === "sprout") {
    if (item.id === "G1") return "luminescence";
    if (item.id === "G2") return "measurement";
    return "chromatic";
  }
  const br = item.branch || "";
  const mod = item.module || "";
  if (br === "偏振与晶体光学" || br === "几何与波动光学") return "calcite_optics";
  if (br === "原子与凝聚态物理" || br === "发光与光谱") return "luminescence";
  if (br === "光学检测" || br === "实验设计与分析") return "measurement";
  if (br === "界面光学") return "reflection";
  if (mod === "线性延迟与光弹性") return "chromatic";
  return "rotation_scat";
}

export class ObsidianGalaxyEngine {
  constructor(viewportEl, data, options) {
    this.viewportEl = viewportEl;
    this.data = data;
    this.options = options;

    this.canvas = document.createElement("canvas");
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.display = "block";
    this.ctx = this.canvas.getContext("2d");

    this.tooltip = document.createElement("div");
    this.tooltip.className = "wb-graph-tooltip";

    this.viewportEl.innerHTML = "";
    this.viewportEl.appendChild(this.canvas);
    this.viewportEl.appendChild(this.tooltip);

    this.scale = 0.92;
    this.tx = 0;
    this.ty = 0;
    this._camAnim = null;
    this._bloomAnim = null;

    // Obsidian Display & Filter & Forces Configuration
    this.audience = "undergrad";
    this.hsCoreOnly = false;
    this.masteredSet = new Set();
    this.minStars = 1;
    this.showSemanticEdges = true;
    this.showSprouts = true;
    this.localFocusOnly = false;
    this.colorByGroup = true;
    this.activeGroupFilter = null;
    this.activeSubgroupNodeIds = null;
    this.showArrows = false;
    this.textFadeThreshold = 0;
    this.nodeSizeScale = 1.0;
    this.linkThickness = 1.0;
    this.centerForce = 0.35;
    this.repelForce = 1.0;
    this.linkForce = 0.7;
    this.linkDistance = 88;

    this.selectedId = null;
    this.hoveredNode = null;
    this.draggingNode = null;
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };
    this.searchQuery = "";

    this.nodes = [];
    this.edges = [];
    this.alpha = 1.0;
    this._raf = null;

    this._buildGraphModel([]);
    for (let k = 0; k < 120; k++) {
      this._tickPhysics();
    }
    this._bindEvents();
    this._resize();
    this._onFontsLoaded = () => this._requestDraw();
    document.fonts?.addEventListener?.("loadingdone", this._onFontsLoaded);
  }

  _buildGraphModel(customSprouts = []) {
    const prevPos = new Map(this.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    this.nodes = [];
    this.edges = [];
    const clusterCounts = {};
    const nextSlotInCluster = (ckey, isHub) => {
      const idx = clusterCounts[ckey] || 0;
      clusterCounts[ckey] = idx + 1;
      const sec = CLUSTER_SECTORS[ckey] || CLUSTER_SECTORS.calcite_optics;
      const goldenAngle = idx * 2.39996;
      const rad = isHub ? 24 + (idx % 3) * 26 : 56 + Math.sqrt(idx) * 32;
      return {
        x: sec.cx + Math.cos(goldenAngle) * rad * 1.08,
        y: sec.cy + Math.sin(goldenAngle) * rad * 0.92,
      };
    };

    for (const q of this.data.questionCases) {
      const ckey = resolveClusterKey(q, "question");
      const pos = prevPos.get(q.id) || nextSlotInCluster(ckey, true);
      const lbl = `${q.id} ${q.title.split("：")[0]}`;
      const hsLbl = q.hs ? `${q.id} ${q.hs.title.split("：")[0].slice(0, 8)}` : lbl;
      this.nodes.push({
        id: q.id,
        label: lbl,
        hsLabel: q.isCoreHs === false ? `${q.id} · 选学` : hsLbl,
        isCoreHs: q.isCoreHs !== false,
        fullTitle: `${q.unit} · ${q.title}`,
        hsFullTitle: q.hs ? `${q.unit} · ${q.hs.title}` : `${q.unit} · ${q.title}`,
        kind: "question",
        clusterKey: ckey,
        unit: q.unit,
        isFlagship: q.isFlagship,
        baseRadius: q.isFlagship ? 8.2 : 7.0,
        degree: (q.links || []).length,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        raw: q,
      });
    }

    for (const c of this.data.concepts) {
      const ckey = resolveClusterKey(c, "concept");
      const pos = prevPos.get(c.id) || nextSlotInCluster(ckey, false);
      const degCount = Math.max(1, (c.usedInQuestions || []).length);
      const isCore = c.isCoreHs !== false;
      const hsSubShort = c.hs && c.hs.subtitle ? c.hs.subtitle : "";
      const hsLbl = isCore
        ? c.name.length <= 5 && hsSubShort
          ? `${c.name}·${hsSubShort}`
          : hsSubShort || c.name
        : `${c.name}`;
      this.nodes.push({
        id: c.id,
        label: c.name,
        hsLabel: hsLbl,
        isCoreHs: isCore,
        fullTitle: `${c.domain} / ${c.branch} / ${c.name}`,
        hsFullTitle: isCore
          ? `中学核心 · ${c.name}（${c.hs?.subtitle || ""}）`
          : `大学选学 · ${c.name}`,
        kind: "concept",
        clusterKey: ckey,
        branch: c.branch,
        baseRadius: 4.4 + Math.min(3.4, Math.sqrt(degCount) * 1.15),
        degree: degCount,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        raw: c,
      });
    }

    for (const g of this.data.growthCandidates) {
      const ckey = resolveClusterKey(g, "sprout");
      const pos = prevPos.get(g.id) || nextSlotInCluster(ckey, false);
      const lbl = `${g.id} ${g.title.slice(0, 7)}`;
      this.nodes.push({
        id: g.id,
        label: lbl,
        fullTitle: `开放探索课题 · ${g.title}`,
        kind: "sprout",
        clusterKey: ckey,
        baseRadius: 6.2,
        degree: 1 + (g.knowledge || []).length,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        raw: g,
      });
      this.edges.push({ source: g.from_case, target: g.id, edgeKind: "growth", stars: 3 });
      for (const kid of g.knowledge || []) {
        this.edges.push({ source: g.id, target: kid, edgeKind: "growth-k", stars: 2 });
      }
    }

    for (const sp of customSprouts) {
      const parentStep = this.data.experimentSteps.find((s) => s.id === sp.parentStepId);
      const fromQ = parentStep ? parentStep.questionCaseId : "I5";
      const ckey = "luminescence";
      const pos = prevPos.get(sp.id) || nextSlotInCluster(ckey, false);
      const lbl = `新芽 · ${sp.title.slice(0, 8)}`;
      this.nodes.push({
        id: sp.id,
        label: lbl,
        fullTitle: `学生新芽 · ${sp.title}`,
        kind: "custom-sprout",
        clusterKey: ckey,
        baseRadius: 6.5,
        degree: 1 + (sp.linkedConcepts || []).length,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        raw: sp,
      });
      this.edges.push({ source: fromQ, target: sp.id, edgeKind: "growth", stars: 3 });
      for (const kid of sp.linkedConcepts || []) {
        this.edges.push({ source: sp.id, target: kid, edgeKind: "growth-k", stars: 3 });
      }
    }

    for (const q of this.data.questionCases) {
      for (const lk of q.links) {
        this.edges.push({
          source: q.id,
          target: lk.knowledge,
          edgeKind: "q-k",
          stars: lk.stars,
          relevance: lk.relevance,
        });
      }
    }

    for (const rel of this.data.knowledgeLinks) {
      this.edges.push({
        source: rel.source,
        target: rel.target,
        edgeKind: "k-k",
        stars: 2,
        relType: rel.type,
      });
    }

    this.nodeMap = new Map(this.nodes.map((n) => [n.id, n]));

    // Recompute actual total degree for authentic Obsidian degree-proportional sizing
    const degMap = new Map();
    for (const ed of this.edges) {
      degMap.set(ed.source, (degMap.get(ed.source) || 0) + 1);
      degMap.set(ed.target, (degMap.get(ed.target) || 0) + 1);
    }
    for (const n of this.nodes) {
      const deg = degMap.get(n.id) || 1;
      n.degree = deg;
      if (n.kind === "question") {
        n.baseRadius = 6.2 + Math.min(4.2, Math.sqrt(deg) * 1.05);
      } else if (n.kind === "sprout" || n.kind === "custom-sprout") {
        n.baseRadius = 5.4 + Math.min(2.6, Math.sqrt(deg) * 0.75);
      } else {
        n.baseRadius = 4.0 + Math.min(4.0, Math.sqrt(deg) * 1.12);
      }
    }

    this.alpha = 1.0;
  }

  getGroupCounts() {
    const counts = {};
    const isBeginner = this.audience === "beginner";
    for (const g of OBSIDIAN_GROUP_DEFS) counts[g.key] = 0;
    for (const n of this.nodes) {
      if (!this.showSprouts && (n.kind === "sprout" || n.kind === "custom-sprout")) continue;
      if (isBeginner && n.isCoreHs === false && this.hsCoreOnly && n.id !== this.selectedId) continue;
      if (counts[n.clusterKey] !== undefined) counts[n.clusterKey] += 1;
    }
    return counts;
  }

  _getNodeRadius(n) {
    const isBeginner = this.audience === "beginner";
    const isSteppingStone = isBeginner && n.isCoreHs === false;
    const base = isSteppingStone && n.id !== this.selectedId ? Math.max(3.6, n.baseRadius * 0.85) : n.baseRadius;
    return base * this.nodeSizeScale;
  }

  _getNodeColor(n) {
    if (!this.colorByGroup) {
      return "#66666b";
    }
    const sec = CLUSTER_SECTORS[n.clusterKey];
    if (!sec) return "#66666b";
    return sec.colorLight;
  }

  updateConfig(cfg = {}) {
    let reheat = false;
    if (cfg.customSprouts) {
      this._buildGraphModel(cfg.customSprouts);
      for (let k = 0; k < 85; k++) {
        this._tickPhysics();
      }
    }
    if (cfg.audience !== undefined) this.audience = cfg.audience;
    if (cfg.hsCoreOnly != null) this.hsCoreOnly = cfg.hsCoreOnly;
    if (cfg.masteredSet) this.masteredSet = cfg.masteredSet;
    if (cfg.minStars != null) { this.minStars = cfg.minStars; reheat = true; }
    if (cfg.showSemanticEdges != null) { this.showSemanticEdges = cfg.showSemanticEdges; reheat = true; }
    if (cfg.showSprouts != null) { this.showSprouts = cfg.showSprouts; reheat = true; }
    if (cfg.localFocusOnly != null) this.localFocusOnly = cfg.localFocusOnly;
    if (cfg.colorByGroup != null) this.colorByGroup = cfg.colorByGroup;
    if (cfg.activeGroupFilter !== undefined) this.activeGroupFilter = cfg.activeGroupFilter;
    if (cfg.activeSubgroupNodeIds !== undefined) {
      this.activeSubgroupNodeIds =
        cfg.activeSubgroupNodeIds instanceof Set
          ? cfg.activeSubgroupNodeIds
          : Array.isArray(cfg.activeSubgroupNodeIds)
          ? new Set(cfg.activeSubgroupNodeIds)
          : null;
    }
    if (cfg.showArrows != null) this.showArrows = cfg.showArrows;
    if (cfg.textFadeThreshold != null) this.textFadeThreshold = cfg.textFadeThreshold;
    if (cfg.nodeSizeScale != null) this.nodeSizeScale = cfg.nodeSizeScale;
    if (cfg.linkThickness != null) this.linkThickness = cfg.linkThickness;
    if (cfg.centerForce != null) { this.centerForce = cfg.centerForce; reheat = true; }
    if (cfg.repelForce != null) { this.repelForce = cfg.repelForce; reheat = true; }
    if (cfg.linkForce != null) { this.linkForce = cfg.linkForce; reheat = true; }
    if (cfg.linkDistance != null) { this.linkDistance = cfg.linkDistance; reheat = true; }
    if (cfg.selectedId !== undefined) this.selectedId = cfg.selectedId;
    if (cfg.searchQuery !== undefined) this.searchQuery = cfg.searchQuery.trim().toLowerCase();
    if (reheat) {
      this.alpha = Math.max(this.alpha, 0.45);
    }
    this._requestDraw();
  }

  replayAnimation() {
    // Obsidian-style organic bloom time-lapse: pull gently inward then expand with living spring physics
    const ordered = [...this.nodes].sort((a, b) => {
      const rank = (k) => (k === "question" ? 0 : k === "concept" ? 1 : 2);
      return rank(a.kind) - rank(b.kind) || b.degree - a.degree;
    });
    const orderIndex = new Map(ordered.map((n, idx) => [n.id, idx]));
    for (const n of this.nodes) {
      const sec = CLUSTER_SECTORS[n.clusterKey] || CLUSTER_SECTORS.calcite_optics;
      const angle = Math.atan2(n.y - sec.cy * 0.2, n.x - sec.cx * 0.2);
      const jitter = 28 + ((orderIndex.get(n.id) || 0) % 7) * 10;
      n.x = Math.cos(angle) * jitter + sec.cx * 0.14;
      n.y = Math.sin(angle) * jitter + sec.cy * 0.14;
      n.vx = 0;
      n.vy = 0;
    }
    this._bloomAnim = {
      startTs: performance.now(),
      duration: 1500,
      orderIndex,
      total: Math.max(1, ordered.length),
    };
    this.alpha = 1.0;
    this._requestDraw();
  }

  _resize() {
    this._requestDraw();
    const rect = this.viewportEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = Math.max(260, rect.width);
    this.height = Math.max(260, rect.height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.tx === 0 && this.ty === 0) {
      this.fitToScreen();
    }
  }

  fitToScreen() {
    const rect = this.viewportEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = Math.max(260, rect.width);
    this.height = Math.max(260, rect.height);
    if (this.canvas.width !== Math.round(this.width * dpr) || this.canvas.height !== Math.round(this.height * dpr)) {
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      if (this.ctx) {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const vis = this._getVisibleNodeSet();
    for (const n of this.nodes) {
      if (!this._isNodeShown(n, vis)) continue;
      minX = Math.min(minX, n.x - 42);
      maxX = Math.max(maxX, n.x + 42);
      minY = Math.min(minY, n.y - 34);
      maxY = Math.max(maxY, n.y + 38);
    }
    if (!isFinite(minX)) { minX = -460; maxX = 460; minY = -340; maxY = 340; }
    const bw = Math.max(260, maxX - minX);
    const bh = Math.max(240, maxY - minY);
    const sx = (this.width - 72) / bw;
    const sy = (this.height - 96) / bh;
    const nextScale = Math.max(0.42, Math.min(1.28, Math.min(sx, sy)));
    const nextTx = this.width / 2 - ((minX + maxX) / 2) * nextScale;
    const nextTy = this.height / 2 - ((minY + maxY) / 2) * nextScale + 6;
    this._camAnim = null;
    this.scale = nextScale;
    this.tx = nextTx;
    this.ty = nextTy;
    this._notifyZoom();
  }

  _notifyZoom() {
    this._requestDraw();
    if (this.options.onZoomChange) {
      this.options.onZoomChange(Math.round(this.scale * 100));
    }
  }

  _animateCameraTo(targetTx, targetTy, targetScale, durationMs = 240) {
    this._requestDraw();
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || durationMs <= 0) {
      this._camAnim = null;
      this.tx = targetTx;
      this.ty = targetTy;
      this.scale = targetScale;
      this._notifyZoom();
      return;
    }
    this._camAnim = {
      startTx: this.tx,
      startTy: this.ty,
      startScale: this.scale,
      targetTx,
      targetTy,
      targetScale,
      startTs: performance.now(),
      duration: durationMs,
    };
  }

  focusNode(nodeId, targetScale = null) {
    const n = this.nodeMap?.get(nodeId);
    if (!n) return;
    const nextScale = Math.max(0.85, Math.min(1.8, targetScale ?? Math.max(this.scale, 1.15)));
    const nextTx = this.width / 2 - n.x * nextScale;
    const nextTy = this.height / 2 - n.y * nextScale;
    this._animateCameraTo(nextTx, nextTy, nextScale, 260);
  }

  focusNodeSet(nodeIds) {
    const idSet = nodeIds instanceof Set ? nodeIds : new Set(nodeIds || []);
    if (idSet.size === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let matched = 0;
    for (const n of this.nodes) {
      if (!idSet.has(n.id)) continue;
      if (!this._isNodeShown(n, null)) continue;
      minX = Math.min(minX, n.x - 48);
      maxX = Math.max(maxX, n.x + 48);
      minY = Math.min(minY, n.y - 36);
      maxY = Math.max(maxY, n.y + 42);
      matched++;
    }
    if (matched === 0 || !isFinite(minX)) return;
    const bw = Math.max(220, maxX - minX);
    const bh = Math.max(180, maxY - minY);
    const sx = (this.width - 110) / bw;
    const sy = (this.height - 120) / bh;
    const nextScale = Math.max(0.68, Math.min(1.38, Math.min(sx, sy)));
    const nextTx = this.width / 2 - ((minX + maxX) / 2) * nextScale;
    const nextTy = this.height / 2 - ((minY + maxY) / 2) * nextScale;
    this._animateCameraTo(nextTx, nextTy, nextScale, 280);
  }

  zoomBy(factor) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const nextScale = Math.max(0.3, Math.min(2.8, this.scale * factor));
    const nextTx = cx - ((cx - this.tx) / this.scale) * nextScale;
    const nextTy = cy - ((cy - this.ty) / this.scale) * nextScale;
    this._animateCameraTo(nextTx, nextTy, nextScale, 140);
  }

  _screenToWorld(sx, sy) {
    return { x: (sx - this.tx) / this.scale, y: (sy - this.ty) / this.scale };
  }

  _isNodeShown(n, visibleSet) {
    if (visibleSet && !visibleSet.has(n.id)) return false;
    if (!this.showSprouts && (n.kind === "sprout" || n.kind === "custom-sprout") && n.id !== this.selectedId) return false;
    if (this.audience === "beginner" && n.isCoreHs === false && this.hsCoreOnly && n.id !== this.selectedId) return false;
    return true;
  }

  _pickNode(sx, sy, minScreenRadius = 0) {
    const w = this._screenToWorld(sx, sy);
    const activeSet = this._getVisibleNodeSet();
    let nearest = null;
    let nearestDist = Infinity;
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (!this._isNodeShown(n, activeSet)) continue;
      const r = this._getNodeRadius(n);
      const hitR = Math.max(r + 7 / this.scale, 10 / this.scale, minScreenRadius / this.scale);
      const d = Math.hypot(w.x - n.x, w.y - n.y);
      if (d > hitR) continue;
      // Enlarged touch radii overlap, so touch takes the closest node instead of the topmost one.
      if (!minScreenRadius) return n;
      if (d < nearestDist) {
        nearest = n;
        nearestDist = d;
      }
    }
    return nearest;
  }

  revealNode(nodeId) {
    this._resize();
    if (nodeId) this.focusNode(nodeId);
  }

  _getNodeSummary(node) {
    if (!node || !node.raw) return "";
    const isBeginner = this.audience === "beginner";
    if (node.kind === "question") {
      const txt = isBeginner && node.raw.hs?.observation ? node.raw.hs.observation : node.raw.observation || "";
      return txt.length > 48 ? txt.slice(0, 47) + "…" : txt;
    }
    if (node.kind === "concept") {
      const txt = isBeginner && node.raw.hs?.meaning ? node.raw.hs.meaning : node.raw.meaning || "";
      return txt.length > 48 ? txt.slice(0, 47) + "…" : txt;
    }
    const txt = node.raw.question || node.raw.researchQuestion || "";
    return txt.length > 48 ? txt.slice(0, 47) + "…" : txt;
  }

  _getNodeDegree(nodeId) {
    let count = 0;
    for (const ed of this._getFilteredEdges()) {
      if (ed.source === nodeId || ed.target === nodeId) count++;
    }
    return count;
  }

  _bindEvents() {
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.viewportEl);
    }

    this._pointers = new Map();
    this._pinch = null;
    this.canvas.addEventListener("pointerdown", (e) => {
      this._camAnim = null;
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pointers.size === 2) {
        this.draggingNode = null;
        this.isPanning = false;
        this._pinch = startPinch(this._pointers, this.canvas.getBoundingClientRect(), this);
        return;
      }
      const isTouch = e.pointerType !== "mouse";
      this._panSlop = isTouch ? TOUCH_TAP_SLOP : 5;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = this._pickNode(sx, sy, isTouch ? TOUCH_HIT_RADIUS : 0);
      // On touch a drag always pans (dense graphs leave no empty space to grab); a tap selects.
      this._tapNode = isTouch ? hit : null;
      if (hit && !isTouch) {
        this.draggingNode = hit;
        this._dragMoved = false;
        this.alpha = Math.max(this.alpha, 0.42);
        this._requestDraw();
        return;
      }
      this.isPanning = true;
      this._panOrigin = { x: e.clientX, y: e.clientY };
      this._panMoved = false;
      this.panStart = { x: e.clientX - this.tx, y: e.clientY - this.ty };
    });

    this.canvas.addEventListener("dblclick", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = this._pickNode(sx, sy);
      if (hit) {
        this.selectedId = hit.id;
        if (this.options.onSelectEntity) this.options.onSelectEntity(hit);
        this.focusNode(hit.id, Math.max(this.scale, 1.25));
      } else {
        this.fitToScreen();
      }
    });

    this._onWinMove = (e) => {
      if (this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this._pinch) {
        applyPinch(this._pinch, this._pointers, rect, this, 0.3, 2.8);
        this.tooltip.style.display = "none";
        this._notifyZoom();
        return;
      }
      if (this.draggingNode) {
        const w = this._screenToWorld(sx, sy);
        this.draggingNode.x = w.x;
        this.draggingNode.y = w.y;
        this.draggingNode.vx = 0;
        this.draggingNode.vy = 0;
        this._dragMoved = true;
        this.alpha = Math.max(this.alpha, 0.36);
        this.tooltip.style.display = "none";
        return;
      }
      if (this.isPanning) {
        if (this._panOrigin && Math.hypot(e.clientX - this._panOrigin.x, e.clientY - this._panOrigin.y) > this._panSlop) {
          this._panMoved = true;
        }
        this.tx = e.clientX - this.panStart.x;
        this.ty = e.clientY - this.panStart.y;
        this._requestDraw();
        this.tooltip.style.display = "none";
        return;
      }

      if (e.pointerType === "mouse" && sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
        const hit = this._pickNode(sx, sy);
        if (hit !== this.hoveredNode) this._requestDraw();
        this.hoveredNode = hit;
        this.canvas.style.cursor = hit ? "pointer" : "grab";
        if (hit) {
          const titleText = this.audience === "beginner" && hit.hsFullTitle ? hit.hsFullTitle : hit.fullTitle;
          const kindLabel =
            hit.kind === "question"
              ? "实验案例"
              : hit.kind === "concept"
              ? "光学概念"
              : "开放探究";
          const dotColor = this._getNodeColor(hit);
          const deg = this._getNodeDegree(hit.id);
          const summary = this._getNodeSummary(hit);
          const leftPos = Math.max(12, Math.min(rect.width - 284, sx + 16));
          const topPos = Math.max(58, Math.min(rect.height - 134, sy - 14));
          const isAlreadySelected = hit.id === this.selectedId;
          this.tooltip.style.display = "block";
          this.tooltip.style.left = `${leftPos}px`;
          this.tooltip.style.top = `${topPos}px`;
          this.tooltip.innerHTML = `
            <div class="wb-graph-tooltip-top">
              <span class="wb-graph-tooltip-kind">
                <span class="obs-tooltip-dot" style="background:${dotColor}"></span>
                ${kindLabel}
              </span>
              <span class="wb-graph-tooltip-deg tabular-nums">${deg} 条链接</span>
            </div>
            <div class="wb-graph-tooltip-title">${escapeHtml(titleText)}</div>
            ${summary ? `<div class="wb-graph-tooltip-sub">${escapeHtml(summary)}</div>` : ""}
            <div class="wb-graph-tooltip-hint">${isAlreadySelected ? "再次单击或点空白处取消高亮" : "单击查看详情 · 点击空白处取消高亮"}</div>
          `;
        } else {
          this.tooltip.style.display = "none";
        }
      } else {
        if (this.hoveredNode) this._requestDraw();
        this.hoveredNode = null;
        this.tooltip.style.display = "none";
      }
    };

    this._onWinUp = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pinch || e.type === "pointercancel") {
        if (this._pointers.size < 2) this._pinch = null;
        this.draggingNode = null;
        this.isPanning = false;
        this._panMoved = false;
        return;
      }
      const clicked =
        this.draggingNode && !this._dragMoved
          ? this.draggingNode
          : this.isPanning && !this._panMoved
          ? this._tapNode
          : null;
      this._tapNode = null;
      if (clicked) {
        this._requestDraw();
        if (clicked.id === this.selectedId && this.options.onClearHighlight) {
          this.selectedId = null;
          this.options.onClearHighlight();
        } else {
          this.selectedId = clicked.id;
          if (this.options.onSelectEntity) this.options.onSelectEntity(clicked);
        }
      } else if (this.isPanning && !this._panMoved) {
        const hasHighlight = Boolean(
          this.selectedId ||
            this.activeGroupFilter ||
            (this.activeSubgroupNodeIds && this.activeSubgroupNodeIds.size > 0)
        );
        if (hasHighlight && this.options.onClearHighlight) {
          this.options.onClearHighlight();
        }
      }
      this.draggingNode = null;
      this.isPanning = false;
      this._panMoved = false;
    };

    window.addEventListener("pointermove", this._onWinMove);
    window.addEventListener("pointerup", this._onWinUp);
    window.addEventListener("pointercancel", this._onWinUp);

    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this._camAnim = null;
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.11 : 0.9;
        const next = Math.max(0.3, Math.min(2.8, this.scale * factor));
        this.tx = mx - ((mx - this.tx) / this.scale) * next;
        this.ty = my - ((my - this.ty) / this.scale) * next;
        this.scale = next;
        this._notifyZoom();
      },
      { passive: false }
    );
  }

  _getFilteredEdges() {
    return this.edges.filter((ed) => {
      if (ed.edgeKind === "k-k" && !this.showSemanticEdges) return false;
      if ((ed.edgeKind === "growth" || ed.edgeKind === "growth-k") && !this.showSprouts) return false;
      if (ed.edgeKind === "q-k" && ed.stars < this.minStars) return false;
      return true;
    });
  }

  _getNeighborhood(focusId) {
    if (!focusId || !this.nodeMap.has(focusId)) return null;
    const neighbors = new Set([focusId]);
    for (const ed of this._getFilteredEdges()) {
      if (ed.source === focusId) neighbors.add(ed.target);
      if (ed.target === focusId) neighbors.add(ed.source);
    }
    return neighbors;
  }

  _getVisibleNodeSet() {
    if (!this.localFocusOnly || !this.selectedId) return null;
    return this._getNeighborhood(this.selectedId);
  }

  _physicsActive() {
    return this.alpha >= 0.004 || Boolean(this.draggingNode);
  }

  _tickPhysics() {
    if (!this._physicsActive()) return;
    const nodes = this.nodes;
    const edges = this._getFilteredEdges();
    const aScale = Math.max(0.08, this.alpha);
    const repelStrength = 2100 * this.repelForce;
    const minSep = 28 + this.nodeSizeScale * 10;

    // 1. Pairwise Coulomb repulsion + soft circular separation (organic Obsidian spacing)
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const d2 = dx * dx + dy * dy + 64;
        if (d2 > 280000) continue;
        const d = Math.sqrt(d2);
        if (d < 0.01) { dx = 0.5; dy = 0.5; }
        let rep = (repelStrength * aScale) / d2;
        if (d < minSep) {
          rep += (minSep - d) * 0.14 * aScale;
        }
        const fx = (dx / d) * rep;
        const fy = (dy / d) * rep;
        if (a !== this.draggingNode) { a.vx -= fx; a.vy -= fy; }
        if (b !== this.draggingNode) { b.vx += fx; b.vy += fy; }
      }
    }

    // 2. Hooke's law link attraction (controlled by Link force & Link distance sliders)
    const springBase = 0.022 * this.linkForce * aScale;
    const restDist = this.linkDistance;
    for (const ed of edges) {
      const s = this.nodeMap.get(ed.source);
      const t = this.nodeMap.get(ed.target);
      if (!s || !t) continue;
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const targetLen = ed.edgeKind === "q-k" && ed.stars === 3 ? restDist * 0.85 : restDist * 1.12;
      const f = (d - targetLen) * springBase;
      const fx = (dx / d) * f;
      const fy = (dy / d) * f;
      if (s !== this.draggingNode) { s.vx += fx; s.vy += fy; }
      if (t !== this.draggingNode) { t.vx -= fx; t.vy -= fy; }
    }

    // 3. Center force + gentle velocity damping
    const centerPull = 0.014 * this.centerForce * aScale;
    for (const n of nodes) {
      if (n === this.draggingNode) continue;
      n.vx += (0 - n.x) * centerPull;
      n.vy += (0 - n.y) * centerPull;

      n.vx *= 0.76;
      n.vy *= 0.76;
      n.x += n.vx;
      n.y += n.vy;
    }

    if (!this.draggingNode) {
      this.alpha *= 0.968;
    }
  }

  _drawDomainZones(ctx, bloomLimit, screenTransform, placedRects) {
    const groupsByKey = new Map();
    let gx = 0;
    let gy = 0;
    let gCount = 0;
    for (const n of this.nodes) {
      if (!this._isNodeShown(n, null)) continue;
      if (this._bloomAnim) {
        const ni = this._bloomAnim.orderIndex.get(n.id) ?? 0;
        if (ni > bloomLimit) continue;
      }
      if (!groupsByKey.has(n.clusterKey)) groupsByKey.set(n.clusterKey, []);
      groupsByKey.get(n.clusterKey).push(n);
      gx += n.x;
      gy += n.y;
      gCount++;
    }
    if (gCount > 0) {
      gx /= gCount;
      gy /= gCount;
    }

    const zones = [];
    for (const sec of OBSIDIAN_GROUP_DEFS) {
      const members = groupsByKey.get(sec.key);
      if (!members || members.length === 0) continue;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let sumX = 0;
      let sumY = 0;
      for (const n of members) {
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
        sumX += n.x;
        sumY += n.y;
      }

      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const meanX = sumX / members.length;
      const meanY = sumY / members.length;
      const baseRx = Math.max(74, (maxX - minX) / 2 + 26);
      const baseRy = Math.max(56, (maxY - minY) / 2 + 24);

      let maxNorm = 1;
      for (const n of members) {
        const nx = (n.x - cx) / baseRx;
        const ny = (n.y - cy) / baseRy;
        const norm = Math.hypot(nx, ny);
        if (norm > maxNorm) maxNorm = norm;
      }
      const rx = baseRx * Math.min(1.18, maxNorm + 0.05);
      const ry = baseRy * Math.min(1.18, maxNorm + 0.05);

      zones.push({ sec, cx, cy, meanX, meanY, rx, ry });
    }

    // First pass: draw all translucent color blocks & dashed borders underneath badges
    for (const z of zones) {
      const { sec, cx, cy, rx, ry } = z;
      const zoneDimmed = Boolean(this.activeGroupFilter && this.activeGroupFilter !== sec.key);
      const zoneFocused = Boolean(this.activeGroupFilter && this.activeGroupFilter === sec.key);
      ctx.save();
      if (zoneDimmed) ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = sec.tintLight;
      ctx.fill();
      ctx.strokeStyle = zoneFocused
        ? sec.colorLight
        : sec.strokeLight;
      ctx.setLineDash(zoneFocused ? [] : [4, 5]);
      ctx.lineWidth = zoneFocused ? 1.5 : 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Second pass: pill badges along each zone's outward perimeter, drawn in screen
    // pixels so their text stays readable at any zoom level.
    for (const z of zones) {
      const { sec, cx, cy, meanX, meanY, rx, ry } = z;
      const zoneDimmed = Boolean(this.activeGroupFilter && this.activeGroupFilter !== sec.key);
      const accent = sec.colorLight;
      const titleText = sec.zoneTitle || sec.title;

      ctx.save();
      ctx.setTransform(...screenTransform);
      if (zoneDimmed) ctx.globalAlpha = 0.72;
      ctx.font = "600 12px Inter, 'PingFang SC', sans-serif";
      const tw = ctx.measureText(titleText).width;
      const bw = tw + 32;
      const bh = 24;

      const dx = meanX - gx;
      const dy = meanY - gy;
      const angle = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : -Math.PI / 2;
      const anchorX = (cx + Math.cos(angle) * rx) * this.scale + this.tx;
      const anchorY = (cy + Math.sin(angle) * ry) * this.scale + this.ty;
      let bx = anchorX - bw / 2 + Math.cos(angle) * (bw * 0.22);
      let baseY = anchorY - bh / 2 + Math.sin(angle) * (bh * 0.35);
      // Keep on-screen group names clear of the canvas edges and the floating toolbars.
      if (anchorX >= 0 && anchorX <= this.width) bx = Math.max(4, Math.min(this.width - bw - 4, bx));
      if (anchorY >= 0 && anchorY <= this.height) baseY = Math.max(56, Math.min(this.height - bh - 60, baseY));

      const step = bh + 4;
      const by =
        [0, -step, step, -2 * step, 2 * step]
          .map((offset) => baseY + offset)
          .find((y) => !placedRects.some((r) => rectsOverlap(r, { x: bx, y, w: bw, h: bh }))) ?? baseY;
      placedRects.push({ x: bx, y: by, w: bw, h: bh });

      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(bx, by, bw, bh, 999);
      } else {
        ctx.rect(bx, by, bw, bh);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(213, 204, 184, 0.9)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx + 11, by + bh / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#1a3a3a";
      ctx.fillText(titleText, bx + 19, by + bh / 2 + 0.5);
      ctx.restore();
    }
  }

  _draw(now = performance.now()) {
    const ctx = this.ctx;
    if (!ctx) return;
    const canvasBg = "#ffffff";
    const accentHex = "#7c3aed";
    const accentRgb = "124, 58, 237";

    ctx.clearRect(0, 0, this.width, this.height);

    // Optional bloom time-lapse progress
    let bloomLimit = Infinity;
    if (this._bloomAnim) {
      const elapsed = now - this._bloomAnim.startTs;
      const p = Math.min(1, elapsed / this._bloomAnim.duration);
      bloomLimit = Math.ceil(p * this._bloomAnim.total);
      if (p >= 1) this._bloomAnim = null;
    }

    // Obsidian focus: hovered node takes priority; otherwise selected node (if any)
    const focusId = this.hoveredNode ? this.hoveredNode.id : this.selectedId;
    const neighborhood = this._getNeighborhood(focusId);
    const visibleSet = this._getVisibleNodeSet();
    const edges = this._getFilteredEdges();

    // The base transform set by _resize, for text drawn at a fixed screen size.
    const dpr = window.devicePixelRatio || 1;
    const screenTransform = [dpr, 0, 0, dpr, 0, 0];
    const placedRects = [];

    ctx.save();
    ctx.translate(this.tx, this.ty);
    ctx.scale(this.scale, this.scale);

    // 0. Draw Architectural Thematic Domain Color Blocks & Pill Headers (restored from basic_class)
    if (!visibleSet) {
      this._drawDomainZones(ctx, bloomLimit, screenTransform, placedRects);
    }

    const hasSubgroupFilter = Boolean(this.activeSubgroupNodeIds && this.activeSubgroupNodeIds.size > 0);
    const isHighlightState = Boolean(
      focusId || this.activeGroupFilter || hasSubgroupFilter || this.searchQuery
    );

    // 1. Draw Ultra-Fine Straight Obsidian Edges (resting pass, then highlighted pass)
    const bgEdges = [];
    const fgEdges = [];
    for (const ed of edges) {
      const s = this.nodeMap.get(ed.source);
      const t = this.nodeMap.get(ed.target);
      if (!s || !t) continue;
      if (!this._isNodeShown(s, visibleSet) || !this._isNodeShown(t, visibleSet)) continue;
      if (this._bloomAnim) {
        const si = this._bloomAnim.orderIndex.get(s.id) ?? 0;
        const ti = this._bloomAnim.orderIndex.get(t.id) ?? 0;
        if (si > bloomLimit || ti > bloomLimit) continue;
      }
      const isDirectTouch = Boolean(focusId && (ed.source === focusId || ed.target === focusId));
      const isSubgroupTouch = Boolean(
        !focusId &&
          hasSubgroupFilter &&
          (this.activeSubgroupNodeIds.has(s.id) || this.activeSubgroupNodeIds.has(t.id))
      );
      const isGroupTouch = Boolean(
        !focusId &&
          !hasSubgroupFilter &&
          this.activeGroupFilter &&
          s.clusterKey === this.activeGroupFilter &&
          t.clusterKey === this.activeGroupFilter
      );
      if (isDirectTouch || isSubgroupTouch || isGroupTouch) {
        fgEdges.push({ ed, s, t, isDirectTouch, isSubgroupTouch, isGroupTouch });
      } else {
        bgEdges.push({ ed, s, t, isDirectTouch: false, isSubgroupTouch: false, isGroupTouch: false });
      }
    }

    const drawObsidianEdge = ({ s, t, isDirectTouch, isSubgroupTouch, isGroupTouch }) => {
      let strokeStyle;
      let width;
      if (isDirectTouch) {
        strokeStyle = `rgba(${accentRgb}, ${0.74})`;
        width = 1.45 * this.linkThickness;
      } else if (isSubgroupTouch) {
        const bothIn = this.activeSubgroupNodeIds.has(s.id) && this.activeSubgroupNodeIds.has(t.id);
        strokeStyle = bothIn
          ? `rgba(${accentRgb}, ${0.62})`
          : "rgba(17, 17, 17, 0.2)";
        width = (bothIn ? 1.35 : 0.95) * this.linkThickness;
      } else if (isGroupTouch) {
        strokeStyle = "rgba(17, 17, 17, 0.24)";
        width = 1.05 * this.linkThickness;
      } else if (isHighlightState) {
        strokeStyle = "rgba(0, 0, 0, 0.055)";
        width = 0.75 * this.linkThickness;
      } else {
        strokeStyle = "rgba(0, 0, 0, 0.12)";
        width = 0.85 * this.linkThickness;
      }

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = width;
      ctx.stroke();

      // Optional crisp Obsidian directional arrowheads
      if (this.showArrows) {
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const dist = Math.hypot(dx, dy);
        const tr = this._getNodeRadius(t);
        if (dist > tr + 8) {
          const ux = dx / dist;
          const uy = dy / dist;
          const tipX = t.x - ux * (tr + 2.2);
          const tipY = t.y - uy * (tr + 2.2);
          const arrowLen = (4.6 + this.linkThickness * 1.1) / Math.max(0.8, Math.pow(this.scale, 0.25));
          const arrowHalfW = arrowLen * 0.46;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX - ux * arrowLen - uy * arrowHalfW, tipY - uy * arrowLen + ux * arrowHalfW);
          ctx.lineTo(tipX - ux * arrowLen + uy * arrowHalfW, tipY - uy * arrowLen - ux * arrowHalfW);
          ctx.closePath();
          ctx.fillStyle = strokeStyle;
          ctx.fill();
        }
      }
    };

    for (const item of bgEdges) drawObsidianEdge(item);
    for (const item of fgEdges) drawObsidianEdge(item);

    // 2. Draw Pure Minimal Obsidian Circular Nodes
    const isBeginner = this.audience === "beginner";
    const bgLabelQueue = [];
    const fgLabelQueue = [];

    for (const n of this.nodes) {
      if (!this._isNodeShown(n, visibleSet)) continue;
      if (this._bloomAnim) {
        const ni = this._bloomAnim.orderIndex.get(n.id) ?? 0;
        if (ni > bloomLimit) continue;
      }

      const isSteppingStone = isBeginner && n.isCoreHs === false;
      const inNeighbor = !neighborhood || neighborhood.has(n.id);
      const dispLabel = isBeginner && n.hsLabel ? n.hsLabel : n.label;
      const matchesSearch =
        !this.searchQuery ||
        dispLabel.toLowerCase().includes(this.searchQuery) ||
        n.label.toLowerCase().includes(this.searchQuery) ||
        n.fullTitle.toLowerCase().includes(this.searchQuery);
      const matchesGroup = !this.activeGroupFilter || n.clusterKey === this.activeGroupFilter;
      const matchesSubgroup = !hasSubgroupFilter || this.activeSubgroupNodeIds.has(n.id);

      const isSelected = n.id === this.selectedId;
      const isHovered = this.hoveredNode === n;
      const isMastered = this.masteredSet && this.masteredSet.has(n.id);
      const isSprout = n.kind === "sprout" || n.kind === "custom-sprout";
      const isFocusedPrimary = isHovered || isSelected;

      let isHighlighted = true;
      if (this.searchQuery) {
        isHighlighted = matchesSearch;
      } else if (focusId) {
        isHighlighted = inNeighbor;
      } else if (hasSubgroupFilter) {
        isHighlighted = matchesSubgroup;
      } else if (this.activeGroupFilter) {
        isHighlighted = matchesGroup;
      }

      let nodeAlpha = 1.0;
      if (isHighlightState && !isHighlighted && !isFocusedPrimary) {
        nodeAlpha = 0.28;
      } else if (isSteppingStone && !isFocusedPrimary && !isHighlightState) {
        nodeAlpha = 0.52;
      }

      const drawRadius = this._getNodeRadius(n);
      const baseColor = this._getNodeColor(n);
      const fillColor = isFocusedPrimary
        ? accentHex
        : this.searchQuery && matchesSearch
        ? accentHex
        : baseColor;

      ctx.save();
      ctx.globalAlpha = nodeAlpha;

      // Subtle halo on primary focused node or active directory subgroup node
      if (isFocusedPrimary) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius + 4.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentRgb}, ${0.18})`;
        ctx.fill();
      } else if (hasSubgroupFilter && matchesSubgroup && !focusId) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius + 3.6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(17, 17, 17, 0.08)";
        ctx.fill();
      }

      // Clean solid Obsidian circle
      ctx.beginPath();
      ctx.arc(n.x, n.y, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Refined outer ring for mastered concepts or sprout proposals (zero sticker clutter)
      if (isMastered && !isFocusedPrimary) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius + 2.4, 0, Math.PI * 2);
        ctx.lineWidth = 1.35;
        ctx.strokeStyle = "#4ca65c";
        ctx.stroke();
      } else if (isSprout && !isFocusedPrimary) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius + 2.2, 0, Math.PI * 2);
        ctx.setLineDash([2.5, 2.5]);
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();

      // Label visibility:
      // 1. Highlighted / focused nodes are rendered crisp on top (0.94 - 1.0)
      // 2. When any part is highlighted, OTHER nodes STILL keep their names softly visible
      //    (0.44 - 0.56) so spatial orientation across the whole knowledge graph is never lost!
      const isPriorityLabel =
        isFocusedPrimary ||
        (isHighlightState && isHighlighted);

      const degreeBoost = Math.min(0.45, Math.sqrt(n.degree || 1) * 0.11) + (n.kind === "question" ? 0.22 : 0);
      const effectiveZoom = this.scale + degreeBoost - this.textFadeThreshold * 0.35;
      const baseFade = Math.max(0, Math.min(1, (effectiveZoom - 0.52) / 0.42));

      let labelAlpha = 0;
      if (isPriorityLabel) {
        labelAlpha = isFocusedPrimary ? 1.0 : 0.95;
      } else if (isHighlightState) {
        // Non-highlighted nodes remain clearly labeled in muted ink so user always sees context
        const contextFloor = this.textFadeThreshold <= 0.6 ? (n.kind === "question" ? 0.76 : 0.72) : 0.24;
        labelAlpha = Math.max(contextFloor, baseFade * 0.58);
      } else {
        labelAlpha = Math.max(this.textFadeThreshold <= 0.2 ? 0.86 : 0, baseFade * nodeAlpha * 0.88);
      }

      if (labelAlpha > 0.04) {
        const entry = {
          n,
          dispLabel,
          drawRadius,
          labelAlpha,
          isFocusedPrimary,
          isPriorityLabel,
        };
        if (isPriorityLabel) fgLabelQueue.push(entry);
        else bgLabelQueue.push(entry);
      }
    }

    // 3. Labels are drawn in screen pixels (never below 12px). Where they would collide,
    // focused, highlighted, experiment and well-connected nodes win; the rest appear on zoom.
    ctx.restore();

    const baseFont = Math.max(12, Math.min(13.5, 11.5 / Math.pow(this.scale, 0.32)));
    const rank = (item) =>
      item.isFocusedPrimary ? 0 : item.isPriorityLabel ? 1 : item.n.kind === "question" ? 2 : 3;
    const ordered = [...fgLabelQueue, ...bgLabelQueue].sort(
      (a, b) => rank(a) - rank(b) || (b.n.degree || 0) - (a.n.degree || 0)
    );

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    const visibleLabels = [];
    for (const item of ordered) {
      const { n, dispLabel, drawRadius, isFocusedPrimary, isPriorityLabel } = item;
      const strong = isPriorityLabel && isHighlightState;
      const fontSize = isFocusedPrimary ? baseFont + 0.9 : strong ? baseFont + 0.3 : baseFont;
      const font = `${isFocusedPrimary ? "650" : strong ? "550" : "450"} ${fontSize.toFixed(1)}px Inter, -apple-system, "PingFang SC", sans-serif`;
      ctx.font = font;
      const w = ctx.measureText(dispLabel).width;
      const x = n.x * this.scale + this.tx;
      const y = (n.y + drawRadius) * this.scale + this.ty + Math.max(10, fontSize * 0.95);
      const rect = { x: x - w / 2 - 3, y: y - fontSize * 0.65, w: w + 6, h: fontSize * 1.3 };
      if (!isFocusedPrimary && placedRects.some((r) => rectsOverlap(r, rect))) continue;
      placedRects.push(rect);
      visibleLabels.push({ ...item, font, x, y, strong });
    }

    // Lowest rank first, so the focused label always ends up on top.
    for (let i = visibleLabels.length - 1; i >= 0; i--) {
      const { dispLabel, labelAlpha, isFocusedPrimary, isPriorityLabel, strong, font, x, y } = visibleLabels[i];
      ctx.globalAlpha = labelAlpha;
      ctx.font = font;
      // Soft background halo keeps characters legible over hairlines without drawing any box
      ctx.lineWidth = isPriorityLabel ? 3.2 : 2.6;
      ctx.strokeText(dispLabel, x, y);
      ctx.fillStyle = isFocusedPrimary ? "#111111" : strong ? "#18181b" : "#3c3c43";
      ctx.fillText(dispLabel, x, y);
    }
    ctx.restore();
  }

  // Coalesce input changes into one frame; a settled graph needs no idle loop.
  _requestDraw() {
    if (this._destroyed || this._raf !== null) return;
    this._raf = requestAnimationFrame((now) => {
      if (this._camAnim) {
        const a = this._camAnim;
        const t = Math.min(1, (now - a.startTs) / a.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        this.tx = a.startTx + (a.targetTx - a.startTx) * ease;
        this.ty = a.startTy + (a.targetTy - a.startTy) * ease;
        this.scale = a.startScale + (a.targetScale - a.startScale) * ease;
        this._notifyZoom();
        if (t >= 1) this._camAnim = null;
      }
      this._tickPhysics();
      this._draw(now);
      this._raf = null;
      if (this._physicsActive() || this._camAnim || this._bloomAnim) this._requestDraw();
    });
  }

  destroy() {
    this._destroyed = true;
    document.fonts?.removeEventListener?.("loadingdone", this._onFontsLoaded);
    if (this._raf !== null) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("pointermove", this._onWinMove);
    window.removeEventListener("pointerup", this._onWinUp);
    window.removeEventListener("pointercancel", this._onWinUp);
  }
}
