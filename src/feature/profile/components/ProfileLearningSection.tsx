/**
 * Profile Learning Section
 * 个人中心「学习记录」板块：实验完成度、最佳测验成绩、参与课题与轻量学术阶段记录
 */

import { useKeyedState } from '@/hooks/useKeyedState';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  FlaskConical,
  Lock,
  Users,
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { flattenHierarchyExperiments } from '@/feature/course/experimentHierarchy';
import { useExperimentHierarchy } from '@/feature/course/useExperimentHierarchy';
import { formatProjectIssueNumber } from '@/feature/research/components/project/projectIssue';
import { tierLabelZh } from '@/feature/quiz/quizTiers';
import type { UserProfile } from '@/lib/auth.service';
import { quizApi, type MyQuizAttemptsResult } from '@/lib/quiz.service';
import { researchApi, type ResearchProject } from '@/lib/research.service';
import {
  resolveExperimentStatus,
  useLearningProgressStore,
} from '@/stores/learningProgressStore';
import { cn } from '@/utils/classNames';

interface ProfileLearningSectionProps {
  user: UserProfile | null;
}

function RouterAwareLink({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={to} className={className}>
      {children}
    </a>
  );
}

export function ProfileLearningSection({ user }: ProfileLearningSectionProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const progressItems = useLearningProgressStore((state) => state.items);
  const lastVisitedExperimentId = useLearningProgressStore(
    (state) => state.lastVisitedExperimentId,
  );
  const syncUserScope = useLearningProgressStore((state) => state.syncUserScope);

  useEffect(() => {
    void syncUserScope(user?.id ?? null);
  }, [syncUserScope, user?.id]);

  const hierarchy = useExperimentHierarchy({
    enabled: Boolean(user?.id),
    isZh: true,
    knowledgeTag: 'foundation',
  });

  const [quizHistory, setQuizHistory] = useKeyedState<MyQuizAttemptsResult | null>([user?.id], null);
  const [projects, setProjects] = useKeyedState<ResearchProject[]>([user?.id], []);
  const [isLoadingExtras, setIsLoadingExtras] = useKeyedState([user?.id], Boolean(user?.id));

  useEffect(() => {
    if (!user?.id) {

      return;
    }

    let cancelled = false;

    void Promise.allSettled([quizApi.getMyAttempts(), researchApi.getUserProjects()]).then(
      ([quizRes, projectsRes]) => {
        if (cancelled) {
          return;
        }
        setQuizHistory(quizRes.status === 'fulfilled' ? quizRes.value : null);
        setProjects(
          projectsRes.status === 'fulfilled' && Array.isArray(projectsRes.value)
            ? projectsRes.value
            : [],
        );
        setIsLoadingExtras(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [user?.id, setQuizHistory, setProjects, setIsLoadingExtras]);

  const experimentStats = useMemo(() => {
    const allExperiments = flattenHierarchyExperiments(hierarchy.units);
    const totalCount = allExperiments.length;

    const completedCount =
      totalCount > 0
        ? allExperiments.filter(
            (exp) => resolveExperimentStatus(progressItems, exp.id) === 'completed',
          ).length
        : Object.values(progressItems).filter(
            (entry) => entry.contentKind === 'experiment' && entry.status === 'completed',
          ).length;

    const inProgressCount =
      totalCount > 0
        ? allExperiments.filter(
            (exp) => resolveExperimentStatus(progressItems, exp.id) === 'in_progress',
          ).length
        : Object.values(progressItems).filter(
            (entry) => entry.contentKind === 'experiment' && entry.status === 'in_progress',
          ).length;

    const completedApplicationsCount = Object.values(progressItems).filter(
      (entry) => entry.contentKind === 'application' && entry.status === 'completed',
    ).length;

    const percent =
      totalCount > 0
        ? Math.min(100, Math.round((completedCount / totalCount) * 100))
        : completedCount > 0
          ? 100
          : 0;

    const targetPath = lastVisitedExperimentId
      ? `/experiments/${lastVisitedExperimentId}`
      : allExperiments[0]
        ? `/experiments/${allExperiments[0].id}`
        : '/experiments';

    return {
      completedCount,
      totalCount,
      inProgressCount,
      completedApplicationsCount,
      percent,
      targetPath,
    };
  }, [hierarchy.units, lastVisitedExperimentId, progressItems]);

  const quizStats = useMemo(() => {
    const items = Array.isArray(quizHistory?.items) ? quizHistory.items : [];
    const tiers = Array.isArray(quizHistory?.tiers) ? quizHistory.tiers : [];
    const completed = items.filter((attempt) => attempt.status === 'completed');

    if (completed.length === 0) {
      return null;
    }

    const bestAttempt = completed.reduce((best, current) =>
      current.percent > best.percent ? current : best,
    );

    return {
      bestPercent: bestAttempt.percent,
      bestScore: bestAttempt.score,
      bestTotal: bestAttempt.total,
      tierLabel: tierLabelZh(bestAttempt.tier, tiers),
      completedCount: completed.length,
    };
  }, [quizHistory]);

  const topicStats = useMemo(() => {
    // 管理员调用 getUserProjects 会收到全量课题（未加入课题的 current_user_role 为 null），仅计入实际成员身份课题
    const joined =
      user?.role === 'admin'
        ? projects.filter(
            (project) =>
              project.current_user_role === 'owner' || project.current_user_role === 'member',
          )
        : projects;

    const ownerCount = joined.filter((project) => project.current_user_role === 'owner').length;
    const activeCount = joined.filter((project) =>
      ['recruiting', 'forming', 'active', 'review_pending'].includes(project.status),
    ).length;

    return {
      joined,
      joinedCount: joined.length,
      ownerCount,
      activeCount,
    };
  }, [projects, user?.role]);

  const milestones = useMemo(() => {
    const expDenominator =
      experimentStats.totalCount > 0
        ? experimentStats.totalCount
        : Math.max(1, experimentStats.completedCount);
    const expEarned = experimentStats.completedCount >= 1;
    const expAllDone =
      experimentStats.totalCount > 0 &&
      experimentStats.completedCount >= experimentStats.totalCount;

    const quizBest = quizStats?.bestPercent ?? 0;
    const quizEarned = Boolean(quizStats && quizStats.bestPercent >= 60);

    const topicEarned = topicStats.joinedCount >= 1;

    return [
      {
        id: 'experiments',
        title: '实验研习',
        badge: expAllDone ? '全部完成' : expEarned ? '已点亮' : '待开启',
        earned: expEarned,
        progressLabel: `${experimentStats.completedCount} / ${expDenominator}`,
        percent: Math.min(100, Math.round((experimentStats.completedCount / expDenominator) * 100)),
        description: expAllDone
          ? '已完成课程目录中的全部经典偏振实验'
          : expEarned
            ? `已完成 ${experimentStats.completedCount} 节实验，继续推进剩余单元`
            : '进入实验工作台并标记完成第 1 节经典实验',
        icon: FlaskConical,
        accent: '#2a9d8f',
      },
      {
        id: 'quiz',
        title: '概念测验',
        badge: quizEarned
          ? quizStats?.tierLabel && quizStats.tierLabel !== '—'
            ? `已达标 · ${quizStats.tierLabel}`
            : '已达标'
          : quizStats
            ? '待提升'
            : '待开启',
        earned: quizEarned,
        progressLabel: `${quizBest} / 100`,
        percent: Math.min(100, Math.max(0, quizBest)),
        description: quizStats
          ? `最佳正确率 ${quizStats.bestPercent}%（共完成 ${quizStats.completedCount} 次测验）`
          : '完成一次偏振光学测验并达到 60% 及以上正确率',
        icon: Award,
        accent: '#e8b94a',
      },
      {
        id: 'topics',
        title: '课题协作',
        badge: topicEarned ? '已参与' : '待开启',
        earned: topicEarned,
        progressLabel: `${Math.min(topicStats.joinedCount, 1)} / 1`,
        percent: topicEarned ? 100 : 0,
        description: topicEarned
          ? `已参与 ${topicStats.joinedCount} 个研究课题${topicStats.ownerCount > 0 ? `，其中担任组长 ${topicStats.ownerCount} 个` : ''}`
          : '在虚拟课题组中加入或发起第 1 个公开议题',
        icon: Users,
        accent: '#ff4d8b',
      },
    ];
  }, [experimentStats, quizStats, topicStats]);

  const cardSurfaceClass = isDark
    ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
    : 'border-[#e5e0d0] bg-[#faf5e8]';

  const trackClass = isDark ? 'bg-white/10' : 'bg-[#ebe6d6]';

  return (
    <section
      aria-labelledby="profile-learning-heading"
      data-testid="profile-learning-section"
      className={cn(
        'mb-6 rounded-2xl border p-6',
        isDark
          ? 'border-[var(--paper-border)] bg-[var(--paper-surface)]'
          : 'border-[#e5e0d0] bg-white',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="profile-learning-heading"
            className="text-lg font-semibold text-[var(--paper-foreground)]"
          >
            学习记录
          </h2>
          <p className="mt-1 text-sm text-[var(--paper-muted)]">
            汇总你在经典实验、概念测验与虚拟课题组中的学习进展
          </p>
        </div>
        {isLoadingExtras && (
          <span className="text-xs text-[var(--paper-muted)]" aria-live="polite">
            正在同步记录…
          </span>
        )}
      </div>

      {/* 核心指标三联卡 */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {/* 1. 已完成实验 */}
        <article
          data-testid="profile-stat-experiments"
          className={cn('flex flex-col justify-between rounded-xl border p-4', cardSurfaceClass)}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--paper-muted)]">已完成实验</span>
              <BookOpenCheck className="h-4 w-4 text-[#2a9d8f]" aria-hidden="true" />
            </div>

            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums text-[var(--paper-foreground)]">
                {experimentStats.totalCount > 0
                  ? `${experimentStats.completedCount} / ${experimentStats.totalCount}`
                  : String(experimentStats.completedCount)}
              </span>
              <span className="text-xs text-[var(--paper-muted)]">节</span>
            </div>

            <div
              className={cn('mt-3 h-2 overflow-hidden rounded-full', trackClass)}
              role="progressbar"
              aria-label="实验完成进度"
              aria-valuenow={experimentStats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[#2a9d8f] transition-all duration-300"
                style={{ width: `${experimentStats.percent}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs leading-5 text-[var(--paper-muted)]">
              {experimentStats.inProgressCount > 0
                ? `进行中 ${experimentStats.inProgressCount} 节`
                : experimentStats.completedCount > 0
                  ? '已记录实验完成状态'
                  : '尚未开始经典实验'}
              {experimentStats.completedApplicationsCount > 0
                ? ` · 前沿应用已完成 ${experimentStats.completedApplicationsCount} 节`
                : ''}
            </p>
          </div>

          <RouterAwareLink
            to={experimentStats.targetPath}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--paper-link)] hover:underline"
          >
            {experimentStats.completedCount > 0 || experimentStats.inProgressCount > 0
              ? '继续实验'
              : '前往实验'}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </RouterAwareLink>
        </article>

        {/* 2. 最佳测验成绩 */}
        <article
          data-testid="profile-stat-quiz"
          className={cn('flex flex-col justify-between rounded-xl border p-4', cardSurfaceClass)}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--paper-muted)]">最佳测验成绩</span>
              <Award className="h-4 w-4 text-[#d99b26]" aria-hidden="true" />
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums text-[var(--paper-foreground)]">
                {quizStats ? `${quizStats.bestPercent}%` : '暂无成绩'}
              </span>
              {quizStats && quizStats.tierLabel !== '—' && (
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                    isDark
                      ? 'bg-amber-400/15 text-amber-200'
                      : 'bg-[#f5e7c4] text-[#6e4d0b]',
                  )}
                >
                  {quizStats.tierLabel}
                </span>
              )}
            </div>

            <div
              className={cn('mt-3 h-2 overflow-hidden rounded-full', trackClass)}
              role="progressbar"
              aria-label="最佳测验正确率"
              aria-valuenow={quizStats?.bestPercent ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[#e8b94a] transition-all duration-300"
                style={{ width: `${quizStats?.bestPercent ?? 0}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs leading-5 text-[var(--paper-muted)]">
              {quizStats
                ? `最高答对 ${quizStats.bestScore}/${quizStats.bestTotal} 题 · 共 ${quizStats.completedCount} 次完成`
                : '完成偏振光学测验后自动记录最高分'}
            </p>
          </div>

          <RouterAwareLink
            to="/quiz"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--paper-link)] hover:underline"
          >
            {quizStats ? '再次测验' : '前往测验'}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </RouterAwareLink>
        </article>

        {/* 3. 参与课题 */}
        <article
          data-testid="profile-stat-topics"
          className={cn('flex flex-col justify-between rounded-xl border p-4', cardSurfaceClass)}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--paper-muted)]">参与课题</span>
              <Users className="h-4 w-4 text-[#ff4d8b]" aria-hidden="true" />
            </div>

            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums text-[var(--paper-foreground)]">
                {topicStats.joinedCount}
              </span>
              <span className="text-xs text-[var(--paper-muted)]">个议题</span>
            </div>

            <p className="mt-3 text-xs leading-5 text-[var(--paper-muted)]">
              {topicStats.joinedCount > 0
                ? `担任组长 ${topicStats.ownerCount} 个 · 进行中 ${topicStats.activeCount} 个`
                : '可加入公开课题或自己发起新议题'}
            </p>

            {topicStats.joined.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topicStats.joined.slice(0, 2).map((topic) => {
                  const issueLabel = formatProjectIssueNumber(topic.issue_number);
                  return (
                    <RouterAwareLink
                      key={topic.id}
                      to={`/lab/projects/${topic.id}`}
                      className={cn(
                        'inline-flex max-w-full items-center gap-1 truncate rounded-md border px-2 py-0.5 text-xs transition-colors',
                        isDark
                          ? 'border-[var(--paper-border)] bg-[var(--paper-surface)] text-[var(--paper-foreground)] hover:border-[var(--paper-accent)]'
                          : 'border-[#ded8c6] bg-white text-[#0a0a0a] hover:border-[#0a0a0a]',
                      )}
                    >
                      {issueLabel && (
                        <span className="font-mono text-xs text-[var(--paper-muted)]">
                          {issueLabel}
                        </span>
                      )}
                      <span className="truncate">{topic.name_zh}</span>
                    </RouterAwareLink>
                  );
                })}
              </div>
            )}
          </div>

          <RouterAwareLink
            to={topicStats.joinedCount > 0 ? '/lab/projects' : '/lab/explore'}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--paper-link)] hover:underline"
          >
            {topicStats.joinedCount > 0 ? '查看我的课题' : '浏览公开课题'}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </RouterAwareLink>
        </article>
      </div>

      {/* 轻量学术阶段记录（x / y 进度行 + 已点亮/待开启标识） */}
      <div className="mt-6 border-t border-[var(--paper-border)] pt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--paper-foreground)]">阶段进展</h3>
          <span className="text-xs text-[var(--paper-muted)]">
            已点亮 {milestones.filter((item) => item.earned).length} / {milestones.length} 项
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {milestones.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                data-testid={`profile-milestone-${item.id}`}
                data-earned={item.earned ? 'true' : 'false'}
                className={cn(
                  'flex items-start gap-3.5 rounded-xl border p-3.5 transition-colors',
                  item.earned
                    ? isDark
                      ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
                      : 'border-[#ded8c6] bg-[#fffaf0]'
                    : isDark
                      ? 'border-white/10 bg-white/[0.02] opacity-80'
                      : 'border-[#ece7d8] bg-[#faf7ef] opacity-85',
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                    item.earned
                      ? 'border-transparent text-white'
                      : isDark
                        ? 'border-white/10 bg-white/5 text-[var(--paper-muted)]'
                        : 'border-[#e0dac9] bg-[#f0ece0] text-[#6a6a6a]',
                  )}
                  style={item.earned ? { backgroundColor: item.accent } : undefined}
                  aria-hidden="true"
                >
                  {item.earned ? <Icon className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--paper-foreground)]">
                        {item.title}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                          item.earned
                            ? isDark
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-[#e3f3ec] text-[#175943]'
                            : isDark
                              ? 'bg-white/10 text-[var(--paper-muted)]'
                              : 'bg-[#ebe6d6] text-[#6a6a6a]',
                        )}
                      >
                        {item.earned && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                        {item.badge}
                      </span>
                    </div>

                    <span className="text-xs font-medium tabular-nums text-[var(--paper-muted)]">
                      {item.progressLabel}
                    </span>
                  </div>

                  <div className={cn('mt-2 h-1.5 overflow-hidden rounded-full', trackClass)}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: item.earned ? item.accent : '#9ca3af',
                      }}
                    />
                  </div>

                  <p className="mt-1.5 text-xs leading-5 text-[var(--paper-muted)]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
