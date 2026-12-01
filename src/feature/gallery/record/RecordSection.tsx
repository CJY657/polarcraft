import { useTranslation } from "react-i18next";
import { Calendar } from "lucide-react";
import type { RecordEntry } from "@/data/gallery";

interface RecordSectionProps {
  entries: RecordEntry[];
}

export function RecordSection({ entries }: RecordSectionProps) {
  const { t, i18n } = useTranslation();

  return (
    <section className="glass-panel rounded-2xl border border-[var(--glass-stroke)] p-6">
      <h2 className="mb-6 text-xl font-bold text-[var(--paper-foreground)]">
        {t("works.record.title")}
      </h2>

      <div className="relative">
        {/* 时间线：单层发丝线，避免卡片套卡片 */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-4 top-0 w-px bg-[var(--paper-border)]"
        />

        <div className="space-y-8">
          {entries.map((entry, index) => (
            <article key={entry.id} className="relative pl-12">
              <div className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--glass-stroke-strong)] bg-[var(--paper-bg)] text-sm font-semibold tabular-nums text-[var(--paper-foreground)]">
                {index + 1}
              </div>

              <div className="border-b border-[var(--paper-border)] pb-6 last:border-b-0 last:pb-0">
                <div className="mb-2 flex items-center gap-2 text-sm">
                  <Calendar
                    className="h-4 w-4 text-[var(--glass-text-muted)]"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums text-[var(--glass-text-muted)]">
                    {entry.date}
                  </span>
                </div>

                <h3 className="mb-3 text-lg font-semibold text-[var(--paper-foreground)]">
                  {entry.title[i18n.language] || entry.title["zh-CN"]}
                </h3>

                <p className="mb-4 whitespace-pre-line leading-relaxed text-[var(--glass-text-muted)]">
                  {entry.content}
                </p>

                {entry.images && entry.images.length > 0 && (
                  <div className="mb-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {entry.images.map((img, idx) => (
                      <figure key={idx}>
                        <img
                          src={img.url}
                          alt={
                            img.caption?.[i18n.language]
                            || img.caption?.["zh-CN"]
                            || `Record ${idx + 1}`
                          }
                          className="w-full cursor-pointer rounded-xl border border-[var(--glass-stroke)] object-contain transition-transform hover:scale-[1.02] motion-reduce:transition-none"
                        />
                        {img.caption && (
                          <figcaption className="mt-1.5 text-center text-[12px] text-[var(--glass-text-muted)]">
                            {img.caption[i18n.language] || img.caption["zh-CN"]}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
