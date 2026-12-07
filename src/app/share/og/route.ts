import type { NextRequest } from "next/server";
import { getPublicPostById } from "@/server/content/loader";
import { createShareCard } from "@/server/share/share-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (id === null) return createShareCard();

  const post = await getPublicPostById(id);
  if (!post) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

  return createShareCard(post);
}
