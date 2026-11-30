import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  ExperimentProgressEntry,
  LearningProgressSnapshot,
  RecordLearningProgressInput,
  UpdateLearningProgressStatusPayload,
} from "@/lib/learning-progress.service";

const serverSnapshots = new Map<string, LearningProgressSnapshot>();
let activeMockUserId: string | null = null;

function emptySnapshot(): LearningProgressSnapshot {
  return {
    version: 1,
    items: {},
    lastVisitedExperimentId: null,
    lastVisitedContentId: null,
    updatedAt: null,
  };
}

const mockGetProgress = vi.fn(async (): Promise<LearningProgressSnapshot> => {
  const userId = activeMockUserId ?? "guest";
  return structuredClone(serverSnapshots.get(userId) ?? emptySnapshot());
});

const mockRecordVisit = vi.fn(
  async (input: RecordLearningProgressInput): Promise<LearningProgressSnapshot> => {
    const userId = activeMockUserId ?? "guest";
    const current = structuredClone(serverSnapshots.get(userId) ?? emptySnapshot());
    const now = new Date().toISOString();
    const contentKind = input.contentKind === "application" ? "application" : "experiment";
    const existing = current.items[input.experimentId];
    const entry: ExperimentProgressEntry = {
      experimentId: input.experimentId,
      unitId: input.unitId ?? existing?.unitId,
      titleZh: input.titleZh || existing?.titleZh,
      titleEn: input.titleEn || existing?.titleEn,
      contentKind,
      status: existing?.status === "completed" ? "completed" : "in_progress",
      visitedAt: now,
      completedAt: existing?.completedAt,
    };
    current.items[input.experimentId] = entry;
    if (contentKind === "experiment") {
      current.lastVisitedExperimentId = input.experimentId;
    }
    current.lastVisitedContentId = input.experimentId;
    current.updatedAt = now;
    serverSnapshots.set(userId, current);
    return structuredClone(current);
  },
);

const mockUpdateItemStatus = vi.fn(
  async (
    experimentId: string,
    payload: UpdateLearningProgressStatusPayload,
  ): Promise<LearningProgressSnapshot> => {
    const userId = activeMockUserId ?? "guest";
    const current = structuredClone(serverSnapshots.get(userId) ?? emptySnapshot());
    const now = new Date().toISOString();
    const contentKind = payload.contentKind === "application" ? "application" : "experiment";
    const existing = current.items[experimentId];
    const entry: ExperimentProgressEntry = {
      experimentId,
      unitId: payload.unitId ?? existing?.unitId,
      titleZh: payload.titleZh || existing?.titleZh,
      titleEn: payload.titleEn || existing?.titleEn,
      contentKind,
      status: payload.status,
      visitedAt: now,
      completedAt: payload.status === "completed" ? now : undefined,
    };
    current.items[experimentId] = entry;
    if (contentKind === "experiment") {
      current.lastVisitedExperimentId = experimentId;
    }
    current.lastVisitedContentId = experimentId;
    current.updatedAt = now;
    serverSnapshots.set(userId, current);
    return structuredClone(current);
  },
);

vi.mock("@/lib/learning-progress.service", () => ({
  learningProgressApi: {
    getProgress: () => mockGetProgress(),
    recordVisit: (input: RecordLearningProgressInput) => mockRecordVisit(input),
    updateItemStatus: (experimentId: string, payload: UpdateLearningProgressStatusPayload) =>
      mockUpdateItemStatus(experimentId, payload),
  },
}));

import {
  normalizeLearningProgressSnapshot,
  resolveExperimentStatus,
  useLearningProgressStore,
} from "./learningProgressStore";

async function switchAuthenticatedUser(userId: string | null) {
  activeMockUserId = userId;
  await useLearningProgressStore.getState().syncUserScope(userId);
}

