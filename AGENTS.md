# PolariScope

交互式偏振光学习与科研平台。

## Engineering

- 前端：React、TypeScript、Vite、Tailwind CSS、Three.js。修改界面前阅读 `DESIGN.md`。
- 后端：Express、TypeScript、MongoDB。
- 沿用所在模块的代码风格与组织方式。

## Workflow

按需使用 Matt Pocock Skills，简单任务直接处理：

- 需求澄清：`grill-with-docs`；编写规格：`to-spec`；拆分任务：`to-tickets`。
- 任务分类：`triage`；功能实现：`implement`、`tdd`；故障排查：`diagnosing-bugs`。
- 架构优化：`improve-codebase-architecture`；领域建模：`domain-modeling`。
- 代码审查：`code-review`；工作交接：`handoff`。

## Verification

在仓库根目录按修改范围执行检查：

- 前端：`pnpm typecheck`、`pnpm test:run`。
- 后端：`pnpm typecheck:api`、`npm --prefix server run test:run`。
- 代码检查：`pnpm lint`。

## Agent skills

### Issue tracker

使用 GitHub Issues 管理需求与任务。详见 `docs/agents/issue-tracker.md`。

### Triage labels

使用 Matt Pocock 默认的五种任务状态标签。详见 `docs/agents/triage-labels.md`。

### Domain docs

采用单上下文领域模型，使用根目录的 `GLOSSARY.md` 和 `docs/adr/`。详见 `docs/agents/domain.md`。
