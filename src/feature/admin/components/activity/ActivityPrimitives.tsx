import type { ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

import type { UserType } from "@/lib/auth.service";
import { formatActivityDelta } from "@/lib/activity-labels";
import { cn } from "@/utils/classNames";

export function Panel({
  id,
  title,
  description,
  action,
  className,
  children,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "min-w-0 scroll-mt-24 rounded-2xl border border-clay-surface-strong bg-white p-4 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 className="text-lg font-semibold text-clay-ink">{title}</h3>
          {description ? (
            <p className="mt-1 max-w-[42em] text-[13px] leading-5 text-clay-muted">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function PanelGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-12">
      <h2 className="mb-4 text-2xl font-semibold tracking-tight text-clay-ink">{title}</h2>
      {children}
    </div>
  );
}

export function InlineEmpty({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-sm text-clay-muted">{children}</p>;
}

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  quiet = false,
  className,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  /** null 表示当前没有任何一项匹配（例如自定义日期）。 */
  value: T | null;
  onChange: (value: T) => void;
  /** 面板内的次级切换用浅色选中态，把黑色留给页面级筛选。 */
  quiet?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full gap-0.5 overflow-hidden rounded-xl border border-clay-surface-strong bg-clay-surface-soft",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-11 min-w-11 flex-1 whitespace-nowrap rounded-[11px] px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay-teal sm:px-4",
              selected
                ? quiet
                  ? "bg-white font-semibold text-clay-ink ring-1 ring-inset ring-clay-ink"
                  : "bg-clay-ink text-white"
                : "text-clay-body hover:bg-clay-surface-strong hover:text-clay-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function DeltaText({
  current,
  previous,
}: {
  current: number;
  previous: number | null | undefined;
}) {
  const delta = formatActivityDelta(current, previous);
  if (!delta) return null;
  const Icon = delta.direction === "up" ? ArrowUp : delta.direction === "down" ? ArrowDown : null;
  return (
    <span
      data-delta-direction={delta.direction}
      className={cn(
        "inline-flex items-center gap-1 text-[13px] font-medium tabular-nums",
        delta.direction === "up"
          ? "text-exp-success"
          : delta.direction === "down"
            ? "text-exp-danger"
            : "text-clay-muted",
      )}
    >
      {Icon ? (
        <Icon
          className="h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
      ) : null}
      <span>{delta.text}</span>
    </span>
  );
}

/** 条形图的一行：名称与数值在上，条在下。`overlay` 是叠在主条上的第二个数值。 */
export function MeterRow({
  label,
  value,
  note,
  ratio,
  overlay,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  ratio: number;
  overlay?: number;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium text-clay-ink">{label}</span>
        <span className="shrink-0 tabular-nums text-clay-body">{value}</span>
      </div>
      <Meter
        ratio={ratio}
        overlay={overlay}
        className="mt-1.5"
      />
      {note ? <div className="mt-1 text-xs leading-5 text-clay-muted">{note}</div> : null}
    </div>
  );
}

export function Meter({
  ratio,
  overlay,
  testId,
  className,
}: {
  ratio: number;
  overlay?: number;
  testId?: string;
  className?: string;
}) {
  const width = (value: number) => `${Math.min(100, Math.max(0, Math.round(value * 100)))}%`;
  return (
    <div
      aria-hidden="true"
      className={cn("relative h-2 overflow-hidden rounded bg-clay-surface-card", className)}
    >
      <div
        data-testid={testId}
        className={cn("h-full rounded", overlay === undefined ? "bg-clay-teal" : "bg-clay-mint")}
        style={{ width: width(ratio) }}
      />
      {overlay !== undefined ? (
        <div
          className="absolute inset-y-0 left-0 rounded bg-clay-teal"
          style={{ width: width(overlay) }}
        />
      ) : null}
    </div>
  );
}

const USER_TYPE_BADGES = {
  student: { label: "学生", className: "bg-clay-mint/35 text-clay-teal" },
  teacher: { label: "教师", className: "bg-clay-ochre/30 text-clay-ink" },
};

export function UserTypeTag({ userType }: { userType: UserType | null }) {
  const badge = userType ? USER_TYPE_BADGES[userType] : null;
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium",
        badge?.className ?? "bg-clay-surface-card text-clay-muted",
      )}
    >
      {badge?.label ?? "未分类"}
    </span>
  );
}

export function StatePanel({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-clay-surface-strong bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-clay-surface-card text-clay-teal">
        {icon}
      </div>
      <h2 className="mt-5 text-xl font-semibold text-clay-ink">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-clay-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  );
}
