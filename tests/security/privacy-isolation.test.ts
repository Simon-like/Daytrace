import { scryptSync } from "node:crypto";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { readCookie, notFound, redirect } = vi.hoisted(() => ({
  readCookie: vi.fn<(name: string) => { value: string } | undefined>(),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: readCookie }) }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(), notFound, redirect,
}));
vi.mock("next/server", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/server")>(), connection: async () => {},
}));

import { GET as getMedia } from "../../src/app/api/media/[postId]/[...asset]/route";
import { GET as ownerSearch } from "../../src/app/api/owner/search/route";
import { GET as publicSearch } from "../../src/app/api/search/route";
import OwnerPostPage from "../../src/app/owner/posts/[id]/page";
import PublicPostPage, { generateMetadata } from "../../src/app/posts/[id]/page";
import { createOwnerSession, getOwnerConfig, OWNER_COOKIE } from "../../src/server/auth/session";
import { clearContentCache, getContentCacheStats } from "../../src/server/content/cache";
import { getOwnerPosts, getPublicPostById, getPublicPosts } from "../../src/server/content/loader";
import { renderMarkdown } from "../../src/server/content/markdown";
import { queryOwnerSearch, queryPublicSearch } from "../../src/server/search/public-search";

const privateMarker = "synthetic-private-needle";
const salt = Buffer.alloc(16, 2);
const hash = `scrypt:${salt.toString("hex")}:${scryptSync("test-only", salt, 64).toString("hex")}`;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r7sAAAAASUVORK5CYII=", "base64");
let root: string;

async function post(id: string, fields: string, marker: string, directory = id) {
  const folder = join(root, directory);
  await mkdir(join(folder, "images"), { recursive: true });
  await writeFile(join(folder, "index.md"), `---
id: ${id}
title: "${marker} title"
category: tech
date: "2026-11-03"
summary: "${marker} summary"
${fields}
---
${marker} body

![本地图片](./images/photo.png)
`);
  await writeFile(join(folder, "images", "photo.png"), png);
}

beforeEach(async () => {
  clearContentCache();
  root = await mkdtemp(join(tmpdir(), "daytrace-privacy-"));
  vi.stubEnv("CONTENT_ROOT", root);
  vi.stubEnv("SESSION_SECRET", "synthetic-privacy-test-secret-only");
  vi.stubEnv("OWNER_PASSPHRASE_HASH", hash);
  readCookie.mockReset();
  await post("published", "visibility: public", "synthetic-public");
  await post("private", "visibility: private", privateMarker);
  await post("implicit", "", privateMarker, "published/nested");
  await post("draft", "visibility: public\nstatus: draft", privateMarker);
});

