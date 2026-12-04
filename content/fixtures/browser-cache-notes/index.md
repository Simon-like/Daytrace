---
id: browser-cache-notes
title: "浏览器还在用旧文件？先看这三处"
category: tech
date: "2026-11-29"
updatedAt: "2026-12-02"
visibility: public
status: published
pinned: true
tags: ["浏览器", "缓存", "排查"]
summary: "沿着请求 URL、响应头和 Service Worker 查一遍，分清是谁把旧文件留了下来。"
related: ["request-timeline"]
revisions:
  - date: "2026-12-02"
    note: "先保留一次正常刷新时的网络记录，再勾选 Disable cache 对照。否则容易把原来的线索一起清掉。"
---

部署后，我的首页更新了，插图却还是上一版。先在 Network 里记下实际请求的 URL、状态码和 Size 列，给后面的对照留一份底稿。

1. **确认 URL。** 页面引用的文件名有没有跟着构建变化？如果 HTML 还在指向旧地址，先排查 HTML 的刷新策略。
2. **对照响应头。** 检查 `Cache-Control` 和 `ETag`。看到 `304` 时，说明服务端认可了客户端的已有副本，可以继续核对校验值来自哪一层。
3. **看看 Service Worker。** 在 Application 面板里临时绕过它，再用同一个 URL 请求。如果结果变了，就去核对缓存命名和更新逻辑。

最后我发现插图的路径一直没变，而更新流程只清了构建产物的哈希文件。给插图也加上版本标识后，下一次发布就能在网络面板里直接确认新旧了。
