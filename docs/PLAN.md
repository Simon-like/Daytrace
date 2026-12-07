# 有迹 · Daytrace v2 重构排期 (PLAN)

> 协作方式：**Antigravity** 输出每期可执行任务单并做三端视觉验收；**Codex** 严格按任务单编码、写测试、跑门禁与 Review。

## 里程碑总览

| 阶段 | 状态 | 核心交付物 | 任务单 |
| --- | --- | --- | --- |
| **M0：定审美与方案** | ✅ 已完成 | 归档 v1 至 `archive/v1-legacy`；定稿 Sunny Pop 视觉 + 01+02 三端蓝图 + v2 活文档 | — |
| **M1：工程骨架 + shadcn 组件库 + 首页三端** | ✅ 已验收（Chromium 三端） | 单 Next.js 工程初始化、`src/components/ui/` 完整 Sunny Pop 组件库 + `/design` 预览页、01+02 首页三端响应式 + `content/fixtures` 演示数据 | [M1-codex-task.md](tasks/M1-codex-task.md) |
| **M2：Markdown 阅读体验 + 归档 + ⌘K 搜索** | ✅ 已验收（Chromium 三端） | Unified + Shiki 服务端渲染、文章详情页（三端目录/代码复制/灯箱/后来补充/关联记录）、归档页、⌘K 全局中文检索 | [M2-codex-task.md](tasks/M2-codex-task.md) |
| **M3：私密空间与内容校验闭环** | ✅ 已验收（安全审计+三端预检） | 单主人服务端鉴权（HttpOnly Session）、私密正文/图片/搜索严格隔离、`pnpm content:validate` 校验 CLI 与安全负向测试 | [M3-codex-task.md](tasks/M3-codex-task.md) |
| **M4：分享细节 + 真实内容 + 上线部署** | 🔜 待 Codex / 定时任务执行 | 公开 RSS / sitemap / 动态中文 OG 图、关于页/404、单容器部署与备份手册、导入首批真实 Markdown 与真机 Safari 实测 | [M4-codex-task.md](tasks/M4-codex-task.md) |

## 统一门禁标准（每期必过）

1. `pnpm lint` 通过（0 error）
2. `pnpm typecheck` 通过（strict TS 0 error）
3. `pnpm test` 通过（单测 + 安全测试）
4. `pnpm build` 生产构建通过
5. Antigravity 浏览器三端实测（Desktop `1280px` / iPad `820px` / iPhone `390px`）视觉与交互验收通过

## 定时任务接力状态（每轮自动更新）

- **当前活跃里程碑**：`M4`（[M4-codex-task.md](tasks/M4-codex-task.md)）
- **当前阶段状态**：Antigravity 已完成 M1–M3 全量代码安全审计与 Desktop (1280) / iPad (820) / iPhone (390) 三端实测验收（0 console error、0 横向溢出、34/34 单元与安全测试全绿，并修复了搜索框原生+自定义双 `×` 图标问题）；M4 任务单已下发。
- **最新实现提交**：`124ddd9`（M3 收口）+ 本轮搜索框小修与 M4 拆单。
- **门禁结果**：Node.js 24.18.0 顺序通过 `pnpm lint && pnpm typecheck && pnpm test && pnpm content:validate && pnpm build`。
- **下一轮唯一优先动作**：按 `docs/tasks/M4-codex-task.md` 启动 **切片 4.1**（公开 `/rss.xml`、`/sitemap.xml`、`/robots.txt` 与 `tests/security/public-feeds.test.ts`），随后依次推进切片 4.2（动态中文 OG 图 + `/about` + `not-found.tsx`）与切片 4.3（生产单容器 `Dockerfile` 与上线/备份手册）。
- **已知阻塞**：无（真机 iPhone Safari 终验与首批真实文章导入留待 M4 代码收尾后由用户与 Antigravity 协同完成）。
