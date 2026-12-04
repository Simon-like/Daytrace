# 有迹 · Daytrace 设计与组件规范 (DESIGN v2.0)

> 定稿视觉：**Sunny Pop（轻盈贴纸）** · 定稿首页排版：**01+02 融合版**  
> 底层组件架构：**shadcn/ui 模式（Radix UI 无头原语 + Tailwind CSS + CVA）**

## 1. 审美核心与原则

- **整体气质**：轻松、明快、柔和、有少年气与生活温度——像翻开朋友贴着柔和贴纸的干净手账，彻底告别沉重档案感与老旧后台感。
- **动静分离**：首页、导航、标签和 Bento 贴纸区域保留轻盈的描边与微弹活力；进入**文章正文阅读区**后立刻收敛装饰，回归安静舒适的长文纸面。

## 2. 色彩与材质 Token（写入 `src/app/globals.css`）

| CSS 变量 | 色值 | 用途 |
| --- | --- | --- |
| `--bg-canvas` | `#FFFDF7` | 全局奶油纸底 |
| `--bg-surface` | `#FFFFFF` | 卡片、输入框、白底按钮、阅读容器 |
| `--ink-primary` | `#18181B` | 主文字、1.5px 边框、硬投影色、主按钮底色 |
| `--ink-muted` | `#52525B` | 摘要、次要文案 |
| `--ink-subtle` | `#A1A1AA` | 日期、阅读时长、占位提示 |
| `--pop-blue` | `#DBEAFE` | 首页欢迎 Bento 卡、`tech` 技术胶囊 |
| `--pop-yellow` | `#FEF3C7` | 置顶焦点卡、`life` 厨房生活胶囊、`后来补充` Callout、Logo 贴纸 |
| `--pop-pink` | `#FCE7F3` | `reflection` 随想胶囊、音乐/随想小卡 |
| `--pop-mint` | `#DCFCE7` | 咖啡/积极状态小卡 |
| `--pop-lavender` | `#EDE9FE` | `private` 私密入口按钮与私密标签 |

### 标志性材质工具类（全局复用）
- **轻硬边卡片 (`sp-box`)**：`border: 1.5px solid #18181B; box-shadow: 3px 3px 0 #18181B;`
- **轻硬边小件 (`sp-box-sm`)**：`border: 1.5px solid #18181B; box-shadow: 2px 2px 0 #18181B;`
- **胶囊描边 (`sp-pill`)**：`border: 1.5px solid #18181B;`
- **微弹交互 (`sp-interactive`)**：
  - `:hover`：`transform: translate(-1.5px, -1.5px); box-shadow: 4.5px 4.5px 0 #18181B;`
  - `:active`：`transform: translate(1.5px, 1.5px); box-shadow: 1px 1px 0 #18181B;`
  - `@media (prefers-reduced-motion: reduce)`：禁用位移与过渡，保留焦点环与颜色反馈。

## 3. 字体与排版尺度

- **正文与标题**：`"SF Pro Rounded", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", -apple-system, sans-serif`（零外链字体阻塞，macOS/iOS 呈现极佳，Windows 回退至 `"Microsoft YaHei", sans-serif`）。
- **代码与元数据**：`"SF Mono", "JetBrains Mono", "Menlo", ui-monospace, monospace`（数字统一 `tabular-nums`）。
- **正文阅读**：iPhone `16–17px` / 行高 `1.85`；Desktop/iPad `15.5–16px` / 行高 `1.85`；正文列宽控制在 `62–66ch`。

## 4. 三端响应式编排规范（单应用一套代码）

### 4.1 首页（01+02 融合版）
1. **顶栏 (`TopNav`)**：
   - Desktop / iPad：左侧 `✨ 有迹 Daytrace` 黄油黄胶囊 Logo；中间 4 项轻量导航（首页 / 归档 / 生活册 / 关于）；右侧 `🔍 搜文章 ⌘K` 按钮 + `🔒` 淡紫圆形私密入口。
   - iPhone (`< 768px`)：左侧精简 `✨ 有迹` Logo；右侧 `🔍 搜索` 按钮 + `🔒` 私密入口 + 菜单抽屉触发器（**严禁使用底部 5 键 Tab 栏**）。
