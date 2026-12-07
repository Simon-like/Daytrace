import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import type { PublicPost } from "@/server/content/loader";
import { publicPostPath, siteUrl } from "./site-url";

export const shareSiteName = `${siteConfig.name} ${siteConfig.englishName}`;
export const shareImageSize = { width: 1200, height: 630 };

export function publicShareMetadata(post?: PublicPost): Metadata {
  const title = post?.title ?? shareSiteName;
  const description = post ? post.summary ?? `${post.title} · ${shareSiteName}` : siteConfig.description;
  const canonical = siteUrl(post ? publicPostPath(post.id) : "/");
  const url = siteUrl("/share/og");
  if (post) url.searchParams.set("id", post.id);

  const image = { url, alt: title, ...shareImageSize };
  const openGraph = {
    title, description, url: canonical, siteName: shareSiteName, locale: "zh_CN",
    images: [image],
  };

  return {
    ...(post && { title }),
    description,
    alternates: {
      canonical,
      types: { "application/rss+xml": [{ url: siteUrl("/rss.xml"), title: shareSiteName }] },
    },
    openGraph: post
      ? { ...openGraph, type: "article", publishedTime: `${post.date}T00:00:00+08:00` }
      : { ...openGraph, type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
