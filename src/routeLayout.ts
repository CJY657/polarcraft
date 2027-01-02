import { matchPath } from "react-router-dom";
import { OPTICS_BOOK_CHAPTERS } from "@/feature/demos/opticsBook";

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
