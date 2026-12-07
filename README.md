# 有迹 · Daytrace (v2)

一个轻松、明快、Markdown 优先的个人知识与生活博客，围绕 **技术实践 · 生活经验 · 随想认知** 三类内容，兼顾公开分享与个人私密阅读。

- **视觉风格**：Sunny Pop（轻盈贴纸）× 01+02 融合排版
- **技术栈**：Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui (Radix) · Unified Markdown
- **三端适配**：一套代码精细编排 Desktop (1280px) / iPad (820px) / iPhone (390px)

## 核心文档

- [产品需求 PRD](docs/PRD.md)
- [视觉与 shadcn 组件规范 DESIGN](docs/DESIGN.md)
- [M1–M4 排期 PLAN](docs/PLAN.md)
- [内容写作与协议 CONTENT-GUIDE](docs/CONTENT-GUIDE.md)
- [协作入口 AGENTS.md](AGENTS.md)

> 历史 v1 代码与旧文档完整归档于 Git 分支 `archive/v1-legacy`。

## 主人私密空间

在本地 `.env.local` 或生产环境中配置 `OWNER_PASSPHRASE_HASH` 与 `SESSION_SECRET`。口令哈希格式为 `scrypt:<16 字节十六进制盐>:<64 字节十六进制派生值>`，派生使用 Node.js `scryptSync` 的默认参数。会话密钥应从至少 32 个随机字节生成。生产环境通过 HTTPS 使用 `/owner`。
