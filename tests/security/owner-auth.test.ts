import { scryptSync } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import nextConfig from "../../next.config";
import { POST as login } from "../../src/app/api/owner/login/route";
import { POST as logout } from "../../src/app/api/owner/logout/route";
import {
  createOwnerSession, getOwnerConfig, OWNER_SESSION_SECONDS, verifyOwnerSession, verifyPassphrase,
} from "../../src/server/auth/session";

const salt = Buffer.alloc(16, 1);
const passphrase = "synthetic unit test passphrase";
const hash = `scrypt:${salt.toString("hex")}:${scryptSync(passphrase, salt, 64).toString("hex")}`;
const secret = "synthetic-test-secret-for-unit-tests";
const origin = "http://localhost:3000";

function request(path: string, password = passphrase, from = origin) {
  return new NextRequest(origin + path, {
    method: "POST",
    headers: { Origin: from },
    body: new URLSearchParams({ passphrase: password }),
  });
}

beforeEach(() => {
  vi.stubEnv("OWNER_PASSPHRASE_HASH", hash);
  vi.stubEnv("SESSION_SECRET", secret);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T00:00:00.000Z"));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("owner authentication", () => {
  it("uses the configured scrypt digest and rejects invalid passphrases", () => {
    const config = getOwnerConfig()!;
    expect(verifyPassphrase(passphrase, config)).toBe(true);
    expect(verifyPassphrase("wrong", config)).toBe(false);
    expect(verifyPassphrase("a".repeat(1025), config)).toBe(false);
  });

  it("rejects forged, modified and expired sessions and invalidates them on key rotation", () => {
    const issued = Date.now();
    const token = createOwnerSession(getOwnerConfig()!, issued);
    const [version, expiry, nonce, signature] = token.split(".");
    expect(verifyOwnerSession(token, issued)).toBe(true);
    expect(verifyOwnerSession(`${version}.${expiry}.${nonce}.${"a".repeat(64)}`, issued)).toBe(false);
    expect(verifyOwnerSession(`${version}.${Number(expiry) - 1}.${nonce}.${signature}`, issued)).toBe(false);
    expect(verifyOwnerSession(token, issued + OWNER_SESSION_SECONDS * 1000)).toBe(false);
    vi.stubEnv("SESSION_SECRET", secret + "-new");
    expect(verifyOwnerSession(token, issued)).toBe(false);
  });

  it.each(["OWNER_PASSPHRASE_HASH", "SESSION_SECRET"])("fails closed when %s is missing", async (key) => {
    const token = createOwnerSession(getOwnerConfig()!);
    vi.stubEnv(key, undefined);
    const response = await login(request("/api/owner/login"));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/owner?error=config");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(verifyOwnerSession(token)).toBe(false);
  });

  it("sets a protected production cookie, rejects cross-origin forms and clears the cookie on logout", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect((await login(request("/api/owner/login", passphrase, "https://other.example"))).status).toBe(403);
    expect(logout(request("/api/owner/logout", "", "https://other.example")).status).toBe(403);

    const response = await login(request("/api/owner/login"));
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie.toLowerCase().split("; ")).toEqual(
      expect.arrayContaining(["path=/", "httponly", "secure", "samesite=lax"]),
    );
    expect(verifyOwnerSession(cookie.match(/daytrace-owner=([^;]+)/)?.[1])).toBe(true);

    const result = logout(request("/api/owner/logout", ""));
    expect(result.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(result.headers.get("cache-control")).toBe("private, no-store");
  });

  it("keeps same-origin form origins available without forwarding private page referrers off-site", async () => {
    const headers = await nextConfig.headers?.();
    expect(headers).toContainEqual(expect.objectContaining({
      source: "/owner/:path*",
      headers: expect.arrayContaining([{ key: "Referrer-Policy", value: "same-origin" }]),
    }));
    expect((await login(request("/api/owner/login", passphrase, "null"))).status).toBe(403);
  });

  it("throttles repeated failures and allows retry after the window", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      expect((await login(request("/api/owner/login", "wrong"))).headers.get("location")).toBe("/owner?error=invalid");
    }
    expect((await login(request("/api/owner/login"))).headers.get("location")).toBe("/owner?error=throttled");
    vi.setSystemTime(Date.now() + 60_000);
    expect((await login(request("/api/owner/login"))).headers.get("location")).toBe("/owner");
  });
});
