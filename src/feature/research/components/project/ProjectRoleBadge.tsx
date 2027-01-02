import { getProjectRoleBadgeStyle } from './projectRoleStyle';
import type { ReactNode } from 'react';
import { cn } from '@/utils/classNames';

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
