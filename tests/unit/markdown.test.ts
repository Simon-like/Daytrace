import { describe, expect, it, vi } from "vitest";
import { renderMarkdown } from "../../src/server/content/markdown";

vi.mock("server-only", () => ({}));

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
});
