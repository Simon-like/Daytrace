import "server-only";

import { getPublicPosts, type Post, type PublicPost } from "../content/loader";
import type { Frontmatter } from "../content/schema";

export type SearchResultItem = {
  id: string;
  title: string;
  category: Frontmatter["category"];
  date: string;
  tags: string[];
  snippet: string;
};

function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) =>
      block
        .replace(/^```[^\n]*\n?/, "")
        .replace(/\n?```$/, "")
        .replace(/\s+/g, " "),
    )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*>\s*\[!(?:TIP|NOTE|REVISION)(?:\s+\d{4}-\d{2}-\d{2})?\]\s*/gim, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSnippet(post: Post, plainBody: string, tokens: string[]): string {
  const maxLen = 96;
  if (tokens.length === 0) {
    const base = post.summary?.trim() || plainBody;
    return base.length > maxLen ? `${base.slice(0, maxLen).trim()}…` : base;
  }

  const lowerBody = plainBody.toLowerCase();
  let matchIndex = -1;
  for (const token of tokens) {
    const idx = lowerBody.indexOf(token);
    if (idx !== -1 && (matchIndex === -1 || idx < matchIndex)) {
      matchIndex = idx;
    }
  }

  if (matchIndex === -1) {
    const base = post.summary?.trim() || plainBody;
    return base.length > maxLen ? `${base.slice(0, maxLen).trim()}…` : base;
  }

  const start = Math.max(0, matchIndex - 28);
  const end = Math.min(plainBody.length, start + maxLen);
  const slice = plainBody.slice(start, end).trim();
  const prefix = start > 0 ? "…" : "";
  const suffix = end < plainBody.length ? "…" : "";
  return `${prefix}${slice}${suffix}`;
}

export function searchPosts(
  posts: Post[],
  rawQuery: string,
  limit = 8,
): SearchResultItem[] {
  const safeLimit = Math.max(1, Math.min(limit, 20));
  const normalized = rawQuery.trim().toLowerCase();

  if (!normalized) {
    return posts.slice(0, Math.min(safeLimit, 6)).map((post) => ({
      id: post.id,
      title: post.title,
      category: post.category,
      date: post.date,
      tags: post.tags,
      snippet: buildSnippet(post, stripMarkdown(post.body), []),
    }));
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const scored: Array<{ score: number; post: Post; plainBody: string }> = [];

  for (const post of posts) {
    const titleLower = post.title.toLowerCase();
    const tagsLower = post.tags.map((tag) => tag.toLowerCase());
    const summaryLower = (post.summary ?? "").toLowerCase();
    const plainBody = stripMarkdown(post.body);
    const bodyLower = plainBody.toLowerCase();

    let score = 0;
    let matchedAll = true;

    if (titleLower === normalized) score += 120;
    else if (titleLower.includes(normalized)) score += 80;

    for (const token of tokens) {
      let tokenScore = 0;
      if (titleLower.includes(token)) tokenScore += 40;
      if (tagsLower.some((tag) => tag === token)) tokenScore += 28;
      else if (tagsLower.some((tag) => tag.includes(token))) tokenScore += 18;
      if (summaryLower.includes(token)) tokenScore += 12;
      if (bodyLower.includes(token)) tokenScore += 6;

      if (tokenScore === 0) {
        matchedAll = false;
        break;
      }
      score += tokenScore;
    }

    if (matchedAll && score > 0) {
      scored.push({ score, post, plainBody });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.post.date.localeCompare(a.post.date) ||
      a.post.id.localeCompare(b.post.id),
  );

  return scored.slice(0, safeLimit).map(({ post, plainBody }) => ({
    id: post.id,
    title: post.title,
    category: post.category,
    date: post.date,
    tags: post.tags,
    snippet: buildSnippet(post, plainBody, tokens),
  }));
}

export function searchPublicPosts(posts: PublicPost[], rawQuery: string, limit = 8): SearchResultItem[] {
  return searchPosts(posts, rawQuery, limit);
}

export async function queryPublicSearch(rawQuery: string, limit = 8): Promise<SearchResultItem[]> {
  const posts = await getPublicPosts();
  return searchPublicPosts(posts, rawQuery, limit);
}
