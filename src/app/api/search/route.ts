import { NextRequest, NextResponse } from "next/server";
import { queryPublicSearch } from "@/server/search/public-search";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const results = await queryPublicSearch(query, 8);

  return NextResponse.json(
    { query: query.trim(), results },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
