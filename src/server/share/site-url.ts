import "server-only";

export function siteUrl(path = "/"): URL {
  // Read from the server environment so a standalone image can use its runtime domain.
  const { NEXT_PUBLIC_SITE_URL } = process.env;
  const origin = new URL(NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000");

  if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password) {
    throw new Error("NEXT_PUBLIC_SITE_URL 必须是 HTTP(S) 站点地址");
  }

  return new URL(path, origin.origin);
}

export function publicPostPath(id: string) {
  return `/posts/${encodeURIComponent(id)}`;
}
