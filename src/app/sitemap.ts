import type { MetadataRoute } from "next";
import { getPublicPosts } from "@/server/content/loader";
import { publicPostPath, siteUrl } from "@/server/share/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublicPosts();

  return [
    ...["/", "/archive", "/about"].map((path) => ({ url: siteUrl(path).href })),
    ...posts.map((post) => ({
      url: siteUrl(publicPostPath(post.id)).href,
      lastModified: post.updatedAt ?? post.date,
    })),
  ];
}
