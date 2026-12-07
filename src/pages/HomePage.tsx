import { useEffect, useMemo, useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpenText,
  GitFork,
  Globe,
  Library,
  Lightbulb,
  LockKeyhole,
  Network,
  Play,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";

import { useOptionalAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { PersistentHeader } from "@/components/shared";
import {
  findAdjacentExperiments,
  flattenHierarchyExperiments,
} from "@/feature/course/experimentHierarchy";
import { useExperimentHierarchy } from "@/feature/course/useExperimentHierarchy";
import { tierLabelZh } from "@/feature/quiz/quizTiers";
import {
  notificationApi,
  type NotificationType,
  type UserNotification,
} from "@/lib/notification.service";
import { quizApi, type MyQuizAttemptsResult } from "@/lib/quiz.service";
import {
  resolveExperimentStatus,
  useLearningProgressStore,
} from "@/stores/learningProgressStore";
import { cn } from "@/utils/classNames";
import {
  CoursesModuleIcon,
  DevicesModuleIcon,
  DemosModuleIcon,
  GamesModuleIcon,
  GalleryModuleIcon,
  LabModuleIcon,
} from "@/components/icons";

type AnimatedIconComponent = ComponentType<{
  className?: string;
  size?: number;
  isHovered?: boolean;
  theme?: "dark" | "light";
}>;

interface QuickLink {
  labelKey: string;
  path: string;
}

type ModulePalette = "pine" | "jungle" | "saffron" | "sand" | "terracotta";

interface ModuleConfig {
  id: string;
  i18nNamespace: string;
  path: string;
  IconComponent: AnimatedIconComponent;
  quickLinks: QuickLink[];
  workspaceLabel: string;
  variant: ModulePalette;
  status?: "available" | "unavailable";
  statusLabel?: string;
}

const MODULE_CARD_STYLE: Record<
  ModulePalette,
  {
    card: string;
    title: string;
    body: string;
    caption: string;
    iconBg: string;
    iconFg: string;
  }
> = {
  pine: {
    card: "bg-[#264653]",
    title: "text-white",
    body: "text-white/90",
    caption: "text-white/80",
    iconBg: "bg-white/20",
    iconFg: "text-white",
  },
  jungle: {
    card: "bg-[#2a9d8f]",
    title: "text-[#10201f]",
    body: "text-[#10201f]/85",
    caption: "text-[#10201f]/75",
    iconBg: "bg-white/55",
    iconFg: "text-[#10201f]",
  },
  saffron: {
    card: "bg-[#e9c46a]",
    title: "text-[#10201f]",
    body: "text-[#10201f]/85",
    caption: "text-[#10201f]/75",
    iconBg: "bg-white/55",
    iconFg: "text-[#10201f]",
  },
  sand: {
    card: "bg-[#f4a261]",
    title: "text-[#10201f]",
    body: "text-[#10201f]/85",
    caption: "text-[#10201f]/75",
    iconBg: "bg-white/55",
    iconFg: "text-[#10201f]",
  },
  terracotta: {
    card: "bg-[#e76f51]",
    title: "text-[#10201f]",
    body: "text-[#10201f]/85",
    caption: "text-[#10201f]/75",
    iconBg: "bg-white/55",
    iconFg: "text-[#10201f]",
  },
};

const HERO_IMAGE = {
  src: "/images/chromatic-polarization/钢化玻璃-正交偏振系统-正视图.jpg",
  alt: "正交偏振下的钢化玻璃应力纹理",
};
const SUPPORTING_IMAGES = [
  {
    src: "/images/calcite/双折射成像.jpg",
    alt: "冰洲石双折射成像",
  },
  {
    src: "/images/optical-rotation/关闭室内照明、开启绿色激光和红色激光并使光经过偏振片后的正视图.jpg",
    alt: "旋光实验中的红绿激光",
  },
];

const BASIC_COURSE_FEATURES = [
  { Icon: Network, labelKey: "home.modules.basicCourse.link1", fallback: "知识图谱工作台" },
  { Icon: SlidersHorizontal, labelKey: "home.modules.basicCourse.link2", fallback: "交互光路沙盘" },
  { Icon: Lightbulb, labelKey: "home.modules.basicCourse.link3", fallback: "研究课题孵化" },
];

const TOPIC_NOTIFICATION_TYPES = new Set<NotificationType>([
  "project_invite",
  "application_approved",
  "application_rejected",
  "comment_reply",
  "leadership_transfer",
]);

function isTopicActivityNotification(notification: UserNotification): boolean {
  return (
    TOPIC_NOTIFICATION_TYPES.has(notification.type) ||
    Boolean(notification.action_url && notification.action_url.startsWith("/lab"))
  );
}

const MODULES: ModuleConfig[] = [
  {
    id: "courses",
    i18nNamespace: "home.modules.courses",
    path: "/experiments",
    IconComponent: CoursesModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.courses.link1", path: "/experiments" },
      { labelKey: "home.modules.courses.link2", path: "/experiments" },
      { labelKey: "home.modules.courses.link3", path: "/experiments" },
    ],
    workspaceLabel: "Classic Experiments",
    variant: "pine",
  },
  {
    id: "applications",
    i18nNamespace: "home.modules.applications",
    path: "/applications",
    IconComponent: GamesModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.applications.link1", path: "/applications/mueller-microscopy" },
      { labelKey: "home.modules.applications.link2", path: "/applications/polarization-scattering" },
      { labelKey: "home.modules.applications.link3", path: "/applications/in-situ-detection" },
    ],
    workspaceLabel: "Frontier Applications",
    variant: "jungle",
  },
  {
    id: "demos",
    i18nNamespace: "home.modules.theory",
    path: "/demos",
    IconComponent: DemosModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.theory.link1", path: "/demos/em-wave" },
      { labelKey: "home.modules.theory.link2", path: "/demos/birefringence-iceland-spar" },
      { labelKey: "home.modules.theory.link3", path: "/demos/brewster-angle" },
    ],
    workspaceLabel: "Computational Simulation",
    variant: "saffron",
  },
  {
    id: "devices",
    i18nNamespace: "home.modules.studio",
    path: "/devices",
    IconComponent: DevicesModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.studio.link1", path: "/devices/calcite-case" },
      { labelKey: "home.modules.studio.link2", path: "/devices" },
      { labelKey: "home.modules.studio.link3", path: "/devices" },
    ],
    workspaceLabel: "Polarization Challenge",
    variant: "sand",
  },
  {
    id: "gallery",
    i18nNamespace: "home.modules.gallery",
    path: "/gallery",
    IconComponent: GalleryModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.gallery.link1", path: "/gallery/diy" },
      { labelKey: "home.modules.gallery.link2", path: "/gallery/generator" },
      { labelKey: "home.modules.gallery.link3", path: "/gallery/gallery" },
    ],
    workspaceLabel: "Achievement Showcase",
    variant: "terracotta",
  },
  {
    id: "lab",
    i18nNamespace: "home.modules.lab",
    path: "/lab/explore",
    IconComponent: LabModuleIcon,
    quickLinks: [
      { labelKey: "home.modules.lab.link1", path: "/lab/explore" },
      { labelKey: "home.modules.lab.link2", path: "/lab/explore" },
      { labelKey: "home.modules.lab.link3", path: "/lab/explore" },
    ],
    workspaceLabel: "Virtual Research Group",
    variant: "pine",
  },
];

