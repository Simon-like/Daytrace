import "server-only";

import { cache } from "react";
import { hasOwnerSession } from "../auth/session";
import {
  isPublicPost,
  loadScopedPosts,
  type Post,
  type PublicPost,
  type StoredPost,
} from "./cache";
import { getContentRoot } from "./source";

export type { Post, PublicPost };

const readPosts = cache(async (contentRoot: string, owner: boolean): Promise<StoredPost[]> => {
  return loadScopedPosts(contentRoot, owner ? "owner" : "public");
});

export async function getOwnerPosts(): Promise<Post[]> {
  if (!(await hasOwnerSession())) return [];
  return (await readPosts(getContentRoot(), true)).map(({ post }) => post);
}

export async function getPublicPosts(): Promise<PublicPost[]> {
  return (await readPosts(getContentRoot(), false)).map(({ post }) => post).filter(isPublicPost);
}

export async function getPublicPostById(id: string): Promise<PublicPost | undefined> {
  return (await getPublicPosts()).find((post) => post.id === id);
}

export async function getOwnerPostById(id: string): Promise<Post | undefined> {
  return (await getOwnerPosts()).find((post) => post.id === id);
}

export async function getMediaPostDirectory(id: string): Promise<string | undefined> {
  const publicPost = (await readPosts(getContentRoot(), false)).find(({ post }) => post.id === id);
  if (publicPost) return publicPost.directory;
  if (!(await hasOwnerSession())) return;

  return (await readPosts(getContentRoot(), true)).find(({ post }) => post.id === id)?.directory;
}
