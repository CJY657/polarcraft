/**
 * CourseViewerPage - 实验与前沿应用层级工作台
 *
 * /experiments 与 /applications 按 knowledgeTag 分流，但共用同一套：
 * 单元 → 内容条目 → 文件。
 */

import { Suspense, lazy, useCallback, useEffect, useMemo, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";

import { PersistentHeader } from "@/components/shared";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useCourseDetailStore } from "@/stores/courseStore";
import {
  resolveExperimentStatus,
  useLearningProgressStore,
} from "@/stores/learningProgressStore";
import {
  ExperimentCurriculumTree,
  type ExperimentCurriculumNavigation,
} from "@/feature/course/ExperimentCurriculumTree";
import {
  findFirstExperimentId,
  flattenHierarchyExperiments,
  type CurriculumItemStatus,
  type ExperimentFile,
} from "@/feature/course/experimentHierarchy";
import { useExperimentHierarchy } from "@/feature/course/useExperimentHierarchy";
import { normalizeKnowledgeTag, type KnowledgeTag } from "@/lib/course.service";
import { capturePostHogEvent, capturePostHogEventOnce } from "@/lib/posthog";

const CourseViewer = lazy(() =>
  import("@/feature/course/CourseViewer").then((module) => ({ default: module.CourseViewer }))
);

const EMPTY_PRESENTATION_FILES: ExperimentFile[] = [];

function ViewerLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-exp-canvas">
      <Loader2 className="h-5 w-5 animate-spin text-exp-muted" />
    </div>
  );
}

/**
 * 还没有选中实验（或实验详情加载/失败）时的工作台骨架：
 * 目录始终可见，右侧提示当前状态。
 */
