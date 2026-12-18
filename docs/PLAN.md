# 有迹 · Daytrace v2 重构排期 (PLAN)

> 协作方式：**Antigravity** 输出每期可执行任务单并做三端视觉验收；**Codex** 严格按任务单编码、写测试、跑门禁与 Review。

## 里程碑总览

| 阶段 | 状态 | 核心交付物 | 任务单 |
| --- | --- | --- | --- |
| **M0：定审美与方案** | ✅ 已完成 | 归档 v1 至 `archive/v1-legacy`；定稿 Sunny Pop 视觉 + 01+02 三端蓝图 + v2 活文档 | — |
| **M1：工程骨架 + shadcn 组件库 + 首页三端** | ✅ 已验收（Chromium 三端） | 单 Next.js 工程初始化、`src/components/ui/` 完整 Sunny Pop 组件库 + `/design` 预览页、01+02 首页三端响应式 + `content/fixtures` 演示数据 | [M1-codex-task.md](tasks/M1-codex-task.md) |
| **M2：Markdown 阅读体验 + 归档 + ⌘K 搜索** | ✅ 已验收（Chromium 三端） | Unified + Shiki 服务端渲染、文章详情页（三端目录/代码复制/灯箱/后来补充/关联记录）、归档页、⌘K 全局中文检索 | [M2-codex-task.md](tasks/M2-codex-task.md) |
| **M3：私密空间与内容校验闭环** | ✅ 已验收（安全审计+三端预检） | 单主人服务端鉴权（HttpOnly Session）、私密正文/图片/搜索严格隔离、`pnpm content:validate` 校验 CLI 与安全负向测试 | [M3-codex-task.md](tasks/M3-codex-task.md) |
| **M4：分享细节 + 真实内容 + 上线部署** | ✅ 已验收（小功能默认通过，上线前补真机终验） | 公开 RSS / sitemap / 动态中文 OG 图、关于页/404、单容器部署与备份手册、首批公开 Markdown | [M4-codex-task.md](tasks/M4-codex-task.md) |
| **M5：二期 · 内容引擎 2.0 + 配置内容化** | 🔵 进行中 | 跨请求内容索引与增量失效缓存、Markdown/Shiki 渲染缓存、双隔离中文分词检索引擎、`site.md` 内容驱动配置 | [M5-codex-task.md](tasks/M5-codex-task.md) |
| **M6：二期 · 媒体管线 + 创作者 CLI + 多形态视图** | ⚪ 待下发任务单 | `content:new` 脚手架与断链/孤儿附件巡检、图片优化与防 CLS 管线、生活册 `/life` 与实践对照、轻随想流、阅读字号微调 | 待 M5 验收后生成 |
| **M7：二期 · 私密空间 2.0 + 长期资产与 CI/CD** | ⚪ 待下发任务单 | Passkey（WebAuthn）免密登录、防爆破限流与会话管理、草稿工作台预览、离线静态导出、GitHub Actions CI/CD | 待 M6 验收后生成 |

## 统一门禁标准（每期必过）

1. `pnpm lint` 通过（0 error）
2. `pnpm typecheck` 通过（strict TS 0 error）
3. `pnpm test` 通过（单测 + 安全测试）
4. `pnpm build` 生产构建通过
5. Antigravity 浏览器三端实测（Desktop `1280px` / iPad `820px` / iPhone `390px`）视觉与交互验收通过

## 定时任务接力状态（每轮自动更新）

- **当前活跃里程碑**：`M5`（[M5-codex-task.md](tasks/M5-codex-task.md)），二期进行中。
- **当前阶段状态**：**切片 5.1、5.2 已完成**（切片 5.2 新增 `src/server/search/search-index.ts` 与 `src/components/blog/highlight-text.tsx`，在 `src/server/content/cache.ts` / `loader.ts` 中随 `public`/`owner` 物理隔离快照同步预计算检索索引并增量复用，引入 Node 24 内置 `Intl.Segmenter("zh-CN", { granularity: "word" })` 支持连续中文多词分词、字段加权（标题 > 标签 > 摘要 > 正文）与高密度摘要窗口定位，扩展 `SearchResultItem.matchedTerms` 并在 `src/components/blog/command-search.tsx` 使用纯 React 文本切分渲染 `<mark className="rounded bg-pop-yellow px-0.5 text-ink">` 高亮，补齐分词、缓存复用、XSS 防护与公私索引隔离测试）；待推进切片 5.3。
- **最新实现提交**：`26b3a61`（`feat(m5): upgrade dual-isolated Chinese search engine and highlight rendering`，`dev`）。
- **门禁结果**：使用 Node.js 24.18.0，顺序通过 `pnpm lint && pnpm typecheck && pnpm test && pnpm content:validate && CONTENT_ROOT=./content/public pnpm content:validate && pnpm build`，共 11 个测试文件 54 项测试全绿，7 篇 `content/fixtures` 样本与 3 篇 `content/public` 公开文章均 0 错误 0 提示。
- **下一轮唯一优先动作**：执行 [M5-codex-task.md](tasks/M5-codex-task.md) **切片 5.3（配置内容化 `CONTENT_ROOT/site.md` + 校验闭环与首页/关于页/分享元数据接入）**，补齐 Schema/链接/回退测试并过门禁提交；完成后按里程碑封板守卫更新状态待 Antigravity 验收并下发 `M6-codex-task.md`。
- **已知阻塞**：无代码阻塞；上线前真实 iPhone Safari 终验延后至发版合并 `main` 前人工完成。
