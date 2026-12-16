import "server-only";

import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { frontmatterSchema, type Frontmatter } from "./schema";
import { indexFiles, isWithinDirectory, readFrontmatter } from "./source";

export type Post = Frontmatter & { body: string };

export type PublicPost = Post & {
  visibility: "public";
  status: "published";
};

export type StoredPost = {
  post: Post;
  directory: string;
};

export type ContentScope = "public" | "owner";

export type ContentCacheStats = {
  publicHits: number;
  publicMisses: number;
  ownerHits: number;
  ownerMisses: number;
  fileReads: number;
  publicRoots: number;
  ownerRoots: number;
};

type FileCacheEntry = {
  mtimeMs: number;
  size: number;
  stored: StoredPost;
};

type ScopedSnapshot = {
  fingerprint: string;
  posts: StoredPost[];
  byFile: Map<string, FileCacheEntry>;
};

type ScannedFile = {
  path: string;
  rel: string;
  mtimeMs: number;
  size: number;
};

type ContentCacheStore = {
  publicSnapshots: Map<string, ScopedSnapshot>;
  ownerSnapshots: Map<string, ScopedSnapshot>;
  inFlight: Map<string, Promise<StoredPost[]>>;
  stats: {
    publicHits: number;
    publicMisses: number;
    ownerHits: number;
    ownerMisses: number;
    fileReads: number;
  };
};

const MAX_ROOT_CACHE_ENTRIES = 32;
const CACHE_STORE_SYMBOL = Symbol.for("daytrace.contentCacheStore");

type GlobalWithContentCache = typeof globalThis & {
  [CACHE_STORE_SYMBOL]?: ContentCacheStore;
};

function getCacheStore(): ContentCacheStore {
  const globalTarget = globalThis as GlobalWithContentCache;
  if (!globalTarget[CACHE_STORE_SYMBOL]) {
    globalTarget[CACHE_STORE_SYMBOL] = {
      publicSnapshots: new Map(),
      ownerSnapshots: new Map(),
      inFlight: new Map(),
      stats: {
        publicHits: 0,
        publicMisses: 0,
        ownerHits: 0,
        ownerMisses: 0,
        fileReads: 0,
      },
    };
  }
  return globalTarget[CACHE_STORE_SYMBOL];
}

function setBoundedSnapshot(
  bucket: Map<string, ScopedSnapshot>,
  key: string,
  snapshot: ScopedSnapshot,
): void {
  if (bucket.has(key)) {
    bucket.delete(key);
  } else if (bucket.size >= MAX_ROOT_CACHE_ENTRIES) {
    const oldestKey = bucket.keys().next().value;
    if (oldestKey !== undefined) {
      bucket.delete(oldestKey);
    }
  }
  bucket.set(key, snapshot);
}

export function isPublicPost(post: Post): post is PublicPost {
  return post.visibility === "public" && post.status === "published";
}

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

async function buildOrHitSnapshot(
  root: string,
  privateDirectory: string,
  cacheKey: string,
  scope: ContentScope,
): Promise<StoredPost[]> {
  const store = getCacheStore();
  const files: ScannedFile[] = [];
  const excluded = scope === "public" ? privateDirectory : undefined;

  for await (const path of indexFiles(root, excluded)) {
    const stats = await lstat(path).catch(() => undefined);
    if (!stats || !stats.isFile()) continue;
    files.push({
      path,
      rel: relative(root, path),
      mtimeMs: stats.mtimeMs,
      size: stats.size,
    });
  }

  files.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const fingerprint = files.map((file) => `${file.rel}\0${file.mtimeMs}\0${file.size}`).join("\n");

  // Physical bucket separation ensures public lookups never inspect owner snapshots.
  const bucket = scope === "public" ? store.publicSnapshots : store.ownerSnapshots;
  const existing = bucket.get(cacheKey);
  if (existing && existing.fingerprint === fingerprint) {
    bucket.delete(cacheKey);
    bucket.set(cacheKey, existing);
    if (scope === "public") store.stats.publicHits += 1;
    else store.stats.ownerHits += 1;
    return existing.posts;
  }

  if (scope === "public") store.stats.publicMisses += 1;
  else store.stats.ownerMisses += 1;

  const nextByFile = new Map<string, FileCacheEntry>();
  const posts: StoredPost[] = [];

  for (const file of files) {
    const previous = existing?.byFile.get(file.rel);
    if (previous && previous.mtimeMs === file.mtimeMs && previous.size === file.size) {
      nextByFile.set(file.rel, previous);
      posts.push(previous.stored);
      continue;
    }

    const source = await readFile(file.path, "utf8").catch(() => undefined);
    if (source === undefined) continue;
    store.stats.fileReads += 1;

    const post = parsePost(source);
    if (!post) continue;

    const withinPrivate = isWithinDirectory(file.path, privateDirectory);
    if (withinPrivate) {
      post.visibility = "private";
    }

    if (scope === "public" && (withinPrivate || !isPublicPost(post))) {
      continue;
    }

    const stored: StoredPost = { post, directory: dirname(file.path) };
    nextByFile.set(file.rel, {
      mtimeMs: file.mtimeMs,
      size: file.size,
      stored,
    });
    posts.push(stored);
  }

  posts.sort((a, b) => b.post.date.localeCompare(a.post.date) || a.post.id.localeCompare(b.post.id));
  setBoundedSnapshot(bucket, cacheKey, {
    fingerprint,
    posts,
    byFile: nextByFile,
  });

  return posts;
}

export async function loadScopedPosts(
  contentRoot: string,
  scope: ContentScope,
): Promise<StoredPost[]> {
  const root = await realpath(contentRoot);
  const projectDirectory = await realpath(".");
  const privatePath = resolve(projectDirectory, "content/private");
  const privateDirectory = await realpath(privatePath).catch(() => privatePath);
  const cacheKey = `${root}\0${privateDirectory}`;
  const inFlightKey = `${scope}\0${cacheKey}`;

  const store = getCacheStore();
  const pending = store.inFlight.get(inFlightKey);
  if (pending) return pending;

  const loadPromise = buildOrHitSnapshot(root, privateDirectory, cacheKey, scope).finally(() => {
    store.inFlight.delete(inFlightKey);
  });
  store.inFlight.set(inFlightKey, loadPromise);
  return loadPromise;
}

export function clearContentCache(): void {
  const store = getCacheStore();
  store.publicSnapshots.clear();
  store.ownerSnapshots.clear();
  store.inFlight.clear();
  store.stats = {
    publicHits: 0,
    publicMisses: 0,
    ownerHits: 0,
    ownerMisses: 0,
    fileReads: 0,
  };
}

export function getContentCacheStats(): ContentCacheStats {
  const store = getCacheStore();
  return {
    ...store.stats,
    publicRoots: store.publicSnapshots.size,
    ownerRoots: store.ownerSnapshots.size,
  };
}
