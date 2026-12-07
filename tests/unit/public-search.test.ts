import { describe, expect, it, vi } from "vitest";
import type { PublicPost } from "../../src/server/content/loader";

vi.mock("server-only", () => ({}));

import { queryPublicSearch, searchPublicPosts } from "../../src/server/search/public-search";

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
});
