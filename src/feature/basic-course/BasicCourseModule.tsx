import React, { useEffect, useRef } from "react";
import courseGraphData from "./data/courseGraphData.json";
import type { BasicCourseModuleProps } from "./types";
import "katex/dist/katex.min.css";
import "./styles/polarcraft-theme.css";
import { mountBasicCourseApp } from "./offline_runtime/appBootstrap";

/**
 * PolariScope「基础课」一级大模块 React 挂载组件
 * - 自动按 currentUser (注册时间 + 注册时年级) 推算当前学段匹配「中学版 / 本科定量版」，普通用户可自由切换
 * - 仅当 currentUser.role 为 'admin' | 'super_admin' 时渲染「教师审阅后台」
 */
export const BasicCourseModule: React.FC<BasicCourseModuleProps> = ({
  standalone = true,
  mediaBaseUrl = "https://polarcraft.fun",
  currentUser = null,
  onPublishToVirtualLab,
  onNavigateHome,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const instance = mountBasicCourseApp(hostRef.current, courseGraphData, {
      standalone,
      mediaBaseUrl,
      currentUser,
      onPublishToVirtualLab,
      onNavigateHome,
    });
    return () => {
      instance?.destroy?.();
    };
  }, [standalone, mediaBaseUrl, currentUser, onPublishToVirtualLab, onNavigateHome]);

  const rootClassName = standalone
    ? "polarcraft-basic-course-root"
    : "polarcraft-basic-course-root polarcraft-basic-course-root--embedded";

  return <div ref={hostRef} className={rootClassName} />;
};

export default BasicCourseModule;
