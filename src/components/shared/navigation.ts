import type { LucideIcon } from "lucide-react";
import {
  Award,
  BookOpenText,
  ClipboardCheck,
  Clock,
  Compass,
  GitFork,
  Info,
  Layers,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";

export interface NavLeafItem {
  id: string;
  label: string;
  path: string;
  description: string;
  icon: LucideIcon;
  matchPrefixes: readonly string[];
}

export interface NavGroup {
  id: "learn" | "explore" | "community";
  label: string;
  items: readonly NavLeafItem[];
}

export interface FooterLinkItem {
  label: string;
  path: string;
  external?: boolean;
}

/**
 * 全站模块统一标准名称（Canonical Module Names）
 */
export const CANONICAL_MODULE_NAMES = {
  basicCourse: "基础课",
  experiments: "经典实验",
  units: "实验单元",
  applications: "前沿应用",
  timeline: "历史时间线",
  demos: "计算模拟",
  devices: "偏振挑战",
  gallery: "成果展示",
  lab: "虚拟课题组",
  quiz: "测验",
  feedback: "意见反馈",
  about: "关于",
} as const;

export const PRIMARY_NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "learn",
    label: "学习",
    items: [
      {
        id: "experiments",
        label: CANONICAL_MODULE_NAMES.experiments,
        path: "/experiments",
        description: "基础偏振现象与探究课件",
        icon: BookOpenText,
        matchPrefixes: ["/experiments", "/courses"],
      },
      {
        id: "units",
        label: CANONICAL_MODULE_NAMES.units,
        path: "/units",
        description: "按课程单元直达实验内容",
        icon: Layers,
        matchPrefixes: ["/units"],
      },
      {
        id: "applications",
        label: CANONICAL_MODULE_NAMES.applications,
        path: "/applications",
        description: "缪勒显微与海洋颗粒物探测",
        icon: Sparkles,
        matchPrefixes: ["/applications"],
      },
      {
        id: "timeline",
        label: CANONICAL_MODULE_NAMES.timeline,
        path: "/chronicles",
        description: "光学与偏振三百年关键里程碑",
        icon: Clock,
        matchPrefixes: ["/chronicles", "/timeline"],
      },
    ],
  },
  {
    id: "explore",
    label: "探索",
    items: [
      {
        id: "demos",
        label: CANONICAL_MODULE_NAMES.demos,
        path: "/demos",
        description: "光学基础实验书与交互光路仿真",
        icon: SlidersHorizontal,
        matchPrefixes: ["/demos"],
      },
      {
        id: "devices",
        label: CANONICAL_MODULE_NAMES.devices,
        path: "/devices",
        description: "证据驱动的光学推理闯关",
        icon: Compass,
        matchPrefixes: ["/devices", "/games"],
      },
    ],
  },
  {
    id: "community",
    label: "社区",
    items: [
      {
        id: "gallery",
        label: CANONICAL_MODULE_NAMES.gallery,
        path: "/gallery",
        description: "历届学生小课题作品与创意",
        icon: Award,
        matchPrefixes: ["/gallery"],
      },
      {
        id: "lab",
        label: CANONICAL_MODULE_NAMES.lab,
        path: "/lab/explore",
        description: "自组织开放研究与课题协作",
        icon: Users,
        matchPrefixes: ["/lab"],
      },
    ],
  },
];

export const PRIMARY_DIRECT_LINKS: readonly NavLeafItem[] = [
  {
    id: "basicCourse",
    label: CANONICAL_MODULE_NAMES.basicCourse,
    path: "/basic-course",
    description: "知识图谱、光路沙盘与研究型基础课",
    icon: GitFork,
    matchPrefixes: ["/basic-course"],
  },
  {
    id: "quiz",
    label: CANONICAL_MODULE_NAMES.quiz,
    path: "/quiz",
    description: "检验偏振光学概念理解",
    icon: ClipboardCheck,
    matchPrefixes: ["/quiz"],
  },
];

export const SECONDARY_NAV_LINKS: readonly NavLeafItem[] = [
  {
    id: "feedback",
    label: CANONICAL_MODULE_NAMES.feedback,
    path: "/feedback",
    description: "提交课程问题或平台建议",
    icon: MessageSquareText,
    matchPrefixes: ["/feedback"],
  },
  {
    id: "about",
    label: CANONICAL_MODULE_NAMES.about,
    path: "/about",
    description: "了解课程背景与平台设计",
    icon: Info,
    matchPrefixes: ["/about"],
  },
];

export const FOOTER_LINK_GROUPS: readonly {
  title: string;
  links: readonly FooterLinkItem[];
}[] = [
  {
    title: "学习",
    links: [
      { label: CANONICAL_MODULE_NAMES.basicCourse, path: "/basic-course" },
      { label: CANONICAL_MODULE_NAMES.experiments, path: "/experiments" },
      { label: CANONICAL_MODULE_NAMES.units, path: "/units" },
      { label: CANONICAL_MODULE_NAMES.applications, path: "/applications" },
      { label: CANONICAL_MODULE_NAMES.timeline, path: "/chronicles" },
    ],
  },
  {
    title: "探索与社区",
    links: [
      { label: CANONICAL_MODULE_NAMES.demos, path: "/demos" },
      { label: CANONICAL_MODULE_NAMES.devices, path: "/devices" },
      { label: CANONICAL_MODULE_NAMES.gallery, path: "/gallery" },
      { label: CANONICAL_MODULE_NAMES.lab, path: "/lab/explore" },
      { label: CANONICAL_MODULE_NAMES.quiz, path: "/quiz" },
    ],
  },
  {
    title: "支持与关于",
    links: [
      { label: CANONICAL_MODULE_NAMES.feedback, path: "/feedback" },
      { label: CANONICAL_MODULE_NAMES.about, path: "/about" },
      { label: "GitHub", path: "https://github.com/CJY657/polarcraft", external: true },
    ],
  },
];

export function isRouteActive(pathname: string, matchPrefixes: readonly string[]): boolean {
  return matchPrefixes.some((prefix) => {
    if (prefix === "/") {
      return pathname === "/";
    }
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
}

export function isNavGroupActive(pathname: string, group: NavGroup): boolean {
  return group.items.some((item) => isRouteActive(pathname, item.matchPrefixes));
}
