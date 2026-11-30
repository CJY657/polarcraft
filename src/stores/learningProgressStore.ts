/**
 * Learning Progress Store
 * 实验与前沿应用学习进度状态管理（通过后端接口持久化到 MongoDB，按账号隔离）
 */

import { create } from "zustand";
import {
  learningProgressApi,
  type ExperimentProgressEntry,
  type LearningContentKind,
  type LearningProgressSnapshot,
  type RecordLearningProgressInput,
} from "@/lib/learning-progress.service";

export type {
  ExperimentProgressEntry,
  LearningContentKind,
  LearningProgressSnapshot,
  RecordLearningProgressInput,
};

export type ExperimentProgressStatus = "not_started" | "in_progress" | "completed";

function createEmptySnapshot(): LearningProgressSnapshot {
  return {
    version: 1,
    items: {},
    lastVisitedExperimentId: null,
    lastVisitedContentId: null,
    updatedAt: null,
  };
}

export function normalizeLearningProgressSnapshot(raw: unknown): LearningProgressSnapshot {
  if (!raw || typeof raw !== "object") {
    return createEmptySnapshot();
  }

  const parsed = raw as Partial<LearningProgressSnapshot>;
  if (!parsed.items || typeof parsed.items !== "object" || Array.isArray(parsed.items)) {
    return createEmptySnapshot();
  }

  const items: Record<string, ExperimentProgressEntry> = {};
  for (const [key, entry] of Object.entries(parsed.items)) {
    if (!entry || typeof entry !== "object" || typeof entry.experimentId !== "string") {
      continue;
    }
    const status = entry.status === "completed" ? "completed" : "in_progress";
    const contentKind: LearningContentKind =
      entry.contentKind === "application" ? "application" : "experiment";
    items[key] = {
      experimentId: entry.experimentId,
      unitId: typeof entry.unitId === "string" ? entry.unitId : undefined,
      titleZh: typeof entry.titleZh === "string" ? entry.titleZh : undefined,
      titleEn: typeof entry.titleEn === "string" ? entry.titleEn : undefined,
      contentKind,
      status,
      visitedAt:
        typeof entry.visitedAt === "string" ? entry.visitedAt : new Date(0).toISOString(),
      completedAt: typeof entry.completedAt === "string" ? entry.completedAt : undefined,
    };
  }

  return {
    version: 1,
    items,
    lastVisitedExperimentId:
      typeof parsed.lastVisitedExperimentId === "string" ? parsed.lastVisitedExperimentId : null,
    lastVisitedContentId:
      typeof parsed.lastVisitedContentId === "string" ? parsed.lastVisitedContentId : null,
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
  };
}

export function resolveExperimentStatus(
  items: Record<string, ExperimentProgressEntry>,
  experimentId: string,
): ExperimentProgressStatus {
  return items[experimentId]?.status ?? "not_started";
}

interface LearningProgressState {
  scopeUserId: string | null;
  items: Record<string, ExperimentProgressEntry>;
  lastVisitedExperimentId: string | null;
  lastVisitedContentId: string | null;
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  syncUserScope: (userId: string | null | undefined) => Promise<void>;
  recordVisit: (input: RecordLearningProgressInput) => void;
  toggleCompleted: (input: RecordLearningProgressInput) => ExperimentProgressStatus;
  resetScopeForTests: (userId?: string | null) => void;
}

let activeScopeEpoch = 0;
let latestMutationSeq = 0;
let mutationQueue: Promise<void> = Promise.resolve();
const explicitStatusOverrides = new Set<string>();

function mergeRemoteSnapshotWithLocalMutations(
  remote: LearningProgressSnapshot,
  localState: Pick<
    LearningProgressState,
    "items" | "lastVisitedExperimentId" | "lastVisitedContentId"
  >,
): Pick<
  LearningProgressState,
  "items" | "lastVisitedExperimentId" | "lastVisitedContentId"
