import "server-only";

import type { PostPreview } from "@/components/blog/post-preview";
import type { PublicPost } from "./loader";

export function toPostPreview({ id, title, category, summary, date, body, revisions }: PublicPost): PostPreview {
  // Estimate Han characters and space-delimited words at separate reading speeds.
  const han = body.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = body.replace(/\p{Script=Han}/gu, " ").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  const readingMinutes = Math.max(1, Math.ceil(han / 400 + words / 220));

  return { id, title, category, summary, date, readingMinutes, hasRevisions: revisions.length > 0 };
}
