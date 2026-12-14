---
id: "nextjs-rsc-boundary-checklist"
title: "Next.js App Router 服务端与客户端边界排查清单"
category: "tech"
date: "2026-12-08"
updatedAt: "2026-12-10"
visibility: "public"
status: "published"
pinned: true
tags: ["Next.js", "React", "架构", "排查"]
summary: "梳理 Server Component 与 Client Component 的拆分原则、常见水合报错排查步骤与序列化边界实战。"
cover: "./rsc-boundary-flow.svg"
related: ["hand-brew-v60-curve", "digital-garden-notes"]
revisions:
  - date: "2026-12-10"
    note: "补充了 Radix UI 在 React 19 下组合 asChild 触发器时的排查建议，优先避免多层嵌套克隆同一个 JSX 节点。"
---

在把博客迁到 Next.js App Router 之后，最容易踩的坑不是路由写法，而是**把 `"use client"` 挂得太高**——一旦在布局或页面根部加了 `"use client"`，整棵子树都会被打进浏览器 bundle，原本可以在服务端完成的 Markdown 解析和代码高亮也会被迫重做。

![App Router 服务端与客户端边界示意图](./rsc-boundary-flow.svg)

## 一、先画清边界，再写组件

官方的 [Next.js Server and Client Components 文档](https://nextjs.org/docs/app/getting-started/server-and-client-components) 已经讲清了底层模型，但在日常业务里，我习惯用下面这张表做快速判断：

| 场景 | 应该放哪一侧 | 原因说明 |
| --- | --- | --- |
| 读取本地 Markdown / 数据库 | Server Component | 避免暴露内部路径与凭据，零客户端包体积 |
| Unified + Shiki 语法高亮 | Server Component | 高亮词法包体积大，服务端预渲染首屏更快 |
| `⌘K` 搜索弹窗 / 分类切换 | Client Component | 需要监听键盘事件、维护输入态与弹窗开关 |
| 图片灯箱 / 代码复制按钮 | Client Component | 依赖浏览器 DOM 事件与 `navigator.clipboard` |

> [!TIP]
> 尽量把 `"use client"` 下沉到最小的交互叶节点。例如文章页主体完全是 Server Component，只把目录抽屉和代码复制/灯箱增强抽成独立的轻量 Client Component。

## 二、序列化边界：只传页面真正需要的字段

从服务端传给客户端的 `props` 会被序列化进 RSC Payload。如果直接把整篇包含 `body` 正文的 `Post` 对象传给首页列表组件，会把全文重复塞进 HTML 载荷里。

正确的做法是在服务端先裁成轻量预览对象：

```ts
import type { Post } from "@/server/content/loader";

export type PostPreview = {
  id: string;
  title: string;
  category: Post["category"];
  date: string;
  summary?: string;
  tags: string[];
  readingMinutes: number;
};

export function toPostPreview(post: Post): PostPreview {
  return {
    id: post.id,
    title: post.title,
    category: post.category,
    date: post.date,
    summary: post.summary,
    tags: post.tags,
    readingMinutes: Math.max(1, Math.ceil(post.body.length / 420)),
  };
}
```

## 三、点击无反应或水合报错的三步排查

当浏览器里出现按钮点了没反应、或者弹窗打不开时，不要先猜样式问题，按下面清单逐项排除：

- [x] 打开浏览器 DevTools Console，确认是否存在 Hydration Mismatch 或未捕获运行时异常
- [x] 检查事件触发元素是否被透明遮罩、负 `z-index` 或 `pointer-events: none` 挡住
- [x] 使用 Radix `asChild` 时，确认子组件正确透传了 `ref`、`onClick` 与 `aria-*` 属性

快速用命令行跑一次本地类型检查与生产构建，往往能提前拦住一半隐性问题：

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

> [!REVISION 2026-12-10]
> 在复用同一份导航链接数组给桌面端和移动端抽屉时，建议写成独立渲染函数而不是复用同一个 JSX 元素引用，避免 `SheetClose asChild` 合并属性时出现意外行为。

## 参考资料

- [Next.js App Router 官方文档](https://nextjs.org/docs/app)
- [React Server Components 说明](https://react.dev/reference/rsc/server-components)
- [Radix UI Composition (`asChild`) 指南](https://www.radix-ui.com/primitives/docs/guides/composition)
