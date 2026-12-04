# Daytrace v2 · Antigravity & Codex 协作入口

本仓库已进入 **v2 轻量化重构**（单 Next.js App Router + Tailwind CSS + shadcn/ui + Unified Markdown）。老版本 v1 完整保留在 `archive/v1-legacy` 分支，不再维护。

## 1. 角色分工

- **Antigravity（方案 / 审美 / 验收）**：维护 `docs/PRD.md`、`docs/DESIGN.md`、`docs/PLAN.md` 与 `docs/tasks/*.md`；负责视觉与三端交互验收，不越权修改未确认的产品范围。
- **Codex（编码 / 测试 / Review）**：严格按 `docs/tasks/<M*-codex-task.md>` 执行实现、补齐单测/安全测试/E2E、运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build` 并做 Code Review。

## 2. 接手必读（共 4 份活文档，禁止新增冗余台账）

1. [产品需求 PRD](docs/PRD.md)：产品范围、三类内容、私密隔离边界与不做清单。
2. [视觉与组件规范 DESIGN](docs/DESIGN.md)：Sunny Pop 设计 Token、Desktop / iPad / iPhone 三端断点与 `src/components/ui/` shadcn 组件契约。
3. [重构排期 PLAN](docs/PLAN.md)：M1–M4 里程碑与退出门槛。
4. [内容协议 CONTENT-GUIDE](docs/CONTENT-GUIDE.md)：Markdown 目录与 Frontmatter 规范。
5. 当前执行任务单：`docs/tasks/` 下对应里程碑的 `*-codex-task.md`。

## 3. 工程与 Git 铁律

- **分支策略**：日常开发统一在 `dev` 提交；`main` 仅在阶段验收通过后由用户明确触发 `dev → main` 合并。不再创建临时 `agent/*` 分支或 worktree。
- **单应用约束**：所有前端页面与服务端逻辑收敛在单个 Next.js 应用内（`src/app/` + `src/components/` + `src/server/`），不另起独立 H5 应用或独立 NestJS 服务。
- **设计对齐**：所有 UI 控件必须复用 `src/components/ui/` 下对齐 Sunny Pop 风格的 shadcn/ui（Radix 无头原语 + Tailwind CSS + CVA）组件，禁止在页面里散落不一致的硬编码样式。
- **安全与私密红线**：
  - `visibility` 缺省强制按 `private` 处理，绝不自动公开。
  - 真实私密内容（`content/private/**`）与凭据（`.env*`）严禁进入 Git、公开构建产物、公开搜索索引、RSS 或 sitemap。
  - 私密保护必须在 `src/server/` 服务端强制执行，绝不靠前端隐藏。
- **诚实验收**：每轮实质改动必须跑通 `pnpm lint && pnpm typecheck && pnpm build`（以及对应单测/E2E）并按功能边界原子提交；Chromium 模拟视口不能冒充真实 iPhone Safari 验收。
