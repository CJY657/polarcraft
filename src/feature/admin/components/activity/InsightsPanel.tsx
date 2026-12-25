import type { AdminActivityResponse } from "@/lib/admin-user.service";
import { buildActivityInsights } from "@/lib/activity-insights";
import { Panel } from "./ActivityPrimitives";

export const LAPSED_PANEL_ID = "activity-lapsed-users";

export function InsightsPanel({ result, noun }: { result: AdminActivityResponse; noun: string }) {
  const insights = buildActivityInsights(result, noun);
  if (insights.length === 0) return null;
  const hasLapsedList = (result.lapsed_users ?? []).length > 0;

  const showLapsed = () => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(LAPSED_PANEL_ID)
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <Panel title="本期要点">
      <ul className="-my-4 divide-y divide-clay-surface-strong">
        {insights.map((insight) => (
          <li
            key={insight.id}
            className="py-4 text-[15px] leading-7 text-clay-body"
          >
            {insight.text}
            {insight.id === "lapsed" && hasLapsedList ? (
              <button
                type="button"
                onClick={showLapsed}
                className="-my-2 ml-1 inline-flex min-h-11 items-center rounded-md font-medium text-clay-ink underline decoration-clay-muted underline-offset-4 hover:decoration-clay-ink focus-visible:outline-2 focus-visible:outline-clay-teal"
              >
                查看名单
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
