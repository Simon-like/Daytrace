import type { NextRequest } from "next/server";
import { hasOwnerSession, PRIVATE_CACHE_CONTROL } from "@/server/auth/session";
import { queryOwnerSearch } from "@/server/search/public-search";

export async function GET(request: NextRequest) {
  const headers = {
    "Cache-Control": PRIVATE_CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };
  if (!(await hasOwnerSession())) return new Response(null, { status: 401, headers });

  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 256);
  return Response.json({ query, results: await queryOwnerSearch(query) }, { headers });
}