2. **Bento 个人近况区**（来自方案 01）：
   - Desktop / iPad (`grid-cols-12`)：左侧 `col-span-7` 天蓝欢迎主卡（问候语 + 一句话简介 + 兴趣胶囊）；右侧 `col-span-5` 堆叠 1 块宽卡（`NOW · 最近在忙`，黄油黄）+ 2 块并排小卡（`最近在听` 樱花粉 + `厨房最新` 薄荷绿）。
   - iPhone (`grid-cols-1`)：欢迎主卡占满上方，下方紧凑 2 列并排「最近在忙」与「厨房最新」。
3. **焦点置顶推荐卡**（来自方案 02）：
   - 黄油黄 `sp-box sp-interactive` 通栏卡片，左侧 `📌 置顶推荐` 黑胶囊 + 分类胶囊 + 标题摘要，桌面右侧配 `阅读全文 →` 白底按钮；若当前无 `pinned: true` 文章则自动不渲染，不留空槽。
4. **分类筛选 + 文章流**：
   - Radix `Tabs` 封装的白底圆角胶囊筛选条（全部 / 技术 / 生活 / 随想）+ 右侧篇数统计。
   - **Desktop (`>= 1024px`)**：单列高可读水平卡片流（左标签标题摘要 + 右日期与阅读时长），可优雅承载 100+ 篇文章。
   - **iPad (`768px–1023px`)**：**2 列卡片墙**（`md:grid-cols-2 lg:grid-cols-1`），完美填满平板视野。
   - **iPhone (`< 768px`)**：单列紧凑卡片流。

### 4.2 文章阅读页 (`/posts/[id]`)
- **Desktop**：`12` 栏 `8:4` 双栏（左 8 栏纯净纸面正文，右 4 栏 `sticky` 本页目录卡片 + 关联记录卡）。
- **iPad**：单栏居中 `max-w-2xl` 纸面，顶部右侧提供 `📑 目录` 按钮触发 Radix `Sheet` 侧滑目录。
- **iPhone**：全宽舒适纸面，顶部右侧提供 `📑 目录` 按钮触发底部抽屉；宽代码与宽表格局部 `overflow-x-auto`，绝不撑破页面宽度。

## 5. `src/components/ui/` shadcn/ui 组件库契约

所有基础组件位于 `src/components/ui/`，遵循 shadcn 源码自有模式，并提供 `/design` 内部预览页供视觉验收：

| 组件 | 底层原语 | 核心 Variants / 能力 |
| --- | --- | --- |
| `Button` | `@radix-ui/react-slot` | `variant`: `ink` \| `sticker` \| `paper` \| `ghost` \| `private`; `size`: `sm` \| `md` \| `icon` |
| `Badge` | 原生 `span` + CVA | `variant`: `tech` \| `life` \| `reflection` \| `mint` \| `private` \| `ink` \| `subtle` |
| `PopCard` | 原生 `div`/`article` + CVA | `tone`: `paper` \| `blue` \| `yellow` \| `pink` \| `mint` \| `lavender`; `interactive`: boolean |
| `Tabs` | `@radix-ui/react-tabs` | Sunny Pop 白底胶囊容器 + 黑底选中胶囊 |
| `Dialog` | `@radix-ui/react-dialog` | 居中弹层与遮罩，支持 `Esc` 与焦点锁定 |
| `Sheet` | `@radix-ui/react-dialog` | 支持 `side="right"` (iPad) 与 `side="bottom"` (iPhone 抽屉) |
| `Command` | `cmdk` + `Dialog` | `⌘K` 全局极速搜索弹窗 |
| `Callout` | 原生 `aside` + CVA | `variant`: `revision`（后来补充，黄油黄）\| `tip`（天蓝）\| `note`（薄荷绿） |
| `Input` | 原生 `input` | Sunny Pop 细描边输入面，统一 `:focus-visible` 焦点环 |
