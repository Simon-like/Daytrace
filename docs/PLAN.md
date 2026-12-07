# 有迹 · Daytrace v2 重构排期 (PLAN)

> 协作方式：**Antigravity** 输出每期可执行任务单并做三端视觉验收；**Codex** 严格按任务单编码、写测试、跑门禁与 Review。

## 里程碑总览

| 阶段 | 状态 | 核心交付物 | 任务单 |
| --- | --- | --- | --- |
| **M0：定审美与方案** | ✅ 已完成 | 归档 v1 至 `archive/v1-legacy`；定稿 Sunny Pop 视觉 + 01+02 三端蓝图 + v2 活文档 | — |
| **M1：工程骨架 + shadcn 组件库 + 首页三端** | 🟡 已编码待三端视觉验收 | 单 Next.js 工程初始化、`src/components/ui/` 完整 Sunny Pop 组件库 + `/design` 预览页、01+02 首页三端响应式 + `content/fixtures` 演示数据 | [M1-codex-task.md](tasks/M1-codex-task.md) |
| **M2：Markdown 阅读体验 + 归档 + ⌘K 搜索** | 🔄 进行中（2.1 / 2.2 已完成） | Unified + Shiki 服务端渲染、文章详情页（三端目录/代码复制/灯箱/后来补充/关联记录）、归档页、⌘K 全局中文检索 | [M2-codex-task.md](tasks/M2-codex-task.md) |
| **M3：私密空间与内容校验闭环** | ⏳ 待 M2 验收后拆单 | 单主人服务端鉴权（HttpOnly Session）、私密正文/图片/搜索严格隔离、`pnpm content:validate` 校验 CLI 与安全负向测试 | 待 M2 后生成 |
| **M4：分享细节 + 真实内容 + 上线部署** | ⏳ 待 M3 验收后拆单 | 公开 RSS / sitemap / 动态中文 OG 图、关于页/404、导入首批真实 Markdown、真机 Safari 实测与生产部署 | 待 M3 后生成 |

## 统一门禁标准（每期必过）

1. `pnpm lint` 通过（0 error）
2. `pnpm typecheck` 通过（strict TS 0 error）
3. `pnpm test` 通过（单测 + 安全测试）
4. `pnpm build` 生产构建通过
5. Antigravity 浏览器三端实测（Desktop `1280px` / iPad `820px` / iPhone `390px`）视觉与交互验收通过

## 定时任务接力状态（每轮自动更新）

- **当前活跃里程碑**：`M2`（[M2-codex-task.md](tasks/M2-codex-task.md)）
- **当前阶段状态**：已完成 **切片 2.1**（`07aac71`，服务端 Unified + Shiki 渲染、`/posts/[id]` 三端阅读页、三端目录、代码复制、图片灯箱、后来补充与关联记录 + `markdown.test.ts`）与 **切片 2.2**（`8b92cb7`，`/archive` 年份分组时间线与分类/标签 URL Query 筛选 + `archive.test.ts`）；门禁 `lint` / `typecheck` / `test`（3 文件 14 用例）/ `build` 全绿。
- **最近有效提交**：`8b92cb7`（`dev`）
- **下一轮唯一优先动作**：按 `docs/tasks/M2-codex-task.md` 推进 **切片 2.3**（`src/server/search/public-search.ts` 严格排除私密与草稿、`GET /api/search`、`CommandSearch` 接入 `TopNav` 替换占位弹窗、`tests/unit/public-search.test.ts`），跑通全量门禁并提交推送。
- **已知阻塞**：无（注：本机默认 shell 为 Node 20，执行 `pnpm` 必须使用 Node 24：`env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm ...`）
