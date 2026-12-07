import type { NextRequest } from "next/server";
import { isSameOrigin, ownerCookie, ownerRedirect } from "@/server/auth/login-response";
import { PRIVATE_CACHE_CONTROL } from "@/server/auth/session";

export function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return new Response(null, { status: 403, headers: { "Cache-Control": PRIVATE_CACHE_CONTROL } });
  }

  return ownerCookie(ownerRedirect(), "", 0);
}
