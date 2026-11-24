import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/classNames';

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

export function ProjectRoleBadge({
  children,
  seed,
  selected = false,
  className,
}: {
  children: ReactNode;
  seed: string | number;
  selected?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center rounded-md border px-2.5 py-1 text-sm leading-5',
        className
      )}
      style={getProjectRoleBadgeStyle(seed, { selected })}
    >
      {children}
    </span>
  );
}
