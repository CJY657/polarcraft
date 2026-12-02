// ============================================================================
// Always-Visible Full Branched Exploration Trail ("来时的路") V3.0
// Preserves 100% of deduplication, loop-back detection, branch pruning,
// 2D viewport pan & active-node auto-centering logic with sleek editorial UI.
// ============================================================================

import { escapeHtml, uiIcon } from "./mathAndHelpers.js";

const TRAIL_STORAGE_KEY = "polarcraft_bc_trail_tree_v24";

const KIND_DOT_COLOR = {
  question: "#1a3a3a",
  step: "#1d6b63",
  concept: "#1f4e79",
  calculator: "#a86c12",
  sandbox: "#1d6b63",
  sprout: "#1f7a4c",
  "custom-sprout": "#1f7a4c",
  welcome: "#686660",
};

export class TrailTreeManager {
  constructor(data) {
    this.data = data;
    this.nodes = [];
    this.currentUid = null;
    this.lastLoopBack = null;
    this.onlyMainTrunk = false;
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
        label: "I4 绿光激发四束红光",
        icon: "",
        tab: "workbench",
        visits: 1,
      },
    ];
    this.currentUid = rootUid;
    this.lastLoopBack = null;
    this.onlyMainTrunk = false;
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
      return { label: "冰洲石动态光路台", icon: "" };
    }
    if (kind === "sprout" || kind === "custom-sprout") {
      return { label: extraTitle || `${id} 探索新点子`, icon: "" };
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

    // GLOBAL DEDUPLICATION: Check if this (kind, id) was visited ANYWHERE earlier in the tree!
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
    this.onlyMainTrunk = false;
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

  countBranches() {
    const parentSet = new Set(this.nodes.map((n) => n.parentUid).filter(Boolean));
    const leaves = this.nodes.filter((n) => !parentSet.has(n.uid));
    return Math.max(1, leaves.length);
  }

  renderTrailBarHtml() {
    const cur = this.getNode(this.currentUid);
    const canBack = Boolean(cur && cur.parentUid);
    const branchCount = this.countBranches();
    const totalSteps = this.nodes.length;
    const showLinearOnly = branchCount <= 1 || this.onlyMainTrunk;

    const controlsHtml = `
      <div class="bc-trail-controls">
        <span class="bc-trail-label">
          ${uiIcon("compass", 13)}
          <span>探索足迹</span>
          <span class="bc-trail-count">${totalSteps}${branchCount > 1 ? ` · ${branchCount}分支` : ""}</span>
        </span>
        <button id="trail-back-btn" class="bc-trail-btn" ${!canBack ? "disabled" : ""}>
          ${uiIcon("arrowLeft", 12)} 上一步
        </button>
        ${
          totalSteps > 1
            ? `<button id="trail-origin-btn" class="bc-trail-btn">回到起点</button>`
            : ""
        }
        ${
          branchCount >= 2
            ? `<button id="trail-toggle-trunk-btn" class="bc-trail-btn ${this.onlyMainTrunk ? "is-active" : ""}">
                 ${this.onlyMainTrunk ? `全部 ${branchCount} 条分支` : "仅看当前主线"}
               </button>
               <button id="trail-prune-btn" class="bc-trail-btn" title="删掉不用的历史岔路，仅保留从起点到当前节点的主线">
                 ${uiIcon("scissors", 12)} 清理旁支
               </button>`
            : ""
        }
        ${
          totalSteps > 1
            ? `<button id="trail-reset-btn" class="bc-trail-btn">重置</button>`
            : ""
        }
      </div>
    `;

    // Case 1: Single linear chain (or user toggled "仅看当前主线")
    if (showLinearOnly) {
      let chain = this.getActiveChain();
      const activeSet = new Set(chain.map((n) => n.uid));
      if (!this.onlyMainTrunk && branchCount <= 1 && chain.length > 0) {
        let tail = chain[chain.length - 1];
        const guard = new Set(activeSet);
        while (tail) {
          const kids = this.getChildren(tail.uid);
          if (kids.length === 1 && !guard.has(kids[0].uid)) {
            guard.add(kids[0].uid);
            chain.push(kids[0]);
            tail = kids[0];
          } else {
            break;
          }
        }
      }

      const linearHtml = chain
        .map((node, idx) => {
          const isCurrent = node.uid === this.currentUid;
          const isOrigin = idx === 0;
          const isDownstream = !activeSet.has(node.uid);
          const dotColor = isCurrent ? "#fffaf0" : KIND_DOT_COLOR[node.kind] || "#1a3a3a";
          const revisitTag =
            (node.visits || 1) > 1
              ? `<span class="bc-trail-revisit" title="回看过 ${node.visits} 次">↺${node.visits}</span>`
              : "";
          const cls = [
            "bc-trail-chip",
            isOrigin ? "is-origin" : "",
            isCurrent ? "is-current" : "",
            isDownstream ? "is-downstream" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return `
            ${idx > 0 ? `<span class="bc-trail-sep" aria-hidden="true">/</span>` : ""}
            <button data-trail-jump="${node.uid}" ${isCurrent ? 'data-trail-active="1"' : ""} class="${cls}">
              <span class="pc-dot" style="background:${dotColor}"></span>
              <span>${escapeHtml(node.label)}</span>
              ${revisitTag}
            </button>
          `;
        })
        .join("");

      return `
        <div class="bc-trail-ribbon">
          <div class="bc-trail-inner">
            ${controlsHtml}
            <div class="bc-trail-divider" aria-hidden="true"></div>
            <div id="trail-scroll-viewport" class="bc-trail-steps">
              ${linearHtml}
              ${
                totalSteps === 1
                  ? `<span style="font-size:12px;color:var(--clay-faint);margin-left:6px;white-space:nowrap">点击任意节点自动记录路径，重访节点自动归位并分叉</span>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;
    }

    // Case 2: Multi-branch forked history -> clean inline SVG tree inside slim ribbon
    return `
      <div class="bc-trail-ribbon">
        <div class="bc-trail-inner bc-trail-inner--branched">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
            ${controlsHtml}
            <span style="font-size:12px;color:var(--clay-muted)">
              深色连线为当前主线；重访节点自动归位不重复建点${branchCount >= 4 ? " · 支持拖拽漫游" : ""}
            </span>
          </div>
          ${this._renderInlineBranchedSvg(branchCount)}
        </div>
      </div>
    `;
  }

  _renderInlineBranchedSvg(branchCount) {
    const root = this.nodes[0];
    const isCompact = branchCount >= 4;
    const STEP_X = isCompact ? 206 : 220;
    const ROW_H = isCompact ? 34 : 38;
    const BOX_W = isCompact ? 182 : 194;
    const BOX_H = isCompact ? 26 : 29;

    let leafIdx = 0;
    const laidOut = [];
    const posMap = new Map();
    const edges = [];

    const visit = (node, depth, parentItem) => {
      const children = this.getChildren(node.uid);
      const item = { node, depth, x: 8 + depth * STEP_X, y: 0, w: BOX_W, h: BOX_H };
      laidOut.push(item);
      posMap.set(node.uid, item);
      if (children.length === 0) {
        item.y = 18 + leafIdx * ROW_H;
        leafIdx++;
      } else {
        const cYs = children.map((ch) => visit(ch, depth + 1, item));
        item.y = (cYs[0] + cYs[cYs.length - 1]) / 2;
      }
      if (parentItem) edges.push({ s: parentItem, t: item });
      return item.y;
    };
    visit(root, 0, null);

    const svgW = Math.max(640, Math.max(...laidOut.map((x) => x.x + x.w)) + 28);
    const svgH = Math.max(42, leafIdx * ROW_H + 8);
    const activeChainSet = new Set(this.getActiveChain().map((n) => n.uid));
    const curItem = posMap.get(this.currentUid) || laidOut[0];

    const edgeSvg = edges
      .map((e) => {
        const sx = e.s.x + e.s.w;
        const sy = e.s.y;
        const tx = e.t.x;
        const ty = e.t.y;
        const onActive = activeChainSet.has(e.s.node.uid) && activeChainSet.has(e.t.node.uid);
        return `<path d="M ${sx} ${sy} C ${sx + 18} ${sy}, ${tx - 18} ${ty}, ${tx} ${ty}" fill="none" stroke="${
          onActive ? "#1a3a3a" : "#c5bca8"
        }" stroke-width="${onActive ? 2.1 : 1.3}" stroke-opacity="${onActive ? 1.0 : 0.85}" />`;
      })
      .join("");

    let loopArcSvg = "";
    if (this.lastLoopBack && posMap.has(this.lastLoopBack.fromUid) && posMap.has(this.lastLoopBack.toUid)) {
      const src = posMap.get(this.lastLoopBack.fromUid);
      const dst = posMap.get(this.lastLoopBack.toUid);
      const sx = src.x + src.w / 2;
      const sy = src.y - src.h / 2;
      const tx = dst.x + dst.w / 2;
      const ty = dst.y - dst.h / 2;
      const ctrlY = Math.max(4, Math.min(sy, ty) - 18);
      loopArcSvg = `
        <path d="M ${sx} ${sy} Q ${(sx + tx) / 2} ${ctrlY}, ${tx} ${ty}"
              fill="none" stroke="#b4432a" stroke-width="1.6" stroke-dasharray="4 3" />
      `;
    }

    const nodeSvg = laidOut
      .map((it, idx) => {
        const isCur = it.node.uid === this.currentUid;
        const isOrig = idx === 0;
        const onActive = activeChainSet.has(it.node.uid);
        const visits = it.node.visits || 1;
        const maxChars = visits > 1 ? 10 : 12;
        const shortTxt = it.node.label.length > maxChars ? it.node.label.slice(0, maxChars - 1) + "…" : it.node.label;
        const visitSuffix = visits > 1 ? ` ↺${visits}` : "";
        const dotColor = isCur ? "#fffaf0" : KIND_DOT_COLOR[it.node.kind] || "#1a3a3a";
        return `
          <g transform="translate(${it.x}, ${it.y - it.h / 2})" data-trail-jump="${it.node.uid}"
             style="cursor:pointer;opacity:${onActive || isOrig ? "1" : "0.7"}">
            <rect width="${it.w}" height="${it.h}" rx="7"
                  fill="${isCur ? "#0a0a0a" : isOrig ? "#edf6f4" : "#ffffff"}"
                  stroke="${isCur ? "#0a0a0a" : isOrig ? "#1d6b63" : onActive ? "#8e8a80" : "#d5ccb8"}"
                  stroke-width="${isCur ? 1.5 : 1}" />
            <circle cx="12" cy="${it.h / 2}" r="3.2" fill="${dotColor}" />
            <text x="21" y="${it.h / 2 + 4}" font-size="12" font-weight="${isCur ? 600 : 500}" fill="${
          isCur ? "#ffffff" : "#111110"
        }">
              ${escapeHtml(shortTxt)}${escapeHtml(visitSuffix)}
            </text>
          </g>
        `;
      })
      .join("");

    return `
      <div id="trail-scroll-viewport" class="bc-trail-svg-frame" data-active-x="${Math.round(curItem.x)}" data-active-y="${Math.round(curItem.y)}">
        <svg width="${svgW}" height="${svgH}" style="display:block">${edgeSvg}${loopArcSvg}${nodeSvg}</svg>
      </div>
    `;
  }
}
