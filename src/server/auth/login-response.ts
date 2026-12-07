import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { MAX_PASSPHRASE_BYTES, OWNER_COOKIE, OWNER_SESSION_SECONDS, PRIVATE_CACHE_CONTROL } from "./session";

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;

  // Host can be the public authority when Next normalizes its internal request URL.
  try {
    const url = new URL(origin);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      (url.origin === request.nextUrl.origin ||
        url.protocol === request.nextUrl.protocol && url.host === request.headers.get("host"));
  } catch {
    return false;
  }
}

export function ownerRedirect(error?: "config" | "invalid" | "throttled") {
  // A relative redirect keeps the browser on its original authority behind a reverse proxy.
  return new NextResponse(null, {
    status: 303,
    headers: { Location: error ? `/owner?error=${error}` : "/owner", "Cache-Control": PRIVATE_CACHE_CONTROL },
  });
}

export function ownerCookie(response: NextResponse, value: string, maxAge = OWNER_SESSION_SECONDS) {
  response.cookies.set(OWNER_COOKIE, value, {
    maxAge,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export async function readPassphrase(request: Request): Promise<string | null> {
  if (!request.headers.get("content-type")?.match(/^application\/x-www-form-urlencoded(?:\s*;|$)/i)) return null;
  if (!request.body) return null;

  const maximum = MAX_PASSPHRASE_BYTES * 3 + 64;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let form = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maximum) {
        await reader.cancel();
        return null;
      }
      form += decoder.decode(value, { stream: true });
    }
    return new URLSearchParams(form + decoder.decode()).get("passphrase");
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
