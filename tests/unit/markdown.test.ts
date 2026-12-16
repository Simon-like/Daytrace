import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearMarkdownCache,
  getMarkdownCacheStats,
  renderMarkdown,
} from "../../src/server/content/markdown";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  clearMarkdownCache();
});

describe("server markdown renderer", () => {
  it("extracts h2/h3 TOC with stable Chinese and English anchor IDs", async () => {
    const md = [
      "# 主标题不进目录",
      "",
      "## 1. 边界先于框架",
      "",
      "### 检查 `Cache-Control` 响应头",
      "",
      "## 1. 边界先于框架",
    ].join("\n");

    const { html, toc } = await renderMarkdown(md);

    expect(toc).toEqual([
      { id: "1-边界先于框架", text: "1. 边界先于框架", depth: 2 },
      { id: "检查-cache-control-响应头", text: "检查 Cache-Control 响应头", depth: 3 },
      { id: "1-边界先于框架-1", text: "1. 边界先于框架", depth: 2 },
    ]);
    expect(html).toContain('<h2 id="1-边界先于框架">');
    expect(html).toContain('<h3 id="检查-cache-control-响应头">');
    expect(html).toContain('<h2 id="1-边界先于框架-1">');
  });

  it("wraps GFM tables inside a horizontal scroll container", async () => {
    const md = [
      "| 列1 | 列2 | 列3 | 列4 | 列5 | 列6 |",
      "| --- | --- | --- | --- | --- | --- |",
      "| A | B | C | D | E | F |",
    ].join("\n");

    const { html } = await renderMarkdown(md);

    expect(html).toContain('<div class="table-scroll"><table>');
    expect(html).toContain("</table></div>");
  });

  it("highlights fenced code blocks with Shiki and emits copy-ready markup without line numbers", async () => {
    const md = [
      "```ts",
      "const longLine = 'a'.repeat(130);",
      "export function greet() { return longLine; }",
      "```",
      "",
      "```unknownlang",
      "plain fallback line",
      "```",
    ].join("\n");

    const { html } = await renderMarkdown(md);

    expect(html).toContain('data-code-block=""');
    expect(html).toContain('data-lang="ts"');
    expect(html).toContain("class=\"shiki github-light\"");
    expect(html).toContain('data-copy-code=""');
    expect(html).not.toContain("line-number");
    expect(html).toContain('data-lang="unknownlang"');
    expect(html).toContain("plain fallback line");
  });

  it("parses TIP, REVISION with date, and NOTE callouts", async () => {
    const md = [
      "> [!TIP]",
      "> 先看真实请求头。",
      "",
      "> [!REVISION 2026-11-05]",
      "> 对照打包后的真实 `publicPath`。",
      "",
      "> [!NOTE]",
      "> 一条普通注记。",
    ].join("\n");

    const { html } = await renderMarkdown(md);

    expect(html).toContain('<aside data-callout="tip">');
    expect(html).toContain("<strong>小贴士</strong>");
    expect(html).toContain('<aside data-callout="revision" data-date="2026-11-05">');
    expect(html).toContain("<strong>✏️ 后来补充</strong>");
    expect(html).toContain('<time datetime="2026-11-05" class="sp-callout-date">2026-11-05</time>');
    expect(html).toContain('<aside data-callout="note">');
    expect(html).toContain("<strong>注记</strong>");
  });

  it("sanitizes inline scripts, event handlers, and dangerous URL protocols", async () => {
    const md = [
      "<script>alert('xss')</script>",
      "",
      "<img src=\"x\" onerror=\"alert(1)\" />",
      "",
      "[点击危险链接](javascript:alert(1))",
      "",
      "[数据链接](data:text/html,<script>alert(1)</script>)",
      "",
      "![坏图](javascript:alert(2))",
      "",
      "[安全外链](https://example.com/docs)",
    ].join("\n");

    const { html } = await renderMarkdown(md);

    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:text/html");
    expect(html).toContain('href="https://example.com/docs"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("caches rendered output by postId and content digest, invalidates on change, and bounds LRU size to 256", async () => {
    const md = "## 标题\n\n![封面](./images/pic.png)\n\n```ts\nconst x = 1;\n```";

    const first = await renderMarkdown(md, "post-a");
    first.toc.push({ id: "mutated", text: "mutated", depth: 2 });

    const second = await renderMarkdown(md, "post-a");
    expect(second.toc).toEqual([{ id: "标题", text: "标题", depth: 2 }]);
    expect(second.html).toContain('src="/api/media/post-a/images/pic.png"');
    expect(getMarkdownCacheStats()).toMatchObject({
      hits: 1,
      misses: 1,
      compilations: 1,
      size: 1,
    });

    // Different postId must miss and rewrite media URLs for the new postId.
    const differentPost = await renderMarkdown(md, "post-b");
    expect(differentPost.html).toContain('src="/api/media/post-b/images/pic.png"');
    expect(getMarkdownCacheStats()).toMatchObject({
      hits: 1,
      misses: 2,
      compilations: 2,
      size: 2,
    });

    // Modified body must miss and recompile.
    const modifiedBody = await renderMarkdown(`${md}\n\n新增段落`, "post-a");
    expect(modifiedBody.html).toContain("新增段落");
    expect(getMarkdownCacheStats()).toMatchObject({
      hits: 1,
      misses: 3,
      compilations: 3,
      size: 3,
    });

    // Verify bounded LRU eviction at 256 entries.
    clearMarkdownCache();
    for (let i = 0; i < 256; i++) {
      await renderMarkdown(`条目 ${i}`, `p-${i}`);
    }
    expect(getMarkdownCacheStats()).toMatchObject({ hits: 0, misses: 256, size: 256 });

    // Touch entry 0 so entry 1 becomes the least-recently-used entry.
    await renderMarkdown("条目 0", "p-0");
    expect(getMarkdownCacheStats()).toMatchObject({ hits: 1, misses: 256, size: 256 });

    // Adding a 257th entry must evict entry 1 while keeping entry 0 warm.
    await renderMarkdown("条目 256", "p-256");
    expect(getMarkdownCacheStats().size).toBe(256);

    await renderMarkdown("条目 0", "p-0");
    expect(getMarkdownCacheStats().hits).toBe(2);

    await renderMarkdown("条目 1", "p-1");
    expect(getMarkdownCacheStats()).toMatchObject({ hits: 2, misses: 258, size: 256 });
  });
});
