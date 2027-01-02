import { useKeyedState } from '@/hooks/useKeyedState';
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { cn } from "@/utils/classNames";
import {
  researchApi,
  type ResearchAgentMessage,
} from "@/lib/research.service";
import { MarkdownRenderer } from "../shared/MarkdownRenderer";

const MAX_AGENT_MESSAGE_LENGTH = 2000;
const MAX_LIVE_HISTORY_MESSAGES = 12;

function formatMessageTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ResearchAgentPanel({
  projectId,
}: {
  projectId: string;
  canClearHistory?: boolean;
}) {
  const bodyId = useId();
  const [messages, setMessages] = useKeyedState<ResearchAgentMessage[]>([projectId], []);
  const [draft, setDraft] = useState("");
  const [isEnabled, setIsEnabled] = useKeyedState([projectId], true);
  const [isLoading, setIsLoading] = useKeyedState([projectId], true);
  const [isSending, setIsSending] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useKeyedState<string | null>([projectId], null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    researchApi.getProjectAgentMessages(projectId, 30)
      .then((response) => {
        if (cancelled) return;
        setMessages(response.messages);
        setIsEnabled(response.enabled);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "AI 顾问历史加载失败");
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [projectId, setMessages, setIsEnabled, setError, setIsLoading]);

  /* Auto-scroll to bottom when new messages arrive */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const content = draft.trim();
    if (!content || isSending || !isEnabled) {
      return;
    }

    if (content.length > MAX_AGENT_MESSAGE_LENGTH) {
      setError(`消息不能超过 ${MAX_AGENT_MESSAGE_LENGTH} 字`);
      return;
    }

    try {
      setIsSending(true);
      setError(null);
      const history = messages.slice(-MAX_LIVE_HISTORY_MESSAGES).map((message) => ({
        role: message.role,
        content: message.content,
      }));
      const response = await researchApi.sendProjectAgentMessage(projectId, content, history);
      setMessages((current) => [...current, response.user, response.assistant]);
      setDraft("");
    } catch (err) {
      const maybeCode = (err as { code?: string }).code;
      if (maybeCode === "AI_ADVISOR_DISABLED") {
        setIsEnabled(false);
      }
      setError(err instanceof Error ? err.message : "AI 顾问暂时不可用");
    } finally {
      setIsSending(false);
    }
  };

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }

    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  return (
    <>
      {!isOpen ? (
        /* ── Floating Action Button ── */
        <button
          type="button"
          aria-label="打开 AI 研究顾问"
          onClick={() => setIsOpen(true)}
          className={cn(
            "research-button research-button-primary fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6",
            "inline-flex h-11 items-center gap-2 rounded-lg px-4 text-base font-medium",
            "shadow-[0_8px_20px_-12px_rgba(10,10,10,0.45)]",
          )}
        >
          <MessageSquare className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          AI 研究顾问
        </button>
      ) : (
        /* ── Chat Panel ── */
        <section
          aria-label="AI 研究顾问"
          className={cn(
            "fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6",
            "flex overflow-hidden rounded-xl",
            "border border-[color-mix(in_srgb,var(--paper-foreground)_28%,transparent)]",
            "bg-[var(--research-surface)] text-[var(--paper-foreground)]",
            "shadow-[0_16px_40px_-20px_rgba(10,10,10,0.4)]",
            "research-rise",
          )}
          style={{
            width: "min(calc(100vw - 2rem), 400px)",
            height: "min(42rem, calc(100dvh - 2rem))",
            maxHeight: "calc(100dvh - 2rem)",
          }}
        >
          <div className="flex min-h-0 w-full flex-col">
            {/* ── Header ── */}
            <div className="flex items-center gap-3 border-b border-[var(--research-line)] bg-[var(--research-head)] px-4 py-3">
              <div className="min-w-0 flex-1">
                <h2
                  className="truncate text-base font-semibold text-[var(--paper-foreground)]"
                  style={{ fontFamily: "var(--font-ui-display)" }}
                >
                  AI 研究顾问
                </h2>
                <p className="research-section-note mt-0.5">当前标签页即时对话</p>
              </div>
              <button
                type="button"
                aria-controls={bodyId}
                aria-expanded={isOpen}
                aria-label="收起 AI 研究顾问"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-8 shrink-0 items-center rounded-lg px-2.5 text-sm text-[var(--research-muted)] transition-colors duration-150 hover:bg-[var(--research-surface)] hover:text-[var(--paper-foreground)]"
              >
                收起
              </button>
            </div>

            {/* ── Body ── */}
            <div id={bodyId} className="flex min-h-0 flex-1 flex-col">
              {isLoading ? (
                <div
                  role="status"
                  aria-label="载入顾问历史"
                  className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4"
                >
                  <div className="h-16 w-4/5 animate-pulse rounded-lg bg-[var(--research-head)]" />
                  <div className="ml-auto h-14 w-3/5 animate-pulse rounded-lg bg-[var(--research-head)]" />
                  <div className="h-20 w-5/6 animate-pulse rounded-lg bg-[var(--research-head)]" />
                </div>
              ) : (
                <>
                  <div
                    ref={scrollRef}
                    aria-live="polite"
                    className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
                  >
                    {!isEnabled && (
                      <div className="research-error rounded-lg p-3 text-sm leading-6">
                        AI 顾问未配置，请在服务器环境变量中填写提供商地址、密钥和模型。
                      </div>
                    )}

                    {error && (
                      <div role="alert" className="research-error rounded-lg p-3 text-sm leading-6">{error}</div>
                    )}

                    {messages.length === 0 && !isSending ? (
                      <p className="py-8 text-center text-sm text-[var(--research-muted)]">
                        还没有顾问消息
                      </p>
                    ) : (
                      <>
                        {messages.map((message) => {
                          const isAssistant = message.role === "assistant";
                          return (
                            <article
                              key={message.id}
                              className={cn(
                                "max-w-[86%] rounded-lg border p-3 text-sm",
                                isAssistant
                                  ? "mr-auto border-[var(--research-line)] bg-[var(--research-head)] text-[var(--paper-foreground)]"
                                  : "ml-auto border-[var(--research-edge)] bg-[var(--research-ink)] text-[var(--research-ink-fg)]"
                              )}
                            >
                              <div
                                className={cn(
                                  "mb-2 flex items-center justify-between gap-3 text-sm",
                                  isAssistant ? "text-[var(--research-muted)]" : "opacity-70"
                                )}
                              >
                                <span>{isAssistant ? "AI 顾问" : "你的即时提问"}</span>
                                <time className="tabular-nums">{formatMessageTime(message.created_at)}</time>
                              </div>
                              {isAssistant ? (
                                <MarkdownRenderer content={message.content} />
                              ) : (
                                <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                              )}
                            </article>
                          );
                        })}
                        {isSending && (
                          <article className="mr-auto max-w-[86%] rounded-lg border border-[var(--research-line)] bg-[var(--research-head)] p-3 text-sm">
                            <div className="mb-2 text-sm text-[var(--research-muted)]">AI 顾问</div>
                            <div className="inline-flex items-center gap-2 leading-6">
                              <Loader2 className="h-4 w-4 animate-spin text-[var(--research-muted)]" strokeWidth={1.5} />
                              <span className="text-[var(--research-muted)]">思考中…</span>
                            </div>
                          </article>
                        )}
                      </>
                    )}
                  </div>

                  {/* ── Input Area ── */}
                  <form
                    onSubmit={handleSubmit}
                    className="flex items-end gap-2 border-t border-[var(--research-line)] bg-[var(--research-head)] px-3 py-3"
                  >
                    <label className="sr-only" htmlFor="research-agent-message">
                      AI 顾问消息
                    </label>
                    <textarea
                      id="research-agent-message"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={handleDraftKeyDown}
                      disabled={!isEnabled || isSending}
                      maxLength={MAX_AGENT_MESSAGE_LENGTH}
                      rows={2}
                      className="research-input min-h-11 flex-1 resize-none rounded-lg px-3 py-2 text-base leading-6 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="输入研究问题、实验思路或需要总结的不确定性"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || !isEnabled || isSending}
                      className={cn(
                        "research-button research-button-primary inline-flex h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-medium",
                        "disabled:cursor-not-allowed disabled:border-[var(--research-line)] disabled:bg-[var(--research-chip)] disabled:text-[var(--research-muted)] disabled:shadow-none",
                      )}
                    >
                      {isSending && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                      发送
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </section>
      )}

    </>
  );
}
