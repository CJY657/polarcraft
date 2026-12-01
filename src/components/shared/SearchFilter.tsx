import { useTranslation } from "react-i18next";
import { cn } from "@/utils/classNames";

// Badge color type - exported for use in data definitions
export type BadgeColor =
  | "gray"
  | "green"
  | "blue"
  | "yellow"
  | "orange"
  | "red"
  | "purple"
  | "cyan"
  | "pink";

interface BadgeProps {
  children: React.ReactNode;
  color?: BadgeColor;
  size?: "sm" | "md";
  className?: string;
}

export function Badge({ children, color = "gray", size = "sm", className }: BadgeProps) {
  const colors: Record<BadgeColor, string> = {
    gray: "border-[var(--glass-stroke)] bg-[var(--glass-chip)] text-[var(--paper-foreground)]",
    green: "border-emerald-700/25 bg-emerald-600/12 text-emerald-900 dark:text-emerald-200",
    blue: "border-[var(--glass-stroke-strong)] bg-[var(--paper-accent-soft)] text-[var(--paper-foreground)]",
    yellow: "border-amber-700/25 bg-amber-500/14 text-amber-900 dark:text-amber-200",
    orange: "border-orange-700/25 bg-orange-500/14 text-orange-900 dark:text-orange-200",
    red: "border-red-700/25 bg-red-500/12 text-red-900 dark:text-red-200",
    purple: "border-[var(--glass-stroke-strong)] bg-[var(--glass-chip)] text-[var(--paper-foreground)]",
    cyan: "border-[var(--glass-stroke-strong)] bg-[var(--paper-accent-soft)] text-[var(--paper-foreground)]",
    pink: "border-[var(--glass-stroke-strong)] bg-[var(--glass-chip)] text-[var(--paper-foreground)]",
  };

  const sizes = {
    sm: "px-2.5 py-0.5 text-[12px]",
    md: "px-3 py-1 text-sm",
  };

  return (
    <span
      className={cn(
        "glass-chip inline-flex items-center rounded-full border font-medium",
        colors[color],
        sizes[size],
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface TabItem {
  id: string;
  label: LabelI18n;
  icon?: React.ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({
  tabs,
  activeTab,
  onChange,
  ariaLabel = "分类导航",
  className,
}: TabsProps) {
  const { i18n } = useTranslation();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "glass-panel flex gap-1.5 overflow-x-auto rounded-2xl p-1.5",
        className,
      )}
    >
      {tabs.map((tab) => {
        const isSelected = activeTab === tab.id;
        const labelText = tab.label[i18n.language] || tab.label["zh-CN"];

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
              isSelected
                ? "glass-panel-strong border-[var(--glass-stroke-strong)] text-[var(--paper-foreground)] shadow-[var(--clay-shadow-soft)]"
                : "border-transparent bg-transparent text-[var(--glass-text-muted)] hover:border-[var(--glass-stroke)] hover:bg-[var(--paper-accent-soft)] hover:text-[var(--paper-foreground)]",
            )}
          >
            {tab.icon}
            <span>{labelText}</span>
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums",
                  isSelected
                    ? "bg-[var(--paper-accent-soft)] text-[var(--paper-foreground)]"
                    : "bg-[var(--glass-chip)] text-[var(--glass-text-muted)]",
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
