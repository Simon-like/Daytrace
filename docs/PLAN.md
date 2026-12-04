# 有迹 · Daytrace v2 重构排期 (PLAN)

> 协作方式：**Antigravity** 输出每期可执行任务单并做三端视觉验收；**Codex** 严格按任务单编码、写测试、跑门禁与 Review。

## 里程碑总览

| 阶段 | 状态 | 核心交付物 | 任务单 |
| --- | --- | --- | --- |
| **M0：定审美与方案** | ✅ 已完成 | 归档 v1 至 `archive/v1-legacy`；定稿 Sunny Pop 视觉 + 01+02 三端蓝图 + v2 活文档 | — |
| **M1：工程骨架 + shadcn 组件库 + 首页三端** | 🔜 待 Codex 执行 | 单 Next.js 工程初始化、`src/components/ui/` 完整 Sunny Pop 组件库 + `/design` 预览页、01+02 首页三端响应式 + `content/fixtures` 演示数据 | [M1-codex-task.md](tasks/M1-codex-task.md) |
| **M2：Markdown 阅读体验 + 归档 + ⌘K 搜索** | ⏳ 待 M1 验收后拆单 | Unified + Shiki 服务端渲染、文章详情页（三端目录/代码复制/灯箱/后来补充/关联记录）、归档页、⌘K 全局中文检索 | 待 M1 后生成 |
| **M3：私密空间与内容校验闭环** | ⏳ 待 M2 验收后拆单 | 单主人服务端鉴权（HttpOnly Session）、私密正文/图片/搜索严格隔离、`pnpm content:validate` 校验 CLI 与安全负向测试 | 待 M2 后生成 |
| **M4：分享细节 + 真实内容 + 上线部署** | ⏳ 待 M3 验收后拆单 | 公开 RSS / sitemap / 动态中文 OG 图、关于页/404、导入首批真实 Markdown、真机 Safari 实测与生产部署 | 待 M3 后生成 |

## 统一门禁标准（每期必过）

1. `pnpm lint` 通过（0 error）
2. `pnpm typecheck` 通过（strict TS 0 error）
3. `pnpm test` 通过（单测 + 安全测试）
4. `pnpm build` 生产构建通过
5. Antigravity 浏览器三端实测（Desktop `1280px` / iPad `820px` / iPhone `390px`）视觉与交互验收通过

## 定时任务接力状态（每轮自动更新）

- **当前活跃里程碑**：`M1`（[M1-codex-task.md](tasks/M1-codex-task.md)）
- **当前阶段状态**：待启动 M1 切片 1（初始化单 Next.js + Tailwind v4 + shadcn/ui 工程骨架）
- **最近有效提交**：`35d9850`（`dev`）
- **下一轮唯一优先动作**：按 `docs/tasks/M1-codex-task.md` 第 2–3.2 节初始化单 Next.js 工程、Sunny Pop `globals.css` Token 与 `src/components/ui/` 8 个无头组件，跑通门禁后原子提交到 `dev`。
- **已知阻塞**：无
