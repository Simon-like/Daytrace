---
id: micro-frontend-boundaries
title: "微前端踩坑记：先画清边界再动手"
category: tech
date: "2026-11-01"
updatedAt: "2026-11-05"
visibility: public
status: published
pinned: false
tags: ["微前端", "排查", "工程化"]
summary: "沿着路由前缀、静态资源 publicPath 和生命周期卸载三步定位子应用白屏。"
related: ["browser-cache-notes", "request-timeline"]
---

拆分老项目时最容易急着接入基座框架，结果上线后一跳路由就白屏。后来我按「路由、资源、生命周期」三层拆开排查，比直接翻框架源码省力得多。

## 1. 先核对路由前缀与基座分发

基座与子应用必须约定唯一排他的路由前缀，切忌只靠通配符兜底。

### 路由命中检查表

| 检查层 | 基座配置项 | 子应用配置项 | 常见误区 | 排查手段 | 预期结果 |
| --- | --- | --- | --- | --- | --- |
| 路由匹配 | `activeRule` | `basename` | 两端前缀少写斜杠 | 打印 `location.pathname` | 子应用仅在 `/app-a/*` 激活 |
| 静态资源 | `entry` HTML | `publicPath` | 相对路径指向基座域名 | 查看 Network 404 请求 | JS/CSS 回到子应用 CDN |
| 样式隔离 | `sandbox` | CSS Prefix | 全局 reset 覆盖弹窗 | 检查 `:root` 样式覆盖 | 弹窗与基础字号互不污染 |

> [!TIP]
> 排查子应用白屏时，先在控制台确认 HTML 入口有没有拿到，再看子资源是不是请求到了基座域名下。

## 2. 固定静态资源 publicPath

```ts
export function resolveSubAppAssetUrl(cdnOrigin: string, appName: string, manifestChunkPath: string, versionTag: string): string {
  const normalizedOrigin = cdnOrigin.replace(/\/+$/, "");
  return `${normalizedOrigin}/micro-apps/${appName}/${versionTag}/${manifestChunkPath.replace(/^\/+/, "")}`;
}
```

> [!REVISION 2026-11-05]
> 对照打包后的真实 `publicPath`，比只看本地开发服务器更容易发现路径错位。

## 3. 补齐挂载与卸载清理

> [!NOTE]
> 这条规则后来也顺手沿用到了所有独立弹层组件：谁注册的全局监听，就在自己的清理钩子里收尾。

- [x] 子应用卸载时清理 `window` 事件监听
- [x] 切换子应用前重置全局标题与焦点位置
