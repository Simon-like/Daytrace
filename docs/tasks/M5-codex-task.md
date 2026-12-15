# M5 Codex 执行任务单：内容引擎 2.0（跨请求索引缓存 + 双隔离中文分词检索）+ 配置内容化 (`site.md`)

> **角色**：本文档由 Antigravity 输出，供 Codex 及定时自动化任务执行编码、测试与 Review。  
> **前置必读**：`AGENTS.md`、`docs/PRD.md`（v2.1 二期规划）、`docs/DESIGN.md`、`docs/CONTENT-GUIDE.md`（含第 4 节 `site.md` 协议）。  
> **分支与环境**：在 `dev` 分支开发；所有 `pnpm` 命令须使用 Node 24（`env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm ...`）。

---

## 1. 任务目标（M5 范围，拆 3 个原子切片推进）

1. **切片 5.1 · 服务端跨请求内容索引缓存 + 增量失效 + Markdown/Shiki 渲染缓存**
   - 改造 `src/server/content/loader.ts`（可拆出 `src/server/content/cache.ts`）：将当前仅限单次请求的 `React.cache` 升级为**跨请求服务端内存快照缓存**，按 `realpath(contentRoot)` 与作用域（`public` / `owner`）分别缓存。
   - **增量失效机制**：基于内容目录内 `index.md` 列表的轻量指纹（排序后的相对路径 + `mtimeMs` + `size`）判断是否失效；文件未变更时直接命中内存快照，避免重复 `readFile` 与 YAML 解析；文件新增、修改或删除（含 Docker 只读挂载卷更新）时在下一次请求自动刷新。
   - **Markdown/Shiki 渲染缓存**：在 `src/server/content/markdown.ts` 中为 `renderMarkdown()` 增加有界缓存（如最大 256 条 LRU/FIFO Map，键为 `postId` + 正文 SHA-256 摘要），避免重复阅读同一文章时反复触发 Unified + Shiki 编译。
   - **安全红线**：
     - `public` 缓存快照严禁扫描、读取或暂存 `content/private/**` 及任何非 `visibility: public && status: published` 文章；
     - `owner` 缓存快照必须与 `public` 物理分桶存储，且仅在 `hasOwnerSession()` 通过时才允许访问；
     - 提供仅测试可用的缓存清理辅助或确保临时目录 `CONTENT_ROOT` 彼此完全隔离，不影响现有测试稳定性。
   - 补齐单测与安全测试：验证同目录连续读取命中缓存、文件修改/增删触发自动刷新、Markdown 渲染缓存命中与变更失效，以及 `owner` 预热缓存后匿名请求绝不泄露任何私密/草稿记录。

2. **切片 5.2 · 双隔离中文检索引擎升级（预计算索引 + `Intl.Segmenter` 中文分词 + 高亮片段）**
   - 升级 `src/server/search/`（保留 `searchPosts` / `searchPublicPosts` / `queryPublicSearch` 既有导出兼容，可新增 `src/server/search/search-index.ts`）：
     - 随 M5 内容快照同步预计算两份物理隔离的检索文档缓存（公开检索索引与主人检索索引），避免每次按键搜索都重新对全部文章执行 `stripMarkdown()`。
     - 引入 Node 24 内置 `Intl.Segmenter("zh-CN", { granularity: "word" })` 实现中文与中英混排分词（无需新增重型第三方分词依赖）：支持无空格连续中文多词检索（如“手冲咖啡温度”命中“手冲”+“咖啡”+“温度”），保留完整短语加权与字段权重（标题 > 标签 > 摘要 > 正文）。
     - 在 `SearchResultItem` 中扩展安全的命中词数组（如 `matchedTerms: string[]`，保持原有 `id`/`title`/`category`/`date`/`tags`/`snippet` 字段向后兼容），在 `src/components/blog/command-search.tsx` 中用纯 React 文本切分渲染 Sunny Pop 风格的 `<mark className="rounded bg-pop-yellow px-0.5 text-ink">` 命中高亮（**严禁使用 `dangerouslySetInnerHTML`**）。
   - 补齐单测与安全测试（`tests/unit/public-search.test.ts`、`tests/security/privacy-isolation.test.ts`）：覆盖中文连续词分词命中、中英混排相关性排序、特殊字符/HTML 标签输入防 XSS，以及公开索引与主人索引严格隔离。

3. **切片 5.3 · 配置内容化（`CONTENT_ROOT/site.md`）+ 校验闭环与页面接入**
   - 新增 `src/server/content/site-profile.ts`：读取可选文件 `<CONTENT_ROOT>/site.md`（复用 `readFrontmatter` + `zod` 严格校验，遵循 `docs/CONTENT-GUIDE.md` 第 4 节 Schema），支持部分字段覆写并安全回退至 `src/lib/site-config.ts` 默认值；`about.githubUrl` 仅允许无凭据的 `http://` 或 `https://` 链接。
   - 将 `site.md` 纳入 5.1 的轻量 `mtime`/指纹缓存，实现修改 `site.md` 后运行时自动生效，无需重建代码。
   - 接入页面与分享元数据：
     - `src/app/page.tsx` 与 `src/components/blog/bento-hero.tsx` 改为消费服务端加载的 `siteProfile`；
     - `src/app/about/page.tsx` 改为服务端动态读取 `siteProfile`（使用 `await connection()`，确保容器挂载更新即时生效）；
     - `src/server/share/metadata.ts` 与 `src/server/share/share-card.tsx` 首页标题/描述支持读取 `siteProfile`（保持默认值兜底）。
   - 扩展 `src/server/content/validator.ts`（`pnpm content:validate`）：当 `<CONTENT_ROOT>/site.md` 存在时执行 Schema 与链接校验（错误精准定位到 `site.md`）；不存在时 0 错误 0 警告。
   - 在 `content/public/site.md` 添加一份已通过校验的初始公开站点配置（`content/fixtures/` 保持无 `site.md` 以持续覆盖默认回退路径）。
   - 补齐单测：覆盖无 `site.md` 默认回退、部分字段覆写、非法 `githubUrl`（如 `javascript:`）与非法 Schema 拦截、以及 `validateContent` 对 `site.md` 的正负向校验。

---

## 2. 验收与提交要求

- 按切片 5.1 / 5.2 / 5.3 分别做 Conventional Commits 原子提交（如 `feat(m5): add cross-request content index and markdown caches`），每轮聚焦 1–2 个切片，跑通全量门禁（`pnpm lint && pnpm typecheck && pnpm test && pnpm content:validate && CONTENT_ROOT=./content/public pnpm content:validate && pnpm build`）后更新 `docs/PLAN.md` 接力状态并推送 `origin/dev`。
- UI 改动必须严格复用 `src/components/ui/` 与 Sunny Pop Token，保持 Desktop / iPad / iPhone 三端无横向溢出。
- M5 全部 3 个切片完成后，按「里程碑封板守卫」更新 `docs/PLAN.md` 并等待下发 `M6-codex-task.md`。
