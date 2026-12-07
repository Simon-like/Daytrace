import { PRIVATE_CACHE_CONTROL } from "@/server/auth/session";
import { openPostImage } from "@/server/content/media";

export async function GET(_request: Request, { params }: {
  params: Promise<{ postId: string; asset: string[] }>;
}) {
  const { postId, asset } = await params;
  const image = await openPostImage(postId, asset);
  const headers = {
    "Cache-Control": PRIVATE_CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
  };
  if (!image) return new Response(null, { status: 404, headers });

  return new Response(image.stream, {
    headers: {
      ...headers,
      "Content-Type": image.contentType,
      "Content-Length": String(image.size),
    },
  });
}
