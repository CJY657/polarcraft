export type AudienceMode = "beginner" | "undergrad";
export type UserRole = "student" | "teacher" | "admin" | "super_admin";
export type ActiveTab = "workbench" | "sandbox" | "growth" | "guide" | "admin";
export type GraphViewMode = "exp-mindmap" | "kg-mindmap" | "obsidian-galaxy";
export type CanvasTheme = "paper" | "dark";

/**
 * 主站登录用户信息接口（用于自动推算当前所处学段与控制管理员后台可见性）
 */
export interface PolarcraftUserProfile {
  id?: string;
  username?: string;
  role?: UserRole;
  /** 注册时间戳或 ISO 日期，如 "2024-09-10" */
  registeredAt?: string;
  /** 注册时填写的学段/年级，如 "初三" | "高一" | "高二" | "高三" | "大一" | "大二" | "研究生" */
  gradeAtRegistration?: string;
  /** 可选：入学年份，如 2024 */
  enrollmentYear?: number;
  /** 可选：注册时填写的教育层次 "middle" | "high" | "undergrad" | "grad" */
  educationLevel?: "middle" | "high" | "undergrad" | "grad";
}

export interface CustomSproutProposal {
  id: string;
  parentStepId: string;
  title: string;
  triggerObservation: string;
  researchQuestion: string;
  competingHypotheses: string;
  controlOpticalPath: string;
  lowCostGear: string;
  linkedConcepts: string[];
  proposer: string;
  createdAt: string;
}

export interface BasicCourseModuleProps {
  /**
   * standalone=true 时渲染完整 PolariScope 顶栏（离线独立预览模式）；
   * standalone=false 时作为子路由模块直接嵌入 polarcraft.fun 主站 Layout 下。
   */
  standalone?: boolean;
  /** 主站媒体根域名，默认 https://polarcraft.fun */
  mediaBaseUrl?: string;
  /**
   * 传入主站当前登录用户信息：
   * - 自动按 (当前时间 - 注册时间 + 注册时年级) 推断默认展示「中学版」还是「本科版」（用户仍可手动切换）
   * - 仅当 role 为 'admin' | 'super_admin' 时才渲染「教师审阅后台」入口
   */
  currentUser?: PolarcraftUserProfile | null;
  /** 当用户在「新实验点子」点击同步至虚拟课题组时的主站回调钩子 */
  onPublishToVirtualLab?: (proposal: CustomSproutProposal) => void;
  /** 当用户点击基础课顶部「返回首页」按钮时的主站回调钩子 */
  onNavigateHome?: () => void;
}
