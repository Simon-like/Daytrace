# M1 Codex 执行任务单：纯净单应用骨架 + Sunny Pop × shadcn 组件库 + 01+02 首页三端

> **角色**：本文档由 Antigravity 输出，供 Codex 直接执行编码、自测与 Review。  
> **前置必读**：`AGENTS.md`、`docs/PRD.md`、`docs/DESIGN.md`、`docs/CONTENT-GUIDE.md`。  
> **分支**：直接在当前 `dev` 分支开发并按边界提交。

---

## 1. 任务目标（M1 范围）

1. 初始化全新的 **单 Next.js (App Router) + TypeScript (strict) + Tailwind CSS v4** 工程（不使用 monorepo、不引入 NestJS 或独立 H5 应用）。
2. 在 `src/components/ui/` 实现对齐 **Sunny Pop（轻盈贴纸）** 审美的 **shadcn/ui 无头组件库**，并构建 `/design` 内部组件样板页。
3. 实现服务端内容读取基础层 `src/server/content/`（读取 `CONTENT_ROOT`，默认 `./content/fixtures`），严格过滤掉 `visibility !== "public"` 与 `status !== "published"` 的记录。
4. 在 `content/fixtures/` 创建 6 篇高质量合成演示样本（涵盖 `tech` / `life` / `reflection`，含 1 篇 `pinned: true`、1 篇带 `revisions`、1 篇 `visibility: "private"` 用于验证公开隔离）。
5. 实现 **01+02 融合版首页 (`/`)**，严格对齐 **Desktop (`>= 1024px`) / iPad (`768px–1023px`) / iPhone (`< 768px`)** 三端响应式规范。

> **M1 不做**：完整 Markdown 详情页正文渲染、⌘K 搜索弹窗内容、主人登录鉴权、RSS/OG（这些归属 M2–M4；首页文章卡片点击可先跳到 `/posts/[id]` 占位详情页，展示标题与“M2 实现完整阅读页”轻提示即可，确保无 404 死链）。

---

## 2. 技术栈与依赖要求

- Node.js `24.18.0` / pnpm `11.23.0`（沿用根目录 `.nvmrc` / `.node-version`）。
- 核心依赖：
  - `next` (App Router, latest 15/16 stable), `react`, `react-dom`
  - `tailwindcss` (v4), `@tailwindcss/postcss`
  - `@radix-ui/react-slot`, `@radix-ui/react-tabs`, `@radix-ui/react-dialog`
  - `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`
  - `gray-matter`, `zod`
- 开发与校验依赖：
  - `typescript`, `@types/node`, `@types/react`, `@types/react-dom`
  - `eslint` / `eslint-config-next`（或 `oxlint`，确保 `pnpm lint` 可稳定运行）
  - `vitest`（用于单测 `pnpm test`）
- `package.json` 必须提供以下脚本：
  - `dev`: `next dev`
  - `build`: `next build`
  - `start`: `next start`
  - `lint`: lint 检查
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run`

---

## 3. 必须交付的目录与模块

### 3.1 设计底座 (`src/app/globals.css` & `src/lib/utils.ts`)
- 定义 `docs/DESIGN.md` 中的全部 CSS 变量（`--bg-canvas: #FFFDF7`、`--bg-surface: #FFFFFF`、`--ink-primary: #18181B`、`--ink-muted: #52525B`、`--pop-blue: #DBEAFE`、`--pop-yellow: #FEF3C7`、`--pop-pink: #FCE7F3`、`--pop-mint: #DCFCE7`、`--pop-lavender: #EDE9FE`）。
- 定义 `.sp-box`、`.sp-box-sm`、`.sp-pill`、`.sp-interactive` 工具类，并完整支持 `@media (prefers-reduced-motion: reduce)` 降级与统一的 `:focus-visible` 焦点环（`2px solid #18181B` + `2px` offset）。
- `src/lib/utils.ts` 提供 `cn(...inputs: ClassValue[])`。

### 3.2 `src/components/ui/` 无头组件库（shadcn 风格）
必须全部使用 TypeScript + CVA + Radix 无头原语封装，零硬编码散落样式：
1. `button.tsx`：`variant`: `ink` | `sticker` | `paper` | `ghost` | `private`; `size`: `sm` | `md` | `icon`; 支持 `asChild` (`@radix-ui/react-slot`)。
2. `badge.tsx`：`variant`: `tech` | `life` | `reflection` | `mint` | `private` | `ink` | `subtle`。
3. `pop-card.tsx`：`tone`: `paper` | `blue` | `yellow` | `pink` | `mint` | `lavender`; `size`: `sm` | `md`; `interactive?: boolean`。
4. `tabs.tsx`：封装 `@radix-ui/react-tabs`，默认呈现 Sunny Pop 白底圆角胶囊容器 + 黑底选中胶囊。
5. `dialog.tsx`：封装 `@radix-ui/react-dialog`，Sunny Pop 描边与投影，支持 `Esc` 关闭。
6. `sheet.tsx`：基于 `@radix-ui/react-dialog`，支持 `side="right"`（iPad 侧滑抽屉）与 `side="bottom"`（iPhone 底部抽屉）。
7. `callout.tsx`：`variant`: `revision`（黄油黄）| `tip`（天蓝）| `note`（薄荷绿），支持可选 `title` 与 `date`。
8. `input.tsx`：Sunny Pop 输入框，带清晰焦点态。

