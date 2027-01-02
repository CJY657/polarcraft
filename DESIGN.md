# PolariScope 设计系统规范（DESIGN.md）

> 零一学院偏振光学习与协作研究平台的权威视觉与交互契约。  
> 所有新增页面、组件重构与视觉微调均以本文档及 `src/index.css` 中的设计令牌为准。

---

## 1. 设计定位与核心气质

PolariScope 面向高校与中学拔尖学习者及指导教师，兼具**光学实验教学**、**物理交互模拟**与**虚拟课题组科研协作**三重属性。全站延续并精炼 **Clay Warm Paper & Ink（暖纸墨色 · 现代学术编辑风）** 视觉语言：

1. **温润纸感底色，克制墨色对比**：全站锚定暖米白画布（`#fffaf0`）与碳墨主色（`#0a0a0a`），告别冰冷刺眼的纯白 SaaS 模板与廉价渐变。全站固定浅色，**不提供深色模式**，不跟随系统深色设置；新代码不要写 `dark:` 类名、`html.dark` 选择器或 `prefers-color-scheme` 分支。
2. **内容与光路优先，装饰退后**：界面容器用 `1px` 柔和细线（hairline）与暖色阶差划分层级；仅在真实的光学影像、3D 偏振光路画布中使用纯黑观察暗箱（`--exp-stage`），让双折射、干涉色与激光束成为视觉焦点。
3. **色彩有语义，点缀有节制**：饱和品牌色与大地色系仅用于模块导览卡、语义徽标与关键研究假设提示，绝不大面积铺满正文背景，亦不使用霓虹发光或文字渐变。
4. **面向课堂投屏与深度阅读**：虚拟课题组（`/lab/*`）常用于组会投屏与教师评审，字号、对比度与留白均须满足远距离阅读要求。

---

## 2. 色彩与三层表面令牌体系（Token System）

样式令牌统一定义于 `src/index.css`，严禁在业务组件中新增硬编码 `#hex` 或随意混用未校准的 Tailwind 高饱和调色板（如 `cyan-*`、`sky-*`、`violet-*`）。全站由**三套共享底色基因但各司其职的表面令牌**协同构成：

### 2.1 基础画布与品牌色（`--clay-*` / `--paper-*` / `--glass-*`）

适用于首页（`/`）、导航与页脚、学习热度（`/pulse`）、成果展示（`/gallery`）、计算模拟目录（`/demos`）、偏振挑战（`/devices`）、随堂测验（`/quiz`）、个人中心（`/profile`）与收件箱（`/inbox`）。

| 角色 | 令牌 | 色值 | 用途说明 |
|---|---|---|---|
| 页面画布 | `--clay-canvas` / `--paper-bg` | `#fffaf0` | 全站默认底色（暖米白） |
| 柔和表面 | `--clay-surface-soft` / `--paper-surface-strong` | `#faf5e8` | 页脚、次级分栏、温和提示带 |
| 卡片表面 | `--clay-surface-card` / `--glass-chip` | `#f5f0e0` | 浅层信息卡、筛选胶囊、徽标底色 |
| 强调表面 | `--clay-surface-strong` | `#ebe6d6` | 悬停态、次级分隔面 |
| 主墨色 / 主文字 | `--clay-ink` / `--paper-foreground` | `#0a0a0a` | 标题、核心正文、主按钮背景 |
| 正文文字 | `--clay-body` | `#3a3a3a` | 常规段落与说明文本 |
| 次要文字 | `--clay-muted` / `--paper-muted` | `#6a6a6a` | 时间戳、辅助元数据、占位说明 |
| 细线描边 | `--paper-border` / `--glass-stroke` | `#e5e5e5` | 卡片、输入框、分割线默认 `1px` 描边 |
| 导航表面 | `--nav-bg` / `--nav-border` | `rgba(255,250,240,0.94)` / `#ebe6d6` | 顶部常驻导航栏与下拉面板 |

#### 品牌点缀与大地模块色

- **Clay 点缀色**（用于徽章、图表序列、轻量染色面板 `research-tint-*` 及重点状态，避免连续大面积堆砌）：
  - `--clay-pink: #ff4d8b` · `--clay-teal: #1a3a3a` · `--clay-lavender: #b8a4ed` · `--clay-peach: #ffb084` · `--clay-ochre: #e8b94a` · `--clay-mint: #a4d4c5` · `--clay-coral: #ff6b5a`
