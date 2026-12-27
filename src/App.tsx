import { Suspense, lazy, useEffect } from "react"; // React 组件懒加载和 Suspense
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  matchPath,
  useParams,
  useNavigate,
  useLocation,
  useNavigationType,
} from "react-router-dom"; // React Router 组件
import { ErrorBoundary } from "@/components/ui/ErrorBoundary"; // 错误边界组件
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthProvider } from "@/contexts/AuthContext"; // 认证上下文
import { useAuth } from "@/contexts/AuthContext";
import { SystemProvider } from "@/contexts/SystemContext"; // 系统上下文
import { AuthDialog } from "@/components/ui/AuthDialog"; // 认证对话框组件
import { ProfileCompletionModal } from "@/components/auth/ProfileCompletionModal";
import { useAuthDialogStore } from "@/stores/authDialogStore"; // 认证对话框状态
import { capturePostHogPageview, syncPostHogUser } from "@/lib/posthog";
import { OPTICS_BOOK_CHAPTERS } from "@/feature/demos/opticsBook";
// Shared Components - 共享组件
import { Footer } from "@/components/shared/Footer"; // 页脚组件
import CourseViewerPage from "@/pages/CourseViewerPage";
import UnitsPage from "@/pages/UnitsPage";

// Lazy load all pages for code splitting
// 懒加载所有页面组件以实现代码分割

const HomePage = lazy(() => import("@/pages/HomePage"));
const BasicCoursePage = lazy(() => import("@/pages/BasicCoursePage"));

// 6 Core Modules - 六大核心模块（一级页面）
// 每个模块都是独立的一级页面，不再是简单的导航枢纽

// ============================================================
// Module 1: 实验内容
// 科学原理 × 历史故事
const TimelinePage = lazy(() => import("@/pages/TimelinePage"));
const ImmersiveTimelinePage = lazy(() => import("@/pages/ImmersiveTimelinePage"));

// Module 1b: 实验课单元
// 单元列表（旧单元详情页已收敛为课程入口）
const UnitRedirectPage = lazy(() => import("@/pages/UnitRedirectPage"));

// Module 2: 偏振挑战
// 冰洲石案件 × 偏振推理
const DevicesPage = lazy(() => import("@/pages/DevicesPage"));
const CalciteCasePage = lazy(() => import("@/pages/CalciteCasePage"));
const CalciteSimPage = lazy(() => import("@/pages/CalciteSimPage"));

// Module 3: 理论模拟
// 基础理论 × 计算模拟
const DemosPage = lazy(() => import("@/pages/DemosPage"));

// Module 4: 游戏挑战
// 解谜逃脱 × 我的世界
const GamesPage = lazy(() => import("@/pages/GamesPage"));

// Module 5: 成果展示
// 课程成果 × 文创作品
const GalleryPage = lazy(() => import("@/pages/GalleryPage"));
const WorkDetailPage = lazy(() => import("@/feature/gallery/detail/WorkDetailPage").then(m => ({ default: m.WorkDetailPage })));

// Module 6: 虚拟课题
// 开放研究 × 课题实践
// Note: /lab route redirects to public project discovery

// Research System Routes / 虚拟课题组系统路由
const ResearchProjectPage = lazy(() => import("@/feature/research/pages/ResearchProjectPage").then(m => ({ default: m.ResearchProjectPage })));
const PublicProjectExplorePage = lazy(() => import("@/feature/research/pages/PublicProjectExplorePage").then(m => ({ default: m.PublicProjectExplorePage })));
const MyProjectsPage = lazy(() => import("@/feature/research/pages/MyProjectsPage").then(m => ({ default: m.MyProjectsPage })));

function LegacyCourseRedirect() {
  const { courseId } = useParams();

  return <Navigate to={courseId ? `/experiments/${courseId}` : "/experiments"} replace />;
}

function LegacyCoursesIndexRedirect() {
  return <Navigate to="/experiments" replace />;
}

function LegacyAdminCoursesRedirect() {
  return <Navigate to="/admin/units" replace />;
}

function LegacyAdminCourseEditorRedirect() {
  const { courseId } = useParams();
  const location = useLocation();

  return (
    <Navigate
      to={
        courseId
          ? { pathname: `/admin/experiments/${courseId}`, search: location.search }
          : { pathname: "/admin/units" }
      }
      replace
    />
  );
}
// ============================================================