### 3.3 `/design` 组件预览页 (`src/app/design/page.tsx`)
- 集中展示以上 8 个 `src/components/ui/` 组件的全部变体与交互态（含可打开的 `Dialog` 与 `Sheet` 示例），用于 Antigravity 视觉验收。

### 3.4 服务端内容读取基础 (`src/server/content/`)
- `schema.ts`：用 `zod` 严格校验 `docs/CONTENT-GUIDE.md` 中的 Frontmatter 字段；**缺失 `visibility` 时默认解析为 `"private"`**。
- `loader.ts`：扫描 `process.env.CONTENT_ROOT || "./content/fixtures"` 下所有 `**/index.md`，解析元数据并按 `date` 倒序排列；提供 `getPublicPosts()`（严格只返回 `visibility === "public" && status === "published"`）与 `getPublicPostById(id)`。
- 编写单测 `tests/unit/content-loader.test.ts` 验证：
  1. 缺失 `visibility` 的记录不会出现在 `getPublicPosts()` 中；
  2. `visibility: "private"` 与 `status: "draft"` 不会出现在 `getPublicPosts()` 中；
  3. 日期倒序与 `pinned` 读取正确。

### 3.5 01+02 融合版首页 (`src/app/page.tsx` + `src/components/layout/` + `src/components/blog/`)
严格按 `docs/DESIGN.md` 第 4.1 节实现三端响应式布局：
1. **`TopNav`**：
   - Desktop / iPad：黄油黄胶囊 Logo `✨ 有迹 Daytrace` + 中间导航（首页 / 归档 / 关于）+ 右侧 `🔍 搜文章 ⌘K` 触发按钮（M1 可打开占位 Dialog 提示“M2 上线全局检索”）+ `🔒` 淡紫私密入口按钮。
   - iPhone (`< 768px`)：精简 `✨ 有迹` Logo + `🔍 搜索` + `🔒` + 菜单按钮（点击打开底部 `Sheet` 导航抽屉）。**禁止底部 5 键 Tab 栏**，所有可点击元素触控热区 ≥ 44×44px。
2. **`BentoHero`**（配置抽离到 `src/lib/site-config.ts`，方便主人随时修改文案）：
   - Desktop / iPad (`md:grid-cols-12`)：左 7 栏天蓝欢迎卡 + 右 5 栏（上方黄油黄 `NOW · 最近在忙` 宽卡 + 下方樱花粉 `最近在听` & 薄荷绿 `厨房最新` 并排 2 小卡）。
   - iPhone：欢迎卡居上，下方 2 列并排紧凑状态卡。
3. **`SpotlightCard`**：
   - 自动读取最新一篇 `pinned: true` 的公开文章渲染黄油黄焦点置顶卡；若无置顶文章则不渲染。
4. **`PostFeed`（客户端交互筛选）**：
   - 使用 `src/components/ui/tabs.tsx` 实现「全部 / 技术 / 生活 / 随想」即时筛选 + 右侧篇数统计。
   - 响应式布局：**iPhone 单列 → iPad (`md:grid-cols-2`) 双列卡片墙 → Desktop (`lg:grid-cols-1`) 清爽单列水平卡片流**。
   - 每张文章卡展示分类胶囊、可选 `✏️ 有补充` 轻标识、标题、摘要、日期与估算阅读时长。

---

## 4. 验收与提交要求

Codex 完成开发后，必须逐项执行并确认全部通过：
1. `pnpm lint` — 0 error
2. `pnpm typecheck` — 0 error
3. `pnpm test` — 全部单测通过（含私密隔离单测）
4. `pnpm build` — Next.js 生产构建成功
5. 检查 `git status`，确保没有误提交 `.env*`、`.next/` 或临时文件，按清晰边界提交到 `dev` 分支（例如：初始化工程与组件库 → 内容层与演示样本 → 01+02 首页实现）。

完成后汇报修改文件清单、验证命令结果，交给 Antigravity 进行三端（1280px / 820px / 390px）浏览器视觉验收。
