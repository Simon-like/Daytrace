import "server-only";

import type { PostPreview } from "@/components/blog/post-preview";
import type { PublicPost } from "./loader";
import { toPostPreview } from "./preview";

export type ArchiveCategory = PublicPost["category"];

export type ArchiveTagCount = {
  name: string;
  count: number;
};

export type ArchiveYearGroup = {
  year: string;
  posts: PostPreview[];
};

const VALID_CATEGORIES = new Set<ArchiveCategory>(["tech", "life", "reflection"]);

export function parseArchiveCategory(raw: string | string[] | undefined): ArchiveCategory | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  return VALID_CATEGORIES.has(value as ArchiveCategory) ? (value as ArchiveCategory) : undefined;
}

export function parseArchiveTag(raw: string | string[] | undefined): string | undefined {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value : undefined;
}

export function collectArchiveTags(posts: PublicPost[]): ArchiveTagCount[] {
  const counts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-CN"));
}

export function filterAndGroupArchivePosts(
  posts: PublicPost[],
  filters: { category?: ArchiveCategory; tag?: string },
): ArchiveYearGroup[] {
  const filtered = posts.filter((post) => {
    if (filters.category && post.category !== filters.category) return false;
    if (filters.tag && !post.tags.includes(filters.tag)) return false;
    return true;
  });

  const groups = new Map<string, PostPreview[]>();
  for (const post of filtered) {
    const year = post.date.slice(0, 4);
    const list = groups.get(year);
    const preview = toPostPreview(post);
    if (list) {
      list.push(preview);
    } else {
      groups.set(year, [preview]);
    }
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, groupPosts]) => ({ year, posts: groupPosts }));
}
