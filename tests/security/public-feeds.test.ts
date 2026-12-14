import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import robots from "../../src/app/robots";
import { GET as rss } from "../../src/app/rss.xml/route";
import sitemap from "../../src/app/sitemap";
import { siteUrl } from "../../src/server/share/site-url";
import { escapeXml } from "../../src/server/share/xml";

let root: string;

async function post(id: string, fields: string, title = `隐私标题 ${id}`, summary = `隐私摘要 ${id}`) {
  const directory = join(root, id);
  await mkdir(directory);
  await writeFile(join(directory, "index.md"), `---
id: ${id}
title: ${JSON.stringify(title)}
category: tech
date: "2026-12-07"
summary: ${JSON.stringify(summary)}
${fields}
---

正文 ${id}
`);
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "daytrace-feeds-"));
  vi.stubEnv("CONTENT_ROOT", root);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://daytrace.example/");
  await post("public-post", 'visibility: public\nstatus: published\nupdatedAt: "2026-12-08"', `中文 & <标题> "A" 'B'`, "摘要 </description> & 测试");
  await post("secret-post", "visibility: private");
  await post("draft-post", "visibility: public\nstatus: draft");
  await post("implicit-post", "");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

describe("public feed privacy", () => {
  it("returns RSS 2.0 with safe XML and only published public records", async () => {
    const response = await rss();
    expect(response.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const xml = await response.text();

    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain("<title>中文 &amp; &lt;标题&gt; &quot;A&quot; &apos;B&apos;</title>");
    expect(xml).toContain("<description>摘要 &lt;/description&gt; &amp; 测试</description>");
    expect(xml).toContain('<guid isPermaLink="true">https://daytrace.example/posts/public-post</guid>');
    expect(xml).toContain("<pubDate>Sun, 06 Dec 2026 16:00:00 GMT</pubDate>");
    expect(xml.match(/<item>/g)).toHaveLength(1);
    expect(xml).not.toMatch(/secret-post|draft-post|implicit-post|隐私[标题摘要]|\/owner|\/design/u);
    expect(escapeXml("汉字🙂\u0000\uD800")).toBe("汉字🙂");
  });

  it("lists only public URLs and excludes internal routes from the sitemap", async () => {
    const entries = await sitemap();
    expect(entries).toEqual([
      { url: "https://daytrace.example/" },
      { url: "https://daytrace.example/archive" },
      { url: "https://daytrace.example/about" },
      { url: "https://daytrace.example/posts/public-post", lastModified: "2026-12-08" },
    ]);
  });

  it("announces the sitemap, disallows owner and API routes and defaults to localhost", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/owner", "/api/"] },
      sitemap: "https://daytrace.example/sitemap.xml",
    });
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
    expect(robots().sitemap).toBe("http://localhost:3000/sitemap.xml");
  });

  it("rejects non-HTTP(S) and credentialed site URLs", () => {
    for (const invalid of ["javascript:alert(1)", "https://user:pass@daytrace.example"]) {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", invalid);
      expect(() => siteUrl()).toThrow("NEXT_PUBLIC_SITE_URL");
    }
  });
});
