---
id: "digital-garden-notes"
title: "为什么我更愿意维护一座「数字花园」而不是发完即弃的动态流"
category: "reflection"
date: "2026-12-02"
updatedAt: "2026-12-09"
visibility: "public"
status: "published"
pinned: false
tags: ["写作", "数字花园", "知识管理"]
summary: "记录为什么选择长期修订、保留原话的笔记方式，而不是追求一次写完就沉底的时间线。"
cover: "./garden-vs-stream.svg"
related: ["nextjs-rsc-boundary-checklist", "hand-brew-v60-curve"]
revisions:
  - date: "2026-12-09"
    note: "实际写了几篇带图和代码的记录后发现，把文章和配图放在同一个目录里最省心，迁移时整个文件夹一拖就走。"
---

以前开过好几个博客，每次都倒在同一个地方：总觉得一篇文章必须结构完整、论证严密才配点发布，结果草稿箱堆了十几篇，真正发出来的不到两篇。

后来读到 Maggie Appleton 的 [A Brief History & Ethos of the Digital Garden](https://maggieappleton.com/garden-history) 和 Andy Matuschak 的 [Evergreen Notes](https://notes.andymatuschak.org/Evergreen_notes)，突然松了一口气——个人站点本来就不需要像杂志专栏那样一次定稿，它更像一块自己常去翻土的小花园。

![动态信息流与数字花园的对比](./garden-vs-stream.svg)

## 一、保留当时的原话，比“改到完美”更有价值

我最喜欢的一个约定是：**以后想法变了，不直接把旧观点抹掉，而是在下面加一段带日期的「后来补充」**。

在文章头部的 YAML 里只需要加两行，就能清晰留下思维轨迹：

```yaml
revisions:
  - date: "2026-12-09"
    note: "实际写了几篇带图和代码的记录后发现，同目录管理图文最省心。"
```

过半年再回头看，既能看到当时的困惑，也能看到后来为什么换了做法——这种变化本身就是「有迹」最有意思的部分。

> [!REVISION 2026-12-09]
> 比起堆砌复杂功能，把首页阅读、归档筛选、图文展示和移动端交互打磨到顺手，才是让人愿意持续写下去的前提。

## 二、我对这个小站的三个小标准

1. **打开快、读起来安静**：列表页可以轻快活泼，进入正文后回归舒服的排版与留白。
2. **图文与代码都能好好呈现**：配图能点击放大，代码能一键复制，宽表格在手机上不撑破页面。
3. **数据握在自己手里**：全部是纯 Markdown 和同目录图片，不依赖任何闭源平台。
