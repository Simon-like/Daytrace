# M2 Codex 执行任务单：Markdown 阅读体验 + 归档时间线 + ⌘K 全局中文检索

> **角色**：本文档由 Antigravity 输出，供 Codex 直接执行编码、自测与 Review。  
> **前置必读**：`AGENTS.md`、`docs/PRD.md`、`docs/DESIGN.md`、`docs/CONTENT-GUIDE.md`。  
> **分支与环境**：在 `dev` 分支开发；所有 `pnpm` 命令须使用 Node 24（`env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm ...`）。

---

## 1. 任务目标（M2 范围，建议拆 3 个原子 commit 推进）

1. **切片 2.1 · 服务端 Unified + Shiki Markdown 渲染与文章阅读页 (`/posts/[id]`)**
   - 把 Markdown 解析、GFM、标题锚点、目录提取、自定义 Callout 与 Shiki 代码高亮全部放在服务端 `src/server/content/markdown.ts`，绝不向客户端下发庞大 Markdown/语法高亮解析器。
   - 完整实现三端文章阅读页（Desktop 8:4 右侧 Sticky 目录 / iPad 右上角侧滑 `Sheet` 目录 / iPhone 底部 `Sheet` 目录）、纯代码一键复制、宽代码/宽表格局部横滑、图片灯箱放大、「后来补充」与关联记录。
2. **切片 2.2 · 归档时间线页 (`/archive`)**
   - 从 `src/app/[section]/page.tsx` 移除 `archive` 占位项，新建真正的 `src/app/archive/page.tsx`。
   - 按年份倒序分组，支持分类（`tech` / `life` / `reflection`）与标签（`tag`）URL Query 同步筛选（例如 `/archive?category=tech&tag=微前端`）、一键清除、刷新与浏览器后退完全可复现。
3. **切片 2.3 · 全局 `⌘K` 中文极速检索 (`src/server/search/` + `/api/search` + `CommandSearch`)**
   - 替换 `TopNav` 里当前的“M2 上线全局检索”占位弹窗，接入真实可用的 `⌘K` 检索。
   - 公开搜索索引严格只包含 `visibility === "public" && status === "published"` 的记录，绝不混入私密/草稿；支持中文词与英文技术词，标题命中权重 > 标签 > 正文，返回安全的命中摘要片段。

> **M2 不做**：主人登录鉴权、私密正文/私密图片路由、RSS/sitemap/OG 图（这些归属 M3 / M4）。

---

## 2. 推荐新增依赖

- Markdown 服务端管线：`unified`、`remark-parse`、`remark-gfm`、`remark-rehype`、`rehype-stringify`、`rehype-sanitize`（或严格安全的 HAST 消毒，禁止任意脚本与危险 `javascript:` 链接）、`shiki`、`github-slugger`。
- 搜索弹窗：`cmdk`（或基于现有 `src/components/ui/dialog.tsx` + `input.tsx` 构建轻量无障碍命令面板，保证键盘 `↑/↓/Enter/Esc` 完整可用）。

---

## 3. 各切片详细契约

### 切片 2.1：Markdown 管线与文章阅读页 (`/posts/[id]`)

1. **服务端渲染模块 (`src/server/content/markdown.ts`)**：
   - 输入 `PublicPost` 的 `body`，输出：
     - `html: string`（安全消毒后的 HTML；代码块由 Shiki 在服务端高亮，外层带 `data-code-block` 与 `data-lang` 标记，保留纯文本便于前端复制且不含行号）。
     - `toc: Array<{ id: string; text: string; depth: 2 | 3 }>`（自动为 `h2`/`h3` 生成稳定中文/英文锚点 ID）。
   - 支持 `docs/CONTENT-GUIDE.md` 约定的 Callout 语法（服务端转换为带语义 `data-callout="tip|revision|note"` 与可选日期标题的结构，视觉对齐 `src/components/ui/callout.tsx`）：
     - `> [!TIP]` → 天蓝小贴士
     - `> [!REVISION 2026-11-05]` → 黄油黄「✏️ 后来补充」
     - `> [!NOTE]` → 薄荷绿轻注记
   - 宽表格外层自动包裹可横向滚动容器（`.table-scroll`），不撑破 390px 移动端宽度。
   - 绝对禁止执行内联 `<script>` 或危险链接协议（`javascript:`、`data:text/html`）。

