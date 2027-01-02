import type { CSSProperties } from 'react';

/**
 * Role badges stay neutral: the role name carries the meaning, so colour is
 * reserved for selection. The seed is kept so callers can stay unchanged.
 * 角色标签保持中性，只用选中态区分。
 */
export function getProjectRoleBadgeStyle(
  _seed: string | number,
  options: { selected?: boolean } = {}
): CSSProperties {
  if (options.selected) {
    return {
      color: 'var(--paper-foreground)',
      borderColor: 'var(--research-edge)',
      background: 'var(--research-head)',
    };
  }

  return {
    color: 'var(--paper-foreground)',
    borderColor: 'var(--research-line)',
    background: 'var(--research-surface)',
  };
}
