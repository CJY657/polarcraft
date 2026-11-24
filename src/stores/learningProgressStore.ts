/**
 * Learning Progress Store
 * 实验与前沿应用学习进度状态管理（浏览器 localStorage，按账号隔离）
 */

import { create } from "zustand";
import { getStorageItem, setStorageItem } from "@/lib/storage";

export type LearningContentKind = "experiment" | "application";
export type ExperimentProgressStatus = "not_started" | "in_progress" | "completed";

export interface ExperimentProgressEntry {
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind: LearningContentKind;
  status: "in_progress" | "completed";
  visitedAt: string;
  completedAt?: string;
}

export interface LearningProgressSnapshot {
  version: 1;
  items: Record<string, ExperimentProgressEntry>;
  lastVisitedExperimentId: string | null;
  lastVisitedContentId: string | null;
}

export interface RecordLearningProgressInput {
  experimentId: string;
  unitId?: string;
  titleZh?: string;
  titleEn?: string;
  contentKind?: LearningContentKind;
}

const STORAGE_KEY_PREFIX = "polariscope.learning_progress.v1";

function createEmptySnapshot(): LearningProgressSnapshot {
  return {
    version: 1,
    items: {},
    lastVisitedExperimentId: null,
    lastVisitedContentId: null,
  };
}

export function getLearningProgressStorageKey(userId: string | null | undefined): string {
  const normalized = userId?.trim();
  return `${STORAGE_KEY_PREFIX}:${normalized || "guest"}`;
}

export function readLearningProgressSnapshot(
  userId: string | null | undefined,
): LearningProgressSnapshot {
  const raw = getStorageItem(getLearningProgressStorageKey(userId));
  if (!raw) {
    return createEmptySnapshot();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LearningProgressSnapshot> | null;
    if (!parsed || typeof parsed !== "object" || typeof parsed.items !== "object" || !parsed.items) {
      return createEmptySnapshot();
    }

    const items: Record<string, ExperimentProgressEntry> = {};
    for (const [key, entry] of Object.entries(parsed.items)) {
      if (!entry || typeof entry !== "object" || typeof entry.experimentId !== "string") {
        continue;
      }
      const status = entry.status === "completed" ? "completed" : "in_progress";
      const contentKind = entry.contentKind === "application" ? "application" : "experiment";
      items[key] = {
        experimentId: entry.experimentId,
        unitId: typeof entry.unitId === "string" ? entry.unitId : undefined,
        titleZh: typeof entry.titleZh === "string" ? entry.titleZh : undefined,
        titleEn: typeof entry.titleEn === "string" ? entry.titleEn : undefined,
        contentKind,
        status,
        visitedAt: typeof entry.visitedAt === "string" ? entry.visitedAt : new Date(0).toISOString(),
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
    };
  } catch {
    return createEmptySnapshot();
  }
}

function writeLearningProgressSnapshot(
  userId: string | null | undefined,
  snapshot: LearningProgressSnapshot,
): void {
  setStorageItem(getLearningProgressStorageKey(userId), JSON.stringify(snapshot));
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
  syncUserScope: (userId: string | null | undefined) => void;
  recordVisit: (input: RecordLearningProgressInput) => void;
  toggleCompleted: (input: RecordLearningProgressInput) => ExperimentProgressStatus;
  resetScopeForTests: (userId?: string | null) => void;
}

const initialSnapshot = readLearningProgressSnapshot(null);

export const useLearningProgressStore = create<LearningProgressState>((set, get) => ({
  scopeUserId: null,
  items: initialSnapshot.items,
  lastVisitedExperimentId: initialSnapshot.lastVisitedExperimentId,
  lastVisitedContentId: initialSnapshot.lastVisitedContentId,

  syncUserScope: (userId) => {
    const normalizedUserId = userId?.trim() || null;
    if (get().scopeUserId === normalizedUserId) {
      return;
    }
    const snapshot = readLearningProgressSnapshot(normalizedUserId);
    set({
      scopeUserId: normalizedUserId,
      items: snapshot.items,
      lastVisitedExperimentId: snapshot.lastVisitedExperimentId,
      lastVisitedContentId: snapshot.lastVisitedContentId,
    });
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

    const nextSnapshot: LearningProgressSnapshot = {
      version: 1,
      items: {
        ...state.items,
        [experimentId]: nextEntry,
      },
      lastVisitedExperimentId:
        contentKind === "experiment" ? experimentId : state.lastVisitedExperimentId,
      lastVisitedContentId: experimentId,
    };

    writeLearningProgressSnapshot(state.scopeUserId, nextSnapshot);
    set({
      items: nextSnapshot.items,
      lastVisitedExperimentId: nextSnapshot.lastVisitedExperimentId,
      lastVisitedContentId: nextSnapshot.lastVisitedContentId,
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

    const nextSnapshot: LearningProgressSnapshot = {
      version: 1,
      items: {
        ...state.items,
        [experimentId]: nextEntry,
      },
      lastVisitedExperimentId:
        contentKind === "experiment" ? experimentId : state.lastVisitedExperimentId,
      lastVisitedContentId: experimentId,
    };

    writeLearningProgressSnapshot(state.scopeUserId, nextSnapshot);
    set({
      items: nextSnapshot.items,
      lastVisitedExperimentId: nextSnapshot.lastVisitedExperimentId,
      lastVisitedContentId: nextSnapshot.lastVisitedContentId,
    });

    return nextStatus;
  },

  resetScopeForTests: (userId = null) => {
    const normalizedUserId = userId?.trim() || null;
    const empty = createEmptySnapshot();
    writeLearningProgressSnapshot(normalizedUserId, empty);
    set({
      scopeUserId: normalizedUserId,
      items: empty.items,
      lastVisitedExperimentId: null,
      lastVisitedContentId: null,
    });
  },
}));
