// ============================================================================
// Always-Visible Docked Click-Path Tree Map (Workbench Stage Bottom Dock)
// Inspired by Mobbin n8n Execution Canvas & LangChain Studio bottom panels:
// - Permanently docked beneath the graph canvas inside .wb-stage
// - Zero obstruction of graph toolbar, Obsidian controls, zoom HUD, or right lesson drawer
// - Always renders the interactive 2D SVG click-path tree (1-node, linear, or multi-branch)
// - Slim return pill in Sandbox when navigated from a Workbench graph node
// ============================================================================

import { escapeHtml, uiIcon } from "./mathAndHelpers.js";

const TRAIL_STORAGE_KEY = "polarcraft_bc_trail_tree_v24";

const KIND_DOT_COLOR = {
  question: "#2e5bff",
  step: "#2e5bff",
  concept: "#4e7ab5",
  calculator: "#d97706",
  sandbox: "#26b84c",
  sprout: "#26b84c",
  "custom-sprout": "#26b84c",
  welcome: "#6e6e73",
};

export class TrailTreeManager {
  constructor(data) {
    this.data = data;
    this.nodes = [];
    this.currentUid = null;
    this.lastLoopBack = null;
    this._load();
  }

  _load() {
    try {
      const raw = sessionStorage.getItem(TRAIL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          this.nodes = parsed.nodes;
          this.currentUid = parsed.currentUid || this.nodes[this.nodes.length - 1].uid;
          this.lastLoopBack = parsed.lastLoopBack || null;
          return;
        }
      }
    } catch (_) {}
    this.resetToDefault();
  }

  _save() {
    try {
      sessionStorage.setItem(
        TRAIL_STORAGE_KEY,
        JSON.stringify({
          nodes: this.nodes,
          currentUid: this.currentUid,
          lastLoopBack: this.lastLoopBack,
        })
      );
    } catch (_) {}
  }

  resetToDefault() {
    const rootUid = "tr-1";
    this.nodes = [
      {
        uid: rootUid,
        parentUid: null,
        kind: "question",
        id: "I4",
        label: "I4 绿光激发红光",
        icon: "",
        tab: "workbench",
        visits: 1,
      },
    ];
    this.currentUid = rootUid;
    this.lastLoopBack = null;
    this._save();
  }

  resolveLabelAndIcon(kind, id, extraTitle = "") {
    if (kind === "welcome") return { label: "起始导览", icon: "" };
    if (kind === "question") {
      const q = this.data.questionCases.find((x) => x.id === id);
      const short = q ? q.title.split("：")[0] : id;
      return { label: `${id} ${short}`, icon: "" };
    }
    if (kind === "step") {
      const s = this.data.experimentSteps.find((x) => x.id === id);
      return { label: s ? `${s.id} ${s.title}` : id, icon: "" };
    }
    if (kind === "concept") {
      const c = this.data.concepts.find((x) => x.id === id);
      return { label: c ? c.name : id, icon: "" };
    }
    if (kind === "calculator") {
      const c = this.data.calculators.find((x) => x.id === id);
      return { label: c ? `${c.code} ${c.title.slice(0, 10)}…` : id, icon: "" };
    }
    if (kind === "sandbox") {
      return { label: "冰洲石光路台", icon: "" };
    }
    if (kind === "sprout" || kind === "custom-sprout") {
      return { label: extraTitle || `${id} 实验想法`, icon: "" };
    }
    return { label: extraTitle || id, icon: "" };
  }

  recordStep(kind, id, tab = "workbench", extraTitle = "") {
    if (!kind || !id || kind === "welcome" || kind === "taxonomy") {
      return { status: "ignored", node: null };
    }

    const cur = this.getNode(this.currentUid);
    if (cur && cur.kind === kind && cur.id === id) {
      return { status: "same", node: cur };
    }

    const existingAny = this.nodes.find((n) => n.kind === kind && n.id === id);
    if (existingAny) {
      existingAny.visits = (existingAny.visits || 1) + 1;
      if (
        cur &&
        cur.uid !== existingAny.uid &&
        cur.parentUid !== existingAny.uid &&
        existingAny.parentUid !== cur.uid
      ) {
        this.lastLoopBack = { fromUid: cur.uid, toUid: existingAny.uid };
      } else {
        this.lastLoopBack = null;
      }
      this.currentUid = existingAny.uid;
      this._save();
      return { status: "revisited", node: existingAny };
    }

    this.lastLoopBack = null;
    const meta = this.resolveLabelAndIcon(kind, id, extraTitle);
    const uid = `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const newNode = {
      uid,
      parentUid: cur ? cur.uid : null,
      kind,
      id,
      label: meta.label,
      icon: "",
      tab,
      visits: 1,
    };
    this.nodes.push(newNode);
    this.currentUid = uid;
    this._save();
    return { status: "added", node: newNode };
  }

  pruneSideBranches() {
    const chain = this.getActiveChain();
    if (chain.length === 0) return;
    const keepSet = new Set(chain.map((n) => n.uid));
    this.nodes = this.nodes.filter((n) => keepSet.has(n.uid));
    this.lastLoopBack = null;
    this._save();
  }

  jumpToUid(uid) {
    const target = this.getNode(uid);
    if (!target) return null;
    this.lastLoopBack = null;
    this.currentUid = uid;
    this._save();
    return target;
  }

  stepBack() {
    const cur = this.getNode(this.currentUid);
    if (cur && cur.parentUid) return this.jumpToUid(cur.parentUid);
    return null;
  }

  jumpToOrigin() {
    if (this.nodes.length === 0) return null;
    return this.jumpToUid(this.nodes[0].uid);
  }

  getNode(uid) {
    return this.nodes.find((n) => n.uid === uid) || null;
  }

  getChildren(uid) {
    return this.nodes.filter((n) => n.parentUid === uid);
  }

  getActiveChain() {
    const chain = [];
    let cursor = this.getNode(this.currentUid);
    const guard = new Set();
    while (cursor && !guard.has(cursor.uid)) {
      guard.add(cursor.uid);
      chain.unshift(cursor);
      cursor = cursor.parentUid ? this.getNode(cursor.parentUid) : null;
    }
    return chain;
  }

  getLastWorkbenchNode() {
    const chain = this.getActiveChain();
    for (let i = chain.length - 1; i >= 0; i--) {
      if (chain[i].tab === "workbench" && chain[i].kind !== "sandbox" && chain[i].kind !== "calculator") {
        return chain[i];
      }
    }
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (n.tab === "workbench" && n.kind !== "sandbox" && n.kind !== "calculator") {
        return n;
      }
    }
    return null;
  }

  countBranches() {
    const parentSet = new Set(this.nodes.map((n) => n.parentUid).filter(Boolean));
    const leaves = this.nodes.filter((n) => !parentSet.has(n.uid));
    return Math.max(1, leaves.length);
  }

  /**
   * Slim return pill shown inside Sandbox when the user navigated from a Workbench graph node.
   */
  renderSandboxReturnHtml() {
    const lastWb = this.getLastWorkbenchNode();
    if (!lastWb) return "";
    return `
      <div class="bc-trail-ribbon bc-trail-ribbon--return">
        <div class="bc-trail-inner">
          <button type="button" class="bc-trail-return-pill" data-trail-jump="${lastWb.uid}">
            ${uiIcon("arrowLeft", 12)}
            <span>返回图谱节点</span>
            <span class="bc-trail-return-sep">·</span>
            <span class="pc-dot" style="background:${KIND_DOT_COLOR[lastWb.kind] || "#1a3a3a"}"></span>
            <strong>${escapeHtml(lastWb.label)}</strong>
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Permanently visible bottom-docked 2D click-path tree diagram for Workbench.
   * Lives strictly inside .wb-stage below the graph viewport so it never covers any canvas HUD or right drawer.
   */
  renderTrailBarHtml(options = {}) {
    const isDark = options.canvasTheme === "dark";
    const isTall = Boolean(options.dockTall);
    const cur = this.getNode(this.currentUid);
    const canBack = Boolean(cur && cur.parentUid);
    const branchCount = this.countBranches();
    const totalSteps = this.nodes.length;
    const countMeta = branchCount > 1 ? `${totalSteps} 节点 · ${branchCount} 分支` : `${totalSteps} 节点`;

    return `
      <section id="trail-dock-panel" class="bc-trail-dock" aria-label="探索路径导图">
        <div
          id="trail-dock-resizer"
          class="bc-trail-dock-resizer"
          role="separator"
          aria-orientation="horizontal"
          aria-label="拖拽调整探索路径导图高度"
          title="拖拽调整路径导图高度（双击恢复默认）"
          tabindex="0"
        ></div>
        <div class="bc-trail-dock-head">
          <div class="bc-trail-dock-head-left">
            <span class="bc-trail-label">
              ${uiIcon("branch", 13)}
              <span>探索路径导图</span>
            </span>
            <span class="bc-trail-count tabular-nums">${countMeta}</span>
            <span class="bc-trail-dock-hint">点击节点回溯并分叉 · 拖拽空白平移</span>
          </div>
          <div class="bc-trail-dock-actions">
            <button type="button" id="trail-back-btn" class="bc-trail-btn" ${!canBack ? "disabled" : ""} title="返回上一节点">
              ${uiIcon("arrowLeft", 12)} 上一步
            </button>
            ${
              totalSteps > 1
                ? `<button type="button" id="trail-origin-btn" class="bc-trail-btn" title="回到起点">起点</button>`
                : ""
            }
            ${
              branchCount >= 2
                ? `<button type="button" id="trail-prune-btn" class="bc-trail-btn" title="仅保留起点到当前节点的主线">
                     ${uiIcon("scissors", 12)} 清理旁支
                   </button>`
                : ""
            }
            ${
              totalSteps > 1
                ? `<button type="button" id="trail-reset-btn" class="bc-trail-btn" title="清空路径">重置</button>`
                : ""
            }
            <button type="button" id="trail-dock-size-btn" class="bc-trail-btn bc-trail-btn--size" aria-pressed="${isTall}" title="${isTall ? "恢复标准高度" : "加高导图区域"}">
              ${uiIcon(isTall ? "chevronDown" : "chevronUp", 12)}
              <span>${isTall ? "标准" : "加高"}</span>
            </button>
          </div>
        </div>
        ${this._renderAlwaysVisiblePathSvg({ branchCount, isDark })}
      </section>
    `;
  }

  _renderAlwaysVisiblePathSvg({ branchCount, isDark }) {
    const root = this.nodes[0];
    const isCompact = branchCount >= 3;
    const STEP_X = isCompact ? 196 : 210;
    const ROW_H = isCompact ? 34 : 40;
    const BOX_W = isCompact ? 168 : 182;
    const BOX_H = isCompact ? 26 : 30;
    const PAD_X = 16;
    const PAD_Y = 18;

    let leafIdx = 0;
    const laidOut = [];
    const posMap = new Map();
    const edges = [];

    const visit = (node, depth, parentItem) => {
      const children = this.getChildren(node.uid);
      const item = { node, depth, x: PAD_X + depth * STEP_X, y: 0, w: BOX_W, h: BOX_H };
      laidOut.push(item);
      posMap.set(node.uid, item);
      if (children.length === 0) {
        item.y = PAD_Y + BOX_H / 2 + leafIdx * ROW_H;
        leafIdx++;
      } else {
        const cYs = children.map((ch) => visit(ch, depth + 1, item));
        item.y = (cYs[0] + cYs[cYs.length - 1]) / 2;
      }
      if (parentItem) edges.push({ s: parentItem, t: item });
      return item.y;
    };
    visit(root, 0, null);

    const isSingleNode = this.nodes.length === 1;
    const ghostEndX = isSingleNode ? PAD_X + BOX_W + 218 : 0;
    const maxNodeRight = Math.max(...laidOut.map((x) => x.x + x.w), ghostEndX);
    const svgW = Math.max(520, maxNodeRight + 32);
    const svgH = Math.max(76, PAD_Y * 2 + Math.max(1, leafIdx - 1) * ROW_H + BOX_H);
    const activeChainSet = new Set(this.getActiveChain().map((n) => n.uid));
    const curItem = posMap.get(this.currentUid) || laidOut[0];

    const activeStroke = isDark ? "#a78bfa" : "#111111";
    const passiveStroke = isDark ? "rgba(255, 255, 255, 0.22)" : "#cbd5e1";

    const edgeSvg = edges
      .map((e) => {
        const sx = e.s.x + e.s.w;
        const sy = e.s.y;
        const tx = e.t.x;
        const ty = e.t.y;
        const onActive = activeChainSet.has(e.s.node.uid) && activeChainSet.has(e.t.node.uid);
        const cx1 = sx + (tx - sx) * 0.45;
        const cx2 = tx - (tx - sx) * 0.45;
        const stroke = onActive ? activeStroke : passiveStroke;
        return `
          <path d="M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ty}, ${tx} ${ty}"
                fill="none" stroke="${stroke}"
                stroke-width="${onActive ? 2 : 1.35}"
                stroke-opacity="${onActive ? 0.92 : 0.85}" />
          <circle cx="${sx}" cy="${sy}" r="2.2" fill="${stroke}" fill-opacity="${onActive ? 0.9 : 0.65}" />
          <circle cx="${tx}" cy="${ty}" r="2.4" fill="${stroke}" fill-opacity="${onActive ? 0.95 : 0.7}" />
        `;
      })
      .join("");

    // When only the origin node exists, draw a calm dashed continuation ghost pill (n8n/LangChain style)
    let ghostGuideSvg = "";
    if (isSingleNode && laidOut[0]) {
      const origin = laidOut[0];
      const sx = origin.x + origin.w;
      const sy = origin.y;
      const gx = sx + 34;
      const gw = 178;
      const gh = BOX_H;
      ghostGuideSvg = `
        <path d="M ${sx} ${sy} L ${gx} ${sy}" fill="none"
              stroke="${isDark ? "rgba(255,255,255,0.22)" : "#cbd5e1"}"
              stroke-width="1.4" stroke-dasharray="4 4" />
        <g transform="translate(${gx}, ${sy - gh / 2})" style="pointer-events:none">
          <rect width="${gw}" height="${gh}" rx="9"
                fill="${isDark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.72)"}"
                stroke="${isDark ? "rgba(255,255,255,0.16)" : "#d4d4d8"}"
                stroke-width="1.2" stroke-dasharray="4 3" />
          <text x="${gw / 2}" y="${gh / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="500"
                fill="${isDark ? "#9b9ba4" : "#6e6e73"}">点击图谱节点延伸路径…</text>
        </g>
      `;
    }

    let loopArcSvg = "";
    if (this.lastLoopBack && posMap.has(this.lastLoopBack.fromUid) && posMap.has(this.lastLoopBack.toUid)) {
      const src = posMap.get(this.lastLoopBack.fromUid);
      const dst = posMap.get(this.lastLoopBack.toUid);
      const sx = src.x + src.w / 2;
      const sy = src.y - src.h / 2;
      const tx = dst.x + dst.w / 2;
      const ty = dst.y - dst.h / 2;
      const ctrlY = Math.max(4, Math.min(sy, ty) - 16);
      loopArcSvg = `
        <path d="M ${sx} ${sy} Q ${(sx + tx) / 2} ${ctrlY}, ${tx} ${ty}"
              fill="none" stroke="${isDark ? "#f87171" : "#b4432a"}" stroke-width="1.5" stroke-dasharray="4 3" />
      `;
    }

    const nodeSvg = laidOut
      .map((it, idx) => {
        const isCur = it.node.uid === this.currentUid;
        const isOrig = idx === 0;
        const onActive = activeChainSet.has(it.node.uid);
        const visits = it.node.visits || 1;
        const maxChars = visits > 1 ? 9 : 11;
        const shortTxt = it.node.label.length > maxChars ? it.node.label.slice(0, maxChars - 1) + "…" : it.node.label;
        const visitSuffix = visits > 1 ? ` ↺${visits}` : "";

        const fill = isCur
          ? isDark
            ? "#7c3aed"
            : "#111111"
          : isOrig
          ? isDark
            ? "#242836"
            : "#eef2ff"
          : isDark
          ? "#27272a"
          : "#ffffff";

        const stroke = isCur
          ? isDark
            ? "#a78bfa"
            : "#111111"
          : isOrig
          ? isDark
            ? "#60a5fa"
            : "#93c5fd"
          : onActive
          ? isDark
            ? "#52525b"
            : "#a1a1aa"
          : isDark
          ? "#3f3f46"
          : "#e4e4e7";

        const textColor = isCur
          ? "#ffffff"
          : isDark
          ? "#f4f4f5"
          : "#111111";

        const dotColor = isCur
          ? "#ffffff"
          : KIND_DOT_COLOR[it.node.kind] || (isDark ? "#a78bfa" : "#2e5bff");

        const focusRing = isCur
          ? `<rect x="-2.5" y="-2.5" width="${it.w + 5}" height="${it.h + 5}" rx="11" fill="none" stroke="${
              isDark ? "rgba(167,139,250,0.34)" : "rgba(17,17,17,0.14)"
            }" stroke-width="2" />`
          : "";

        return `
          <g class="bc-trail-svg-node ${isCur ? "is-current" : ""} ${onActive ? "is-active-chain" : "is-side-branch"}"
             transform="translate(${it.x}, ${it.y - it.h / 2})"
             data-trail-jump="${it.node.uid}"
             ${isCur ? 'data-trail-active="1"' : ""}
             role="button"
             tabindex="0"
             aria-label="跳转到 ${escapeHtml(it.node.label)}">
            <title>${escapeHtml(it.node.label)}${visits > 1 ? `（访问 ${visits} 次）` : ""}</title>
            ${focusRing}
            <rect width="${it.w}" height="${it.h}" rx="9"
                  fill="${fill}"
                  stroke="${stroke}"
                  stroke-width="${isCur ? 1.5 : 1.15}" />
            <circle cx="13" cy="${it.h / 2}" r="3.4" fill="${dotColor}" />
            <text x="23" y="${it.h / 2 + 4}" font-size="12" font-weight="${isCur ? 600 : 500}" fill="${textColor}">
              ${escapeHtml(shortTxt)}${escapeHtml(visitSuffix)}
            </text>
          </g>
        `;
      })
      .join("");

    return `
      <div id="trail-svg-viewport" class="bc-trail-dock-viewport" data-active-x="${Math.round(curItem.x)}" data-active-y="${Math.round(curItem.y)}">
        <div class="bc-trail-svg-center">
          <svg class="bc-trail-svg" width="${svgW}" height="${svgH}" style="display:block">${edgeSvg}${ghostGuideSvg}${loopArcSvg}${nodeSvg}</svg>
        </div>
      </div>
    `;
  }
}
