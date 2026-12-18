import "server-only";

import type { Post } from "../content/cache";
import type { Frontmatter } from "../content/schema";

export type SearchResultItem = {
  id: string;
  title: string;
  category: Frontmatter["category"];
  date: string;
  tags: string[];
  snippet: string;
  matchedTerms: string[];
};

export type SearchDocument = {
  post: Post;
  plainBody: string;
  titleLower: string;
  tagsLower: string[];
  summaryLower: string;
  bodyLower: string;
  titleTokens: Set<string>;
  tagTokens: Set<string>;
  summaryTokens: Set<string>;
  bodyTokens: Set<string>;
};

export type SearchIndex = {
  documents: SearchDocument[];
};

export type SearchIndexStats = {
  documentBuilds: number;
  indexBuilds: number;
};

type SearchStatsStore = {
  documentBuilds: number;
  indexBuilds: number;
};

const SEARCH_STATS_SYMBOL = Symbol.for("daytrace.searchIndexStats");
const MAX_QUERY_LENGTH = 256;
const MAX_SNIPPET_LENGTH = 96;
const zhSegmenter = new Intl.Segmenter("zh-CN", { granularity: "word" });

type GlobalWithSearchStats = typeof globalThis & {
  [SEARCH_STATS_SYMBOL]?: SearchStatsStore;
};

function getStatsStore(): SearchStatsStore {
  const globalTarget = globalThis as GlobalWithSearchStats;
  if (!globalTarget[SEARCH_STATS_SYMBOL]) {
    globalTarget[SEARCH_STATS_SYMBOL] = {
      documentBuilds: 0,
      indexBuilds: 0,
    };
  }
  return globalTarget[SEARCH_STATS_SYMBOL];
}

export function clearSearchIndexStats(): void {
  const store = getStatsStore();
  store.documentBuilds = 0;
  store.indexBuilds = 0;
}

export function getSearchIndexStats(): SearchIndexStats {
  return { ...getStatsStore() };
}

export function stripMarkdown(markdown: string): string {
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

export function segmentSearchText(text: string): string[] {
  const lower = text.trim().toLowerCase();
  if (!lower) return [];

  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of zhSegmenter.segment(lower)) {
    if (!part.isWordLike) continue;
    if (!seen.has(part.segment)) {
      seen.add(part.segment);
      tokens.push(part.segment);
    }
  }
  return tokens;
}

function segmentToSet(text: string): Set<string> {
  return new Set(segmentSearchText(text));
}

function isSubstrMatchable(term: string): boolean {
  return [...term].length > 1;
}

function scoreUnit(
  doc: SearchDocument,
  term: string,
  options: { allowSubstr?: boolean } = {},
): number {
  const allowSubstr = options.allowSubstr ?? isSubstrMatchable(term);
  let score = 0;

  if (doc.titleLower === term) score += 60;
  else if (doc.titleTokens.has(term)) score += 45;
  else if (allowSubstr && doc.titleLower.includes(term)) score += 35;

  if (doc.tagsLower.some((tag) => tag === term)) score += 28;
  else if (doc.tagTokens.has(term)) score += 22;
  else if (allowSubstr && doc.tagsLower.some((tag) => tag.includes(term))) score += 16;

  if (doc.summaryTokens.has(term)) score += 14;
  else if (allowSubstr && doc.summaryLower.includes(term)) score += 10;

  if (doc.bodyTokens.has(term)) score += 7;
  else if (allowSubstr && doc.bodyLower.includes(term)) score += 5;

  return score;
}

function scoreContiguousPhrase(doc: SearchDocument, phrase: string): number {
  let score = 0;
  if (doc.titleLower === phrase) score += 120;
  else if (doc.titleLower.includes(phrase)) score += 80;

  if (doc.tagsLower.some((tag) => tag === phrase)) score += 36;
  else if (doc.tagsLower.some((tag) => tag.includes(phrase))) score += 22;

  if (doc.summaryLower.includes(phrase)) score += 18;
  if (doc.bodyLower.includes(phrase)) score += 10;
  return score;
}

function buildSnippet(
  doc: SearchDocument,
  normalizedQuery: string,
  matchedTerms: string[],
): string {
  const { post, plainBody, bodyLower } = doc;
  if (!normalizedQuery || matchedTerms.length === 0) {
    const base = post.summary?.trim() || plainBody;
    return base.length > MAX_SNIPPET_LENGTH
      ? `${base.slice(0, MAX_SNIPPET_LENGTH).trim()}…`
      : base;
  }

  const candidatePositions: number[] = [];
  const fullIdx = bodyLower.indexOf(normalizedQuery);
  if (fullIdx !== -1) {
    candidatePositions.push(fullIdx);
  }

  for (const term of matchedTerms) {
    let cursor = 0;
    let found = 0;
    while (cursor < bodyLower.length && found < 5) {
      const idx = bodyLower.indexOf(term, cursor);
      if (idx === -1) break;
      candidatePositions.push(idx);
      cursor = idx + Math.max(1, term.length);
      found += 1;
    }
  }

  if (candidatePositions.length === 0) {
    const base = post.summary?.trim() || plainBody;
    return base.length > MAX_SNIPPET_LENGTH
      ? `${base.slice(0, MAX_SNIPPET_LENGTH).trim()}…`
      : base;
  }

  let bestAnchor = candidatePositions[0];
  let bestRank = -1;

  for (const pos of candidatePositions) {
    const winStart = Math.max(0, pos - 28);
    const winEnd = Math.min(bodyLower.length, winStart + MAX_SNIPPET_LENGTH);
    const windowText = bodyLower.slice(winStart, winEnd);

    let coveredCount = 0;
    let coveredChars = 0;
    for (const term of matchedTerms) {
      if (windowText.includes(term)) {
        coveredCount += 1;
        coveredChars += term.length;
      }
    }

    const rank = coveredCount * 100 + coveredChars * 10;
    if (rank > bestRank || (rank === bestRank && pos < bestAnchor)) {
      bestRank = rank;
      bestAnchor = pos;
    }
  }

  const start = Math.max(0, bestAnchor - 28);
  const end = Math.min(plainBody.length, start + MAX_SNIPPET_LENGTH);
  const slice = plainBody.slice(start, end).trim();
  const prefix = start > 0 ? "…" : "";
  const suffix = end < plainBody.length ? "…" : "";
  return `${prefix}${slice}${suffix}`;
}