// About Page - 关于页面
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const PulsePage = lazy(() => import("@/pages/PulsePage"));
const FeedbackPage = lazy(() => import("@/pages/FeedbackPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));
const VerifyEmailPage = lazy(() => import("@/pages/VerifyEmailPage"));

// Admin Pages - 管理员页面
const CourseEditorPage = lazy(() => import("@/pages/admin/CourseEditorPage"));
const AdminUnitsPage = lazy(() => import("@/pages/admin/AdminUnitsPage"));
const AdminGalleryPage = lazy(() => import("@/pages/admin/AdminGalleryPage"));
const AdminFeedbackPage = lazy(() => import("@/pages/admin/AdminFeedbackPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminActivityPage = lazy(() => import("@/pages/admin/AdminActivityRoute"));
const AdminUserActivityPage = lazy(() => import("@/pages/admin/AdminUserActivityPage"));
const AdminQuizPage = lazy(() => import("@/pages/admin/AdminQuizPage"));
const UnitEditorPage = lazy(() => import("@/pages/admin/UnitEditorPage"));
const AdminRoute = lazy(() => import("@/components/admin/AdminRoute").then(m => ({ default: m.AdminRoute })));

// Profile Page - 个人中心页面
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));

// Quiz Page - 偏振知识测验
const QuizPage = lazy(() => import("@/pages/QuizPage"));

// Inbox Page - 收件箱页面
const InboxPage = lazy(() => import("@/pages/InboxPage"));

// Auth Redirect Handler - 认证重定向处理组件
function AuthRedirectHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const openDialog = useAuthDialogStore((state) => state.openDialog);

  useEffect(() => {
    const path = location.pathname;
    if (path === '/login') {
      openDialog('login');
    } else if (path === '/register') {
      openDialog('register');
    }
    navigate('/', { replace: true });
  }, [location.pathname, openDialog, navigate]);

  return null;
}

function PageLoader() {
  return (
    <div className="glass-page flex min-h-screen items-center justify-center px-6">
      <div className="glass-panel-strong flex min-w-[240px] flex-col items-center gap-4 rounded-[2rem] px-8 py-8 text-center">
        <div className="glass-chip flex h-14 w-14 items-center justify-center rounded-[1.4rem] border">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--paper-accent)] border-t-transparent" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--paper-foreground)]">学习空间载入中</p>
          <p className="mt-1 text-xs text-[var(--glass-text-muted)]">Preparing the next lesson...</p>
        </div>
      </div>
    </div>
  );
} // 页面加载器组件

function ScrollToTopOnRouteChange() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (!shouldResetScrollOnNavigation(navigationType, location.hash)) {
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.hash, location.pathname, navigationType]);

  return null;
}

function AnalyticsBridge() {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    capturePostHogPageview({
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    });
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    syncPostHogUser(user);
  }, [
    user?.id,
    user?.username,
    user?.email,
    user?.role,
    user?.email_verified,
    user?.created_at,
    user?.last_login_at,
  ]);

  return null;
}

export function shouldHideGlobalFooter(pathname: string, search = "") {
  const demoId = matchPath("/demos/:demoId", pathname)?.params.demoId
    ?? (pathname === "/demos" ? new URLSearchParams(search).get("demo") : null);
  return Boolean(
    OPTICS_BOOK_CHAPTERS.has(demoId ?? "") ||
      pathname === "/basic-course" ||
      pathname === "/chronicles" ||
      pathname === "/experiments" ||
      matchPath("/experiments/:experimentId", pathname) ||
      pathname === "/applications" ||
      matchPath("/applications/:applicationId", pathname) ||
      matchPath("/courses/:courseId", pathname)
  );
}

export function shouldResetScrollOnNavigation(navigationType: string, hash: string) {
  return navigationType !== "POP" && hash === "";
}

// Keep the directory mounted while selecting an item in the same workspace.
// Leaving the workspace still clears it, including after editing courses in admin.
export function routeBoundaryKey(pathname: string, search: string) {
  for (const root of ["/experiments", "/applications"]) {
    if (matchPath(`${root}/:id?`, pathname)) return root + search;
  }
  return pathname + search;
}

