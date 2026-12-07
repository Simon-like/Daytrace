import "server-only";

import { readdir, readFile, realpath } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import matter from "gray-matter";
import { cache } from "react";
import { hasOwnerSession } from "../auth/session";
import { frontmatterSchema, type Frontmatter } from "./schema";

export type Post = Frontmatter & { body: string };

export type PublicPost = Post & {
  visibility: "public";
  status: "published";
};

async function* indexFiles(directory: string, privateDirectory?: string): AsyncGenerator<string> {
  if (privateDirectory && (directory === privateDirectory || directory.startsWith(privateDirectory + sep))) return;

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      yield* indexFiles(path, privateDirectory);
    } else if (entry.isFile() && entry.name === "index.md") {
      yield path;
    }
  }
}

function parsePost(source: string): Post | undefined {
  // Accept plain YAML frontmatter only, so gray-matter cannot select another engine.
  if (!/^\uFEFF?---[ \t]*\r?\n/u.test(source)) return;

  let parsed: ReturnType<typeof matter>;
  try {
    parsed = matter(source, { language: "yaml" });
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
    if (path.startsWith(privateDirectory + sep)) post.visibility = "private";
    if (owner || isPublic(post)) posts.push({ post, directory: dirname(path) });
  }

  return posts.sort((a, b) => b.post.date.localeCompare(a.post.date) || a.post.id.localeCompare(b.post.id));
});

function contentRoot() {
  return process.env.CONTENT_ROOT || "./content/fixtures";
}

export async function getOwnerPosts(): Promise<Post[]> {
  if (!(await hasOwnerSession())) return [];
  return (await readPosts(contentRoot(), true)).map(({ post }) => post);
}

export async function getPublicPosts(): Promise<PublicPost[]> {
  return (await readPosts(contentRoot(), false)).map(({ post }) => post).filter(isPublic);
}

export async function getPublicPostById(id: string): Promise<PublicPost | undefined> {
  return (await getPublicPosts()).find((post) => post.id === id);
}

export async function getOwnerPostById(id: string): Promise<Post | undefined> {
  return (await getOwnerPosts()).find((post) => post.id === id);
}

export async function getMediaPostDirectory(id: string): Promise<string | undefined> {
  const publicPost = (await readPosts(contentRoot(), false)).find(({ post }) => post.id === id);
  if (publicPost) return publicPost.directory;
  if (!(await hasOwnerSession())) return;

  return (await readPosts(contentRoot(), true)).find(({ post }) => post.id === id)?.directory;
}
