// ============================================================================
// Unified Khan Academy Concept Lessons Registry (All 66 + LCD Concepts)
// ============================================================================

import { PART1_LESSONS } from "./part1_waveAndPolarization.js";
import { PART2_LESSONS } from "./part2_interfaceMaterialScattering.js";
import { PART3A_LESSONS } from "./part3a_atomicLuminescence.js";
import { PART3B_LESSONS } from "./part3b_detectionAndAnalysis.js";

export const CONCEPT_LESSONS = {
  ...PART1_LESSONS,
  ...PART2_LESSONS,
  ...PART3A_LESSONS,
  ...PART3B_LESSONS,
};

/**
 * Resolve a rich Khan Academy style lesson for any concept object.
 * Guarantees full coverage for all 66 built-in concepts + LCD patch concept,
 * and builds a clean structured fallback for any future custom-imported concept.
 */
export function getConceptLesson(concept) {
  if (!concept) return null;
  if (CONCEPT_LESSONS[concept.id]) {
    return CONCEPT_LESSONS[concept.id];
  }

  const hs = concept.hs || {};
  const undergrad = concept.tiers?.undergrad || {};
  const beginner = concept.tiers?.beginner || {};
  const intuition = [];
  if (hs.analogy) intuition.push(hs.analogy);
  if (undergrad.explain && undergrad.explain !== hs.analogy) {
    intuition.push(undergrad.explain);
  }
  if (!intuition.length && beginner.hook) {
    intuition.push(beginner.hook);
  }

  const formulas = [];
  if (undergrad.math) {
    formulas.push({
      title: "核心定量关系",
      latex: "",
      plainMath: undergrad.math,
      symbols: [],
      intuition: concept.use || "",
    });
  }

  const misconceptions = [];
  if (hs.pitfall || concept.limit) {
    misconceptions.push({
      wrong: "忽略成立前提或适用边界，直接将现象等同于单一结论。",
      right: hs.pitfall || concept.limit,
    });
  }

  return {
    lead: {
      hs: hs.meaning || concept.meaning || beginner.summary || "",
      undergrad: concept.meaning || undergrad.explain || "",
    },
    intuition,
    formulas,
    steps: [
      {
        title: "第一步：抓住物理核心与几何图像",
        detail: hs.meaning || concept.meaning || "",
      },
      {
        title: "第二步：明确实验中的应用方式",
        detail: hs.use || concept.use || undergrad.action || "",
      },
      {
        title: "第三步：核查适用边界与限制条件",
        detail: concept.limit || hs.pitfall || "",
      },
    ].filter((s) => s.detail),
    workedExample: null,
    misconceptions,
    labApplication: hs.use || undergrad.action || concept.use || "",
  };
}