function ExperimentWorkspaceShell({
  navigation,
  theme,
  isZh,
  children,
}: {
  navigation: ExperimentCurriculumNavigation;
  theme: "dark" | "light";
  isZh: boolean;
  children: ReactNode;
}) {
  return (
    <div className="exp-workspace flex min-h-[calc(100vh-64px)] flex-col overflow-visible border-t border-exp-line bg-exp-canvas lg:h-[calc(100vh-64px)] lg:flex-row lg:overflow-hidden">
      <aside className="persistent-scrollbar w-full flex-shrink-0 overflow-visible border-b border-exp-line bg-exp-rail lg:h-full lg:w-[248px] lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r xl:w-[264px] 2xl:w-[280px]">
        <ExperimentCurriculumTree
          navigation={navigation}
          presentationFiles={EMPTY_PRESENTATION_FILES}
          experimentalDataFiles={EMPTY_PRESENTATION_FILES}
          activePresentationFileId={null}
          activeExperimentalDataFileId={null}
          onSelectFile={() => undefined}
          theme={theme}
          isZh={isZh}
          idPrefix="curriculum-shell"
        />
      </aside>

      <main className="flex-1 overflow-visible lg:h-full lg:overflow-y-auto persistent-scrollbar">
        <div className="flex min-h-[40vh] items-center justify-center p-8 lg:min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function CourseViewerPage() {
  const { courseId, experimentId, applicationId } = useParams<{
    courseId?: string;
    experimentId?: string;
    applicationId?: string;
  }>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const resolvedContentId = applicationId || experimentId || courseId;

  const { course: loadedCourse, mainSlide, media, hyperlinks, isLoading, error, fetchCourse, reset } =
    useCourseDetailStore();
  // Before the previous effect cleans up, never render or track the old ID on the new route.
  const course = loadedCourse?.id === resolvedContentId ? loadedCourse : null;
  const progressItems = useLearningProgressStore((state) => state.items);
  const syncUserScope = useLearningProgressStore((state) => state.syncUserScope);
  const recordVisit = useLearningProgressStore((state) => state.recordVisit);
  const toggleCompleted = useLearningProgressStore((state) => state.toggleCompleted);

  const userScopeId = (user as { id?: string } | null)?.id ?? null;

  useEffect(() => {
    void syncUserScope(userScopeId);
  }, [syncUserScope, userScopeId]);

  useEffect(() => {
    if (resolvedContentId) {
      fetchCourse(resolvedContentId);
    }

    return () => reset();
  }, [fetchCourse, reset, resolvedContentId]);

  const isZh = i18n.language.startsWith("zh");
  const isApplicationRoute = location.pathname.startsWith("/applications");
  const viewerRootPath = isApplicationRoute ? "/applications" : "/experiments";
  const contentKind = isApplicationRoute ? "application" : "experiment";
  const workspaceKnowledgeTag: KnowledgeTag = isApplicationRoute
    ? "optical_device"
    : "foundation";
  const isPendingInitialLoad = Boolean(resolvedContentId) && !course && !error;
  const getLabel = useCallback(
    (label?: { "zh-CN"?: string; "en-US"?: string }) =>
      label?.[isZh ? "zh-CN" : "en-US"] || label?.["zh-CN"] || label?.["en-US"] || "",
    [isZh],
  );

  const hierarchy = useExperimentHierarchy({
    enabled: true,
    isZh,
    knowledgeTag: workspaceKnowledgeTag,
  });
  const hierarchyMatchesWorkspace = hierarchy.loadedKnowledgeTag === workspaceKnowledgeTag;
  const hierarchyUnits = useMemo(
    () => hierarchyMatchesWorkspace ? hierarchy.units : [],
    [hierarchyMatchesWorkspace, hierarchy.units],
  );
  const hierarchyIsLoading = hierarchy.isLoading || !hierarchyMatchesWorkspace;
  const hierarchyError = hierarchyMatchesWorkspace ? hierarchy.error : null;

  // 模块根路径没有内容 ID 时，落位到该分类下第一个可用条目
  useEffect(() => {
    if (resolvedContentId || hierarchyIsLoading || hierarchyError) {
      return;
    }

    const firstExperimentId = findFirstExperimentId(hierarchyUnits);
    if (firstExperimentId) {
      navigate(`${viewerRootPath}/${firstExperimentId}`, { replace: true });
    }
  }, [
    hierarchyError,
    hierarchyIsLoading,
    hierarchyUnits,
    navigate,
    resolvedContentId,
    viewerRootPath,
  ]);

  const handleSelectExperiment = useCallback(
    (nextExperimentId: string) => {
      if (nextExperimentId === resolvedContentId) {
        return;
      }

      navigate(`${viewerRootPath}/${nextExperimentId}`);
    },
    [navigate, resolvedContentId, viewerRootPath],
  );

  const courseKnowledgeTag = course ? normalizeKnowledgeTag(course.knowledgeTag) : null;
  const isCourseInCurrentWorkspace = courseKnowledgeTag === workspaceKnowledgeTag;

  useEffect(() => {
    if (!course || !isCourseInCurrentWorkspace) {
      return;
    }

    recordVisit({
      experimentId: course.id,
      unitId: course.unitId,
      titleZh: course.title["zh-CN"] || undefined,
      titleEn: course.title["en-US"] || undefined,
      contentKind,
    });
  }, [
    contentKind,
    course,
    isCourseInCurrentWorkspace,
    recordVisit,
    userScopeId,
  ]);

  const handleToggleComplete = useCallback(() => {
    if (!course || !isCourseInCurrentWorkspace) {
      return;
    }

    const nextStatus = toggleCompleted({
      experimentId: course.id,
      unitId: course.unitId,
      titleZh: course.title["zh-CN"] || undefined,
      titleEn: course.title["en-US"] || undefined,
      contentKind,
    });

    capturePostHogEvent("experiment_completion_toggled", {
      experiment_id: course.id,
      unit_id: course.unitId,
      completed: nextStatus === "completed",
      route: location.pathname,
    });
  }, [contentKind, course, isCourseInCurrentWorkspace, location.pathname, toggleCompleted]);

  const progressStatuses = useMemo<Record<string, CurriculumItemStatus>>(() => {
    const statuses: Record<string, CurriculumItemStatus> = {};
    for (const item of flattenHierarchyExperiments(hierarchyUnits)) {
      statuses[item.id] = resolveExperimentStatus(progressItems, item.id);
    }
    if (resolvedContentId) {
      const current = resolveExperimentStatus(progressItems, resolvedContentId);
      statuses[resolvedContentId] =
        current === "not_started" && isCourseInCurrentWorkspace ? "in_progress" : current;
    }
    return statuses;
  }, [hierarchyUnits, isCourseInCurrentWorkspace, progressItems, resolvedContentId]);

  const navigation = useMemo<ExperimentCurriculumNavigation>(
    () => ({
      units: hierarchyUnits,
      activeExperimentId: resolvedContentId ?? null,
      isLoading: hierarchyIsLoading,
      error: hierarchyError,
      onRetry: hierarchy.retry,
      onSelectExperiment: handleSelectExperiment,
      contentKind,
      progress: {
        statuses: progressStatuses,
        onToggleComplete:
          course && isCourseInCurrentWorkspace ? handleToggleComplete : undefined,
      },
    }),
    [
      contentKind,
      course,
      handleSelectExperiment,
      handleToggleComplete,
      hierarchy.retry,
      hierarchyError,
      hierarchyIsLoading,
      hierarchyUnits,
      isCourseInCurrentWorkspace,
      progressStatuses,
      resolvedContentId,
    ],
  );

  const fallbackTitle = isApplicationRoute
    ? isZh
      ? "前沿应用"
      : "Frontier Applications"
    : isZh
      ? "经典实验"
      : "Experiments";
  const detailFallbackTitle = isApplicationRoute
    ? isZh
      ? "应用详情"
      : "Application"
    : isZh
      ? "实验详情"
      : "Experiment";
  const courseTitle =
    (isCourseInCurrentWorkspace ? getLabel(course?.title) : "") ||
    (!resolvedContentId ? fallbackTitle : detailFallbackTitle);

  useEffect(() => {
    if (!course || isCourseInCurrentWorkspace) {
      return;
    }

    if (courseKnowledgeTag === "foundation") {
      navigate(`/experiments/${course.id}`, { replace: true });
      return;
    }

    if (courseKnowledgeTag === "optical_device") {
      navigate(`/applications/${course.id}`, { replace: true });
      return;
    }

    navigate(viewerRootPath, { replace: true });
  }, [
    course,
    courseKnowledgeTag,
    isCourseInCurrentWorkspace,
    navigate,
    viewerRootPath,
  ]);

  useEffect(() => {
    if (!course) {
      return;
    }

    capturePostHogEventOnce(`experiment_opened:${location.key}:${course.id}`, "experiment_opened", {
      experiment_id: course.id,
      experiment_title_zh: course.title["zh-CN"] || undefined,
      experiment_title_en: course.title["en-US"] || undefined,
      unit_id: course.unitId,
      route: location.pathname,
    });
  }, [course, location.key, location.pathname]);

  const courseData = useMemo(() => {
    if (!course) {
      return null;
    }

    return {
      id: course.id,
      unitId: course.unitId,
      title: { "zh-CN": course.title["zh-CN"] || "", "en-US": course.title["en-US"] || "" },
      description: {
        "zh-CN": course.description["zh-CN"] || "",
        "en-US": course.description["en-US"] || "",
      },
      coverImage: course.coverImage,
      color: course.color,
      knowledgeTag: course.knowledgeTag,
      experimentCategories: course.experimentCategories,
      lastUpdated: course.updatedAt,
      mainSlide: mainSlide
        ? {
            id: mainSlide.id,
            url: mainSlide.url,
            title: {
              "zh-CN": mainSlide.title["zh-CN"] || "",
              "en-US": mainSlide.title["en-US"] || "",
            },
            knowledgeTag: mainSlide.knowledgeTag,
            experimentCategoryId: mainSlide.experimentCategoryId,
          }
        : undefined,
      hyperlinks: hyperlinks.map((hyperlink) => ({
        id: hyperlink.id,
        sourceMediaId: hyperlink.sourceMediaId,
        page: hyperlink.page,
        x: hyperlink.x,
        y: hyperlink.y,
        width: hyperlink.width,
        height: hyperlink.height,
        targetMediaId: hyperlink.targetMediaId,
      })),
      media: media.map((item) => ({
        id: item.id,
        type: item.type,
        url: item.url,
        previewPdfUrl: item.previewPdfUrl,
        title: { "zh-CN": item.title["zh-CN"] || "", "en-US": item.title["en-US"] || "" },
        knowledgeTag: item.knowledgeTag,
        experimentCategoryId: item.experimentCategoryId,
        duration: item.duration,
      })),
    };
  }, [course, hyperlinks, mainSlide, media]);

  const feedbackSearch = useMemo(
    () =>
      course
        ? new URLSearchParams({
            feedback: "experiment",
            courseId: course.id,
            courseTitle,
            originPage: "experiment-viewer",
            originPath: location.pathname,
          }).toString()
        : "",
    [course, courseTitle, location.pathname],
  );

  const isViewerPending = isLoading || isPendingInitialLoad;
  const hasViewerContent =
    Boolean(course && courseData) &&
    isCourseInCurrentWorkspace &&
    !error &&
    !isViewerPending;

  const renderWorkspaceFallbackMessage = () => {
    if (isViewerPending) {
      return <Loader2 className="h-5 w-5 animate-spin text-exp-muted" />;
    }

    if (error) {
      return (
        <div className="text-center">
          <p className="mb-4 text-sm text-exp-body">{error}</p>
          <button
            type="button"
            onClick={() => resolvedContentId && fetchCourse(resolvedContentId)}
            className="inline-flex h-9 items-center rounded-lg bg-exp-ink px-4 text-sm font-semibold text-exp-on-ink transition-opacity duration-150 ease-exp hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink"
          >
            {isZh ? "重新加载" : "Retry"}
          </button>
        </div>
      );
    }

    if (hierarchyError) {
      return (
        <p className="text-center text-sm text-exp-body">
          {isApplicationRoute
            ? isZh
              ? "请在左侧目录重新加载前沿应用"
              : "Retry loading the applications on the left"
            : isZh
              ? "请在左侧目录重新加载实验内容"
              : "Retry loading the curriculum on the left"}
        </p>
      );
    }

    if (!hierarchyIsLoading && findFirstExperimentId(hierarchyUnits) === null) {
      return (
        <p className="text-center text-sm text-exp-body">
          {isApplicationRoute
            ? isZh
              ? "暂时还没有可进入的前沿应用"
              : "No frontier applications are available yet"
            : isZh
              ? "暂时还没有可进入的实验内容"
              : "No experiment content is available yet"}
        </p>
      );
    }

    return <Loader2 className="h-5 w-5 animate-spin text-exp-muted" />;
  };

  return (
    <div className="min-h-screen bg-exp-canvas">
      <PersistentHeader
        moduleKey={isApplicationRoute ? "applications" : "course"}
        moduleName={courseTitle}
        variant="solid"
        compact
        className="sticky top-0 z-40"
      />

      {hasViewerContent && courseData ? (
        <Suspense fallback={<ViewerLoader />}>
          <CourseViewer
            key={courseData.id}
            course={courseData}
            theme={theme}
            canDownloadResources={user?.role === "admin"}
            backPath={viewerRootPath}
            backLabel={isZh ? "返回" : "Back"}
            navigation={navigation}
            feedbackHref={`/feedback?${feedbackSearch}#feedback`}
          />
        </Suspense>
      ) : (
        <ExperimentWorkspaceShell navigation={navigation} theme={theme} isZh={isZh}>
          {renderWorkspaceFallbackMessage()}
        </ExperimentWorkspaceShell>
      )}
    </div>
  );
}
