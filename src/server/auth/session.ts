import "server-only";

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";

export const OWNER_COOKIE = "daytrace-owner";
export const OWNER_SESSION_SECONDS = 8 * 60 * 60;
export const PRIVATE_CACHE_CONTROL = "private, no-store";
export const MAX_PASSPHRASE_BYTES = 1024;

export function getOwnerConfig() {
  const hash = process.env.OWNER_PASSPHRASE_HASH?.match(/^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/i);
  const secret = process.env.SESSION_SECRET;
  if (!hash || !secret || Buffer.byteLength(secret.trim()) < 32) return;

  const salt = Buffer.from(hash[1], "hex");
  const digest = Buffer.from(hash[2], "hex");
  const signingKey = createHmac("sha256", secret).update(hash[0]).digest();
  return { salt, digest, signingKey };
}

type OwnerConfig = NonNullable<ReturnType<typeof getOwnerConfig>>;

export function verifyPassphrase(passphrase: string, config: OwnerConfig) {
  if (!passphrase || Buffer.byteLength(passphrase) > MAX_PASSPHRASE_BYTES) return false;
  return timingSafeEqual(scryptSync(passphrase, config.salt, config.digest.length), config.digest);
}

function sign(payload: string, config: OwnerConfig) {
  return createHmac("sha256", config.signingKey).update(payload).digest("hex");
}

export function createOwnerSession(config: OwnerConfig, now = Date.now()) {
  const expiry = Math.floor(now / 1000) + OWNER_SESSION_SECONDS;
  const payload = `v1.${expiry}.${randomBytes(16).toString("hex")}`;
  return `${payload}.${sign(payload, config)}`;
}

export function verifyOwnerSession(token: string | undefined, now = Date.now()) {
  const config = getOwnerConfig();
  const match = token?.match(/^(v1\.(\d{1,12})\.[a-f0-9]{32})\.([a-f0-9]{64})$/);
  if (!config || !match) return false;

  const [, payload, expiry, signature] = match;
  const remaining = Number(expiry) - Math.floor(now / 1000);
  return remaining > 0 && remaining <= OWNER_SESSION_SECONDS &&
    timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(sign(payload, config), "hex"));
}

export const hasOwnerSession = cache(async () => {
  const jar = await cookies();
  return verifyOwnerSession(jar.get(OWNER_COOKIE)?.value);
});
