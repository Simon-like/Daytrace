import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  root = await mkdtemp(join(tmpdir(), "daytrace-content-"));
  vi.stubEnv("CONTENT_ROOT", root);
});

afterEach(async () => {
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

  it("ships five public sample records and excludes the synthetic private sample", async () => {
    vi.stubEnv("CONTENT_ROOT", "");
    const posts = await getPublicPosts();

    expect(posts).toHaveLength(5);
    expect(new Set(posts.map(({ category }) => category))).toEqual(new Set(["tech", "life", "reflection"]));
    expect(posts.filter(({ pinned }) => pinned)).toHaveLength(1);
    expect(posts.filter(({ revisions }) => revisions.length > 0)).toHaveLength(1);
    expect(await getPublicPostById("fixture-private-sample")).toBeUndefined();
  });
});
