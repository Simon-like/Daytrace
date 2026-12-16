import { mkdtemp, mkdir, readFile, rm, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearContentCache, getContentCacheStats } from "../../src/server/content/cache";
import { getPublicPostById, getPublicPosts } from "../../src/server/content/loader";

vi.mock("server-only", () => ({}));

let root: string;

async function addPost(id: string, frontmatter = "", date = "2026-11-02", directory = id) {
  const folder = join(root, directory);
  await mkdir(folder, { recursive: true });
  await writeFile(
    join(folder, "index.md"),
    `---\nid: ${id}\ntitle: ${id}\ncategory: tech\ndate: "${date}"\n${frontmatter}\n---\n\n# 正文\n`,
  );
}

beforeEach(async () => {
  clearContentCache();
  root = await mkdtemp(join(tmpdir(), "daytrace-content-"));
  vi.stubEnv("CONTENT_ROOT", root);
});

afterEach(async () => {
  clearContentCache();
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

describe("public content loader", () => {
  it("treats missing visibility as private", async () => {
    await addPost("implicit-private");
    await addPost("explicit-public", "visibility: public");

    expect((await getPublicPosts()).map(({ id }) => id)).toEqual(["explicit-public"]);
    expect(await getPublicPostById("implicit-private")).toBeUndefined();
  });

  it("keeps private and draft posts out of both public lookups", async () => {
    await addPost("private", "visibility: private\nstatus: published\npinned: true");
    await addPost("draft", "visibility: public\nstatus: draft\npinned: true");
    await addPost("published", "visibility: public\nstatus: published");

    expect((await getPublicPosts()).map(({ id }) => id)).toEqual(["published"]);
    expect(await getPublicPostById("published")).toMatchObject({ status: "published" });
    expect(await getPublicPostById("private")).toBeUndefined();
    expect(await getPublicPostById("draft")).toBeUndefined();
  });

  it("scans nested index files and returns newest posts first with their pinned flag and revisions", async () => {
    await addPost("older", "visibility: public\npinned: true", "2026-10-01");
    await addPost("newer", 'visibility: public\nrevisions:\n  - date: "2026-11-05"\n    note: 补充记录', "2026-11-02", "public/newer");
    await writeFile(join(root, "other.md"), await readFile(join(root, "older/index.md")));

    expect((await getPublicPosts()).map(({ id, pinned }) => [id, pinned])).toEqual([
      ["newer", false],
      ["older", true],
    ]);
    expect(await getPublicPostById("newer")).toMatchObject({
      status: "published",
      revisions: [{ date: "2026-11-05", note: "补充记录" }],
    });
  });

  it("skips invalid metadata and malformed YAML without hiding valid records", async () => {
    await addPost("invalid-date", "visibility: public", "2026-02-30");
    await addPost("unknown-visibility", "visibility: PUBLIC");
    await addPost("invalid-revision", 'visibility: public\nrevisions:\n  - date: "2026-11-05"');
    await addPost("invalid-cover", "visibility: public\ncover: ../private.jpg");
    await addPost("broken-yaml", "visibility: public\ntags: [");
    await addPost("valid", "visibility: public");

    expect((await getPublicPosts()).map(({ id }) => id)).toEqual(["valid"]);
  });

  it("ignores symbolic links in the content tree", async () => {
    await addPost("linked", "visibility: public");
    await mkdir(join(root, "alias"));
    await symlink(join(root, "linked", "index.md"), join(root, "alias", "index.md"));
    await symlink(join(root, "linked"), join(root, "linked-dir"), "dir");

    expect((await getPublicPosts()).map(({ id }) => id)).toEqual(["linked"]);
  });

  it("ships six public sample records and excludes the synthetic private sample", async () => {
    vi.stubEnv("CONTENT_ROOT", "");
    const posts = await getPublicPosts();

    expect(posts).toHaveLength(6);
    expect(new Set(posts.map(({ category }) => category))).toEqual(new Set(["tech", "life", "reflection"]));
    expect(posts.filter(({ pinned }) => pinned)).toHaveLength(1);
    expect(posts.filter(({ revisions }) => revisions.length > 0)).toHaveLength(1);
    expect(await getPublicPostById("fixture-private-sample")).toBeUndefined();
  });

  it("hits the cross-request snapshot cache when files are unchanged and refreshes incrementally on changes", async () => {
    await addPost("first", "visibility: public", "2026-11-01");
    await addPost("second", "visibility: public", "2026-11-02");
    await addPost("hidden", "visibility: private", "2026-11-03");

    const initial = await getPublicPosts();
    expect(initial.map(({ id }) => id)).toEqual(["second", "first"]);
    expect(getContentCacheStats()).toMatchObject({
      publicMisses: 1,
      publicHits: 0,
      fileReads: 3,
      publicRoots: 1,
      ownerRoots: 0,
    });

    // Repeated reads without file changes hit memory snapshot with zero extra file reads.
    const secondRead = await getPublicPosts();
    expect(secondRead.map(({ id }) => id)).toEqual(["second", "first"]);
    expect(getContentCacheStats()).toMatchObject({
      publicMisses: 1,
      publicHits: 1,
      fileReads: 3,
    });

    // Modify one public post (and ensure mtime advances even if write happens within the same tick).
    const firstFile = join(root, "first", "index.md");
    await writeFile(
      firstFile,
      `---\nid: first\ntitle: updated-first-title\ncategory: tech\ndate: "2026-11-01"\nvisibility: public\n---\n\n# 更新正文\n`,
    );
    const updatedTime = new Date(Date.now() + 5000);
    await utimes(firstFile, updatedTime, updatedTime);

    const afterEdit = await getPublicPosts();
    expect(afterEdit.find(({ id }) => id === "first")?.title).toBe("updated-first-title");
    // "second" is reused from snapshot without re-reading; only "first" and uncached non-public "hidden" are read.
    expect(getContentCacheStats()).toMatchObject({
      publicMisses: 2,
      publicHits: 1,
      fileReads: 5,
    });

    // Adding a new post and deleting an existing post both invalidate the snapshot automatically.
    await addPost("third", "visibility: public", "2026-11-04");
    await rm(join(root, "second"), { recursive: true, force: true });

    const afterAddDelete = await getPublicPosts();
    expect(afterAddDelete.map(({ id }) => id)).toEqual(["third", "first"]);
    expect(await getPublicPostById("second")).toBeUndefined();

    // Flipping visibility from public -> private immediately removes it on next read.
    await writeFile(
      firstFile,
      `---\nid: first\ntitle: updated-first-title\ncategory: tech\ndate: "2026-11-01"\nvisibility: private\n---\n\n# 转为私密\n`,
    );
    const laterTime = new Date(Date.now() + 10000);
    await utimes(firstFile, laterTime, laterTime);

    expect((await getPublicPosts()).map(({ id }) => id)).toEqual(["third"]);
  });

  it("never scans or reads content/private during public snapshot builds", async () => {
    vi.stubEnv("CONTENT_ROOT", "./content");
    const posts = await getPublicPosts();
    const statsAfterFirst = getContentCacheStats();

    expect(posts.every((post) => post.visibility === "public" && post.status === "published")).toBe(true);
    expect(statsAfterFirst.ownerRoots).toBe(0);

    await getPublicPosts();
    expect(getContentCacheStats()).toMatchObject({
      publicHits: 1,
      fileReads: statsAfterFirst.fileReads,
    });
  });
});
