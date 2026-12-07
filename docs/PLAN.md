# 有迹 · Daytrace v2 重构排期 (PLAN)

> 协作方式：**Antigravity** 输出每期可执行任务单并做三端视觉验收；**Codex** 严格按任务单编码、写测试、跑门禁与 Review。

## 里程碑总览

| 阶段 | 状态 | 核心交付物 | 任务单 |
| --- | --- | --- | --- |
| **M0：定审美与方案** | ✅ 已完成 | 归档 v1 至 `archive/v1-legacy`；定稿 Sunny Pop 视觉 + 01+02 三端蓝图 + v2 活文档 | — |
| **M1：工程骨架 + shadcn 组件库 + 首页三端** | 🟡 已编码待三端视觉验收 | 单 Next.js 工程初始化、`src/components/ui/` 完整 Sunny Pop 组件库 + `/design` 预览页、01+02 首页三端响应式 + `content/fixtures` 演示数据 | [M1-codex-task.md](tasks/M1-codex-task.md) |
| **M2：Markdown 阅读体验 + 归档 + ⌘K 搜索** | 🟡 已编码待三端视觉验收 | Unified + Shiki 服务端渲染、文章详情页（三端目录/代码复制/灯箱/后来补充/关联记录）、归档页、⌘K 全局中文检索 | [M2-codex-task.md](tasks/M2-codex-task.md) |
| **M3：私密空间与内容校验闭环** | 🟡 已编码待三端验收 | 单主人服务端鉴权（HttpOnly Session）、私密正文/图片/搜索严格隔离、`pnpm content:validate` 校验 CLI 与安全负向测试 | [M3-codex-task.md](tasks/M3-codex-task.md) |
| **M4：分享细节 + 真实内容 + 上线部署** | ⏳ 待 M3 验收后拆单 | 公开 RSS / sitemap / 动态中文 OG 图、关于页/404、导入首批真实 Markdown、真机 Safari 实测与生产部署 | 待 M3 后生成 |

## 统一门禁标准（每期必过）

1. `pnpm lint` 通过（0 error）
2. `pnpm typecheck` 通过（strict TS 0 error）
3. `pnpm test` 通过（单测 + 安全测试）
4. `pnpm build` 生产构建通过
5. Antigravity 浏览器三端实测（Desktop `1280px` / iPad `820px` / iPhone `390px`）视觉与交互验收通过

## 定时任务接力状态（每轮自动更新）

- **当前活跃里程碑**：`M3`（[M3-codex-task.md](tasks/M3-codex-task.md)）
- **当前阶段状态**：3.1 主人登录、退出和签名会话（`f30abff`），3.2 私密阅读、搜索和媒体代理（`eed711c`），3.3 内容校验 CLI（`294ce80`）均已完成。同源登录表单兼容性修复为 `124ddd9`。
- **最新实现提交**：`124ddd9`（`dev`）。
- **门禁结果**：使用 Node.js 24.18.0 顺序通过 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，最终 34 项测试通过。`pnpm content:validate` 检查 7 篇样本，0 错误、0 提示。生产构建已验证未登录隔离、登录后阅读和媒体流，以及私密响应禁止缓存。Chrome 390 px 已验证登录、私密检索、草稿阅读与退出。
- **下一轮唯一优先动作**：请 Antigravity 验收 M3 在 1280 / 820 / 390 px 下的登录、退出、私密阅读与检索流程，真机 Safari 按上线门禁另行验证。
- **已知阻塞**：无。生产环境须配置主人口令哈希和会话密钥，通过 HTTPS 使用私密空间。
