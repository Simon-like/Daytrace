import { describe, expect, it, vi } from "vitest";
import {
  collectArchiveTags,
  filterAndGroupArchivePosts,
  parseArchiveCategory,
  parseArchiveTag,
} from "../../src/server/content/archive";
import type { PublicPost } from "../../src/server/content/loader";

vi.mock("server-only", () => ({}));

const samplePosts: PublicPost[] = [
  {
    id: "micro-frontend-boundaries",
    title: "微前端踩坑记",
    category: "tech",
    date: "2026-11-01",
    visibility: "public",
    status: "published",
    pinned: false,
    tags: ["微前端", "排查"],
    related: [],
    revisions: [],
    body: "正文内容",
  },
  {
    id: "tomato-eggs",
    title: "番茄炒蛋",
    category: "life",
    date: "2026-11-17",
    visibility: "public",
    status: "published",
    pinned: false,
    tags: ["厨房"],
    related: [],
    revisions: [],
    body: "做法",
  },
  {
    id: "old-note",
    title: "去年的一篇排查",
    category: "tech",
    date: "2025-09-12",
    visibility: "public",
    status: "published",
    pinned: false,
    tags: ["排查"],
    related: [],
    revisions: [],
    body: "旧记录",
  },
];

describe("archive helpers", () => {
  it("parses valid category and tag search params safely", () => {
    expect(parseArchiveCategory("tech")).toBe("tech");
    expect(parseArchiveCategory(["life", "tech"])).toBe("life");
    expect(parseArchiveCategory("unknown")).toBeUndefined();
    expect(parseArchiveTag(" 微前端 ")).toBe("微前端");
    expect(parseArchiveTag("   ")).toBeUndefined();
  });

  it("collects tag counts sorted by frequency then Chinese collation", () => {
    expect(collectArchiveTags(samplePosts)).toEqual([
      { name: "排查", count: 2 },
      { name: "厨房", count: 1 },
      { name: "微前端", count: 1 },
    ]);
  });

  it("filters by category and tag and groups descending by year", () => {
    const allGrouped = filterAndGroupArchivePosts(samplePosts, {});
    expect(allGrouped.map((group) => group.year)).toEqual(["2026", "2025"]);
    expect(allGrouped[0].posts.map((post) => post.id)).toEqual([
      "micro-frontend-boundaries",
      "tomato-eggs",
    ]);

    const techMicro = filterAndGroupArchivePosts(samplePosts, {
      category: "tech",
      tag: "微前端",
    });
    expect(techMicro).toHaveLength(1);
    expect(techMicro[0].posts.map((post) => post.id)).toEqual(["micro-frontend-boundaries"]);

    expect(filterAndGroupArchivePosts(samplePosts, { category: "reflection" })).toEqual([]);
  });
});
