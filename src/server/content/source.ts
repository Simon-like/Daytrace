import { readdir } from "node:fs/promises";
import { join, sep } from "node:path";
import matter from "gray-matter";

export function getContentRoot() {
  return process.env.CONTENT_ROOT || "./content/fixtures";
}

export function isWithinDirectory(path: string, directory: string) {
  return path === directory || path.startsWith(directory + sep);
}

export async function* indexFiles(directory: string, excluded?: string): AsyncGenerator<string> {
  if (excluded && isWithinDirectory(directory, excluded)) return;

  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* indexFiles(path, excluded);
    } else if (entry.isFile() && entry.name === "index.md") {
      yield path;
    }
  }
}

export function readFrontmatter(source: string) {
  // Normalizing the delimiters keeps gray-matter on its YAML engine.
  const opening = /^\uFEFF?---[ \t]*\r?\n/u.exec(source);
  if (!opening) throw new Error("缺少标准 YAML Frontmatter 开始标记（---）");

  const remainder = source.slice(opening[0].length);
  const closing = /^---[^\n]*/mu.exec(remainder);
  if (!closing || !/^---[ \t]*\r?$/u.test(closing[0])) {
    throw new Error("缺少标准 YAML Frontmatter 结束标记（---）");
  }

  const yaml = remainder.slice(0, closing.index);
  const body = remainder.slice(closing.index + closing[0].length);
  return matter(`---\n${yaml}---${body}`, { language: "yaml" });
}
