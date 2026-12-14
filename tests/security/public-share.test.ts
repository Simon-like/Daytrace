import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { generateMetadata as homeMetadata } from "../../src/app/page";
import { generateMetadata as postMetadata } from "../../src/app/posts/[id]/page";
import { GET as shareImage } from "../../src/app/share/og/route";

let root: string;

async function post(id: string, title: string, fields: string) {
  const directory = join(root, id);
  await mkdir(directory);
  await writeFile(join(directory, "index.md"), `---
id: ${id}
title: "${title}"
category: life
date: "2026-12-07"
summary: "样本摘要 ${id}"
${fields}
---

样本正文 ${id}
`);
}

function request(id?: string) {
  const url = new URL("https://daytrace.example/share/og");
  if (id !== undefined) url.searchParams.set("id", id);
  return new NextRequest(url);
}

function metadataFor(id: string) {
  return postMetadata({ params: Promise.resolve({ id }) });
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "daytrace-share-"));
  vi.stubEnv("CONTENT_ROOT", root);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://daytrace.example");
  await post("public-record", "番茄炒蛋：把鸡蛋最后放回去", "visibility: public");
  await post("private-record", "私密标题", "visibility: private");
  await post("draft-record", "草稿标题", "visibility: public\nstatus: draft");
  await post("implicit-record", "缺省私密标题", "");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

describe("public sharing", () => {
  it("advertises canonical URLs and the same PNG for Open Graph and Twitter", async () => {
    const origin = "https://daytrace.example";
    const home = homeMetadata();
    const article = await metadataFor("public-record");
    expect(home.openGraph).toMatchObject({ type: "website", url: new URL(origin) });
    expect(home.alternates).toMatchObject({
      canonical: new URL(origin),
      types: { "application/rss+xml": [{ url: new URL(`${origin}/rss.xml`) }] },
    });
    expect(article.openGraph).toMatchObject({
      title: "番茄炒蛋：把鸡蛋最后放回去",
      type: "article",
      url: new URL(`${origin}/posts/public-record`),
      images: [{ url: new URL(`${origin}/share/og?id=public-record`), width: 1200, height: 630 }],
    });
    expect(article.twitter).toMatchObject({
      card: "summary_large_image",
      images: article.openGraph?.images,
    });
  });

  it("emits real PNGs for the home, public article and long truncated titles without a shared cache", async () => {
    await post("long-title", "超长中文标题测试".repeat(12), "visibility: public");
    for (const id of [undefined, "public-record", "long-title"]) {
      const response = await shareImage(request(id));
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("cache-control")).toBe("no-store");
      const png = Buffer.from(await response.arrayBuffer());
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });

  it("returns the same empty 404 for private, draft, implicit private and unknown share images", async () => {
    const missing = await metadataFor("missing");
    expect(missing).toMatchObject({ robots: { index: false, follow: false } });
    for (const id of ["private-record", "draft-record", "implicit-record", "missing", ""]) {
      const response = await shareImage(request(id));
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await metadataFor(id)).toEqual(missing);
    }
  });
});
