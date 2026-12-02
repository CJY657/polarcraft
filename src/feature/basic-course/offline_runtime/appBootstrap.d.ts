import type { BasicCourseModuleProps } from "../types";

export interface BasicCourseAppInstance {
  destroy: () => void;
}

export function mountBasicCourseApp(
  hostEl: HTMLElement,
  baseRawData: unknown,
  options?: BasicCourseModuleProps,
): BasicCourseAppInstance;
