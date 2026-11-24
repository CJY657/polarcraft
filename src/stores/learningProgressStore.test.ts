import { beforeEach, describe, expect, it } from "vitest";

import {
  getLearningProgressStorageKey,
  readLearningProgressSnapshot,
  resolveExperimentStatus,
  useLearningProgressStore,
} from "./learningProgressStore";
import { setStorageItem } from "@/lib/storage";

describe("learningProgressStore", () => {
  beforeEach(() => {
    const store = useLearningProgressStore.getState();
    store.resetScopeForTests(null);
    store.resetScopeForTests("user-a");
    store.resetScopeForTests("user-b");
    store.syncUserScope("user-a");
  });

  it("marks visited experiments as in_progress and tracks lastVisitedExperimentId", () => {
    const store = useLearningProgressStore.getState();
    store.recordVisit({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });

    const next = useLearningProgressStore.getState();
    expect(resolveExperimentStatus(next.items, "exp-1")).toBe("in_progress");
    expect(resolveExperimentStatus(next.items, "exp-2")).toBe("not_started");
    expect(next.lastVisitedExperimentId).toBe("exp-1");
    expect(next.lastVisitedContentId).toBe("exp-1");

    const persisted = readLearningProgressSnapshot("user-a");
    expect(persisted.items["exp-1"]?.status).toBe("in_progress");
    expect(persisted.lastVisitedExperimentId).toBe("exp-1");
  });

  it("toggles completion status and preserves completed status on revisit", () => {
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
    expect(useLearningProgressStore.getState().items["exp-1"]?.completedAt).toBeTruthy();

    // Revisiting a completed experiment must not downgrade it back to in_progress
    store.recordVisit({
      experimentId: "exp-1",
      unitId: "unit-1",
      titleZh: "冰洲石实验",
      contentKind: "experiment",
    });
    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("completed");

    // Toggling again marks it back to in_progress
    const afterUncomplete = store.toggleCompleted({
      experimentId: "exp-1",
      unitId: "unit-1",
      contentKind: "experiment",
    });
    expect(afterUncomplete).toBe("in_progress");
    expect(useLearningProgressStore.getState().items["exp-1"]?.status).toBe("in_progress");
  });

  it("keeps application visits separate from lastVisitedExperimentId", () => {
    const store = useLearningProgressStore.getState();
    store.recordVisit({
      experimentId: "exp-1",
      contentKind: "experiment",
    });
    store.recordVisit({
      experimentId: "app-1",
      contentKind: "application",
    });

    const next = useLearningProgressStore.getState();
    expect(next.lastVisitedExperimentId).toBe("exp-1");
    expect(next.lastVisitedContentId).toBe("app-1");
    expect(resolveExperimentStatus(next.items, "app-1")).toBe("in_progress");
  });

  it("isolates progress snapshots across different user accounts", () => {
    const store = useLearningProgressStore.getState();
    store.syncUserScope("user-a");
    store.toggleCompleted({ experimentId: "exp-1", contentKind: "experiment" });

    store.syncUserScope("user-b");
    expect(resolveExperimentStatus(useLearningProgressStore.getState().items, "exp-1")).toBe(
      "not_started",
    );
    expect(useLearningProgressStore.getState().lastVisitedExperimentId).toBeNull();

    store.syncUserScope("user-a");
    expect(resolveExperimentStatus(useLearningProgressStore.getState().items, "exp-1")).toBe(
      "completed",
    );
  });

  it("recovers safely from malformed JSON in storage", () => {
    setStorageItem(getLearningProgressStorageKey("corrupted-user"), "{not-valid-json");
    const snapshot = readLearningProgressSnapshot("corrupted-user");
    expect(snapshot.items).toEqual({});
    expect(snapshot.lastVisitedExperimentId).toBeNull();
  });
});
