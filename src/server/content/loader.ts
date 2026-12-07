import "server-only";

import { readdir, readFile, realpath } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import matter from "gray-matter";
import { cache } from "react";
import { frontmatterSchema, type Frontmatter } from "./schema";

export type PublicPost = Frontmatter & {
  visibility: "public";
  status: "published";
  body: string;
};

async function* indexFiles(directory: string, privateDirectory: string): AsyncGenerator<string> {
  if (directory === privateDirectory || directory.startsWith(privateDirectory + sep)) return;

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      yield* indexFiles(path, privateDirectory);
    } else if (entry.isFile() && entry.name === "index.md") {
      yield path;
    }
  }
}

function parsePublicPost(source: string): PublicPost | undefined {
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

  const { visibility, status } = result.data;
  if (visibility !== "public" || status !== "published") return;

  return { ...result.data, visibility, status, body: parsed.content };
}

const readPublicPosts = cache(async (contentRoot: string): Promise<PublicPost[]> => {
  const root = await realpath(contentRoot);
  const projectDirectory = await realpath(".");
  const privateDirectory = resolve(projectDirectory, "content/private");
  const posts: PublicPost[] = [];

  for await (const path of indexFiles(root, privateDirectory)) {
    const post = parsePublicPost(await readFile(path, "utf8"));
    if (post) posts.push(post);
  }

  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
});

export async function getPublicPosts(): Promise<PublicPost[]> {
  return readPublicPosts(process.env.CONTENT_ROOT || "./content/fixtures");
}

export async function getPublicPostById(id: string): Promise<PublicPost | undefined> {
  return (await getPublicPosts()).find((post) => post.id === id);
}
