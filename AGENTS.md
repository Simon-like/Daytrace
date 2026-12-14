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

## 3. 工程规范与 Git 自动化铁律

- **分支与工作区守卫**：
  - 所有开发与定时任务统一在 `dev` 分支执行，每次开工前必须先确认 `git branch --show-current` 为 `dev` 并检查 `git status`。
  - **严禁**直接提交或推送到 `main`，**严禁**修改 `archive/v1-legacy`，**严禁**新建临时 `agent/*` 分支或 worktree。
  - **严禁**执行破坏性 Git 命令（`git reset --hard`、`git push --force`、`git clean -fdx`）；若发现上次中断留下的未提交改动，先审查再决定续做或修复。
- **单应用与设计对齐约束**：
  - 所有前端页面与服务端逻辑收敛在单个 Next.js 应用内（`src/app/` + `src/components/` + `src/server/`），不另起独立 H5 应用或独立 NestJS 服务。
  - 所有 UI 控件必须复用 `src/components/ui/` 下对齐 Sunny Pop 风格的 shadcn/ui（Radix 无头原语 + Tailwind CSS + CVA）组件，禁止在页面里散落不一致的硬编码样式。
  - TypeScript 严格模式（禁止无理由 `any` / `@ts-ignore`）；核心服务端逻辑与安全边界必须配单测。
- **提交前质量门禁（缺一不可）**：
  - 每次实质改动提交前必须顺序跑通：`pnpm lint && pnpm typecheck && pnpm test && pnpm build`（若尚未初始化工程则先完成初始化再校验）。
  - 门禁失败时**禁止提交**，须修复至全绿，或在 `docs/PLAN.md` 进度区记录阻塞原因后退出。
- **Git 自动化提交与推送规范**：
  - 使用 Conventional Commits：`feat(m1): ...`、`fix(ui): ...`、`test(content): ...`、`refactor(server): ...`、`docs(plan): ...`、`chore(setup): ...`。
  - 按功能边界原子提交（每次定时执行完成 1–2 个清晰子切片即提交，不把半成品或无关改动混在一个 commit）。
  - 提交前核对 `git diff --cached --name-only`，严禁将 `.env*`、`content/private/**`（除 `.gitkeep`）、`.next/`、`node_modules/` 纳入暂存区。
  - 本地提交通过门禁后尝试 `git push origin dev`；若无远端认证权限则保留本地干净提交，并在 `docs/PLAN.md` 注明“已本地提交，待手动 push”。
- **定时任务接力约定**：
  - 每次执行结束必须更新 `docs/PLAN.md` 底部的「定时任务接力状态」，写明当前里程碑、已完成子项、最新 commit SHA、门禁结果与下一轮唯一优先切片。
- **安全与私密红线**：
  - `visibility` 缺省强制按 `private` 处理，绝不自动公开。
  - 真实私密内容（`content/private/**`）与凭据（`.env*`）严禁进入 Git、公开构建产物、公开搜索索引、RSS 或 sitemap。
  - 私密保护必须在 `src/server/` 服务端强制执行，绝不靠前端隐藏。
  - Chromium 模拟视口不能冒充真实 iPhone Safari 验收。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