function AppRouterContent() {
  const location = useLocation();
  const shouldHideFooter = shouldHideGlobalFooter(location.pathname, location.search);

  return (
    <>
      <AnalyticsBridge />
      <ScrollToTopOnRouteChange />
      <Suspense
        key={routeBoundaryKey(location.pathname, location.search)}
        fallback={<PageLoader />}
      >
        <Routes>
          {/* Home - 首页 */}
          <Route
            path="/"
            element={<HomePage />}
          />

          {/* 6 Core Modules - 六大核心模块（一级页面）首页六个模块直接链接到这些页面 */}

          {/* Module 3: 理论模拟 */}
          <Route
            path="/demos"
            element={<DemosPage />}
          />
          <Route
            path="/demos/:demoId"
            element={<DemosPage />}
          />

          <Route
            path="/feedback"
            element={<FeedbackPage />}
          />

          <Route element={<ProtectedRoute />}>
            {/* 基础课模块 - 研究型学习图谱工作台（需登录） */}
            <Route
              path="/basic-course"
              element={<BasicCoursePage />}
            />

            {/* Module 1: 实验内容（层级工作台，/experiments 落位到第一个实验） */}
            <Route
              path="/experiments"
              element={<CourseViewerPage />}
            />
            <Route
              path="/experiments/:experimentId"
              element={<CourseViewerPage />}
            />
            <Route
              path="/applications"
              element={<CourseViewerPage />}
            />
            <Route
              path="/applications/:applicationId"
              element={<CourseViewerPage />}
            />

            {/* Module 1b: 实验课单元 */}
            <Route
              path="/units"
              element={<UnitsPage />}
            />
            <Route
              path="/units/:unitId/courses/:courseId"
              element={<LegacyCourseRedirect />}
            />
            <Route
              path="/units/:unitId"
              element={<UnitRedirectPage />}
            />

            {/* Module 6: 虚拟课题 */}
            {/* Research System / 虚拟课题组系统 */}
            <Route
              path="/lab"
              element={<Navigate to="/lab/explore" replace />}
            />
            <Route
              path="/lab/projects"
              element={<MyProjectsPage />}
            />

            {/* Profile - 个人中心 */}
            <Route
              path="/profile"
              element={<ProfilePage />}
            />

            {/* Quiz - 偏振知识测验 */}
            <Route
              path="/quiz"
              element={<QuizPage />}
            />

            {/* Inbox - 收件箱 */}
            <Route
              path="/inbox"
              element={<InboxPage />}
            />

            {/* 平台学习热度 */}
            <Route
              path="/pulse"
              element={<PulsePage />}
            />
          </Route>

          <Route
            path="/lab/explore"
            element={<PublicProjectExplorePage />}
          />
          <Route
            path="/lab/projects/:projectId"
            element={<ResearchProjectPage />}
          />

          <Route
            path="/chronicles"
            element={<ImmersiveTimelinePage />}
          />
          <Route
            path="/chronicles/explore"
            element={<TimelinePage />}
          />
          <Route
            path="/timeline"
            element={<Navigate to="/chronicles" replace />}
          />
          <Route
            path="/courses"
            element={<LegacyCoursesIndexRedirect />}
          />
          <Route
            path="/courses/:courseId"
            element={<LegacyCourseRedirect />}
          />

          {/* Module 2: 偏振挑战 */}
          <Route
            path="/devices"
            element={<DevicesPage />}
          />
          <Route
            path="/devices/calcite-case"
            element={<CalciteCasePage />}
          />
          <Route
            path="/devices/calcite-sim"
            element={<CalciteSimPage />}
          />

          {/* Module 4: 游戏挑战 */}
          <Route
            path="/games"
            element={<GamesPage />}
          />
          <Route
            path="/games/escape"
            element={<GamesPage />}
          />
          <Route
            path="/games/minecraft"
            element={<GamesPage />}
          />

          {/* Module 5: 成果展示 */}
          <Route
            path="/gallery"
            element={<GalleryPage />}
          />
          <Route
            path="/gallery/:tabId"
            element={<GalleryPage />}
          />
          <Route
            path="/gallery/work/:workId"
            element={<WorkDetailPage />}
          />

          <Route
            path="/about"
            element={<AboutPage />}
          />

          {/* Admin - 管理后台 */}
          <Route
            path="/admin/units"
            element={
              <AdminRoute>
                <AdminUnitsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/units/:unitId"
            element={
              <AdminRoute>
                <UnitEditorPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/feedback"
            element={
              <AdminRoute>
                <AdminFeedbackPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminUsersPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/activity"
            element={
              <AdminRoute>
                <AdminActivityPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/activity/user/:userId"
            element={
              <AdminRoute>
                <AdminUserActivityPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/quiz"
            element={
              <AdminRoute>
                <AdminQuizPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/gallery"
            element={
              <AdminRoute>
                <AdminGalleryPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/gallery/:courseId"
            element={
              <AdminRoute>
                <CourseEditorPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/experiments"
            element={<LegacyAdminCoursesRedirect />}
          />
          <Route
            path="/admin/experiments/:courseId"
            element={
              <AdminRoute>
                <CourseEditorPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/courses"
            element={<LegacyAdminCoursesRedirect />}
          />
          <Route
            path="/admin/courses/:courseId"
            element={<LegacyAdminCourseEditorRedirect />}
          />

          {/* Auth Pages - 认证页面（重定向到首页并打开对话框） */}
          <Route
            path="/login"
            element={<AuthRedirectHandler />}
          />
          <Route
            path="/register"
            element={<AuthRedirectHandler />}
          />
          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />
          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />
          <Route
            path="/verify-email"
            element={<VerifyEmailPage />}
          />
          {/* Default route for 404 pages */}
          <Route
            path="*"
            element={
              <div className="glass-page flex min-h-screen items-center justify-center px-6">
                <div className="glass-panel-strong max-w-md rounded-[2.25rem] px-8 py-10 text-center">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--glass-text-muted)]">
                    PolariScope
                  </p>
                  <h1 className="mb-3 text-4xl font-bold text-[var(--paper-foreground)]">404</h1>
                  <p className="mb-6 text-sm leading-7 text-[var(--glass-text-muted)]">
                    这个页面没有找到。回到首页继续浏览实验和学习入口。
                  </p>
                  <button
                    onClick={() => (window.location.href = "/")}
                    className="glass-button glass-button-primary rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    返回首页
                  </button>
                </div>
              </div>
            }
          />
        </Routes>
      </Suspense>
      {!shouldHideFooter && <Footer />}
    </>
  );
}

// ============================================================
// Main App Component
// 主应用组件

export function App() {
  return (
    <ErrorBoundary>
      <SystemProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRouterContent />
            <AuthDialog />
            <ProfileCompletionModal />
          </BrowserRouter>
        </AuthProvider>
      </SystemProvider>
    </ErrorBoundary>
  );
}