const LEARNING_PATH = [
  {
    Icon: BookOpenText,
    title: "第一步：探索实验",
    description: "从历史谜题与真实情境出发，点燃对偏振光学的求知欲。",
    path: "/experiments",
  },
  {
    Icon: Globe,
    title: "第二步：计算模拟",
    description: "将抽象公式、光学器件与物理现象无缝融于可视化链路。",
    path: "/demos",
  },
  {
    Icon: Rocket,
    title: "第三步：项目实践",
    description: "在创新作品、硬核挑战与协作研究中检验并深化所学。",
    path: "/lab/explore",
  },
];

function OpticsFallbackPlate({
  label,
  aspectClass,
}: {
  label: string;
  aspectClass: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex w-full flex-col items-center justify-center gap-2 bg-[#264653] px-4 text-center text-white/90",
        aspectClass,
      )}
    >
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-3.5 rounded-full bg-[#e9c46a]" />
        <span className="h-3.5 w-3.5 rounded-full bg-[#2a9d8f]" />
        <span className="h-3.5 w-3.5 rounded-full bg-[#e76f51]" />
      </div>
      <span className="text-xs font-medium tracking-wide text-white/80">{label}</span>
    </div>
  );
}

function SafeOpticsPhoto({
  src,
  alt,
  aspectClass,
  imgClassName,
}: {
  src: string;
  alt: string;
  aspectClass: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <OpticsFallbackPlate label={alt} aspectClass={aspectClass} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn(aspectClass, "w-full object-cover", imgClassName)}
    />
  );
}

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const isLoggedIn = Boolean(auth?.isAuthenticated && user);

  const progressItems = useLearningProgressStore((state) => state.items);
  const lastVisitedExperimentId = useLearningProgressStore(
    (state) => state.lastVisitedExperimentId,
  );
  const lastVisitedContentId = useLearningProgressStore(
    (state) => state.lastVisitedContentId,
  );
  const syncUserScope = useLearningProgressStore((state) => state.syncUserScope);

  useEffect(() => {
    void syncUserScope(user?.id ?? null);
  }, [syncUserScope, user?.id]);

  const hierarchy = useExperimentHierarchy({
    enabled: isLoggedIn,
    isZh: true,
    knowledgeTag: "foundation",
  });

  const [quizHistory, setQuizHistory] = useState<MyQuizAttemptsResult | null>(null);
  const [unreadTopicItems, setUnreadTopicItems] = useState<UserNotification[]>([]);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      setQuizHistory(null);
      setUnreadTopicItems([]);
      return;
    }

    let cancelled = false;

    quizApi
      .getMyAttempts()
      .then((result) => {
        if (!cancelled) {
          setQuizHistory(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQuizHistory(null);
        }
      });

    notificationApi
      .getNotifications({ limit: 20, unreadOnly: true })
      .then((result) => {
        if (!cancelled) {
          const list = Array.isArray(result?.notifications) ? result.notifications : [];
          setUnreadTopicItems(list.filter(isTopicActivityNotification));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUnreadTopicItems([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, user?.id]);

  const continueSummary = useMemo(() => {
    const allExperiments = flattenHierarchyExperiments(hierarchy.units);
    const unitTitleById = new Map(
      hierarchy.units.map((unit) => [
        unit.id,
        unit.title["zh-CN"] || unit.title["en-US"] || "",
      ]),
    );
    const getExpTitle = (id: string) => {
      const fromHierarchy = allExperiments.find((item) => item.id === id);
      if (fromHierarchy) {
        return fromHierarchy.title["zh-CN"] || fromHierarchy.title["en-US"] || "经典实验";
      }
      return progressItems[id]?.titleZh || progressItems[id]?.titleEn || "经典实验";
    };
    const getExpUnitTitle = (id: string) => {
      const fromHierarchy = allExperiments.find((item) => item.id === id);
      const unitId = fromHierarchy?.unitId ?? progressItems[id]?.unitId;
      return unitId ? unitTitleById.get(unitId) ?? "" : "";
    };

    const totalCount = allExperiments.length;
    const completedCount =
      totalCount > 0
        ? allExperiments.filter(
            (exp) => resolveExperimentStatus(progressItems, exp.id) === "completed",
          ).length
        : Object.values(progressItems).filter(
            (entry) => entry.contentKind === "experiment" && entry.status === "completed",
          ).length;
    const percent =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    if (lastVisitedExperimentId && progressItems[lastVisitedExperimentId]) {
      const lastStatus = resolveExperimentStatus(progressItems, lastVisitedExperimentId);
      const lastTitle = getExpTitle(lastVisitedExperimentId);
      const lastUnitTitle = getExpUnitTitle(lastVisitedExperimentId);

      if (lastStatus === "completed" && totalCount > 0) {
        const adjacent = findAdjacentExperiments(hierarchy.units, lastVisitedExperimentId);
        const nextUncompleted =
          (adjacent.next &&
          resolveExperimentStatus(progressItems, adjacent.next.id) !== "completed"
            ? adjacent.next
            : null) ??
          allExperiments.find(
            (exp) => resolveExperimentStatus(progressItems, exp.id) !== "completed",
          ) ??
          null;

        if (nextUncompleted) {
          const nextTitle =
            nextUncompleted.title["zh-CN"] || nextUncompleted.title["en-US"] || "下一节实验";
          return {
            eyebrow: "继续上次 · 上一节已完成",
            unitTitle: unitTitleById.get(nextUncompleted.unitId) ?? "",
            title: nextTitle,
            helperText: `已完成「${lastTitle}」，建议继续下一节实验`,
            primaryLabel: "继续下一节",
            primaryPath: `/experiments/${nextUncompleted.id}`,
            secondaryLabel: "回顾上一节",
            secondaryPath: `/experiments/${lastVisitedExperimentId}`,
            completedCount,
            totalCount,
            percent,
          };
        }
      }

      return {
        eyebrow: lastStatus === "completed" ? "继续上次 · 已全部完成" : "继续上次 · 进行中",
        unitTitle: lastUnitTitle,
        title: lastTitle,
        helperText:
          lastStatus === "completed"
            ? "你已完成当前实验目录中的内容，可随时回顾课件与实验数据"
            : "回到上次停留的实验工作台，继续查看课件与观察视频",
        primaryLabel: lastStatus === "completed" ? "回顾实验" : "继续学习",
        primaryPath: `/experiments/${lastVisitedExperimentId}`,
        secondaryLabel: null as string | null,
        secondaryPath: null as string | null,
        completedCount,
        totalCount,
        percent,
      };
    }

    const firstExp = allExperiments[0] ?? null;

    if (
      lastVisitedContentId &&
      progressItems[lastVisitedContentId]?.contentKind === "application"
    ) {
      const appEntry = progressItems[lastVisitedContentId];
      const appTitle = appEntry.titleZh || appEntry.titleEn || "前沿应用";
      return {
        eyebrow:
          appEntry.status === "completed"
            ? "继续上次 · 前沿应用已完成"
            : "继续上次 · 前沿应用",
        unitTitle: "",
        title: appTitle,
        helperText: "回到上次浏览的前沿应用专题，或从第一个经典实验开启系统学习",
        primaryLabel: appEntry.status === "completed" ? "回顾前沿应用" : "继续前沿应用",
        primaryPath: `/applications/${lastVisitedContentId}`,
        secondaryLabel: "开始第一个实验",
        secondaryPath: firstExp ? `/experiments/${firstExp.id}` : "/experiments",
        completedCount,
        totalCount,
        percent,
      };
    }

    const firstTitle = firstExp
      ? firstExp.title["zh-CN"] || firstExp.title["en-US"] || "第一个经典实验"
      : "从第一个经典实验开启探索";

    return {
      eyebrow: "继续上次 · 准备开始",
      unitTitle: firstExp ? unitTitleById.get(firstExp.unitId) ?? "" : "",
      title: firstTitle,
      helperText: "进入实验工作台后，系统会自动记录你在每个单元的完成进度",
      primaryLabel: "开始第一个实验",
      primaryPath: firstExp ? `/experiments/${firstExp.id}` : "/experiments",
      secondaryLabel: "体验交互模拟",
      secondaryPath: "/demos",
      completedCount,
      totalCount,
      percent,
    };
  }, [hierarchy.units, lastVisitedContentId, lastVisitedExperimentId, progressItems]);

  const quizSummary = useMemo(() => {
    const items = Array.isArray(quizHistory?.items) ? quizHistory.items : [];
    const tiers = Array.isArray(quizHistory?.tiers) ? quizHistory.tiers : [];
    const completed = items.filter((attempt) => attempt.status === "completed");
    if (completed.length === 0) {
      return null;
    }

    const bestAttempt = completed.reduce((best, current) =>
      current.percent > best.percent ? current : best,
    );
    return {
      bestPercent: bestAttempt.percent,
      tierLabel: tierLabelZh(bestAttempt.tier, tiers),
      completedCount: completed.length,
    };
  }, [quizHistory]);

  const heroTitleText = t("home.hero.title");
  const resolvedHeroTitle =
    heroTitleText === "home.hero.title" ? "偏振光下的新世界" : heroTitleText;
  const displayName = user?.nickname || user?.real_name || user?.username || "";
  const translateOr = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  return (
    <div className="clay-canvas min-h-screen">
      <PersistentHeader variant="solid" showBreadcrumb={false} />

      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-12 pt-6 sm:gap-12 sm:px-6 sm:pb-16 sm:pt-8 lg:gap-14 lg:px-8 lg:pb-20 lg:pt-8">
        {/* The basic-course band sits tight under the hero so its top edge stays inside the first viewport. */}
        <div className="flex flex-col gap-4 lg:gap-5">
          {/* ============ SIX MODULES + OPTICS PHOTOS ============ */}
          <section
            data-testid="home-modules-showcase"
            aria-labelledby="home-modules-heading"
            className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.9fr)] lg:gap-6"
          >
            <h1 id="home-modules-heading" className="sr-only">
              {isLoggedIn ? "平台模块导航" : resolvedHeroTitle}
            </h1>

            <div
              aria-label="PolariScope 平台的六个模块"
              className="grid grid-cols-2 gap-3 sm:gap-4"
            >
              {MODULES.map((module) => {
                const IconComponent = module.IconComponent;
                const isUnavailable = module.status === "unavailable";
                const variantStyle = MODULE_CARD_STYLE[module.variant];

                return (
                  <button
                    key={module.id}
                    type="button"
                    data-testid={`home-module-${module.id}`}
                    aria-disabled={isUnavailable}
                    onClick={() => {
                      if (!isUnavailable) {
                        navigate(module.path);
                      }
                    }}
                    className={cn(
                      "group relative flex min-h-[8.5rem] flex-col rounded-2xl p-4 text-left transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clay-ink)] motion-reduce:transition-none sm:min-h-[10.5rem] sm:rounded-[1.25rem] sm:p-5",
                      variantStyle.card,
                      isUnavailable
                        ? "cursor-default opacity-90"
                        : "hover:-translate-y-1 hover:shadow-[0_10px_24px_-14px_rgba(10,10,10,0.45)] motion-reduce:hover:translate-y-0",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl",
                          variantStyle.iconBg,
                          variantStyle.iconFg,
                        )}
                      >
                        <IconComponent size={22} theme={theme} />
                      </div>
                      {isUnavailable ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                            variantStyle.iconBg,
                            variantStyle.iconFg,
                          )}
                        >
                          <LockKeyhole className="h-3.5 w-3.5" />
                          {module.statusLabel}
                        </span>
                      ) : (
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 shrink-0 opacity-75 transition-transform duration-200 group-hover:translate-x-1 group-hover:opacity-100 motion-reduce:transition-none",
                            variantStyle.title,
                          )}
                        />
                      )}
                    </div>

                    <p
                      className={cn(
                        "mt-auto truncate pt-4 text-xs font-medium tracking-wide",
                        variantStyle.caption,
                      )}
                    >
                      {module.workspaceLabel}
                    </p>
                    <h3
                      className={cn(
                        "mt-0.5 text-base font-bold leading-snug sm:text-xl",
                        variantStyle.title,
                      )}
                      style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.015em" }}
                    >
                      {t(`${module.i18nNamespace}.title`)}
                    </h3>
                    <p
                      className={cn(
                        "mt-1.5 hidden text-sm leading-relaxed sm:line-clamp-2",
                        variantStyle.body,
                      )}
                    >
                      {t(`${module.i18nNamespace}.description`)}
                    </p>
                  </button>
                );
              })}
            </div>

            <figure className="flex flex-col gap-3 sm:gap-4">
              <div className="flex-1 overflow-hidden rounded-[1.5rem] border border-clay-surface-strong bg-clay-surface-card p-2">
                {/* On desktop the photo is positioned out of flow so its portrait ratio cannot stretch the module grid. */}
                <div className="h-full overflow-hidden rounded-[1.1rem] lg:relative lg:min-h-[12rem]">
                  <SafeOpticsPhoto
                    src={HERO_IMAGE.src}
                    alt={HERO_IMAGE.alt}
                    aspectClass="aspect-[2/1] sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
                  />
                </div>
              </div>
              <div className="hidden grid-cols-2 gap-3 sm:grid sm:gap-4">
                {SUPPORTING_IMAGES.map((image) => (
                  <div
                    key={image.src}
                    className="overflow-hidden rounded-[1.1rem] border border-clay-surface-strong bg-clay-surface-card p-1.5"
                  >
                    <div className="overflow-hidden rounded-[0.8rem]">
                      <SafeOpticsPhoto src={image.src} alt={image.alt} aspectClass="aspect-[3/2]" />
                    </div>
                  </div>
                ))}
              </div>
            </figure>
          </section>

          {/* ============ BASIC COURSE BAND ============ */}
          <section
            data-testid="home-basic-course"
            aria-labelledby="home-basic-course-title"
            className="grid gap-5 rounded-[1.5rem] border border-white/10 bg-[#1a3a3a] px-5 py-5 text-white sm:px-8 sm:py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-10"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <GitFork className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="home-basic-course-title"
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-2xl font-semibold"
                  style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.02em" }}
                >
                  {translateOr("home.modules.basicCourse.title", "基础课")}
                  <span lang="en" className="text-sm font-medium tracking-normal text-white/70">
                    Basic Course
                  </span>
                </h2>
                <p className="mt-2 max-w-[34em] text-sm leading-6 text-white/85 sm:text-base sm:leading-7">
                  {translateOr(
                    "home.modules.basicCourse.description",
                    "研究型学习知识图谱工作台，联动光路沙盘、定量计算与课题孵化。",
                  )}
                </p>
              </div>
            </div>

            <ul className="grid gap-2 text-sm text-white/90 sm:grid-cols-3 sm:gap-4 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-white/15">
              {BASIC_COURSE_FEATURES.map(({ Icon, labelKey, fallback }) => (
                <li key={labelKey} className="flex items-center gap-2.5 lg:py-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-[#a4d4c5]" aria-hidden="true" />
                  {translateOr(labelKey, fallback)}
                </li>
              ))}
            </ul>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <button
                type="button"
                onClick={() => navigate("/basic-course")}
                className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 text-sm font-semibold text-[#1a3a3a] transition-colors duration-150 hover:bg-[#faf5e8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                进入基础课
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {!isLoggedIn ? (
                <span className="text-xs text-white/70">需登录后使用</span>
              ) : null}
            </div>
          </section>
        </div>

        {/* ============ LEARNING DASHBOARD (logged-in, below basic course) ============ */}
        {isLoggedIn ? (
          <section
            data-testid="home-continue-dashboard"
            aria-labelledby="home-continue-dashboard-heading"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="home-continue-dashboard-heading"
                className="text-lg font-semibold text-clay-ink"
                style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.015em" }}
              >
                {displayName ? `欢迎回来，${displayName}` : "欢迎回来"}
              </h2>
              <span className="text-sm text-clay-muted">学习工作台概览</span>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
              {/* 主卡片：继续上次 */}
              <article
                data-testid="home-continue-card"
                className="flex flex-col justify-between gap-6 rounded-[1.5rem] border border-clay-surface-strong bg-clay-surface-soft p-5 sm:p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="clay-badge">{continueSummary.eyebrow}</span>
                    {continueSummary.unitTitle ? (
                      <span className="text-xs font-medium text-clay-muted">
                        {continueSummary.unitTitle}
                      </span>
                    ) : null}
                  </div>

                  <h3
                    className="mt-4 text-2xl font-semibold text-clay-ink sm:text-3xl"
                    style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.02em" }}
                  >
                    {continueSummary.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-clay-body sm:text-base">
                    {continueSummary.helperText}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-clay-muted sm:text-sm">
                      <span>经典实验进度</span>
                      <span className="font-mono tabular-nums text-clay-ink">
                        {continueSummary.totalCount > 0
                          ? `${continueSummary.completedCount} / ${continueSummary.totalCount} 已完成 · ${continueSummary.percent}%`
                          : `已完成 ${continueSummary.completedCount} 个实验`}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="经典实验学习进度"
                      aria-valuemin={0}
                      aria-valuemax={Math.max(continueSummary.totalCount, 1)}
                      aria-valuenow={continueSummary.completedCount}
                      className="h-2 w-full overflow-hidden rounded-full bg-clay-surface-strong"
                    >
                      <div
                        className="h-full rounded-full bg-[#264653] transition-[width] duration-300"
                        style={{
                          width: `${
                            continueSummary.totalCount > 0
                              ? continueSummary.percent
                              : continueSummary.completedCount > 0
                                ? 100
                                : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(continueSummary.primaryPath)}
                      className="clay-button-primary"
                    >
                      <Play className="h-4 w-4" />
                      {continueSummary.primaryLabel}
                    </button>
                    {continueSummary.secondaryLabel && continueSummary.secondaryPath ? (
                      <button
                        type="button"
                        onClick={() =>
                          continueSummary.secondaryPath &&
                          navigate(continueSummary.secondaryPath)
                        }
                        className="clay-button-secondary"
                      >
                        {continueSummary.secondaryLabel}
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>

              {/* 右侧副卡：最佳测验成绩 + 未读课题动态 */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <article
                  data-testid="home-quiz-summary-card"
                  className="flex flex-col justify-between gap-4 rounded-[1.35rem] border border-clay-surface-strong bg-clay-surface-card p-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-clay-muted">
                        <Award className="h-4 w-4 text-clay-ink" />
                        知识测验 · 最佳成绩
                      </span>
                      {quizSummary ? (
                        <span className="rounded-full bg-clay-canvas px-2.5 py-0.5 text-xs font-medium text-clay-ink">
                          {quizSummary.tierLabel}
                        </span>
                      ) : null}
                    </div>
                    {quizSummary ? (
                      <>
                        <p className="font-mono text-2xl font-bold tabular-nums text-clay-ink">
                          {quizSummary.bestPercent} 分
                        </p>
                        <p className="text-xs text-clay-muted">
                          已完成 {quizSummary.completedCount} 次测验
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-semibold text-clay-ink">暂无测验成绩</p>
                        <p className="text-xs leading-5 text-clay-body">
                          20 道单选题检验偏振基础与器件理解
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/quiz")}
                    className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-clay-ink hover:translate-x-0.5"
                  >
                    {quizSummary ? "再次挑战" : "开始测验"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </article>

                <article
                  data-testid="home-topic-activity-card"
                  className="flex flex-col justify-between gap-4 rounded-[1.35rem] border border-clay-surface-strong bg-clay-surface-card p-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-clay-muted">
                        <Bell className="h-4 w-4 text-clay-ink" />
                        虚拟课题组 · 课题动态
                      </span>
                      {unreadTopicItems.length > 0 ? (
                        <span className="rounded-full bg-[#e76f51] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#10201f]">
                          {unreadTopicItems.length} 条未读
                        </span>
                      ) : null}
                    </div>
                    {unreadTopicItems.length > 0 ? (
                      <>
                        <p className="line-clamp-1 text-base font-semibold text-clay-ink">
                          {unreadTopicItems[0].title}
                        </p>
                        <p className="line-clamp-1 text-xs text-clay-body">
                          {unreadTopicItems[0].content || "点击查看最新议题协作动态"}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-semibold text-clay-ink">暂无未读课题动态</p>
                        <p className="text-xs leading-5 text-clay-body">
                          浏览公开议题或查看所在课题组的最新进展
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (unreadTopicItems.length === 1 && unreadTopicItems[0].action_url) {
                        navigate(unreadTopicItems[0].action_url);
                        return;
                      }
                      if (unreadTopicItems.length > 0) {
                        navigate("/inbox");
                        return;
                      }
                      navigate("/lab/explore");
                    }}
                    className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-clay-ink hover:translate-x-0.5"
                  >
                    {unreadTopicItems.length > 0 ? "查看课题动态" : "浏览课题广场"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              </div>
            </div>
          </section>
        ) : null}


        {/* ============ COURSE PHILOSOPHY BAND ============ */}
        <section className="rounded-[1.5rem] bg-clay-surface-soft px-6 py-10 text-center sm:rounded-[2rem] sm:px-10 sm:py-14 lg:px-16 lg:py-16">
          <div className="mx-auto max-w-3xl">
            {!logoFailed ? (
              <img
                src="/images/combined-logo.png"
                alt="PolariScope Logo"
                onError={() => setLogoFailed(true)}
                className="mx-auto h-11 w-auto object-contain"
              />
            ) : (
              <span className="clay-badge">PolariScope · PSRT</span>
            )}
            <div className="mx-auto mt-5 h-px w-12 bg-clay-surface-strong" />

            <h2 className="clay-display-md mt-6">研究型学习的偏振光学课堂</h2>
            <p
              className="mt-3 text-base font-medium text-clay-body sm:text-lg"
              style={{ letterSpacing: "-0.01em" }}
            >
              {t("home.hero.subtitle")}
            </p>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-clay-body sm:text-lg">
              “{t("home.hero.platformIntro")}”
            </p>
          </div>
        </section>

        {/* ============ PROMOTION GRID ============ */}
        <section className="grid gap-6 lg:grid-cols-2">
          <article className="clay-card clay-card-lavender flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/55 text-clay-ink">
                  <Globe className="h-6 w-6" />
                </div>
                <div>
                  <p className="clay-caption text-clay-ink/65">X-Institute</p>
                  <h3
                    className="text-2xl font-semibold text-clay-ink"
                    style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.015em" }}
                  >
                    深圳零一学院
                  </h3>
                </div>
              </div>
              <p className="mt-6 text-base leading-7 text-clay-ink/80">
                源自清华大学钱学森力学班理念，致力于发掘与培养极具创新潜质的顶尖青年。
                以进阶式挑战问题为核心驱动力，连接科技、创意与智能的未来。
              </p>
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-clay-ink/75">
                <span className="inline-flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  顶尖导师与极客社区
                </span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  无边界创新教育
                </span>
              </div>
            </div>
            <a
              href="https://www.x-institute.org.cn/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-clay-ink hover:translate-x-0.5"
            >
              了解零一学院详情
              <ArrowRight className="h-4 w-4" />
            </a>
          </article>

          <article className="clay-card clay-card-peach flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/55 text-clay-ink">
                  <Rocket className="h-6 w-6" />
                </div>
                <div>
                  <p className="clay-caption text-clay-ink/65">Open Wisdom Lab</p>
                  <h3
                    className="text-2xl font-semibold text-clay-ink"
                    style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.015em" }}
                  >
                    PolariScope 数字化实验室
                  </h3>
                </div>
              </div>
              <p className="mt-6 text-base leading-7 text-clay-ink/80">
                前沿的物理仿真与交互式偏振光学探索平台。
                我们将晦涩抽象的光学定律转化为生动直观的数字体验，让科学探索从此触手可及、引人入胜。
              </p>
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-clay-ink/75">
                <span className="inline-flex items-center gap-2">
                  <BookOpenText className="h-4 w-4" />
                  沉浸式数字实验
                </span>
                <span className="inline-flex items-center gap-2">
                  <Library className="h-4 w-4" />
                  多维度学术资源
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/about")}
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-clay-ink hover:translate-x-0.5"
            >
              探索我们的使命与愿景
              <ArrowRight className="h-4 w-4" />
            </button>
          </article>
        </section>

        {/* ============ LEARNING PATH ============ */}
        <section>
          <div className="mb-8 flex flex-col gap-3 sm:mb-12">
            <div>
              <span className="clay-caption">探索指南</span>
              <h2 className="clay-display-lg mt-3">
                初次访问？<br />由此开启您的光学之旅
              </h2>
            </div>
            <p className="inline-flex max-w-xs items-center gap-2 text-base text-clay-body">
              <Library className="h-5 w-5 text-clay-ink" />
              覆盖从基础概念到高阶实践的完整成长路径
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {LEARNING_PATH.map((step) => {
              const StepIcon = step.Icon;

              return (
                <button
                  key={step.path}
                  type="button"
                  onClick={() => navigate(step.path)}
                  className="group flex flex-col rounded-[1.25rem] border border-clay-surface-strong bg-clay-canvas p-8 text-left transition-transform hover:-translate-y-1"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-clay-surface-card text-clay-ink">
                    <StepIcon className="h-5 w-5" />
                  </span>
                  <h3
                    className="mt-6 text-xl font-semibold text-clay-ink"
                    style={{ fontFamily: "var(--font-ui-display)", letterSpacing: "-0.015em" }}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-clay-body">{step.description}</p>
                  <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-clay-ink">
                    前往此步骤
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ============ PRE-FOOTER CTA BAND ============ */}
        <section className="grid gap-8 rounded-[1.5rem] bg-clay-surface-soft px-6 py-10 sm:rounded-[2rem] sm:px-10 sm:py-14 lg:grid-cols-[1.4fr_0.9fr] lg:items-center lg:px-16 lg:py-16">
          <div>
            <span className="clay-caption">持续探索</span>
            <h2 className="clay-display-md mt-3">
              让偏振光学的<br />探索充满无限可能
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-clay-body">
              无论您是初探光学世界的新手，还是寻求具象表达的进阶学习者，
              这里丰富的实验单元、创意成果与开放课题都将陪伴您的每一步研究。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/units")}
                className="clay-button-primary"
              >
                浏览实验单元
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/lab/explore")}
                className="clay-button-secondary"
              >
                探索虚拟课题组
              </button>
            </div>
          </div>
          <figure className="overflow-hidden rounded-[1.5rem] bg-clay-surface-card p-2">
            <div className="overflow-hidden rounded-[1.1rem]">
              <SafeOpticsPhoto
                src="/images/chromatic-polarization/透明胶条（重叠阵列）-正交偏振系统-正视图.jpg"
                alt="透明胶条在正交偏振系统中的彩色纹理"
                aspectClass="aspect-square"
              />
            </div>
          </figure>
        </section>
      </main>
    </div>
  );
}

export default HomePage;
