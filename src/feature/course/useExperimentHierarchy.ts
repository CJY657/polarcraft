/**
 * useExperimentHierarchy - 实验层级数据加载
 *
 * 通过轻量公开目录接口加载单元与内容条目。
 * 按指定 knowledgeTag 过滤，并保持接口返回的排序。
 */

import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMemo, useCallback } from "react";

import type { KnowledgeTag } from "@/lib/course.service";
import { unitApi } from "@/lib/unit.service";
import { toHierarchyUnits, type HierarchyUnit } from "./experimentHierarchy";

interface UseExperimentHierarchyOptions {
  /** 仅在层级工作台路由下加载 */
  enabled: boolean;
  isZh: boolean;
  knowledgeTag?: KnowledgeTag;
}

export interface ExperimentHierarchyState {
  units: HierarchyUnit[];
  isLoading: boolean;
  error: string | null;
  loadedKnowledgeTag: KnowledgeTag | null;
  retry: () => void;
}

async function fetchDirectory() {
  const directory = await unitApi.getPublicDirectory();
  return directory.map(({ courses, ...unit }) => ({ unit, courses }));
}

// All viewers request the same public data. Share only concurrent loads, never
// cache a resolved or failed response across workspace visits or manual retries.
let pendingDirectory: ReturnType<typeof fetchDirectory> | null = null;

function loadDirectory() {
  pendingDirectory ??= fetchDirectory().finally(() => {
    pendingDirectory = null;
  });
  return pendingDirectory;
}

export function useExperimentHierarchy({
  enabled,
  isZh,
  knowledgeTag = "foundation",
}: UseExperimentHierarchyOptions): ExperimentHierarchyState {
  const fetchUnits = useCallback(async () => {
    const entries = await loadDirectory();
    return toHierarchyUnits(entries, knowledgeTag);
  }, [knowledgeTag]);
  const fallback = knowledgeTag === "optical_device"
    ? isZh ? "应用目录加载失败" : "Failed to load the application curriculum"
    : isZh ? "实验目录加载失败" : "Failed to load the curriculum";
  const { data, isLoading, error, reload: retry } = useAsyncResource(enabled ? fetchUnits : null, fallback);
  const units = useMemo(() => data ?? [], [data]);
  const loadedKnowledgeTag = enabled && !isLoading ? knowledgeTag : null;
  return { units, isLoading, error, loadedKnowledgeTag, retry };
}
