// ============================================================================
// Two-Level Knowledge Directory (大类 → 小类) for Basic Course Workbench
// Design references from Screenrove MCP:
// - Linear (linear-product-issues): 248px neutral shelf rail, hairline divider,
//   crisp 8px rounded active row fills, right-aligned tabular-nums counts
// - Slite (slite-product-doc): 2-level collapsible tree with disclosure carets,
//   subtle indented guide rail, calm active indicator
// - GitBook (gitbook-product-space): inline directory filter input and
//   top-left sidebar collapse toggle
// ============================================================================

import { escapeHtml, uiIcon } from "./mathAndHelpers.js";
import { OBSIDIAN_GROUP_DEFS, resolveClusterKey } from "./mindmapAndGraphViews.js";

const EXP_SUBGROUP_TITLES = {
  calcite_optics: "冰洲石实验案例",
  luminescence: "发光与余晖实验",
  measurement: "测量与仪器实验",
  reflection: "反射偏振实验",
  chromatic: "色偏振与应力实验",
  rotation_scat: "旋光与散射实验",
};

const GROUP_EXP_FAMILY_MAP = {
  calcite_optics: "冰洲石",
  luminescence: "冰洲石",
  measurement: "研究进阶",
  reflection: "反射偏振",
  chromatic: "色偏振",
  rotation_scat: "旋光",
};

/**
 * Build the exact 2-level directory tree (6 大类 → 实验小类 + 概念模块小类)
 * partitioning 100% of visible graph nodes without duplicates or orphans.
 */
