import { lstat, realpath } from "node:fs/promises";
import { join, sep } from "node:path";

export function isAssetSegment(segment: string) {
  return Boolean(segment && segment !== "." && segment !== ".." && !/[/\\:\u0000-\u001f\u007f]/u.test(segment));
}

export function isLocalImageReference(reference: string) {
  return !/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(reference);
}

export function imageReferenceSegments(reference: string): string[] | undefined {
  try {
    const pathname = reference.split(/[?#]/, 1)[0].replace(/^\.\//, "");
    const segments = pathname.split("/").map(decodeURIComponent);
    return segments.every(isAssetSegment) ? segments : undefined;
  } catch {
    return;
  }
}

export async function resolveArticleAsset(directory: string, segments: string[]): Promise<string | undefined> {
  if (segments.length === 0 || !segments.every(isAssetSegment)) return;

  // Assets cannot cross into a nested article, even when both live under the same root.
  let parent = directory;
  for (const segment of segments.slice(0, -1)) {
    parent = join(parent, segment);
    try {
      await lstat(join(parent, "index.md"));
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") return;
    }
  }

  const path = join(directory, ...segments);
  try {
    const resolved = await realpath(path);
    // Reject symbolic aliases, including aliases pointing at a sibling article.
    if (resolved !== path || !resolved.startsWith(directory + sep)) return;
    return (await lstat(resolved)).isFile() ? resolved : undefined;
  } catch {
    return;
  }
}
