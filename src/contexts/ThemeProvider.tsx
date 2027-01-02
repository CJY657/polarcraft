import { ThemeContext, type ThemeContextType } from './ThemeContext';
import { useEffect, ReactNode } from "react";

const LIGHT_THEME: ThemeContextType = { theme: "light" };

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;

    root.classList.add("light");
    root.classList.remove("dark");
    root.style.setProperty("--bg-primary", "#f6fbf8");
    root.style.setProperty("--bg-secondary", "#eef7f3");
    root.style.setProperty("--bg-tertiary", "#f4f8ff");
    root.style.setProperty("--bg-card", "#ffffff");
    root.style.setProperty("--bg-overlay", "rgba(246, 251, 248, 0.92)");
    root.style.setProperty("--text-primary", "#243b53");
    root.style.setProperty("--text-secondary", "#61758a");
    root.style.setProperty("--text-muted", "#7b8794");
    root.style.setProperty("--border-color", "#dbe8e4");
    root.style.setProperty("--accent-cyan", "#1865f2");
    root.style.setProperty("--accent-purple", "#3b82f6");
    root.style.setProperty("--accent-green", "#14bf96");
  }, []);

  return <ThemeContext.Provider value={LIGHT_THEME}>{children}</ThemeContext.Provider>;
}