export function buildTwoLevelDirectory(data, state, visibleCustomSprouts = []) {
  const isBeginner = state.audience === "beginner";
  const hsCoreOnly = Boolean(state.hsCoreOnly);
  const showSprouts = state.obsShowSprouts !== false;
  const masteredSet = state.masteredSet || new Set();
  const selectedId =
    state.selectedEntity &&
    state.selectedEntity.kind !== "welcome" &&
    state.selectedEntity.kind !== "taxonomy" &&
    state.selectedEntity.kind !== "directory-group" &&
    state.selectedEntity.kind !== "directory-subgroup"
      ? state.selectedEntity.id
      : null;

  const groupsByKey = new Map();
  const groupList = [];

  for (const def of OBSIDIAN_GROUP_DEFS) {
    const g = {
      key: def.key,
      title: def.title,
      zoneTitle: def.zoneTitle || def.title,
      expFamily: GROUP_EXP_FAMILY_MAP[def.key] || "ALL",
      colorLight: def.colorLight,
      colorDark: def.colorDark,
      subgroups: [],
      _expItems: [],
      _modMap: new Map(),
      nodeIds: [],
      nodeIdSet: new Set(),
      count: 0,
      masteredCount: 0,
      conceptCount: 0,
    };
    groupsByKey.set(def.key, g);
    groupList.push(g);
  }

  // 1. Assign questionCases (实验案例)
  for (const q of data.questionCases || []) {
    if (isBeginner && q.isCoreHs === false && hsCoreOnly && q.id !== selectedId) continue;
    const gKey = resolveClusterKey(q, "question");
    const g = groupsByKey.get(gKey);
    if (!g) continue;
    const rawTitle = isBeginner && q.hs?.title ? q.hs.title : q.title;
    const shortTitle = rawTitle.split("：")[0];
    const subText = rawTitle.includes("：") ? rawTitle.split("：").slice(1).join("：") : q.unit;
    g._expItems.push({
      kind: "question",
      id: q.id,
      badge: q.id,
      title: shortTitle,
      subtitle: subText,
      isCoreHs: q.isCoreHs !== false,
      isMastered: false,
      searchBlob: `${q.id} ${q.title} ${q.unit} ${q.hs?.title || ""}`.toLowerCase(),
    });
  }

  // 2. Assign growthCandidates & visible custom sprouts
  if (showSprouts) {
    for (const gr of data.growthCandidates || []) {
      const gKey = resolveClusterKey(gr, "sprout");
      const g = groupsByKey.get(gKey);
      if (!g) continue;
      g._expItems.push({
        kind: "sprout",
        id: gr.id,
        badge: gr.id,
        title: gr.title,
        subtitle: "开放探索小课题",
        isCoreHs: true,
        isMastered: false,
        searchBlob: `${gr.id} ${gr.title} 开放探索`.toLowerCase(),
      });
    }
    for (const sp of visibleCustomSprouts || []) {
      const g = groupsByKey.get("luminescence");
      if (!g) continue;
      g._expItems.push({
        kind: "custom-sprout",
        id: sp.id,
        badge: "新芽",
        title: sp.title,
        subtitle: sp.researchQuestion || "学生探究分支",
        isCoreHs: true,
        isMastered: false,
        searchBlob: `${sp.title} ${sp.researchQuestion || ""} 新芽`.toLowerCase(),
      });
    }
  }

  // 3. Assign concepts (知识概念) grouped by concept.module (小类)
  for (const c of data.concepts || []) {
    if (isBeginner && c.isCoreHs === false && hsCoreOnly && c.id !== selectedId) continue;
    const gKey = resolveClusterKey(c, "concept");
    const g = groupsByKey.get(gKey);
    if (!g) continue;
    const modName = c.module || c.branch || "核心概念";
    if (!g._modMap.has(modName)) {
      g._modMap.set(modName, []);
    }
    const isMastered = masteredSet.has(c.id);
    g._modMap.get(modName).push({
      kind: "concept",
      id: c.id,
      badge: isMastered ? "✓" : "",
      title: c.name,
      subtitle: isBeginner && c.hs?.subtitle ? c.hs.subtitle : c.branch || "",
      isCoreHs: c.isCoreHs !== false,
      isMastered,
      searchBlob: `${c.id} ${c.name} ${c.branch || ""} ${modName} ${c.hs?.subtitle || ""}`.toLowerCase(),
    });
  }

  // 4. Finalize subgroups & reverse index nodeId -> { groupKey, subgroupKey }
  const subgroupMap = new Map();
  const nodeLocationMap = new Map();
  let totalNodes = 0;
  let totalConcepts = 0;
  let totalMastered = 0;

  for (const g of groupList) {
    if (g._expItems.length > 0) {
      const subKey = `${g.key}::exp`;
      const nodeIds = g._expItems.map((it) => it.id);
      const sub = {
        key: subKey,
        groupKey: g.key,
        groupTitle: g.title,
        kind: "experiments",
        title: EXP_SUBGROUP_TITLES[g.key] || `${g.title}实验`,
        colorLight: g.colorLight,
        colorDark: g.colorDark,
        items: g._expItems,
        nodeIds,
        nodeIdSet: new Set(nodeIds),
        count: nodeIds.length,
        masteredCount: 0,
        conceptCount: 0,
      };
      g.subgroups.push(sub);
      subgroupMap.set(subKey, sub);
      for (const nid of nodeIds) {
        g.nodeIds.push(nid);
        g.nodeIdSet.add(nid);
        nodeLocationMap.set(nid, { groupKey: g.key, subgroupKey: subKey });
      }
    }

    for (const [modName, items] of g._modMap.entries()) {
      const subKey = `${g.key}::mod::${modName}`;
      const nodeIds = items.map((it) => it.id);
      const masteredCount = items.filter((it) => it.isMastered).length;
      const sub = {
        key: subKey,
        groupKey: g.key,
        groupTitle: g.title,
        kind: "concepts",
        title: modName,
        colorLight: g.colorLight,
        colorDark: g.colorDark,
        items,
        nodeIds,
        nodeIdSet: new Set(nodeIds),
        count: nodeIds.length,
        masteredCount,
        conceptCount: nodeIds.length,
      };
      g.subgroups.push(sub);
      subgroupMap.set(subKey, sub);
      g.masteredCount += masteredCount;
      g.conceptCount += nodeIds.length;
      for (const nid of nodeIds) {
        g.nodeIds.push(nid);
        g.nodeIdSet.add(nid);
        nodeLocationMap.set(nid, { groupKey: g.key, subgroupKey: subKey });
      }
    }

    g.count = g.nodeIds.length;
    totalNodes += g.count;
    totalConcepts += g.conceptCount;
    totalMastered += g.masteredCount;
    delete g._expItems;
    delete g._modMap;
  }

  return {
    groups: groupList,
    groupsByKey,
    subgroupMap,
    nodeLocationMap,
    totalNodes,
    totalConcepts,
    totalMastered,
  };
}

/**
 * Resolve which (大类, 小类) owns a given entity (question, step, concept, sprout).
 */
