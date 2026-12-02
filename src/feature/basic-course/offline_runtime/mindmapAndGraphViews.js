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
      ? "5大动手实验主线 + 1条大学科研选学"
      : "点右侧「+展开」逐层打开实验";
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
    this.svg.addEventListener("mousedown", (e) => {
      if (e.target.closest("[data-mm-interactive='1']")) return;
      this.isPanning = true;
      this.panStart = { x: e.clientX - this.tx, y: e.clientY - this.ty };
    });
    this._onWinMove = (e) => {
      if (!this.isPanning) return;
      this.tx = e.clientX - this.panStart.x;
      this.ty = e.clientY - this.panStart.y;
      this._applyTransform();
    };
    this._onWinUp = () => {
      this.isPanning = false;
    };
    window.addEventListener("mousemove", this._onWinMove);
    window.addEventListener("mouseup", this._onWinUp);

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
    window.removeEventListener("mousemove", this._onWinMove);
    window.removeEventListener("mouseup", this._onWinUp);
  }

  _applyTransform() {
    this.gRoot.setAttribute(
      "transform",
      `translate(${this.tx.toFixed(1)}, ${this.ty.toFixed(1)}) scale(${this.scale.toFixed(3)})`
    );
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
    const isDark = config.canvasTheme === "dark";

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
            stroke: ${isDark ? "#38d1a7" : "#1a3a3a"} !important;
            stroke-width: 2px !important;
          }
          .mm-toggle-pill:hover rect {
            filter: brightness(1.06);
          }
        </style>
      </defs>
    `);

    for (const ed of layoutEdges) {
      const sx = ed.source.x + ed.source.w + (ed.source.totalChildren > 0 ? 58 : 0);
      const sy = ed.source.y;
      const tx = ed.target.x;
      const ty = ed.target.y;
      const cx1 = sx + (tx - sx) * 0.45;
      const cx2 = sx + (tx - sx) * 0.55;

      const tNode = ed.target.node;
      const isSprout = tNode.nodeType === "exp-sprout" || tNode.nodeType === "exp-custom-sprout";
      const inSpotlight = this.projectedQuestion ? ancestorLit.has(tNode.id) : true;
      const starInfo = starByConcept.get(tNode.id);

      let stroke = normalizeAccent(tNode.color || BRANCH_COLORS[tNode.branch || tNode.name], isDark ? "#4ea898" : "#9b9484");
      let strokeWidth = ed.target.depth === 1 ? 2.1 : 1.5;
      let opacity = inSpotlight ? (isDark ? 0.78 : 0.72) : 0.34;

      if (starInfo) {
        stroke = starInfo.stars === 3 ? "#b87c14" : starInfo.stars === 2 ? "#1d6b63" : "#6b4c9a";
        strokeWidth = starInfo.stars === 3 ? 2.8 : 2.1;
        opacity = 0.96;
      }

      parts.push(
        `<path d="M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ty}, ${tx} ${ty}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-opacity="${opacity}" ${
          isSprout ? 'stroke-dasharray="6 4"' : ""
        } />`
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
          <rect width="244" height="24" rx="12" fill="${isDark ? "#271815" : "#fdf3ef"}" stroke="#b4432a" stroke-width="1.2" />
          <text x="122" y="15.5" text-anchor="middle" font-size="11.5" font-weight="600" fill="${isDark ? "#f6b8a8" : "#8f311c"}">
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

      let bgFill = isRoot ? "#1a3a3a" : isDark ? "#132629" : isSteppingStone ? "#faf5e8" : "#ffffff";
      let textFill = isRoot ? "#fffaf0" : isDark ? "#edf7f5" : isSteppingStone ? "#5b574f" : "#0a0a0a";
      let subFill = isRoot ? "rgba(255,250,240,0.78)" : isDark ? "#9cbab3" : isSteppingStone ? "#7d776b" : "#6a655c";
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
        : isDark
        ? "rgba(130, 179, 171, 0.32)"
        : isSteppingStone
        ? "#d3ccbd"
        : "#dcd5c5";
      let strokeW = isSelected ? 2.2 : starInfo ? 2.0 : isMastered ? 1.8 : 1.15;

      if (starInfo && !isDark) {
        bgFill = starInfo.stars === 3 ? "#fef9ee" : "#eff7f5";
      } else if (isSelected && !isRoot && !isDark) {
        bgFill = "#fdf4f2";
      } else if (isMastered && !isRoot && !isDark) {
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
          <rect x="0" y="1.5" width="${it.w}" height="${it.h}" rx="10" fill="${isDark ? "rgba(0,0,0,0.24)" : "rgba(10,10,10,0.032)"}" />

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
                     <rect width="42" height="20" rx="6" fill="${isDark ? "#1e3338" : "#efeae0"}" stroke="${isDark ? "#33545c" : "#d3ccbd"}" stroke-width="1" />
                     <text x="21" y="13.5" text-anchor="middle" font-size="11" font-weight="500" fill="${isDark ? "#9cbab3" : "#6a655c"}">选学</text>
                   </g>`
                : n.isFlagship && it.depth === 1
                ? `<g transform="translate(${it.w - 66}, 8)">
                     <rect width="58" height="20" rx="6" fill="#f7eedc" stroke="rgba(168,108,18,0.35)" stroke-width="1" />
                     <text x="29" y="13.5" text-anchor="middle" font-size="11" font-weight="600" fill="#8b5a0c">推荐起点</text>
                   </g>`
                : !isRoot
                ? `<text x="${it.w - 14}" y="${it.h / 2 + 5}" text-anchor="middle" font-size="15" font-weight="500" fill="${
                    isDark ? "#72a8a0" : "#9b9484"
                  }">›</text>`
                : ""
            }
          </g>

          ${
            it.totalChildren > 0
              ? `<g class="mm-toggle-pill" data-mm-interactive="1" data-node-toggle="${escapeHtml(n.id)}" transform="translate(${it.w + 6}, ${
                  it.h / 2 - 13
                })" style="cursor:pointer">
                   <rect width="50" height="26" rx="13" fill="${it.isCollapsed ? accent : isDark ? "#172d32" : "#faf5e8"}" stroke="${
                     it.isCollapsed ? accent : isDark ? "rgba(130,179,171,0.35)" : "#d5cebe"
                   }" stroke-width="1.2" />
                   <text x="25" y="17" text-anchor="middle" font-size="11.5" font-weight="600" fill="${
                     it.isCollapsed ? "#ffffff" : isDark ? "#dcebe7" : "#3a3a3a"
                   }">${it.isCollapsed ? `+展开` : `收起`}</text>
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
 * Six Thematic Region Anchors for Clean, Collision-Free Default Obsidian Graph!
 */
const CLUSTER_SECTORS = {
  calcite_optics: { cx: -345, cy: -225, rx: 255, ry: 178, title: "冰洲石双折射与偏振", tint: "rgba(26, 58, 58, 0.032)", accent: "#1a3a3a" },
  luminescence:   { cx: -355, cy: 215,  rx: 265, ry: 185, title: "激发红光与 260ms 余晖", tint: "rgba(155, 58, 114, 0.030)", accent: "#8c3a62" },
  measurement:    { cx: 0,    cy: 280,  rx: 220, ry: 145, title: "高速快门与对照方法", tint: "rgba(154, 98, 16, 0.030)", accent: "#9a6210" },
  reflection:     { cx: 10,   cy: -265, rx: 205, ry: 136, title: "界面反射与折射匹配", tint: "rgba(29, 107, 99, 0.030)", accent: "#1d6b63" },
  chromatic:      { cx: 365,  cy: -200, rx: 235, ry: 158, title: "色偏振与鲁伯特之泪", tint: "rgba(180, 67, 42, 0.030)", accent: "#b4432a" },
  rotation_scat:  { cx: 365,  cy: 195,  rx: 255, ry: 185, title: "糖水旋光与天光散射", tint: "rgba(31, 78, 121, 0.030)", accent: "#1f4e79" },
};

function resolveClusterKey(item, kind) {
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
    this.tooltip.style.cssText =
      "position:absolute;pointer-events:none;z-index:30;padding:9px 13px;border-radius:11px;font-size:12.5px;max-width:290px;display:none;box-shadow:0 8px 24px rgba(0,0,0,0.22);";

    this.viewportEl.innerHTML = "";
    this.viewportEl.appendChild(this.canvas);
    this.viewportEl.appendChild(this.tooltip);

    this.scale = 0.86;
    this.tx = 0;
    this.ty = 0;
    this.canvasTheme = "paper";
    this.audience = "undergrad";
    this.hsCoreOnly = false;
    this.masteredSet = new Set();
    this.minStars = 1;
    this.showSemanticEdges = true;
    this.localFocusOnly = false;
    this.selectedId = "I4";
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
    // Pre-settle physics + anti-overlap synchronously for 90 ticks so initial frame is 100% crisp & collision-free!
    for (let k = 0; k < 95; k++) {
      this._tickPhysics();
    }
    this._bindEvents();
    this._resize();
    this._startLoop();
  }

  _buildGraphModel(customSprouts = []) {
    const prevPos = new Map(this.nodes.map((n) => [n.id, { x: n.x, y: n.y, pinned: n.pinned }]));
    this.nodes = [];
    this.edges = [];
    const clusterCounts = {};
    const nextSlotInCluster = (ckey, isHub) => {
      const idx = clusterCounts[ckey] || 0;
      clusterCounts[ckey] = idx + 1;
      const sec = CLUSTER_SECTORS[ckey];
      const goldenAngle = idx * 2.39996;
      const rad = isHub ? 38 + (idx % 3) * 34 : 78 + Math.sqrt(idx) * 36;
      return {
        x: sec.cx + Math.cos(goldenAngle) * Math.min(sec.rx - 15, rad * 1.18),
        y: sec.cy + Math.sin(goldenAngle) * Math.min(sec.ry - 15, rad * 0.85),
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
        hsLabel: q.isCoreHs === false ? `[选学] ${q.id}` : hsLbl,
        isCoreHs: q.isCoreHs !== false,
        labelHalfW: Math.max(46, Math.max(lbl.length, hsLbl.length) * 6.2),
        fullTitle: `${q.unit} · ${q.title}`,
        hsFullTitle: q.hs ? `${q.unit} · ${q.hs.title}` : `${q.unit} · ${q.title}`,
        kind: "question",
        clusterKey: ckey,
        unit: q.unit,
        isFlagship: q.isFlagship,
        color: UNIT_COLORS[q.unit] || "#1a3a3a",
        radius: q.isFlagship ? 15.5 : 13,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        pinned: pos.pinned || false,
        raw: q,
      });
    }

    for (const c of this.data.concepts) {
      const ckey = resolveClusterKey(c, "concept");
      const pos = prevPos.get(c.id) || nextSlotInCluster(ckey, false);
      const degCount = Math.max(1, c.usedInQuestions.length);
      const isCore = c.isCoreHs !== false;
      const hsSubShort = c.hs && c.hs.subtitle ? c.hs.subtitle : "";
      const hsLbl = isCore
        ? c.name.length <= 5 && hsSubShort
          ? `${c.name}·${hsSubShort}`
          : hsSubShort || c.name
        : `[选学] ${c.name}`;
      this.nodes.push({
        id: c.id,
        label: c.name,
        hsLabel: hsLbl,
        isCoreHs: isCore,
        labelHalfW: Math.max(36, Math.max(c.name.length, hsLbl.length) * 5.8),
        fullTitle: `${c.domain} / ${c.branch} / ${c.name}`,
        hsFullTitle: isCore
          ? `中学核心 · ${c.name}（${c.hs?.subtitle || ""}）`
          : `大学选学 · ${c.name}`,
        kind: "concept",
        clusterKey: ckey,
        branch: c.branch,
        color: BRANCH_COLORS[c.branch] || "#1d6b63",
        radius: 7.5 + Math.min(5.5, degCount * 1.1),
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        pinned: pos.pinned || false,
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
        labelHalfW: Math.max(42, lbl.length * 6),
        fullTitle: `开放探索课题 · ${g.title}`,
        kind: "sprout",
        clusterKey: ckey,
        color: "#1f7a4c",
        radius: 11,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        pinned: false,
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
        labelHalfW: Math.max(44, lbl.length * 6),
        fullTitle: `学生新芽 · ${sp.title}`,
        kind: "custom-sprout",
        clusterKey: ckey,
        color: "#1f7a4c",
        radius: 12,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        pinned: false,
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
    this.alpha = 1.0;
  }

  updateConfig(cfg = {}) {
    if (cfg.customSprouts) {
      this._buildGraphModel(cfg.customSprouts);
      for (let k = 0; k < 75; k++) {
        this._tickPhysics();
      }
    }
    if (cfg.canvasTheme) this.canvasTheme = cfg.canvasTheme;
    if (cfg.audience) this.audience = cfg.audience;
    if (cfg.hsCoreOnly != null) this.hsCoreOnly = cfg.hsCoreOnly;
    if (cfg.masteredSet) this.masteredSet = cfg.masteredSet;
    if (cfg.minStars != null) this.minStars = cfg.minStars;
    if (cfg.showSemanticEdges != null) this.showSemanticEdges = cfg.showSemanticEdges;
    if (cfg.localFocusOnly != null) this.localFocusOnly = cfg.localFocusOnly;
    if (cfg.selectedId !== undefined) this.selectedId = cfg.selectedId;
    if (cfg.searchQuery !== undefined) this.searchQuery = cfg.searchQuery.trim().toLowerCase();
    this.alpha = Math.max(this.alpha, 0.28);
  }

  _resize() {
    const rect = this.viewportEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = Math.max(260, rect.width);
    this.height = Math.max(260, rect.height);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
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
      if (vis && !vis.has(n.id)) continue;
      minX = Math.min(minX, n.x - 65);
      maxX = Math.max(maxX, n.x + 65);
      minY = Math.min(minY, n.y - 45);
      maxY = Math.max(maxY, n.y + 45);
    }
    if (!isFinite(minX)) { minX = -600; maxX = 600; minY = -420; maxY = 420; }
    const bw = Math.max(320, maxX - minX);
    const bh = Math.max(280, maxY - minY);
    const sx = (this.width - 64) / bw;
    const sy = (this.height - 110) / bh;
    this.scale = Math.max(0.36, Math.min(1.18, Math.min(sx, sy)));
    this.tx = this.width / 2 - ((minX + maxX) / 2) * this.scale;
    this.ty = this.height / 2 - ((minY + maxY) / 2) * this.scale + 8;
  }

  zoomBy(factor) {
    this.scale = Math.max(0.32, Math.min(2.6, this.scale * factor));
  }

  _screenToWorld(sx, sy) {
    return { x: (sx - this.tx) / this.scale, y: (sy - this.ty) / this.scale };
  }

  _pickNode(sx, sy) {
    const w = this._screenToWorld(sx, sy);
    const activeSet = this._getVisibleNodeSet();
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (activeSet && !activeSet.has(n.id)) continue;
      const hitR = n.radius + 7 / this.scale;
      if (Math.hypot(w.x - n.x, w.y - n.y) <= hitR) return n;
      // Also allow clicking directly on the node's text label!
      if (Math.abs(w.x - n.x) <= n.labelHalfW && w.y >= n.y + n.radius && w.y <= n.y + n.radius + 20) {
        return n;
      }
    }
    return null;
  }

  _bindEvents() {
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.viewportEl);
    }

    this.canvas.addEventListener("mousedown", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const hit = this._pickNode(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        this.draggingNode = hit;
        this._dragMoved = false;
        this.alpha = 0.45;
      } else {
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.tx, y: e.clientY - this.ty };
      }
    });

    this._onWinMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.draggingNode) {
        const w = this._screenToWorld(sx, sy);
        this.draggingNode.x = w.x;
        this.draggingNode.y = w.y;
        this.draggingNode.pinned = true;
        this._dragMoved = true;
        this.alpha = 0.35;
        return;
      }
      if (this.isPanning) {
        this.tx = e.clientX - this.panStart.x;
        this.ty = e.clientY - this.panStart.y;
        return;
      }

      if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
        const hit = this._pickNode(sx, sy);
        this.hoveredNode = hit;
        this.canvas.style.cursor = hit ? "pointer" : "grab";
        if (hit) {
          const isDark = this.canvasTheme === "dark";
          const titleText = this.audience === "beginner" && hit.hsFullTitle ? hit.hsFullTitle : hit.fullTitle;
          this.tooltip.style.display = "block";
          this.tooltip.style.left = `${Math.min(rect.width - 275, sx + 14)}px`;
          this.tooltip.style.top = `${Math.max(12, sy - 12)}px`;
          this.tooltip.style.background = isDark ? "#102024" : "#ffffff";
          this.tooltip.style.color = isDark ? "#edf7f5" : "#0a0a0a";
          this.tooltip.style.border = isDark ? "1px solid rgba(130,179,171,0.3)" : "1px solid #d5cebe";
          this.tooltip.style.borderLeft = `3px solid ${hit.color}`;
          this.tooltip.innerHTML = `
            <div style="font-weight:600;margin-bottom:3px;line-height:1.4">${escapeHtml(titleText)}</div>
            <div style="font-size:12px;color:${isDark ? "#38d1a7" : "#1d6b63"};font-weight:500">点击查看详解并记录到「来时的路」</div>
          `;
        } else {
          this.tooltip.style.display = "none";
        }
      }
    };

    this._onWinUp = () => {
      if (this.draggingNode && !this._dragMoved) {
        this.selectedId = this.draggingNode.id;
        if (this.options.onSelectEntity) this.options.onSelectEntity(this.draggingNode);
      }
      this.draggingNode = null;
      this.isPanning = false;
    };

    window.addEventListener("mousemove", this._onWinMove);
    window.addEventListener("mouseup", this._onWinUp);

    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.11 : 0.9;
        const next = Math.max(0.32, Math.min(2.6, this.scale * factor));
        this.tx = mx - ((mx - this.tx) / this.scale) * next;
        this.ty = my - ((my - this.ty) / this.scale) * next;
        this.scale = next;
      },
      { passive: false }
    );
  }

  _getFilteredEdges() {
    return this.edges.filter((ed) => {
      if (ed.edgeKind === "k-k" && !this.showSemanticEdges) return false;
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

  _tickPhysics() {
    if (this.alpha < 0.006) return;
    const nodes = this.nodes;
    const edges = this._getFilteredEdges();

    // 1. Charge + Label Bounding-Box Collision Resolution (Zero overlapping labels!)
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const minW = a.labelHalfW + b.labelHalfW + 20;
        const minH = a.radius + b.radius + 32;

        // Rectangular label anti-overlap push
        if (Math.abs(dx) < minW && Math.abs(dy) < minH) {
          const overlapX = minW - Math.abs(dx);
          const overlapY = minH - Math.abs(dy);
          if (overlapX < overlapY) {
            const pushX = (dx >= 0 ? 1 : -1) * overlapX * 0.22;
            if (!a.pinned && a !== this.draggingNode) a.vx -= pushX;
            if (!b.pinned && b !== this.draggingNode) b.vx += pushX;
          } else {
            const pushY = (dy >= 0 ? 1 : -1) * overlapY * 0.26;
            if (!a.pinned && a !== this.draggingNode) a.vy -= pushY;
            if (!b.pinned && b !== this.draggingNode) b.vy += pushY;
          }
        }

        const d2 = dx * dx + dy * dy + 120;
        if (d2 > 220000) continue;
        const d = Math.sqrt(d2);
        const rep = (1650 * this.alpha) / d2;
        const fx = (dx / d) * rep;
        const fy = (dy / d) * rep;
        if (!a.pinned && a !== this.draggingNode) { a.vx -= fx; a.vy -= fy; }
        if (!b.pinned && b !== this.draggingNode) { b.vx += fx; b.vy += fy; }
      }
    }

    // 2. Gentle spring attraction along same-cluster edges (cross-cluster stays relaxed so clusters don't collapse!)
    for (const ed of edges) {
      const s = this.nodeMap.get(ed.source);
      const t = this.nodeMap.get(ed.target);
      if (!s || !t) continue;
      const sameCluster = s.clusterKey === t.clusterKey;
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const targetLen = sameCluster ? (ed.stars === 3 ? 105 : 140) : 340;
      const strength = (sameCluster ? 0.018 : 0.003) * this.alpha;
      const f = (d - targetLen) * strength;
      const fx = (dx / d) * f;
      const fy = (dy / d) * f;
      if (!s.pinned && s !== this.draggingNode) { s.vx += fx; s.vy += fy; }
      if (!t.pinned && t !== this.draggingNode) { t.vx -= fx; t.vy -= fy; }
    }

    // 3. Thematic Cluster Anchor Gravity
    for (const n of nodes) {
      if (n.pinned || n === this.draggingNode) continue;
      const sec = CLUSTER_SECTORS[n.clusterKey] || CLUSTER_SECTORS.calcite_optics;
      n.vx += (sec.cx - n.x) * 0.022 * this.alpha;
      n.vy += (sec.cy - n.y) * 0.024 * this.alpha;

      n.vx *= 0.72;
      n.vy *= 0.72;
      n.x += n.vx;
      n.y += n.vy;
    }

    this.alpha *= 0.97;
  }

  _draw() {
    const ctx = this.ctx;
    if (!ctx) return;
    const isDark = this.canvasTheme === "dark";
    ctx.clearRect(0, 0, this.width, this.height);

    const focusId = this.hoveredNode ? this.hoveredNode.id : this.selectedId;
    const neighborhood = this._getNeighborhood(focusId);
    const visibleSet = this._getVisibleNodeSet();
    const edges = this._getFilteredEdges();

    ctx.save();
    ctx.translate(this.tx, this.ty);
    ctx.scale(this.scale, this.scale);

    // 0. Draw Architectural Thematic Region Zones & Subtle Pill Headers (when not in local-1-hop mode)
    if (!visibleSet) {
      for (const sec of Object.values(CLUSTER_SECTORS)) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sec.cx, sec.cy, sec.rx, sec.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "rgba(56, 209, 167, 0.028)" : sec.tint;
        ctx.fill();
        ctx.strokeStyle = isDark ? "rgba(130, 179, 171, 0.15)" : "rgba(26, 58, 58, 0.11)";
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);

        // Refined architectural zone badge centered on top arc
        ctx.font = "600 11.5px Inter, 'PingFang SC', sans-serif";
        const tw = ctx.measureText(sec.title).width;
        const px = 10;
        const bw = tw + px * 2 + 12;
        const bh = 22;
        const bx = sec.cx - bw / 2;
        const by = sec.cy - sec.ry - bh / 2;

        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(bx, by, bw, bh, 999);
        } else {
          ctx.rect(bx, by, bw, bh);
        }
        ctx.fillStyle = isDark ? "rgba(12, 25, 28, 0.92)" : "rgba(255, 250, 240, 0.94)";
        ctx.fill();
        ctx.strokeStyle = isDark ? "rgba(130, 179, 171, 0.22)" : "rgba(213, 204, 184, 0.85)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx + 11, by + bh / 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "#38d1a7" : (sec.accent || "#1a3a3a");
        ctx.fill();

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isDark ? "rgba(220, 238, 234, 0.82)" : "rgba(26, 58, 58, 0.78)";
        ctx.fillText(sec.title, bx + 19, by + bh / 2 + 0.5);
        ctx.restore();
      }
    }

    // 1. Draw Edges
    for (const ed of edges) {
      if (visibleSet && (!visibleSet.has(ed.source) || !visibleSet.has(ed.target))) continue;
      const s = this.nodeMap.get(ed.source);
      const t = this.nodeMap.get(ed.target);
      if (!s || !t) continue;

      const isDirectTouch = focusId && (ed.source === focusId || ed.target === focusId);
      const alpha = focusId ? (isDirectTouch ? 0.92 : 0.14) : 0.34;

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);

      if (ed.edgeKind === "growth" || ed.edgeKind === "growth-k") {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = `rgba(31, 122, 76, ${alpha})`;
        ctx.lineWidth = isDirectTouch ? 2.4 : 1.3;
      } else if (ed.edgeKind === "k-k") {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = isDark ? `rgba(140, 178, 171, ${alpha})` : `rgba(125, 119, 107, ${alpha})`;
        ctx.lineWidth = isDirectTouch ? 1.8 : 1.05;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle =
          ed.stars === 3
            ? `rgba(184, 124, 20, ${alpha})`
            : ed.stars === 2
            ? `rgba(29, 107, 99, ${alpha})`
            : `rgba(107, 76, 154, ${alpha})`;
        ctx.lineWidth = isDirectTouch ? (ed.stars === 3 ? 2.6 : 2.0) : 1.15;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Draw High-Contrast Nodes & Labels (with HS Skeleton Focus + Mastery Checkmarks!)
    const isBeginner = this.audience === "beginner";
    for (const n of this.nodes) {
      if (visibleSet && !visibleSet.has(n.id)) continue;
      const isSteppingStone = isBeginner && n.isCoreHs === false;
      if (isSteppingStone && this.hsCoreOnly && n.id !== this.selectedId) continue;

      const inNeighbor = !neighborhood || neighborhood.has(n.id);
      const dispLabel = isBeginner && n.hsLabel ? n.hsLabel : n.label;
      const matchesSearch =
        !this.searchQuery ||
        dispLabel.toLowerCase().includes(this.searchQuery) ||
        n.label.toLowerCase().includes(this.searchQuery) ||
        n.fullTitle.toLowerCase().includes(this.searchQuery);

      const isSelected = n.id === this.selectedId;
      const isHovered = this.hoveredNode === n;
      const isMastered = this.masteredSet && this.masteredSet.has(n.id);

      let nodeAlpha = !matchesSearch ? 0.35 : !inNeighbor ? 0.72 : 1.0;
      if (isSteppingStone && !isSelected && !isHovered) {
        nodeAlpha *= 0.52;
      }

      ctx.save();
      ctx.globalAlpha = nodeAlpha;

      const drawRadius = isSteppingStone && !isSelected ? Math.max(6.5, n.radius * 0.82) : n.radius;

      if (isSelected || isHovered || (inNeighbor && focusId && n.id !== focusId)) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius + (isSelected ? 7 : 4.5), 0, Math.PI * 2);
        ctx.fillStyle = isSelected
          ? "rgba(180, 67, 42, 0.22)"
          : isHovered
          ? "rgba(29, 107, 99, 0.24)"
          : "rgba(184, 124, 20, 0.16)";
        ctx.fill();
      }

      if (n.kind === "question") {
        const r = drawRadius;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = n.x + Math.cos(a) * r;
          const py = n.y + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = isSteppingStone ? "#8c867b" : n.color;
        ctx.fill();
        if (isSteppingStone) ctx.setLineDash([4, 3]);
        ctx.lineWidth = isSelected ? 2.6 : isMastered ? 2.2 : 1.6;
        ctx.strokeStyle = isSelected ? "#e8b94a" : isMastered ? "#1f7a4c" : isDark ? "#0d1b1d" : "#fffaf0";
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (n.kind === "sprout" || n.kind === "custom-sprout") {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "#134231" : "#e5f4ec";
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = "#1f7a4c";
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawRadius, 0, Math.PI * 2);
        ctx.fillStyle = isSteppingStone ? (isDark ? "#2d4347" : "#d5cebe") : n.color;
        ctx.fill();
        if (isSteppingStone) ctx.setLineDash([3, 3]);
        ctx.lineWidth = isSelected ? 2.4 : isMastered ? 2.1 : 1.5;
        ctx.strokeStyle = isSelected ? "#b4432a" : isMastered ? "#1f7a4c" : isSteppingStone ? "#8c867b" : isDark ? "#0d1b1d" : "#fffaf0";
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw crisp green "✓" Mastery Badge on top-right of mastered nodes
      if (isMastered) {
        const bx = n.x + drawRadius * 0.75;
        const by = n.y - drawRadius * 0.75;
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#1f7a4c";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = isDark ? "#0d1b1d" : "#fffaf0";
        ctx.stroke();
        ctx.font = "700 8px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("✓", bx, by + 2.8);
      }

      ctx.font = `${n.kind === "question" ? "600 12px" : isSteppingStone ? "500 10.5px" : "600 11px"} Inter, "PingFang SC", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = isDark ? "rgba(13, 27, 29, 0.92)" : "rgba(255, 250, 240, 0.94)";
      ctx.strokeText(dispLabel, n.x, n.y + drawRadius + 14);
      ctx.fillStyle = isSelected
        ? isDark
          ? "#e8b94a"
          : "#9a331d"
        : isSteppingStone
        ? isDark
          ? "#8fa8a2"
          : "#7a7468"
        : isDark
        ? "#edf7f5"
        : "#1a1a1a";
      ctx.fillText(dispLabel, n.x, n.y + drawRadius + 14);

      ctx.restore();
    }

    ctx.restore();
  }

  _startLoop() {
    const step = () => {
      this._tickPhysics();
      this._draw();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  destroy() {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("mousemove", this._onWinMove);
    window.removeEventListener("mouseup", this._onWinUp);
  }
}
