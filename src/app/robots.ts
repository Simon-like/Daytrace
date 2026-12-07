import type { MetadataRoute } from "next";
import { siteUrl } from "@/server/share/site-url";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/owner", "/api/"] },
    sitemap: siteUrl("/sitemap.xml").href,
  };
}
