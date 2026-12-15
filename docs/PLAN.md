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

- **当前活跃里程碑**：`M5`（[M5-codex-task.md](tasks/M5-codex-task.md)），二期已正式开启（M4 已默认验收通过）。
- **当前阶段状态**：二期规划（M5–M7）已写入 `docs/PRD.md`、`docs/CONTENT-GUIDE.md`、`docs/PLAN.md`，并已下发 `docs/tasks/M5-codex-task.md`（拆分为 5.1 / 5.2 / 5.3 三个原子切片）；M5 编码尚未开始。
- **最新实现提交**：`356c0e9` / `da557dd`（M4 终态，`dev`）。
- **门禁结果**：使用 Node.js 24.18.0，顺序通过 `pnpm lint && pnpm typecheck && pnpm test && pnpm content:validate && CONTENT_ROOT=./content/public pnpm content:validate && pnpm build`，共 11 个测试文件 45 项测试全绿，7 篇 `content/fixtures` 样本与 3 篇 `content/public` 公开文章均 0 错误 0 提示。
- **下一轮唯一优先动作**：执行 [M5-codex-task.md](tasks/M5-codex-task.md) **切片 5.1（服务端跨请求内容索引缓存 + 增量失效 + Markdown/Shiki 渲染缓存）**，补齐缓存命中、增量失效与公私双缓存隔离单测并过门禁提交。
- **已知阻塞**：无代码阻塞；上线前真实 iPhone Safari 终验延后至发版合并 `main` 前人工完成。