2. **阅读页与交互组件 (`src/app/posts/[id]/page.tsx` + `src/components/blog/`)**：
   - **视觉收敛**：遵循 `docs/DESIGN.md` 动静分离原则——阅读正文列采用干净的 `max-w-[66ch]` 纸面，行高 `1.85`，iPhone `16px`，Desktop `15.5px–16px`。
   - **三端目录 (`PostToc`)**：
     - Desktop (`lg:grid-cols-12`)：左 `col-span-8` 正文，右 `col-span-4` `sticky top-6` 目录卡片 + 关联记录卡（若文章 `related` 字段命中公开文章则展示链接，绝不展示私密关联）。
     - iPad (`md:` 到 `< lg:`)：顶部右侧 `📑 目录` 按钮打开 `Sheet side="right"`。
     - iPhone (`< md:`)：顶部右侧 `📑 目录` 按钮打开 `Sheet side="bottom"`。
     - 点击目录项后平滑定位（尊重 `prefers-reduced-motion`）且不被顶栏遮挡（`scroll-mt-24`），抽屉自动关闭。
   - **阅读增强（轻量客户端组件 `ArticleEnhancer`）**：
     - 代码块顶部栏显示语言标签与「复制代码」按钮，复制**纯代码文本**（不含语言名或按钮字样），成功/失败给出清晰短暂状态反馈。
     - 正文图片点击打开 Sunny Pop `Dialog` 灯箱放大查看，支持 `Esc` 与关闭按钮并恢复焦点。
   - **Frontmatter `revisions` 展示**：若文章 Frontmatter 中有 `revisions`，在正文末尾用 `src/components/ui/callout.tsx` (`variant="revision"`) 逐条展示日期与补充说明。
   - **样本扩充**：在 `content/fixtures/` 中扩充至少 1 篇技术样本，覆盖多级标题（h2/h3）、围栏代码块（含 120+ 列长行）、宽 GFM 表格（6+ 列）、`> [!TIP]` 与 `> [!REVISION ...]`、`related` 字段，便于真实验证。

### 切片 2.2：归档时间线页 (`/archive`)

1. 从 `src/app/[section]/page.tsx` 移除 `archive`，新建 `src/app/archive/page.tsx`（Server Component 读取 `searchParams`：`category`、`tag`）。
2. 页面布局：
   - 顶部轻量标题 + 总篇数统计。
   - 分类筛选胶囊（复用 `Button` / `Badge` 或 `Tabs`，点击更新 URL Query）+ 热门标签折叠/展开区（选中标签高亮，支持「清除筛选」）。
   - 按年份（如 `2026`）分组展示文章列表，复用 `PostCard` 或统一时间线行样式；三端无横向溢出。
   - 筛选无结果时给出友好的 Sunny Pop 空态卡片 + 一键重置按钮。

### 切片 2.3：全局 `⌘K` 中文检索 (`src/server/search/` + `/api/search` + `CommandSearch`)

1. **服务端搜索模块 (`src/server/search/public-search.ts`)**：
   - 基于 `getPublicPosts()` 构建公开搜索能力（**严格排除私密与草稿**）。
   - 支持中文短语与英文技术词（大小写不敏感、多关键词空格分词），按权重排序：**标题命中 > 标签命中 > 摘要/正文命中**，同分按日期倒序。
   - 返回 `{ id, title, category, date, tags, snippet }`，摘要片段做纯文本截断，避免 XSS。
2. **API 路由 (`src/app/api/search/route.ts`)**：
   - `GET /api/search?q=<keyword>` 返回 JSON `{ query, results }`；空查询返回最新公开推荐（最多 6 条）；设置合理安全响应头。
3. **前端弹窗 (`src/components/blog/command-search.tsx`) 接入 `TopNav`**：
   - 替换 `TopNav` 中现有的占位 `Dialog`，保留全局 `⌘K` / `Ctrl+K` 快捷键。
   - 输入防抖请求 `/api/search`，支持加载态、空结果提示、失败重试提示、键盘 `↑/↓` 切换高亮、`Enter` 跳转 `/posts/[id]` 并关闭弹窗、`Esc` 关闭。

---

## 4. 必写单测与验收门禁

1. **新增单测（位于 `tests/unit/`）**：
   - `markdown.test.ts`：验证 GFM 表格包裹、Shiki 高亮输出、`h2`/`h3` TOC 提取、`[!TIP]`/`[!REVISION]` Callout 解析、XSS `<script>` 与 `javascript:` 链接消毒。
   - `public-search.test.ts`：验证中文词（如“番茄”“缓存”“微前端”）与英文词检索、标题 > 标签 > 正文排序权重、以及**私密与草稿记录绝不出现在搜索结果中**。
2. **全量质量门禁（全部必须 0 error 通过）**：
   - `env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm lint`
   - `env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm typecheck`
   - `env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm test`
   - `env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm build`
3. **Git 提交与接力**：
   - 按 3 个切片分别做 Conventional Commits 原子提交（如 `feat(m2): add unified shiki markdown reader and post page`、`feat(m2): build archive timeline with category and tag filters`、`feat(m2): add public search api and command palette`），更新 `docs/PLAN.md` 接力状态并推送 `origin/dev`。