export function resolveEntityDirectoryPath(directory, data, entity) {
  if (!entity || entity.kind === "welcome" || entity.kind === "taxonomy") {
    return { groupKey: null, subgroupKey: null };
  }
  if (entity.kind === "directory-group") {
    return { groupKey: entity.id, subgroupKey: null };
  }
  if (entity.kind === "directory-subgroup") {
    const sub = directory.subgroupMap.get(entity.id);
    return { groupKey: sub?.groupKey || null, subgroupKey: entity.id };
  }
  let lookupId = entity.id;
  if (entity.kind === "step") {
    const st = (data.experimentSteps || []).find((s) => s.id === entity.id);
    if (st?.questionCaseId) lookupId = st.questionCaseId;
  }
  const hit = directory.nodeLocationMap.get(lookupId);
  return hit ? { groupKey: hit.groupKey, subgroupKey: hit.subgroupKey } : { groupKey: null, subgroupKey: null };
}

/**
 * Render the Left Two-Level Directory Sidebar HTML
 * (Modeled on Linear + Slite + GitBook from Screenrove MCP)
 */
export function renderLeftDirectoryHtml(directory, data, state) {
  const isDark = state.canvasTheme === "dark";
  const filterQ = (state.dirFilterQuery || "").trim().toLowerCase();
  const expanded = state.dirExpandedGroups || new Set();
  const activeGroup = state.obsActiveGroup || null;
  const activeSubgroup = state.obsActiveSubgroup || null;
  const entityLoc = resolveEntityDirectoryPath(directory, data, state.selectedEntity);

  const hasAnyHighlight = Boolean(
    activeGroup ||
      activeSubgroup ||
      state.projectedQuestionId ||
      (state.selectedEntity && state.selectedEntity.kind !== "welcome" && state.selectedEntity.kind !== "taxonomy")
  );

  const allExpanded = directory.groups.every((g) => expanded.has(g.key));
  const masteryPct = Math.min(
    100,
    Math.round((directory.totalMastered / Math.max(1, directory.totalConcepts)) * 100)
  );

  let visibleGroupCount = 0;
  const treeHtml = directory.groups
    .map((g) => {
      const groupMatchesFilter =
        !filterQ ||
        g.title.toLowerCase().includes(filterQ) ||
        g.zoneTitle.toLowerCase().includes(filterQ);

      const matchedSubgroups = filterQ
        ? groupMatchesFilter
          ? g.subgroups
          : g.subgroups.filter(
              (sub) =>
                sub.title.toLowerCase().includes(filterQ) ||
                sub.items.some((it) => it.searchBlob.includes(filterQ))
            )
        : g.subgroups;

      if (filterQ && matchedSubgroups.length === 0) {
        return "";
      }
      visibleGroupCount += 1;

      const isOpen = Boolean(filterQ) || expanded.has(g.key);
      const isGroupActive = Boolean(activeGroup === g.key && !activeSubgroup);
      const isGroupAncestor = Boolean(
        (activeSubgroup && activeGroup === g.key) || (!activeGroup && entityLoc.groupKey === g.key)
      );
      const dotColor = isDark ? g.colorDark : g.colorLight;

      const subgroupsHtml = matchedSubgroups
        .map((sub) => {
          const isSubActive = activeSubgroup === sub.key;
          const isSubContainingNode = !activeSubgroup && entityLoc.subgroupKey === sub.key;
          const subIcon = sub.kind === "experiments" ? "flask" : "layers";
          const allSubMastered = sub.conceptCount > 0 && sub.masteredCount === sub.conceptCount;
          return `
            <div class="wb-dir-sub-wrap" role="treeitem" aria-selected="${isSubActive}">
              <button
                type="button"
                class="wb-dir-sub-btn ${isSubActive ? "is-active" : ""} ${isSubContainingNode ? "is-context" : ""}"
                data-dir-subgroup="${escapeHtml(sub.key)}"
                style="--dir-accent:${dotColor}"
                title="${escapeHtml(g.title)} · ${escapeHtml(sub.title)}（${sub.count} 项）"
              >
                <span class="wb-dir-sub-icon">${uiIcon(subIcon, 13)}</span>
                <span class="wb-dir-sub-label">${escapeHtml(sub.title)}</span>
                ${
                  allSubMastered
                    ? `<span class="wb-dir-sub-done" title="本小类已全部掌握">${uiIcon("check", 11, { strokeWidth: 2.4 })}</span>`
                    : ""
                }
                <span class="wb-dir-count tabular-nums">${sub.count}</span>
              </button>
            </div>
          `;
        })
        .join("");

      return `
        <div class="wb-dir-group ${isOpen ? "is-open" : ""}" data-dir-group-wrap="${g.key}" role="treeitem" aria-expanded="${isOpen}" aria-selected="${isGroupActive}">
          <div class="wb-dir-group-row ${isGroupActive ? "is-active" : ""} ${isGroupAncestor ? "is-ancestor" : ""}" style="--dir-accent:${dotColor}">
            <button
              type="button"
              class="wb-dir-caret-btn"
              data-dir-toggle-group="${g.key}"
              aria-label="${isOpen ? "收起" : "展开"} ${escapeHtml(g.title)}"
              aria-expanded="${isOpen}"
            >
              ${uiIcon(isOpen ? "chevronDown" : "chevronRight", 13)}
            </button>
            <button
              type="button"
              class="wb-dir-group-btn"
              data-dir-group="${g.key}"
              title="高亮「${escapeHtml(g.zoneTitle)}」（${g.count} 个节点）"
            >
              <span class="wb-dir-dot" style="background:${dotColor}"></span>
              <span class="wb-dir-group-label">${escapeHtml(g.title)}</span>
              <span class="wb-dir-count tabular-nums">${g.count}</span>
            </button>
          </div>
          <div class="wb-dir-sublist" role="group" style="${isOpen ? "" : "display:none"}">
            ${subgroupsHtml}
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="wb-dir-header">
      <div class="wb-dir-title-row">
        <span class="wb-dir-title">知识目录</span>
        <span class="wb-dir-meta tabular-nums">${directory.groups.length} 大类 · ${directory.subgroupMap.size} 小类</span>
      </div>
      <div class="wb-dir-head-actions">
        <button
          type="button"
          id="wb-dir-toggle-all"
          class="wb-dir-icon-btn"
          title="${allExpanded ? "全部收起" : "全部展开"}"
          aria-label="${allExpanded ? "全部收起目录" : "全部展开目录"}"
        >
          ${uiIcon(allExpanded ? "chevronUp" : "chevronDown", 14)}
        </button>
        <button
          type="button"
          id="wb-dir-collapse-btn"
          class="wb-dir-icon-btn"
          title="收起左侧目录"
          aria-label="收起左侧目录"
        >
          ${uiIcon("panelLeftClose", 15)}
        </button>
      </div>
    </div>

    <div class="wb-dir-search-box">
      <span class="wb-dir-search-icon">${uiIcon("search", 13)}</span>
      <input
        id="wb-dir-filter"
        type="text"
        class="wb-dir-search-input"
        value="${escapeHtml(state.dirFilterQuery || "")}"
        placeholder="筛选大类或小类…"
        autocomplete="off"
        spellcheck="false"
        aria-label="筛选知识目录"
      />
      <button
        type="button"
        id="wb-dir-filter-clear"
        class="wb-dir-search-clear"
        style="${filterQ ? "" : "display:none"}"
        aria-label="清空目录筛选"
      >
        ${uiIcon("x", 12)}
      </button>
    </div>

    <div class="wb-dir-overview-wrap">
      <button
        type="button"
        id="wb-dir-all-btn"
        class="wb-dir-all-btn ${!hasAnyHighlight ? "is-active" : ""}"
        title="查看全部节点（取消当前高亮）"
      >
        <span class="wb-dir-all-left">
          ${uiIcon("grid", 14)}
          <span>全部图谱节点</span>
        </span>
        <span class="wb-dir-count tabular-nums">${directory.totalNodes}</span>
      </button>
    </div>

    <nav class="wb-dir-scroll" aria-label="基础课两层知识目录">
      <div class="wb-dir-section-label">大类 → 小类</div>
      <div class="wb-dir-tree" role="tree">
        ${
          visibleGroupCount > 0
            ? treeHtml
            : `<div class="wb-dir-empty">未找到匹配「${escapeHtml(state.dirFilterQuery)}」的分类</div>`
        }
      </div>
    </nav>

    <div class="wb-dir-footer">
      <div class="wb-dir-footer-row">
        <span>概念掌握进度</span>
        <span class="tabular-nums">${directory.totalMastered} / ${directory.totalConcepts}</span>
      </div>
      <div class="wb-dir-footer-bar">
        <div class="wb-dir-footer-fill" style="width:${masteryPct}%"></div>
      </div>
    </div>
  `;
}

/**
 * Render the Right Inspector Drawer view when a 大类 or 小类 is selected
 * from the Left Two-Level Directory.
 */
export function renderDirectoryInspectorHtml(directory, sel, state) {
  const isDark = state.canvasTheme === "dark";
  const isSub = sel.kind === "directory-subgroup";
  const subObj = isSub ? directory.subgroupMap.get(sel.id) : null;
  const groupObj = isSub
    ? directory.groupsByKey.get(subObj?.groupKey)
    : directory.groupsByKey.get(sel.id);

  if (!groupObj) return null;

  const dotColor = isDark ? groupObj.colorDark : groupObj.colorLight;
  const targetSubgroups = subObj ? [subObj] : groupObj.subgroups;
  const headingTitle = subObj ? subObj.title : groupObj.zoneTitle;
  const nodeCount = subObj ? subObj.count : groupObj.count;
  const masteredCount = subObj ? subObj.masteredCount : groupObj.masteredCount;
  const conceptCount = subObj ? subObj.conceptCount : groupObj.conceptCount;

  const renderItemRow = (item) => {
    const attr =
      item.kind === "question"
        ? `data-open-question="${escapeHtml(item.id)}"`
        : item.kind === "concept"
        ? `data-select-concept="${escapeHtml(item.id)}"`
        : item.kind === "sprout"
        ? `data-open-sprout="${escapeHtml(item.id)}"`
        : `data-open-custom-sprout="${escapeHtml(item.id)}"`;
    const kindTag =
      item.kind === "question"
        ? item.id
        : item.kind === "sprout"
        ? item.id
        : item.kind === "custom-sprout"
        ? "新芽"
        : item.isMastered
        ? "已掌握"
        : item.isCoreHs
        ? "核心"
        : "拓展";
    const kindCls =
      item.kind === "question"
        ? "wb-dir-item-tag--exp"
        : item.isMastered
        ? "wb-dir-item-tag--done"
        : "wb-dir-item-tag--concept";

    return `
      <button type="button" class="wb-dir-inspector-item" ${attr}>
        <div class="wb-dir-inspector-item-main">
          <div class="wb-dir-inspector-item-title">${escapeHtml(item.title)}</div>
          ${item.subtitle ? `<div class="wb-dir-inspector-item-sub">${escapeHtml(item.subtitle)}</div>` : ""}
        </div>
        <span class="wb-dir-item-tag ${kindCls} tabular-nums">${escapeHtml(kindTag)}</span>
      </button>
    `;
  };

  return {
    headerHtml: `
      <div class="wb-breadcrumb">
        <button type="button" class="crumb" data-clear-highlight="1">全部图谱</button>
        <span>/</span>
        ${
          subObj
            ? `<button type="button" class="crumb" data-dir-group="${escapeHtml(groupObj.key)}">${escapeHtml(groupObj.title)}</button>
               <span>/</span>
               <strong style="color:var(--br-ink)">${escapeHtml(subObj.title)}</strong>`
            : `<strong style="color:var(--br-ink)">${escapeHtml(groupObj.title)}</strong>`
        }
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <span class="wb-dir-dot wb-dir-dot--lg" style="background:${dotColor}"></span>
        <h3 style="margin:0;font-size:18px;font-weight:800;line-height:1.3;color:var(--br-ink);letter-spacing:-0.02em">
          ${escapeHtml(headingTitle)}
        </h3>
      </div>
      <div class="wb-action-row" style="margin-bottom:0">
        <span class="pc-badge pc-badge-slate tabular-nums">已高亮 ${nodeCount} 个节点</span>
        ${
          conceptCount > 0
            ? `<span class="pc-badge pc-badge-forest tabular-nums">掌握 ${masteredCount} / ${conceptCount}</span>`
            : ""
        }
        <button type="button" class="pc-btn-secondary pc-btn-sm" data-clear-highlight="1">
          ${uiIcon("x", 12)} 取消高亮
        </button>
      </div>
    `,
    bodyHtml: `
      <div class="wb-dir-inspector-tip">
        <span>当前仅聚焦「${escapeHtml(subObj ? `${groupObj.title} · ${subObj.title}` : groupObj.title)}」，其余节点名称仍保持柔和显示。点击画布空白处或按 <kbd class="bc-kbd-sm">Esc</kbd> 可随时取消高亮。</span>
      </div>

      ${targetSubgroups
        .map(
          (sub) => `
        <section class="wb-dir-inspector-section">
          <div class="wb-dir-inspector-sec-head">
            <span class="wb-dir-inspector-sec-title">
              ${uiIcon(sub.kind === "experiments" ? "flask" : "layers", 14)}
              <span>${escapeHtml(sub.title)}</span>
            </span>
            <span class="wb-dir-count tabular-nums">${sub.count}</span>
          </div>
          <div class="wb-dir-inspector-list">
            ${sub.items.map(renderItemRow).join("")}
          </div>
        </section>
      `
        )
        .join("")}
    `,
  };
}