- **首页六大模块自然矿物色阶**（保持现有沉稳学术调性，配深墨或纯白高对比文字）：
  - 松石深青 `#264653`（白字）· 孔雀石绿 `#2a9d8f` · 藏红花金 `#e9c46a` · 暖砂橙 `#f4a261` · 赤陶红 `#e76f51`
- **物理偏振态专属语义色**（**仅限**偏振角矢量、斯托克斯参量与光路物理图例，严禁挪作普通 UI 按钮或装饰色）：
  - $0^\circ$ 水平偏振 `--color-polarization-0: #ff4444`
  - $45^\circ$ 线偏振 `--color-polarization-45: #ffaa00`
  - $90^\circ$ 垂直偏振 `--color-polarization-90: #44ff44`
  - $135^\circ$ 线偏振 `--color-polarization-135: #4444ff`

### 2.2 实验与模拟工作台令牌（`--exp-*`）

适用于 `/experiments`、`/units`、`CourseViewer` 与光学模拟实验台。采用“**暖纸讲义外框 + 单一暗室观察窗**”结构：

- 外框与讲义纸面：`--exp-canvas`（`#fffaf0`）、目录侧栏 `--exp-rail`（`#faf5e8`）、讲义纸页 `--exp-sheet`（`#ffffff`）。
- 光学暗箱舞台：`--exp-stage`（`#111110`），**仅用于承载实验实拍视频、偏振干涉图像与 WebGL 光学视口**。
- 双色印刷教材目录层级：单元级 `--exp-level-1: #1f4e79`（普鲁士蓝），实验级 `--exp-level-2: #b4432a`（朱红）。
- 语义反馈：`--exp-success`（`#1f7a4c`）、`--exp-danger`（`#b33d3d`）。

### 2.3 虚拟课题组手账令牌（`--research-*`）

适用于 `/lab/*` 全部页面。采用“**扁平实验手账 + 墨线描边 + 局部微抬升**”语言，**零渐变、零发光**：

- 表面与线条：`--research-canvas`（`#fffaf0`）、`--research-surface`（`#fffaf0`）、表头带 `--research-head`（`#faf5e8`）、柔和分割线 `--research-line`（`#d9d3c1`）、强调墨边 `--research-edge`（`#0a0a0a`）。
- 唯一物理抬升阴影：`--research-lift: 2px 2px 0 0 var(--research-edge)`，仅用于 `.research-button*` 悬停态、`.research-hover-lift` 可交互卡与核心“研究假设”便签卡（`.research-qh-box-hypothesis`），其余面板一律保持平面 `1px` 细线，防止整页沦为粗重漫画风。

---

## 3. 字体排印与中文阅读尺度（Typography）

### 3.1 字体栈

- **界面与正文无衬线（`--font-sans-ui` / `--font-ui-display`）**：`"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei UI", sans-serif`
- **等宽与编号字体（`--font-mono`）**：`"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace`
- **数学与物理公式**：统一通过 `KaTeX`（`MathRenderer` / `MathText`）渲染，禁止在界面文案中裸露未渲染的 LaTeX 反斜杠命令。

### 3.2 字号阶梯与硬性下限

| 层级 | 样式类 / 尺寸 | 字重 | 行高 | 规范要求 |
|---|---|---|---|---|
| 首页主视觉标题 | `.clay-display-xl` `clamp(2.5rem, 6vw, 4.5rem)` | `500` | `1.05` | 字重保持 `500`–`600`，避免 `800/900` 造成臃肿压迫感 |
| 板块主标题 | `.clay-display-lg` `clamp(2rem, 4.5vw, 3.5rem)` | `500` | `1.08` | 搭配简短单行副标题（`max-w-2xl`） |
| 课题组页面主标题 | `.research-title-page` `clamp(1.75rem, 2.8vw, 2.25rem)` | `600` | `1.25` | 满足教室投影 `1280px` 远距可读 |
| 卡片与弹窗标题 | `1.125rem`–`1.25rem`（`18px`–`20px`） | `600` | `1.35` | 课题组弹窗标题不小于 `1.25rem` |
| 中文常规正文 | `0.9375rem`–`1rem`（`15px`–`16px`） | `400` | `1.65`–`1.75` | 单栏阅读行宽控制在 **34–42 个汉字**（约 `540px`–`680px`） |
| 次级说明 / 表格内容 | `0.875rem`（`14px`） | `400`–`500` | `1.55` | 导航项、按钮文案、属性栏字段 |
| 辅助元数据（底线） | `0.75rem`–`0.8125rem`（`12px`–`13px`） | `500` | `1.4` | **全站字号硬性下限为 `12px`**；`/lab/*` 区域辅助文字宜 `≥13px`–`14px`，严禁出现 `text-[9px]`–`text-[11px]` |

