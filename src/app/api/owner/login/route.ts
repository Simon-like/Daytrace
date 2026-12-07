import type { NextRequest } from "next/server";
import { isSameOrigin, ownerCookie, ownerRedirect, readPassphrase } from "@/server/auth/login-response";
import { createOwnerSession, getOwnerConfig, PRIVATE_CACHE_CONTROL, verifyPassphrase } from "@/server/auth/session";

const WINDOW_MS = 60_000;
const MAX_FAILURES = 5;
let failedAttempts = 0;
let resetAt = 0;

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return new Response(null, { status: 403, headers: { "Cache-Control": PRIVATE_CACHE_CONTROL } });
  }

  const config = getOwnerConfig();
  if (!config) return ownerRedirect("config");

  const now = Date.now();
  if (now >= resetAt) {
    failedAttempts = 0;
    resetAt = now + WINDOW_MS;
  }
  if (failedAttempts >= MAX_FAILURES) return ownerRedirect("throttled");

  const passphrase = await readPassphrase(request);
  if (failedAttempts >= MAX_FAILURES) return ownerRedirect("throttled");
  if (!passphrase || !verifyPassphrase(passphrase, config)) {
    failedAttempts++;
    return ownerRedirect("invalid");
  }

  failedAttempts = 0;
  return ownerCookie(ownerRedirect(), createOwnerSession(config));
}
