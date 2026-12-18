import { mkdtemp, mkdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HighlightText } from "../../src/components/blog/highlight-text";
import { clearContentCache, getContentCacheStats } from "../../src/server/content/cache";
import type { PublicPost } from "../../src/server/content/loader";

vi.mock("server-only", () => ({}));

import { queryPublicSearch, searchPublicPosts } from "../../src/server/search/public-search";
import { getSearchIndexStats } from "../../src/server/search/search-index";

function makePost(overrides: Partial<PublicPost>): PublicPost {
  return {
    id: "sample-post",
    title: "默认标题",
    category: "tech",
    date: "2026-11-01",
    visibility: "public",
    status: "published",
    pinned: false,
    tags: [],
    related: [],
    revisions: [],
    body: "默认正文内容",
    ...overrides,
  };
}

describe("public search", () => {
  it("ranks title hits above tag hits and body hits for Chinese and English queries", () => {
    const posts = [
      makePost({
        id: "body-hit",
        title: "一次普通记录",
        date: "2026-11-05",
        body: "正文里提到了微前端和 registerMicroApps 配置。",
      }),
      makePost({
        id: "tag-hit",
        title: "另一篇工程记录",
        date: "2026-11-04",
        tags: ["微前端"],
        body: "其他内容。",
      }),
      makePost({
        id: "title-hit",
        title: "微前端接入指南",
        date: "2026-11-01",
        body: "基础介绍。",
      }),
    ];

    const zhResults = searchPublicPosts(posts, "微前端");
    expect(zhResults.map((item) => item.id)).toEqual(["title-hit", "tag-hit", "body-hit"]);

    const enResults = searchPublicPosts(posts, "registermicroapps");
    expect(enResults.map((item) => item.id)).toEqual(["body-hit"]);
    expect(enResults[0].snippet).toContain("registerMicroApps");
  });

  it("supports multi-word narrowing and safe plain-text snippets", () => {
    const posts = [
      makePost({
        id: "cache-note",
        title: "浏览器缓存笔记",
        tags: ["HTTP"],
        body: "## 标题\n\n> [!TIP]\n> 使用 `Cache-Control` 和 **ETag** 控制协商缓存。",
      }),
      makePost({
        id: "other-note",
        title: "浏览器调试技巧",
        body: "只提到浏览器，不涉及缓存头。",
      }),
    ];

    const results = searchPublicPosts(posts, "浏览器 ETag");
    expect(results.map((item) => item.id)).toEqual(["cache-note"]);
    expect(results[0].snippet).not.toContain("[!TIP]");
    expect(results[0].snippet).not.toContain("**");
  });

  it("returns up to 6 latest public recommendations when query is empty", () => {
    const posts = Array.from({ length: 8 }, (_, index) =>
      makePost({ id: `post-${index}`, title: `文章 ${index}`, date: `2026-11-0${index + 1}` }),
    );
    const results = searchPublicPosts(posts, "   ");
    expect(results).toHaveLength(6);
  });

  it("never leaks private fixture content into public search results", async () => {
    const prev = process.env.CONTENT_ROOT;
    process.env.CONTENT_ROOT = "./content/fixtures";
    try {
      const all = await queryPublicSearch("");
      expect(all.some((item) => item.id === "private-sample")).toBe(false);

      const privateHits = await queryPublicSearch("私密");
      expect(privateHits.some((item) => item.id === "private-sample")).toBe(false);

      const publicHits = await queryPublicSearch("番茄");
      expect(publicHits.length).toBeGreaterThan(0);
    } finally {
      if (prev === undefined) delete process.env.CONTENT_ROOT;
      else process.env.CONTENT_ROOT = prev;
    }
  });

  it("segments unspaced Chinese multi-word queries and centers snippets on matched terms", () => {
    const posts = [
      makePost({
        id: "v60-curve",
        title: "手冲 V60 三段注水记录",
        tags: ["V60", "咖啡"],
        body: "先准备电子秤和滤纸，记录每次注水时间。今天尝试把手冲咖啡的萃取温度控制在 92°C，酸甜更均衡。",
      }),
      makePost({
        id: "tea-note",
        title: "冷泡茶记录",
        body: "只提到冷泡温度，不涉及咖啡。",
      }),
    ];

    const results = searchPublicPosts(posts, "手冲咖啡温度");
    expect(results.map((item) => item.id)).toEqual(["v60-curve"]);
    expect(results[0].matchedTerms).toEqual(expect.arrayContaining(["咖啡", "温度", "手", "冲"]));
    expect(results[0].snippet).toContain("咖啡");
    expect(results[0].snippet).toContain("温度");
  });

  it("ranks mixed Chinese-English queries by field weight (title > tags > summary > body)", () => {
    const posts = [
      makePost({
        id: "body-hit",
        title: "普通前端笔记",
        date: "2026-11-10",
        body: "正文末尾提到了 React 和服务端渲染。",
      }),
      makePost({
        id: "summary-hit",
        title: "架构笔记",
        date: "2026-11-09",
        summary: "记录 React 服务端拆分思路",
        body: "详细展开说明。",
      }),
      makePost({
        id: "tag-hit",
        title: "组件边界排查",
        date: "2026-11-08",
        tags: ["React", "服务端"],
        body: "具体步骤。",
      }),
      makePost({
        id: "title-hit",
        title: "React 服务端组件实践",
        date: "2026-11-01",
        body: "基础总结。",
      }),
    ];

    const results = searchPublicPosts(posts, "React服务端");
    expect(results.map((item) => item.id)).toEqual([
      "title-hit",
      "tag-hit",
      "summary-hit",
      "body-hit",
    ]);
  });

  it("handles special characters and XSS payloads safely with pure React mark rendering", () => {
    const posts = [
      makePost({
        id: "xss-note",
        title: "转义 <script>alert(1)</script> 笔记",
        body: "永远不要直接拼接 <script>alert(1)</script>，要用文本节点渲染。",
      }),
    ];

    expect(searchPublicPosts(posts, ".*[a-z](")).toEqual([]);
    expect(searchPublicPosts(posts, "!!!")).toEqual([]);
    expect(searchPublicPosts(posts, "<img onerror=alert(1)>")).toEqual([]);

    const hits = searchPublicPosts(posts, "<script>alert(1)</script>");
    expect(hits).toHaveLength(1);

    const html = renderToStaticMarkup(
      createElement(HighlightText, { text: hits[0].title, terms: hits[0].matchedTerms }),
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain('<mark class="rounded bg-pop-yellow px-0.5 text-ink">');

    const zhHtml = renderToStaticMarkup(
      createElement(HighlightText, {
        text: "手冲咖啡，萃取温度 92°C",
        terms: ["咖啡", "温度", "手", "冲"],
      }),
    );
    expect(zhHtml).toContain(
      '<mark class="rounded bg-pop-yellow px-0.5 text-ink">手冲咖啡</mark>',
    );
    expect(zhHtml).toContain(
      '<mark class="rounded bg-pop-yellow px-0.5 text-ink">温度</mark>',
    );
  });
});

describe("precomputed search index cache", () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    clearContentCache();
    vi.unstubAllEnvs();
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  it("reuses precomputed search index across keystrokes and refreshes incrementally on file edit", async () => {
    clearContentCache();
    const root = await mkdtemp(join(tmpdir(), "daytrace-search-cache-"));
    tempDirs.push(root);
    vi.stubEnv("CONTENT_ROOT", root);

    await mkdir(join(root, "post-a"), { recursive: true });
    await mkdir(join(root, "post-b"), { recursive: true });

    const fileA = join(root, "post-a", "index.md");
    const fileB = join(root, "post-b", "index.md");

    await writeFile(
      fileA,
      '---\nid: post-a\ntitle: "手冲咖啡实验"\ncategory: life\ndate: "2026-11-01"\nvisibility: public\n---\n\n用 92°C 水温萃取。\n',
    );
    await writeFile(
      fileB,
      '---\nid: post-b\ntitle: "浏览器缓存"\ncategory: tech\ndate: "2026-11-02"\nvisibility: public\n---\n\n检查 Cache-Control。\n',
    );

    const first = await queryPublicSearch("手冲咖啡");
    expect(first.map((item) => item.id)).toEqual(["post-a"]);
    expect(getSearchIndexStats()).toEqual({ documentBuilds: 2, indexBuilds: 1 });
    expect(getContentCacheStats()).toMatchObject({ publicMisses: 1, publicHits: 0, fileReads: 2 });

    // Subsequent queries hit the precomputed index with zero extra document or index builds.
    const second = await queryPublicSearch("浏览器");
    expect(second.map((item) => item.id)).toEqual(["post-b"]);
    const third = await queryPublicSearch("手冲咖啡温度");
    expect(third.map((item) => item.id)).toEqual([]);

    expect(getSearchIndexStats()).toEqual({ documentBuilds: 2, indexBuilds: 1 });
    expect(getContentCacheStats()).toMatchObject({ publicMisses: 1, publicHits: 2, fileReads: 2 });

    // Updating only post-a rebuilds only 1 document and refreshes search hits immediately.
    await writeFile(
      fileA,
      '---\nid: post-a\ntitle: "手冲咖啡实验"\ncategory: life\ndate: "2026-11-01"\nvisibility: public\n---\n\n用 92°C 萃取温度记录风味。\n',
    );
    const later = new Date(Date.now() + 5000);
    await utimes(fileA, later, later);

    const afterEdit = await queryPublicSearch("手冲咖啡温度");
    expect(afterEdit.map((item) => item.id)).toEqual(["post-a"]);
    expect(getSearchIndexStats()).toEqual({ documentBuilds: 3, indexBuilds: 2 });
    expect(getContentCacheStats()).toMatchObject({ publicMisses: 2, publicHits: 2, fileReads: 3 });
  });
});
