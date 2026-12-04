import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";

import { PersistentHeader } from "@/components/shared";
import { useOptionalAuth } from "@/contexts/AuthContext";
import { useAuthDialogStore } from "@/stores/authDialogStore";
import {
  BasicCourseModule,
  type CustomSproutProposal,
  type PolarcraftUserProfile,
} from "@/feature/basic-course";

export default function BasicCoursePage() {
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const openAuthDialog = useAuthDialogStore((state) => state.openDialog);
  const user = auth?.user ?? null;
  const isLoading = auth?.isLoading ?? false;

  const currentUser = useMemo<PolarcraftUserProfile | null>(() => {
    if (!user) return null;
    const role: PolarcraftUserProfile["role"] =
      user.role === "admin"
        ? "admin"
        : user.user_type === "teacher"
          ? "teacher"
          : "student";

    return {
      id: user.id,
      username: user.nickname || user.real_name || user.username,
      role,
      registeredAt: user.created_at,
    };
  }, [
    user?.id,
    user?.username,
    user?.nickname,
    user?.real_name,
    user?.role,
    user?.user_type,
    user?.created_at,
  ]);

  const mediaBaseUrl = useMemo(
    () => (typeof window !== "undefined" ? window.location.origin : "https://polarcraft.fun"),
    [],
  );

  const handlePublishToVirtualLab = useCallback(
    (proposal: CustomSproutProposal) => {
      navigate("/lab/explore", {
        state: { sproutProposal: proposal },
      });
    },
    [navigate],
  );

  const handleOpenLogin = useCallback(() => {
    openAuthDialog("login", { returnTo: "/basic-course" });
  }, [openAuthDialog]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--paper-bg)]">
      <PersistentHeader
        moduleKey="basicCourse"
        variant="glass"
        showBreadcrumb={false}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
            <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl border border-[var(--paper-border)] bg-[var(--clay-surface-soft)] px-6 py-8 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--clay-ink)] border-t-transparent" />
              <p className="text-sm font-medium text-[var(--clay-ink)]">正在验证登录状态…</p>
            </div>
          </div>
        ) : !currentUser ? (
          <div
            className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16"
            data-testid="basic-course-auth-gate"
          >
            <div className="w-full max-w-md rounded-2xl border border-[var(--paper-border)] bg-[var(--clay-surface-soft)] px-6 py-8 text-center sm:px-8 sm:py-10">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--paper-border)] bg-[var(--clay-canvas)] text-[var(--clay-ink)]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-semibold text-[var(--clay-ink)]">
                登录后查看基础课
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--clay-body)]">
                基础课知识图谱、实验探究与个人掌握进度需要登录 PolariScope 账号后访问。
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--clay-ink)] px-6 text-sm font-medium text-[var(--clay-canvas)] transition-opacity hover:opacity-90"
                >
                  立即登录
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--paper-border)] bg-[var(--clay-canvas)] px-5 text-sm font-medium text-[var(--clay-ink)] transition-colors hover:bg-[var(--clay-surface-strong)]"
                >
                  返回首页
                </button>
              </div>
            </div>
          </div>
        ) : (
          <BasicCourseModule
            standalone={false}
            mediaBaseUrl={mediaBaseUrl}
            currentUser={currentUser}
            onPublishToVirtualLab={handlePublishToVirtualLab}
          />
        )}
      </main>
    </div>
  );
}