afterEach(async () => {
  clearContentCache();
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

function article(id: string) {
  return { params: Promise.resolve({ id }) };
}

function searchRequest() {
  return new NextRequest(`http://localhost/search?q=${privateMarker}`);
}

function media(postId: string, asset = ["images", "photo.png"]) {
  return getMedia(new Request("http://localhost/api/media"), { params: Promise.resolve({ postId, asset }) });
}

function signIn() {
  const token = createOwnerSession(getOwnerConfig()!);
  readCookie.mockImplementation((name) => name === OWNER_COOKIE ? { value: token } : undefined);
}

describe("privacy isolation", () => {
  it("keeps private and draft titles, summaries and body out of public search and detail routes even with a session", async () => {
    for (const authenticated of [false, true]) {
      if (authenticated) signIn();
      const response = await publicSearch(searchRequest());
      expect((await response.json()).results).toEqual([]);
      for (const id of ["private", "implicit", "draft"]) {
        expect(JSON.stringify(await generateMetadata(article(id)))).not.toContain(privateMarker);
        await expect(PublicPostPage(article(id))).rejects.toThrow("not-found");
      }
    }
  });

  it("redirects anonymous owner reading and rejects both missing and forged search sessions with empty bodies", async () => {
    await expect(OwnerPostPage(article("private"))).rejects.toThrow("redirect:/owner");
    expect(await getOwnerPosts()).toEqual([]);
    for (const forged of [false, true]) {
      if (forged) readCookie.mockReturnValue({ value: "forged" });
      const response = await ownerSearch(searchRequest());
      expect(response.status).toBe(401);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(await response.text()).toBe("");
    }
  });

  it("allows owner search across private, draft and public posts and uses the public boundary independently", async () => {
    signIn();
    const response = await ownerSearch(searchRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect((await response.json()).results.map(({ id }: { id: string }) => id)).toEqual(["draft", "implicit", "private"]);
    const all = await ownerSearch(new NextRequest("http://localhost/search"));
    expect((await all.json()).results.map(({ id }: { id: string }) => id)).toContain("published");
    await expect(OwnerPostPage(article("private"))).resolves.toMatchObject({
      props: { owner: true, post: { body: expect.stringContaining(privateMarker) } },
    });
  });

  it("makes protected, absent and nested media indistinguishable before login", async () => {
    for (const response of await Promise.all([
      media("private"), media("implicit"), media("draft"), media("unknown"),
      media("published", ["nested", "images", "photo.png"]),
    ])) {
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(await response.text()).toBe("");
    }
  });

  it("streams permitted images with safe headers but denies traversal, symbolic links and non-images", async () => {
    await symlink(join(root, "private", "images"), join(root, "published", "alias"), "dir");
    const publicImage = await media("published");
    expect(publicImage.status).toBe(200);
    expect(publicImage.headers.get("content-type")).toBe("image/png");
    expect(publicImage.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await publicImage.arrayBuffer())).toEqual(png);

    signIn();
    const privateImage = await media("private");
    expect(privateImage.status).toBe(200);
    expect(privateImage.headers.get("cache-control")).toBe("private, no-store");
    expect(Buffer.from(await privateImage.arrayBuffer())).toEqual(png);

    for (const segments of [
      ["..", "private", "images", "photo.png"],
      ["images", "../photo.png"],
      ["alias", "photo.png"],
      ["index.md"],
    ]) {
      const response = await media("published", segments);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("");
    }
  });

  it("rewrites article image references to the media route and discards out-of-directory sources", async () => {
    const rendered = await renderMarkdown("![图](./images/my%20photo.png) ![另一张](../outside.png)", "private");
    expect(rendered.html).toContain('src="/api/media/private/images/my%20photo.png"');
    expect(rendered.html).not.toContain('src="../outside.png"');
  });

  it("keeps owner and public snapshot caches strictly isolated even after warming owner cache", async () => {
    signIn();
    const ownerPosts = await getOwnerPosts();
    expect(ownerPosts.map(({ id }) => id)).toEqual(["draft", "implicit", "private", "published"]);
    expect(getContentCacheStats()).toMatchObject({
      ownerRoots: 1,
      publicRoots: 0,
    });

    // Drop owner session and verify anonymous callers never read from the warmed owner bucket.
    readCookie.mockReset();

    const publicPosts = await getPublicPosts();
    expect(publicPosts.map(({ id }) => id)).toEqual(["published"]);
    expect(await getPublicPostById("private")).toBeUndefined();
    expect(await getPublicPostById("implicit")).toBeUndefined();
    expect(await getPublicPostById("draft")).toBeUndefined();
    expect(await getOwnerPosts()).toEqual([]);

    const anonSearch = await publicSearch(searchRequest());
    expect((await anonSearch.json()).results).toEqual([]);

    for (const id of ["private", "implicit", "draft"]) {
      await expect(PublicPostPage(article(id))).rejects.toThrow("not-found");
      expect(JSON.stringify(await generateMetadata(article(id)))).not.toContain(privateMarker);
      expect((await media(id)).status).toBe(404);
    }
  });

  it("keeps precomputed public and owner search indexes physically isolated across queries", async () => {
    await post("zh-private", "visibility: private", "私密手冲温度记录");

    signIn();
    const ownerHits = await queryOwnerSearch("私密手冲温度");
    expect(ownerHits.map(({ id }) => id)).toEqual(["zh-private"]);
    expect(getContentCacheStats()).toMatchObject({
      ownerRoots: 1,
      publicRoots: 0,
    });

    // Drop session: precomputed owner search index must be completely unreachable.
    readCookie.mockReset();
    expect(await queryOwnerSearch("私密手冲温度")).toEqual([]);
    expect((await ownerSearch(new NextRequest("http://localhost/search?q=私密手冲温度"))).status).toBe(401);

    // Public search index builds independently and never includes private or draft posts.
    expect(await queryPublicSearch("私密手冲温度")).toEqual([]);
    expect(await queryPublicSearch(privateMarker)).toEqual([]);
    const pubHits = await queryPublicSearch("synthetic-public");
    expect(pubHits.map(({ id }) => id)).toEqual(["published"]);
    expect(pubHits[0].matchedTerms).toContain("synthetic-public");
    expect(getContentCacheStats()).toMatchObject({
      ownerRoots: 1,
      publicRoots: 1,
    });
  });
});