describe("learningProgressStore (MongoDB API persistence)", () => {
  beforeEach(async () => {
    serverSnapshots.clear();
    vi.clearAllMocks();
    activeMockUserId = null;
    useLearningProgressStore.getState().resetScopeForTests(null);
    await switchAuthenticatedUser("user-a");
  });

  it("marks visited experiments as in_progress and persists to backend API", async () => {
    const store = useLearningProgressStore.getState();
    store.recordVisit({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });

    const immediate = useLearningProgressStore.getState();
    expect(resolveExperimentStatus(immediate.items, "exp-1")).toBe("in_progress");
    expect(resolveExperimentStatus(immediate.items, "exp-2")).toBe("not_started");
    expect(immediate.lastVisitedExperimentId).toBe("exp-1");
    expect(immediate.lastVisitedContentId).toBe("exp-1");

    await vi.waitFor(() => {
      expect(mockRecordVisit).toHaveBeenCalledWith({
        experimentId: "exp-1",
        unitId: "unit-1",
        titleZh: "冰洲石实验",
        titleEn: undefined,
        contentKind: "experiment",
      });
    });

    expect(serverSnapshots.get("user-a")?.items["exp-1"]?.status).toBe("in_progress");
  });

  it("toggles completion status, persists to MongoDB API, and preserves completed status on revisit", async () => {
    const store = useLearningProgressStore.getState();
    store.recordVisit({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });

    const afterComplete = store.toggleCompleted({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });
    expect(afterComplete).toBe("completed");
    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("completed");

    await vi.waitFor(() => {
      expect(mockUpdateItemStatus).toHaveBeenCalledWith("exp-1", {
        status: "completed",
        unitId: "unit-1",
        titleZh: "冰洲石实验",
        titleEn: undefined,
        contentKind: "experiment",
      });
    });

    // Revisiting a completed experiment must not downgrade it back to in_progress
    store.recordVisit({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });
    await vi.waitFor(() => expect(mockRecordVisit).toHaveBeenCalledTimes(2));
    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("completed");

    // Toggling again marks it back to in_progress
    const afterUncomplete = store.toggleCompleted({
      experimentId: "exp-1",
      unitId: "unit-1",
      contentKind: "experiment",
    });
    expect(afterUncomplete).toBe("in_progress");
    await vi.waitFor(() => expect(mockUpdateItemStatus).toHaveBeenCalledTimes(2));
    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("in_progress");
  });

  it("keeps application visits separate from lastVisitedExperimentId", async () => {
    const store = useLearningProgressStore.getState();
    store.recordVisit({
      experimentId: "exp-1",
      contentKind: "experiment",
    });
    store.recordVisit({
      experimentId: "app-1",
      contentKind: "application",
    });

    await vi.waitFor(() => expect(mockRecordVisit).toHaveBeenCalledTimes(2));

    const next = useLearningProgressStore.getState();
    expect(next.lastVisitedExperimentId).toBe("exp-1");
    expect(next.lastVisitedContentId).toBe("app-1");
    expect(resolveExperimentStatus(next.items, "app-1")).toBe("in_progress");
  });

  it("isolates progress across different user accounts and does not call API for guests", async () => {
    const store = useLearningProgressStore.getState();
    store.toggleCompleted({ experimentId: "exp-1", contentKind: "experiment" });
    await vi.waitFor(() => expect(mockUpdateItemStatus).toHaveBeenCalledTimes(1));

    await switchAuthenticatedUser("user-b");
    expect(resolveExperimentStatus(useLearningProgressStore.getState().items, "exp-1")).toBe(
      "not_started",
    );
    expect(useLearningProgressStore.getState().lastVisitedExperimentId).toBeNull();

    await switchAuthenticatedUser("user-a");
    expect(resolveExperimentStatus(useLearningProgressStore.getState().items, "exp-1")).toBe(
      "completed",
    );

    mockGetProgress.mockClear();
    await switchAuthenticatedUser(null);
    expect(mockGetProgress).not.toHaveBeenCalled();
    expect(useLearningProgressStore.getState().items).toEqual({});
  });

  it("preserves server completed status when cold-start recordVisit fires before initial fetch settles", async () => {
    serverSnapshots.set("user-cold", {
      version: 1,
      items: {
        "exp-1": {
          experimentId: "exp-1",
          contentKind: "experiment",
          status: "completed",
          visitedAt: "2026-11-20T00:00:00.000Z",
          completedAt: "2026-11-20T00:05:00.000Z",
        },
      },
      lastVisitedExperimentId: "exp-1",
      lastVisitedContentId: "exp-1",
      updatedAt: "2026-11-20T00:05:00.000Z",
    });

    let resolveGet!: (value: LearningProgressSnapshot) => void;
    mockGetProgress.mockImplementationOnce(
      () =>
        new Promise<LearningProgressSnapshot>((resolve) => {
          resolveGet = resolve;
        }),
    );

    activeMockUserId = "user-cold";
    const syncPromise = useLearningProgressStore.getState().syncUserScope("user-cold");

    // Cold-start visit happens before GET resolves
    useLearningProgressStore.getState().recordVisit({
      experimentId: "exp-1",
      contentKind: "experiment",
    });

    resolveGet(structuredClone(serverSnapshots.get("user-cold")!));
    await syncPromise;
    await vi.waitFor(() => expect(mockRecordVisit).toHaveBeenCalledTimes(1));

    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("completed");
  });

  it("rolls back optimistic toggleCompleted when the server mutation fails", async () => {
    mockUpdateItemStatus.mockRejectedValueOnce(new Error("网络断开"));

    const status = useLearningProgressStore.getState().toggleCompleted({
      experimentId: "exp-fail",
      contentKind: "experiment",
    });
    expect(status).toBe("completed");

    await vi.waitFor(() => {
      expect(useLearningProgressStore.getState().error).toBe("网络断开");
    });
    expect(resolveExperimentStatus(useLearningProgressStore.getState().items, "exp-fail")).toBe(
      "not_started",
    );
  });

  it("normalizes malformed payloads safely", () => {
    expect(normalizeLearningProgressSnapshot(null).items).toEqual({});
    expect(normalizeLearningProgressSnapshot({ items: "bad" }).items).toEqual({});
  });
});
