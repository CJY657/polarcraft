import "./lib/promise.with-resolvers.polyfill";
import React from "react"; 
import ReactDOM from "react-dom/client"; 
import { App } from "./App"; 
import { ThemeProvider } from "./contexts/ThemeProvider";
import { initPostHog } from "./lib/posthog";
import "katex/dist/katex.min.css"; 
import "./index.css"; 
import "./i18n";

// 渲染应用程序到根元素

initPostHog();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
