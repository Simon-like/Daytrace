import "server-only";

import {
  getOwnerSearchIndex,
  getPublicSearchIndex,
  type Post,
  type PublicPost,
} from "../content/loader";
import {
  buildSearchIndex,
  searchIndexedPosts,
  type SearchResultItem,
} from "./search-index";

export type { SearchResultItem };

export function searchPosts(
  posts: Post[],
  rawQuery: string,
  limit = 8,
): SearchResultItem[] {
  return searchIndexedPosts(buildSearchIndex(posts), rawQuery, limit);
}

export function searchPublicPosts(
  posts: PublicPost[],
  rawQuery: string,
  limit = 8,
): SearchResultItem[] {
  return searchPosts(posts, rawQuery, limit);
}

export async function queryPublicSearch(
  rawQuery: string,
  limit = 8,
): Promise<SearchResultItem[]> {
  const index = await getPublicSearchIndex();
  return searchIndexedPosts(index, rawQuery, limit);
}

export async function queryOwnerSearch(
  rawQuery: string,
  limit = 8,
): Promise<SearchResultItem[]> {
  const index = await getOwnerSearchIndex();
  return searchIndexedPosts(index, rawQuery, limit);
}