export function buildSearchDocument(post: Post): SearchDocument {
  getStatsStore().documentBuilds += 1;

  const titleLower = post.title.toLowerCase();
  const tagsLower = post.tags.map((tag) => tag.toLowerCase());
  const summaryLower = (post.summary ?? "").toLowerCase();
  const plainBody = stripMarkdown(post.body);
  const bodyLower = plainBody.toLowerCase();

  const tagTokens = new Set<string>();
  for (const tag of tagsLower) {
    for (const token of segmentSearchText(tag)) {
      tagTokens.add(token);
    }
  }

  return {
    post,
    plainBody,
    titleLower,
    tagsLower,
    summaryLower,
    bodyLower,
    titleTokens: segmentToSet(titleLower),
    tagTokens,
    summaryTokens: segmentToSet(summaryLower),
    bodyTokens: segmentToSet(bodyLower),
  };
}

export function buildSearchIndexFromDocuments(documents: SearchDocument[]): SearchIndex {
  getStatsStore().indexBuilds += 1;
  return { documents };
}

export function buildSearchIndex(posts: Post[]): SearchIndex {
  return buildSearchIndexFromDocuments(posts.map((post) => buildSearchDocument(post)));
}

export function searchIndexedPosts(
  index: SearchIndex,
  rawQuery: string,
  limit = 8,
): SearchResultItem[] {
  const safeLimit = Math.max(1, Math.min(limit, 20));
  const normalized = rawQuery.trim().slice(0, MAX_QUERY_LENGTH).toLowerCase();

  if (!normalized) {
    return index.documents.slice(0, Math.min(safeLimit, 6)).map((doc) => ({
      id: doc.post.id,
      title: doc.post.title,
      category: doc.post.category,
      date: doc.post.date,
      tags: doc.post.tags,
      snippet: buildSnippet(doc, "", []),
      matchedTerms: [],
    }));
  }

  const clauses = normalized.split(/\s+/).filter(Boolean);
  const analyzedClauses = clauses.map((clause) => ({
    clause,
    segments: segmentSearchText(clause),
  }));

  const scored: Array<{ score: number; doc: SearchDocument; matchedTerms: string[] }> = [];

  for (const doc of index.documents) {
    let score = clauses.length > 1 ? scoreContiguousPhrase(doc, normalized) : 0;
    let matchedAll = true;
    const matchedTermSet = new Set<string>();

    for (const { clause, segments } of analyzedClauses) {
      if (segments.length === 0) {
        const literalScore = scoreUnit(doc, clause, { allowSubstr: true });
        if (literalScore === 0) {
          matchedAll = false;
          break;
        }
        score += literalScore;
        matchedTermSet.add(clause);
        continue;
      }

      if (segments.length === 1 && segments[0] === clause) {
        const isNonAscii = (clause.codePointAt(0) ?? 0) > 0x7f;
        const singleScore = scoreUnit(doc, clause, {
          allowSubstr: isNonAscii || isSubstrMatchable(clause),
        });
        if (singleScore === 0) {
          matchedAll = false;
          break;
        }
        score += singleScore;
        matchedTermSet.add(clause);
        continue;
      }

      const clauseExactScore = scoreUnit(doc, clause, { allowSubstr: false });
      const clausePhraseScore = scoreContiguousPhrase(doc, clause);
      if (clauseExactScore > 0 || clausePhraseScore > 0) {
        score += clauseExactScore + clausePhraseScore;
        matchedTermSet.add(clause);
        continue;
      }

      let segmentSum = 0;
      let allSegmentsMatched = true;
      for (const segment of segments) {
        const segScore = scoreUnit(doc, segment);
        if (segScore === 0) {
          allSegmentsMatched = false;
          break;
        }
        segmentSum += segScore;
      }

      if (!allSegmentsMatched) {
        matchedAll = false;
        break;
      }

      score += Math.max(1, Math.round(segmentSum / segments.length));
      for (const segment of segments) {
        matchedTermSet.add(segment);
      }
    }

    if (matchedAll && score > 0) {
      const matchedTerms = Array.from(matchedTermSet).sort((a, b) => b.length - a.length);
      scored.push({ score, doc, matchedTerms });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.doc.post.date.localeCompare(a.doc.post.date) ||
      a.doc.post.id.localeCompare(b.doc.post.id),
  );

  return scored.slice(0, safeLimit).map(({ doc, matchedTerms }) => ({
    id: doc.post.id,
    title: doc.post.title,
    category: doc.post.category,
    date: doc.post.date,
    tags: doc.post.tags,
    snippet: buildSnippet(doc, normalized, matchedTerms),
    matchedTerms,
  }));
}