- **等宽数字对齐**：所有题号、倒计时、课题编号（`#12`）、统计计数、排行榜分数与百分比均须启用 `font-variant-numeric: tabular-nums`（Tailwind `tabular-nums`）。
- **眉题（Eyebrow / Kicker）规范**：同一页面内保持语言一致；中文主站优先使用简洁中文眉题或统一规范的模块标识，避免在中文标题上方堆砌杂乱的全大写英文口号。

---

## 4. 空间节奏、圆角、阴影与动效

### 4.1 布局网格与间距

- **基准步进**：`4px` 网格（常用间距 `8px` · `12px` · `16px` · `24px` · `32px` · `48px` · `64px`）。
- **容器最大宽度**：常规内容页 `max-w-6xl` / `max-w-7xl`（`72rem`–`80rem`）；课题组统一使用 `.research-shell`（`width: min(100%, 80rem)`，内边距 `clamp(1rem, 2.4vw, 1.75rem)`）；专注阅读与测验容器收敛至 `max-w-2xl`–`max-w-4xl`。
- **禁止“卡中套卡”**：外层已是描边卡片时，内部信息分组优先使用留白、细虚线（`1px dashed`）或柔和底色块（`--clay-surface-soft`），不要连续嵌套多层实线描边带阴影的卡片。

### 4.2 圆角阶梯

- **徽标 / 编号签**：`4px`–`6px`（如 `.research-tag` `0.25rem`）或胶囊 `9999px`（筛选 Chip）。
- **按钮 / 输入框 / 分段页签**：`12px`（`0.75rem`，`--radius`）。
- **常规内容卡片 / 课题组卡片**：`16px`（`1rem`，`.research-card`）。
- **首页导览卡 / 重点展示容器**：`24px`（`1.5rem`，`.clay-card`）。

### 4.3 动效准则

- 使用克制的物理缓动 `--glass-ease: cubic-bezier(0.2, 0.8, 0.2, 1)` 或 `--ease-exp: cubic-bezier(0.22, 1, 0.36, 1)`，常规交互过渡控制在 `150ms`–`200ms`。
- **仅在展开或交互时触发位移**：避免整页首次加载时的瀑布流延迟入场动画；折叠面板展开使用轻量 `6px`–`8px` 上浮淡入。
- **无障碍降级**：所有位移动画与微抬升必须支持 `@media (prefers-reduced-motion: reduce)` 归零。

---

## 5. 基于 Mobbin 现代产品基准的核心界面模式

以下规范提炼自 Mobbin 中经过验证的现代教育、科研协作与内容产品实践，并适配 PolariScope 的暖纸墨色风格：

### 5.1 全局导航与页头范式

