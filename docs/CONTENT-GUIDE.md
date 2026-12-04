# 内容写作与目录协议 (CONTENT-GUIDE)

## 1. 目录结构

每篇文章占用一个独立目录，正文固定为 `index.md`，配图与附件放在同目录（或子目录）下用相对路径引用，保证整篇可随手打包迁移：

```text
content/
├── public/
│   └── 2026-11-01-micro-frontend-boundaries/
│       ├── index.md
│       └── architecture.png
├── private/               # 被 .gitignore 忽略，仅在本地与生产受保护卷维护
│   └── 2026-11-02-personal-note/
│       └── index.md
└── fixtures/              # 开发与测试用合成样本（入 Git）
```

## 2. Frontmatter 规范

```yaml
---
id: "micro-frontend-boundaries"      # 必填：唯一稳定 ID（仅 lowercase 字母、数字、连字符），决定 URL /posts/<id>
title: "微前端踩坑记：先画清边界再动手"  # 必填：纯文本标题
category: "tech"                     # 必填：tech | life | reflection
date: "2026-11-01"                   # 必填：YYYY-MM-DD（Asia/Shanghai）
updatedAt: "2026-11-05"              # 可选：最后修订日期
visibility: "public"                 # 可选：public | private（缺失时强制视为 private，绝不自动公开）
status: "published"                  # 可选：published | draft（默认 published，draft 不出现在公开列表）
pinned: false                        # 可选：是否在首页焦点置顶（仅取最新一篇 pinned）
tags: ["微前端", "排查"]              # 可选：字符串数组
summary: "沿着路由、资源路径和生命周期三步定位白屏。" # 可选
cover: "./cover.jpg"                 # 可选：相对路径封面图
related: ["request-lifecycle"]       # 可选：关联文章 ID 数组
revisions:                           # 可选：结构化「后来补充」记录（也会渲染在正文末尾或对应 Callout）
  - date: "2026-11-05"
    note: "对照打包后的真实 publicPath，比只看本地开发服务器更容易发现路径错位。"
---
```

## 3. 正文写法约定

- 使用标准 Markdown + GFM（表格、任务列表、删除线、围栏代码块）。
- 支持在正文中使用自定义提示块语法（M2 由 Unified 解析为 Sunny Pop `Callout` 组件）：
  - `> [!TIP]` → 天蓝小贴士
  - `> [!REVISION 2026-11-05]` → 黄油黄「✏️ 后来补充」贴纸块
  - `> [!NOTE]` → 薄荷绿轻注记
- 本地新增或修改文章后，运行 `pnpm content:validate` 检查重复 ID、非法日期、断链图片与越界路径。