> {
  const mergedItems: Record<string, ExperimentProgressEntry> = {
    ...remote.items,
  };

  for (const [key, localEntry] of Object.entries(localState.items)) {
    const remoteEntry = remote.items[key];
    if (
      remoteEntry?.status === "completed" &&
      !explicitStatusOverrides.has(key) &&
      localEntry.status !== "completed"
    ) {
      mergedItems[key] = {
        ...remoteEntry,
        ...localEntry,
        status: "completed",
        completedAt: remoteEntry.completedAt,
      };
    } else {
      mergedItems[key] = localEntry;
    }
  }

  return {
    items: mergedItems,
    lastVisitedExperimentId:
      localState.lastVisitedExperimentId ?? remote.lastVisitedExperimentId,
    lastVisitedContentId:
      localState.lastVisitedContentId ?? remote.lastVisitedContentId,
  };
}

export const useLearningProgressStore = create<LearningProgressState>((set, get) => ({
  scopeUserId: null,
  items: {},
  lastVisitedExperimentId: null,
  lastVisitedContentId: null,
  isLoading: false,
  isHydrated: true,
  error: null,

  syncUserScope: async (userId) => {
    const normalizedUserId = userId?.trim() || null;
    const currentState = get();

    if (!normalizedUserId) {
      if (
        currentState.scopeUserId !== null ||
        Object.keys(currentState.items).length > 0 ||
        currentState.lastVisitedExperimentId !== null ||
        currentState.lastVisitedContentId !== null ||
        currentState.isLoading
      ) {
        activeScopeEpoch += 1;
        latestMutationSeq = 0;
        explicitStatusOverrides.clear();
        mutationQueue = Promise.resolve();
        set({
          scopeUserId: null,
          items: {},
          lastVisitedExperimentId: null,
          lastVisitedContentId: null,
          isLoading: false,
          isHydrated: true,
          error: null,
        });
      }
      return;
    }

    if (currentState.scopeUserId !== normalizedUserId) {
      activeScopeEpoch += 1;
      latestMutationSeq = 0;
      explicitStatusOverrides.clear();
      mutationQueue = Promise.resolve();
      set({
        scopeUserId: normalizedUserId,
        items: {},
        lastVisitedExperimentId: null,
        lastVisitedContentId: null,
        isLoading: true,
        isHydrated: false,
        error: null,
      });
    } else {
      if (currentState.isLoading) {
        return;
      }
      set({ isLoading: true, error: null });
    }

    const epochAtStart = activeScopeEpoch;
    const seqAtStart = latestMutationSeq;

    try {
      const remote = normalizeLearningProgressSnapshot(
        await learningProgressApi.getProgress(),
      );

      if (epochAtStart !== activeScopeEpoch || get().scopeUserId !== normalizedUserId) {
        return;
      }

      if (latestMutationSeq === seqAtStart) {
        set({
          items: remote.items,
          lastVisitedExperimentId: remote.lastVisitedExperimentId,
          lastVisitedContentId: remote.lastVisitedContentId,
          isLoading: false,
          isHydrated: true,
          error: null,
        });
        return;
      }

      const merged = mergeRemoteSnapshotWithLocalMutations(remote, get());
      set({
        ...merged,
        isLoading: false,
        isHydrated: true,
        error: null,
      });
    } catch (error) {
      if (epochAtStart !== activeScopeEpoch || get().scopeUserId !== normalizedUserId) {
        return;
      }
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "获取学习进度失败",
      });
    }
  },

  recordVisit: (input) => {
    const experimentId = input.experimentId.trim();
    if (!experimentId) {
      return;
    }

    const now = new Date().toISOString();
    const contentKind: LearningContentKind =
      input.contentKind === "application" ? "application" : "experiment";
    const state = get();
    const existing = state.items[experimentId];

    const nextEntry: ExperimentProgressEntry = {
      experimentId,
      unitId: input.unitId ?? existing?.unitId,
      titleZh: input.titleZh || existing?.titleZh,
      titleEn: input.titleEn || existing?.titleEn,
      contentKind,
      status: existing?.status === "completed" ? "completed" : "in_progress",
      visitedAt: now,
      completedAt: existing?.completedAt,
    };

    set({
      items: {
        ...state.items,
        [experimentId]: nextEntry,
      },
      lastVisitedExperimentId:
        contentKind === "experiment" ? experimentId : state.lastVisitedExperimentId,
      lastVisitedContentId: experimentId,
      error: null,
    });

    const targetUserId = state.scopeUserId;
    if (!targetUserId) {
      return;
    }

    latestMutationSeq += 1;
    const seq = latestMutationSeq;
    const epoch = activeScopeEpoch;

    mutationQueue = mutationQueue.then(async () => {
      if (epoch !== activeScopeEpoch || get().scopeUserId !== targetUserId) {
        return;
      }
      try {
        const persisted = normalizeLearningProgressSnapshot(
          await learningProgressApi.recordVisit({
            experimentId,
            unitId: input.unitId,
            titleZh: input.titleZh,
            titleEn: input.titleEn,
            contentKind,
          }),
        );
        if (epoch === activeScopeEpoch && seq === latestMutationSeq) {
          set({
            items: persisted.items,
            lastVisitedExperimentId: persisted.lastVisitedExperimentId,
            lastVisitedContentId: persisted.lastVisitedContentId,
            isLoading: false,
            isHydrated: true,
            error: null,
          });
        }
      } catch (error) {
        if (epoch === activeScopeEpoch) {
          set({
            error: error instanceof Error ? error.message : "记录学习访问进度失败",
          });
        }
      }
    });
  },

  toggleCompleted: (input) => {
    const experimentId = input.experimentId.trim();
    if (!experimentId) {
      return "not_started";
    }

    const now = new Date().toISOString();
    const contentKind: LearningContentKind =
      input.contentKind === "application" ? "application" : "experiment";
    const state = get();
    const previousSnapshot = {
      items: state.items,
      lastVisitedExperimentId: state.lastVisitedExperimentId,
      lastVisitedContentId: state.lastVisitedContentId,
    };
    const existing = state.items[experimentId];
    const nextStatus: "in_progress" | "completed" =
      existing?.status === "completed" ? "in_progress" : "completed";

    const nextEntry: ExperimentProgressEntry = {
      experimentId,
      unitId: input.unitId ?? existing?.unitId,
      titleZh: input.titleZh || existing?.titleZh,
      titleEn: input.titleEn || existing?.titleEn,
      contentKind,
      status: nextStatus,
      visitedAt: now,
      completedAt: nextStatus === "completed" ? now : undefined,
    };

    set({
      items: {
        ...state.items,
        [experimentId]: nextEntry,
      },
      lastVisitedExperimentId:
        contentKind === "experiment" ? experimentId : state.lastVisitedExperimentId,
      lastVisitedContentId: experimentId,
      error: null,
    });

    const targetUserId = state.scopeUserId;
    if (!targetUserId) {
      return nextStatus;
    }

    explicitStatusOverrides.add(experimentId);
    latestMutationSeq += 1;
    const seq = latestMutationSeq;
    const epoch = activeScopeEpoch;

    mutationQueue = mutationQueue.then(async () => {
      if (epoch !== activeScopeEpoch || get().scopeUserId !== targetUserId) {
        return;
      }
      try {
        const persisted = normalizeLearningProgressSnapshot(
          await learningProgressApi.updateItemStatus(experimentId, {
            status: nextStatus,
            unitId: input.unitId,
            titleZh: input.titleZh,
            titleEn: input.titleEn,
            contentKind,
          }),
        );
        if (epoch === activeScopeEpoch && seq === latestMutationSeq) {
          set({
            items: persisted.items,
            lastVisitedExperimentId: persisted.lastVisitedExperimentId,
            lastVisitedContentId: persisted.lastVisitedContentId,
            isLoading: false,
            isHydrated: true,
            error: null,
          });
        }
      } catch (error) {
        if (epoch === activeScopeEpoch && seq === latestMutationSeq) {
          set({
            items: previousSnapshot.items,
            lastVisitedExperimentId: previousSnapshot.lastVisitedExperimentId,
            lastVisitedContentId: previousSnapshot.lastVisitedContentId,
            error: error instanceof Error ? error.message : "更新学习完成状态失败",
          });
        }
      }
    });

    return nextStatus;
  },

  resetScopeForTests: (userId = null) => {
    const normalizedUserId = userId?.trim() || null;
    activeScopeEpoch += 1;
    latestMutationSeq = 0;
    explicitStatusOverrides.clear();
    mutationQueue = Promise.resolve();
    set({
      scopeUserId: normalizedUserId,
      items: {},
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
      isLoading: false,
      isHydrated: normalizedUserId === null,
      error: null,
    });
  },
}));
