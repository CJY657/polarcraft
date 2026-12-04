# PolariScope 首页首屏（导航模块上方区域）候选设计方案

本文件夹包含 4 套面向对外展示与团队评审的首页首屏候选设计，全部基于 **Mobbin MCP** 检索到的优秀网站首屏案例，并严格遵循 `DESIGN.md` 的 **Clay Warm Paper & Ink（暖纸墨色 · 现代学术编辑风）** 视觉令牌与下方的 7 模块导览网格。

## 如何查看与演示

- **推荐方式**：直接用浏览器打开 `index.html`（评审总览台），即可在同一页面内切换 4 套方案、切换「桌面端 / 平板 / 手机」与「暖纸浅色 / 光学暗室深色」，并查看对应的 Mobbin 灵感参考图。
- **全屏独立展示**：也可直接打开任意一套独立 HTML 文件，或在评审台右上角点击「全屏演示」：
  - `01-contra-editorial.html` — **方案 A · 学术编辑双栏**（参考 Mobbin: Contra Labs + Cartesia）
  - `02-sana-stage.html` — **方案 B · 居中叙事 + 交互光学舞台**（参考 Mobbin: Sana + OpenAI）
  - `03-huey-immersive.html` — **方案 C · 全幅光学剧场**（参考 Mobbin: Huey Lightshop + OpenAI）
  - `04-cartesia-specimen.html` — **方案 D · 科研手账标本台**（参考 Mobbin: Cartesia + Runway RNA）

> 本文件夹完全自包含（所有样式、交互脚本、品牌 Logo 与 Mobbin 参考图均位于 `assets/` 与 `mobbin-refs/` 内），无需启动开发服务器，可直接打包发给同事或投屏展示。

## 目录结构

```text
design-proposals/home-hero/
├── index.html                  # 4 套方案交互对比与 Mobbin 灵感评审台
├── 01-contra-editorial.html    # 方案 A：学术编辑双栏 + 实时马吕斯定律检偏器
├── 02-sana-stage.html          # 方案 B：居中大标题 + 4 合 1 偏振光学交互舞台
├── 03-huey-immersive.html      # 方案 C：全幅光学暗室剧场 + 可移动检偏镜圆环
├── 04-cartesia-specimen.html   # 方案 D：细线科研手账网格 + 冰洲石双折射标本台
├── assets/
│   ├── logo.png                # PolariScope 导航标志
│   ├── shared.css              # PolariScope 暖纸/暗室设计令牌与 7 模块网格样式
│   └── shared.js               # 顶部导航栏、7 模块网格渲染与米歇尔-莱维干涉色引擎
├── mobbin-refs/                # 通过 Mobbin MCP 检索保存的原始设计参考图
└── README.md                   # 本说明文档
```

## 选定后如何接入正式站点

选定心仪的方案（或希望融合其中两套的优点）后，告知我方案编号，我会直接将其实现为 React/TypeScript 组件接入 `src/pages/HomePage.tsx`，并保留现有的已登录学习进度仪表盘与单元测试兼容性。
