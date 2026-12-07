# M4 Codex 执行任务单：公开分享（RSS / Sitemap / 中文 OG 图）+ 关于页与 404 + 上线部署收口

> **角色**：本文档由 Antigravity 输出，供 Codex 及定时自动化任务执行编码、测试与 Review。  
> **前置必读**：`AGENTS.md`、`docs/PRD.md`、`docs/DESIGN.md`、`docs/CONTENT-GUIDE.md`。  
> **分支与环境**：在 `dev` 分支开发；所有 `pnpm` 命令须使用 Node 24（`env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm ...`）。

---

## 1. 任务目标（M4 范围，拆 3 个原子切片推进）

1. **切片 4.1 · 公开 RSS (`/rss.xml`)、Sitemap (`/sitemap.xml`) 与 Robots (`/robots.txt`)**
   - 基于 `getPublicPosts()` 与 `process.env.NEXT_PUBLIC_SITE_URL`（默认 `http://localhost:3000`）生成标准 `RSS 2.0` (`application/rss+xml; charset=utf-8`) 与 Next.js `src/app/sitemap.ts`、`src/app/robots.ts`。
   - **安全红线**：`rss.xml` 与 `sitemap.xml` **严格只包含 `public + published` 文章**，严禁包含任何私密、草稿、`/owner` 或 `/design` 内部路由；`robots.txt` 显式 `Disallow: /owner` 与 `Disallow: /api/`。
   - 补齐 `tests/security/public-feeds.test.ts` 验证私密样本绝不出现在 RSS 与 Sitemap 中，且 XML 特殊字符正确转义。

2. **切片 4.2 · 动态中文 OG 分享图 + 关于页 (`/about`) + 定制 404 (`not-found.tsx`)**
   - 为公开文章页 `/posts/[id]` 与首页提供规范 `openGraph` / `twitter` 元数据，并实现轻量动态 OG 图（`src/app/posts/[id]/opengraph-image.tsx` 或 SVG/PNG 分享卡端点），呈现 Sunny Pop 奶油纸底 + 分类色块 + 文章标题与站点名，且私密文章绝不生成公开 OG 图。
   - 从 `src/app/[section]/page.tsx` 移除最后一个占位项 `about`（若 `[section]` 已无剩余项则删除该占位路由文件），新建真正的 `src/app/about/page.tsx`：用 Sunny Pop 卡片呈现真实可配置的个人介绍（文案抽离至 `src/lib/site-config.ts`，不编造虚构履历）+ 公开 RSS / GitHub 等可选链接 + 写作原则说明。
   - 新建 `src/app/not-found.tsx`：轻松友好的 Sunny Pop 404 页面（提供回首页、去归档、`⌘K` 搜索入口，绝不泄露私密标题或存在性）。

3. **切片 4.3 · 生产部署就绪（Docker / Vercel 指南 + 三端冒烟脚本 + 备份恢复说明）**
   - 新增生产单容器 `Dockerfile`（Node 24 slim + `next build` standalone 输出）与 `.dockerignore`，确保 `content/private` 不打入镜像层而是通过运行期只读/受保护卷挂载。
   - 完善 `README.md`：补齐本地启动、配置主人口令哈希生成命令（Node 一行 `scrypt` 命令）、内容校验 `pnpm content:validate`、Vercel / Docker 部署步骤以及 `content/` 备份与恢复演练说明。
   - 在 `next.config.ts` 中检查安全响应头与 `output: "standalone"` 兼容性，确保 `pnpm lint && pnpm typecheck && pnpm test && pnpm content:validate && pnpm build` 全绿。

---

## 2. 验收与提交要求

- 按切片 4.1 / 4.2 / 4.3 分别做 Conventional Commits 原子提交，跑通全量门禁后更新 `docs/PLAN.md` 接力状态并推送 `origin/dev`。
- M4 全部切片完成后，按「里程碑封板守卫」停止自动推进并汇报，等待用户导入首批真实文章与真实 iPhone Safari 终验后合并 `main` 上线。
