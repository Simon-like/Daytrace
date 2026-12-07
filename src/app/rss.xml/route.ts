import { siteConfig } from "@/lib/site-config";
import { getPublicPosts } from "@/server/content/loader";
import { publicPostPath, siteUrl } from "@/server/share/site-url";
import { escapeXml } from "@/server/share/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const posts = await getPublicPosts();
  const home = escapeXml(siteUrl().href);
  const feed = escapeXml(siteUrl("/rss.xml").href);
  const title = escapeXml(`${siteConfig.name} ${siteConfig.englishName}`);
  const items = posts.map((post) => {
    const link = escapeXml(siteUrl(publicPostPath(post.id)).href);
    const published = new Date(`${post.date}T00:00:00+08:00`).toUTCString();
    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${published}</pubDate>${post.summary ? `\n      <description>${escapeXml(post.summary)}</description>` : ""}
    </item>`;
  });

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${title}</title>
    <link>${home}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${feed}" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>
`, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "no-store" },
  });
}
