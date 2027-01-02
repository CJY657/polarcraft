import { createContext, useContext } from 'react';

// 全站固定浅色。保留联合类型，让各页面现有的 theme === "dark" 判断继续通过类型检查。
type Theme = "dark" | "light";

export interface ThemeContextType {
  theme: Theme;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
