import type { CSSProperties } from "react";

const LEVELS: CSSProperties[] = [
  { background: "var(--clay-surface-soft)", color: "var(--clay-muted)" },
  { background: "color-mix(in srgb, var(--clay-mint) 35%, white)", color: "var(--clay-ink)" },
  { background: "color-mix(in srgb, var(--clay-mint) 70%, white)", color: "var(--clay-ink)" },
  { background: "var(--clay-mint)", color: "var(--clay-ink)" },
  {
    background: "color-mix(in srgb, var(--clay-teal) 32%, var(--clay-mint))",
    color: "var(--clay-ink)",
  },
  { background: "color-mix(in srgb, var(--clay-teal) 82%, var(--clay-mint))", color: "white" },
];

export const HEAT_LEVELS = LEVELS.map((_, level) => level);

/** 0 单独一档，其余按占最大值的比例分五档。文字颜色随档位切换，保证对比度。 */
export function heatLevel(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(5, Math.max(1, Math.ceil((value / max) * 5)));
}

export function heatStyle(level: number): CSSProperties {
  return LEVELS[level];
}