- **紧凑分组顶栏（`PersistentHeader`）** — 参考 [Sana](https://mobbin.com/sites/sections/469fc84d-b8aa-470d-a076-ae761fcacbaa) 与 [Intercom](https://mobbin.com/sites/sections/a97cca39-d727-424a-947b-bb0012b743be)：
  - 左侧固定品牌标志与 **PolariScope** 站名（桌面与移动端均保留，统一全站展示名称）。
  - 桌面端采用分组下拉（`学习` · `探索` · `社区`）加高频直达项（`测验`），使用底部细下划线（`--nav-underline`）表达当前激活态，不叠加重复的彩色面包屑胶囊。
  - 右侧操作按钮必须带 `whitespace-nowrap`，保证导航栏高度稳定（桌面 `69px`、移动 `61px`），防止换行撑高顶栏遮挡下方 `sticky top-16` 的吸顶工具条。
- **全站暖色页脚（`Footer`）** — 参考 [Clay](https://mobbin.com/sites/sections/0a542688-b817-4346-ba5b-3501650eb8c1)：
  - 保持 `--clay-surface-soft`（暖米色）收尾，不使用突兀的纯黑 SaaS 页脚；收纳低频入口（关于、意见反馈、学习热度等）。
- **统一模块页头结构**：
  - 每个一级模块落地页遵循一致的视觉锚点：可选简短眉题 → `H1` 页面标题 → 单行说明（`≤2` 行） → 右侧主/次操作按钮 → 下方单行搜索/筛选/排序工具条。

### 5.2 首页焦点与“继续学习”闭环

- 参考 [Clay](https://mobbin.com/sites/sections/0a542688-b817-4346-ba5b-3501650eb8c1)、[Intercom](https://mobbin.com/sites/sections/a97cca39-d727-424a-947b-bb0012b743be) 与 [Canva Learn](https://mobbin.com/screens/d85366a6-602e-42ca-a84e-98a9ab23b9d8)：
  - **未登录访客**：首屏明确单一主行动点（开启实验之旅）与次行动点（体验交互模拟），配真实偏振实验摄影图；图片加载异常时必须回退至暖色光学纹样占位，绝不裸露破损图标与原始 `alt` 文本。
  - **已登录学习者**：提供“继续上次”学习恢复区（最近实验进度、最佳测验表现、未读课题动态），缩短回访路径。
  - **模块网格**：桌面端 3 列、平板 2 列、移动端紧凑排布，首屏不因等大卡片堆叠淹没核心行动点。

### 5.3 实验讲义与交互模拟工作台（`/experiments` · `/demos` · `/devices`）

- 参考 [Magnific Academy](https://mobbin.com/screens/dc3ba845-27ec-4218-a999-90b79c841999)、[Canva Learn](https://mobbin.com/screens/d85366a6-602e-42ca-a84e-98a9ab23b9d8)、[Unity Learn](https://mobbin.com/flows/ff1a2076-46f2-4503-82df-1cd142d136be) 与 [Brilliant](https://mobbin.com/screens/fa56eca9-cb28-4ed8-bc7b-115d4531df04)：
  - **课程目录侧栏**：顶部展示单元完成度（`x / y 已完成` + 细进度条），章节条目使用清晰的三态图标（已完成实心勾 `✓`、当前阅读高亮底色块、未开始空心圆 `○`）。
  - **沉浸式光学实验书（`/demos` `public/optics-book/`）**：目录页使用静态封面缩略图（避免列表页并发启动 WebGL），点击“翻开实验书”主按钮后进入全屏实验书运行时。
  - **探究式模拟交互**：模拟视口配简短“观察任务”提示、目标参数引导与即时验证反馈；页面底部固定提供 `上一个 / 下一个实验` 连贯导航与“标记为已完成”动作。

### 5.4 随堂测验与练习反馈（`/quiz`）

- 参考 [Uxcel](https://mobbin.com/screens/6afe237b-00ba-4b25-a2cc-897383f7cd26) 与 [Codecademy](https://mobbin.com/screens/063c0c49-a79c-46e6-afff-8c182451d8d7)：
  - 顶部采用细长进度条配合等宽题号/计时器，主内容区居中收敛（`max-w-2xl`）。
  - 选项采用全宽 `1px` 细线行卡（高度 `≥48px`，支持键盘快捷键或清晰选中边框）。
  - 练习与解析态直接在所选选项下方内联展开物理原理解析，并用语义色区分正确项与误选项；结算页顶部以三枚等宽指标卡（`得分` · `正确率` · `用时`）领起逐题复盘，色彩统一归入暖纸语义令牌。

### 5.5 虚拟课题组与议题详情（`/lab/*`）

- 参考 [Plane](https://mobbin.com/screens/13debcf7-d152-48ad-b347-a529fcdfa397) 与 [Linear](https://mobbin.com/screens/2e6c00de-40a7-455d-875f-0d8cb27c8270)：
  - **公开课题探索（`/lab/explore`）**：单行工具条整合搜索框、状态筛选胶囊（`全部 · 招募中 · 待评审`）与排序下拉；课题卡展示封面/光学纹样、等宽编号 `#N`、课题名称、组长身份、叠放成员头像、统计计数与最近更新日期。
  - **议题详情多栏契约（`/lab/projects/:projectId`）**：
    - `< 768px`：单列纵向堆叠，协作信息置于正文上方。
    - `768px`–`< 1280px`：主内容列 + 右侧 `20rem` 成员/属性栏；嵌套子栏在此宽度区间展开为横向三列带（`md:max-xl:grid-cols-3`），严禁在 `lg`（`1024px`）过早拆出窄子列挤压正文。
    - `≥ 1280px`（`xl`）：主内容区方可拆分为正文列 + `18rem` 议题属性侧栏，确保中文正文始终维持舒适行宽。
  - **状态与身份表达**：课题状态一律采用“**圆点 + 文字**”（`.research-status`），不使用刺眼的实心彩色药丸；讨论区明确标注 `组长` / `成员` / `教师` 角色徽标；跨议题引用统一以 `#<编号>` 存储、在前端渲染为按查看者权限解析的引用芯片（Reference Chip）与反向引用（Backlink）列表。

### 5.6 成果展示、收件箱与学习热度分析（`/gallery` · `/inbox` · `/pulse` · `/admin/activity`）

- **成果画廊（`/gallery`）** — 参考 [Contra](https://mobbin.com/screens/6706fa98-108b-4103-b7ac-f156a50e7371)：
  - 图标引导的分类页签（全部成果、PPT、海报、项目、创意作品），统一 `24px` 网格节奏；每张卡片仅展示一处浏览量计数，作者与统计字号 `≥12px`，缺失封面时生成契合分类色调的暖色版式封面而非冷灰占位块。
- **通知收件箱（`/inbox`）** — 参考 [Plane Inbox](https://mobbin.com/screens/4aa68ed9-38f3-40e9-927c-31442d866f99)：
  - 具备完整 `role="tab"` / `aria-selected` 语义的筛选切换（未读计数 / 全部）、一键“全部标为已读”、按“新的 / 更早”分组以及行内直达动作（如“查看议题”“处理申请”）。
- **学习热度与管理端分析（`/pulse` · `/admin/activity`）** — 参考 [Mintlify Analytics](https://mobbin.com/screens/8f6b45d8-9665-4c24-8463-e44cb421d80c)：
  - 追求高数据墨水比：左上角时间窗口切换 → 顶部等高细线 KPI 摘要带（大号 `tabular-nums` 数值 + 环比变化提示） → 单一核心趋势图 → 热门页面/活跃度水平条形榜；公开榜单严格展示匿名编号（`学员 #XXXXXX`），保护学习者隐私。

---

## 6. 交互状态、无障碍与文案准则

1. **异步四态严格互斥**：
   - `加载中（Loading）`：优先使用与真实布局同构的轻量骨架屏（Skeleton，带 `aria-busy="true"` 与 `motion-reduce` 兼容），避免整页空白仅转圈。
   - `错误态（Error）`：展示面向师生的友好中文说明与“重试”按钮，**必须取代空状态而非叠加在空状态上方**；接口地址、环境变量提示仅输出至开发环境或控制台，绝不直接暴露给普通用户。
   - `空状态（Empty）`：简洁线框图形/图标 + 一句明确标题 + 一句引导说明 + 单个主操作按钮（服务不可用时隐藏新建入口）。
   - `操作反馈`：资料保存、成员变更、申请处理等写操作必须给出明确的成功或失败轻量提示，不能静默无响应。
2. **触控与键盘可达性**：
   - 所有主次按钮、输入框、筛选胶囊与分页控件最小可点击热区为 **`44px × 44px`**。
   - 弹窗统一具备 `role="dialog"` / `role="alertdialog"`、`aria-modal="true"`、初始焦点落点（危险确认弹窗默认聚焦“取消”）与关闭后焦点归还。
3. **领域词汇与中文文案**：
   - 严格对齐 [`GLOSSARY.md`](./GLOSSARY.md) 术语：统一使用“**议题**”“**组长**”（避免“创建者/负责人”混用）、“**学习者**”；全站产品名称统一写作 **PolariScope**。

---

## 7. 明确禁止的设计反模式（Anti-Patterns）

为保持平台现代、克制、专业的学术与产品美感，以下做法在代码审查与设计验收中一律视为违规：

- **禁止赛博霓虹与廉价发光**：禁止黑色半透明毛玻璃配青/紫霓虹描边、发光文字阴影（`text-shadow` 发光）或高饱和彩色大阴影。
- **禁止渐变艺术字**：禁止在标题或数字上使用 `bg-gradient-to-r bg-clip-text text-transparent`。
- **禁止照搬外部营销模板套话**：禁止引入与偏振光学平台无关的 3D 黏土吉祥物插画、B2B SaaS 定价档位卡（Pricing Tier）或 CRM 营销漏斗术语。
- **禁止多层卡片套娃**：禁止在描边卡片内继续嵌套多层带边框和阴影的子卡片。
- **禁止中英混杂残余与 Emoji 泛滥**：禁止在面向用户的中文卡片中遗留 `"{n} views"` 等未本地化碎片，禁止在界面标题、按钮或技术文档小节标题中堆砌装饰性 Emoji。
- **禁止低于 `12px` 的微缩字号**：禁止使用 `text-[9px]`、`text-[10px]`、`text-[11px]` 压缩次要信息。
