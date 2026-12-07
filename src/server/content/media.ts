import "server-only";

import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { extname } from "node:path";
import { resolveArticleAsset } from "./asset-path";
import { getMediaPostDirectory } from "./loader";

const imageTypes = new Map([
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
]);

export async function openPostImage(postId: string, segments: string[]) {
  const contentType = imageTypes.get(extname(segments.at(-1) ?? "").toLowerCase());
  if (!contentType) return;

  try {
    const directory = await getMediaPostDirectory(postId);
    if (!directory) return;

    const path = await resolveArticleAsset(directory, segments);
    if (!path) return;

    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stats = await file.stat();
      if (!stats.isFile()) {
        await file.close();
        return;
      }
      // Node's stream/web and DOM declarations differ, but Response consumes the same Web Stream.
      const stream = file.readableWebStream({ autoClose: true }) as unknown as ReadableStream<Uint8Array<ArrayBuffer>>;
      return { contentType, size: stats.size, stream };
    } catch {
      await file.close();
    }
  } catch {
    // A missing, unreadable or disallowed asset has the same response as an unknown post.
  }
}
