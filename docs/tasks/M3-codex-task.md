# M3 Codex 执行任务单：单主人私密空间鉴权 + 私密隔离与媒体代理 + 内容校验 CLI

> **角色**：本文档由 Antigravity 输出，供 Codex 及定时自动化任务执行编码、安全测试与 Review。  
> **前置必读**：`AGENTS.md`、`docs/PRD.md`、`docs/DESIGN.md`、`docs/CONTENT-GUIDE.md`。  
> **分支与环境**：在 `dev` 分支开发；所有 `pnpm` 命令须使用 Node 24（`env PATH="/Users/yingdonglin.1/.nvm/versions/node/v24.18.0/bin:$PATH" pnpm ...`）。

---

## 1. 任务目标（M3 范围，拆 3 个原子切片推进）

1. **切片 3.1 · 单主人极简服务端鉴权 (`src/server/auth/`) 与 `/owner` 登录/退出入口**
   - 零第三方 OAuth 依赖：基于 Node 原生 `node:crypto`（`scryptSync` + `timingSafeEqual` 校验环境变量 `OWNER_PASSPHRASE_HASH`，HMAC-SHA256 签名 `HttpOnly; SameSite=Lax; Path=/` + 生产 `Secure` 的 Session Cookie）。
   - 从 `src/app/[section]/page.tsx` 移除 `owner` 占位项，新建真正的 `src/app/owner/page.tsx`（未登录显示 Sunny Pop 口令登录卡；已登录显示主人私密文章列表、私密检索入口与退出按钮）。
   - 提供 `POST /api/owner/login`、`POST /api/owner/logout`（带简单内存失败节流与明确错误反馈，绝不把未配置环境变量时误判为已登录）。

2. **切片 3.2 · 主人私密阅读、私密检索与安全媒体流 (`/owner/posts/[id]` + `/api/owner/search` + `/api/media/[...path]`)**
   - 扩展 `src/server/content/loader.ts` 提供仅限已鉴权主人调用的 `getOwnerPosts()` / `getOwnerPostById(id)`（保持 `getPublicPosts()` 永远只返回 `public + published` 且完全独立）。
   - 新建 `/owner/posts/[id]`（复用 M2 阅读器组件，增加淡紫 `🔒 仅自己可见` / `草稿` 状态徽章，响应头强制 `Cache-Control: private, no-store`）；未登录访问重定向到 `/owner` 或返回 404，绝不渲染私密标题或正文。
   - 新建 `GET /api/owner/search?q=...`：必须校验主人 Session，未登录直接返回 `401` + 空响应体；已登录可在公开+私密集合中检索。
   - 新建 `GET /api/media/[postId]/[...asset]`：安全流式读取文章目录下的相对路径图片附件（`realpath` 防路径穿越与符号链接逃逸）；若目标文章为 `private` 或 `draft`，未登录直接返回 `404`（不暴露存在性）且设置 `Cache-Control: private, no-store`。

3. **切片 3.3 · `pnpm content:validate` 内容校验 CLI (`scripts/validate-content.ts`)**
   - 在 `package.json` 增加 `"content:validate": "tsx scripts/validate-content.ts"`（或使用 Node 24 原生 TS 执行，零冗余依赖优先）。
   - 扫描 `CONTENT_ROOT`（默认 `./content/fixtures`），严格检查并精准报错（文件名 + 原因）：
     1. Frontmatter YAML 语法错误或 Zod schema 校验失败；
     2. 重复的 `id`；
     3. 非法日期格式；
     4. 缺失 `visibility` 时给出显式安全提示（将按 `private` 处理）；
     5. 正文或 `cover` 引用的本地相对路径图片不存在，或尝试 `../` 越出当前文章目录。
   - 发现错误时返回非 0 退出码，保证 CI / 发布前拦截残缺内容。

---

## 2. 安全红线（本里程碑核心验收点）

- **绝不静默降级为免密**：若未配置 `OWNER_PASSPHRASE_HASH` 或 `SESSION_SECRET`，登录接口必须拒绝登录并返回明确配置提示（仅本地开发测试可通过单测注入临时 env）。
- **零信息泄露**：未登录访问 `/posts/<private-id>`、`/api/search?q=<私密关键词>`、`/api/media/<private-id>/...` 一律不得暴露私密标题、摘要、文件存在性或堆栈。
- **所有私密响应禁止公共缓存**：必须携带 `Cache-Control: private, no-store`。

---

## 3. 必写测试与全量门禁

1. **新增测试**：
   - `tests/security/owner-auth.test.ts`：校验口令哈希验证、伪造/篡改/过期 Cookie 拒绝、未配置环境变量时拒绝登录。
   - `tests/security/privacy-isolation.test.ts`：负向验证未登录时公开搜索、公开文章页、私密搜索 API、私密媒体接口均无法获取私密内容与附件，且路径穿越（`../`）被拦截。
   - `tests/unit/validate-content.test.ts`：验证重复 ID、非法日期、断链图片、越界路径均可精准检出并返回错误。
2. **全量门禁**：
   - `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm content:validate` 全部通过（均带 Node 24 PATH 前缀）。
3. **Git 提交与接力**：
   - 按切片 3.1 / 3.2 / 3.3 分别做 Conventional Commits 原子提交，更新 `docs/PLAN.md` 接力状态并推送 `origin/dev`。
