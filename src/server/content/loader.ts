import "server-only";

import { readFile, realpath } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { cache } from "react";
import { hasOwnerSession } from "../auth/session";
import { frontmatterSchema, type Frontmatter } from "./schema";
import { getContentRoot, indexFiles, isWithinDirectory, readFrontmatter } from "./source";

export type Post = Frontmatter & { body: string };

export type PublicPost = Post & {
  visibility: "public";
  status: "published";
};

function parsePost(source: string): Post | undefined {
  let parsed: ReturnType<typeof readFrontmatter>;
  try {
    parsed = readFrontmatter(source);
  } catch {
    return;
  }

  const result = frontmatterSchema.safeParse(parsed.data);
  if (!result.success) return;

  return { ...result.data, body: parsed.content };
}

function isPublic(post: Post): post is PublicPost {
  return post.visibility === "public" && post.status === "published";
}

type StoredPost = { post: Post; directory: string };

const readPosts = cache(async (contentRoot: string, owner: boolean): Promise<StoredPost[]> => {
  const root = await realpath(contentRoot);
  const projectDirectory = await realpath(".");
  const privatePath = resolve(projectDirectory, "content/private");
  const privateDirectory = await realpath(privatePath).catch(() => privatePath);
  const posts: StoredPost[] = [];

  for await (const path of indexFiles(root, owner ? undefined : privateDirectory)) {
    const post = parsePost(await readFile(path, "utf8"));
    if (!post) continue;
    if (isWithinDirectory(path, privateDirectory)) post.visibility = "private";
    if (owner || isPublic(post)) posts.push({ post, directory: dirname(path) });
  }

  return posts.sort((a, b) => b.post.date.localeCompare(a.post.date) || a.post.id.localeCompare(b.post.id));
});

export async function getOwnerPosts(): Promise<Post[]> {
  if (!(await hasOwnerSession())) return [];
  return (await readPosts(getContentRoot(), true)).map(({ post }) => post);
}

export async function getPublicPosts(): Promise<PublicPost[]> {
  return (await readPosts(getContentRoot(), false)).map(({ post }) => post).filter(isPublic);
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
