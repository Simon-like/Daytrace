import { readFile, realpath } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import type { Root } from "hast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { imageReferenceSegments, isLocalImageReference, resolveArticleAsset } from "./asset-path.ts";
import { frontmatterSchema, postId } from "./schema.ts";
import { indexFiles, readFrontmatter } from "./source.ts";

type Diagnostic = { file: string; level: "error" | "warning"; message: string };

const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkRehype);

function imageReferences(markdownSource: string) {
  const tree = markdown.runSync(markdown.parse(markdownSource)) as Root;
  const images: string[] = [];
  visit(tree, "element", (element) => {
    const src = element.properties.src;
    if (element.tagName === "img" && typeof src === "string" && isLocalImageReference(src)) images.push(src);
  });
  return new Set(images);
}

export async function validateContent(contentRoot: string) {
  const diagnostics: Diagnostic[] = [];
  const ids = new Map<string, string>();
  let count = 0;
  let root = resolve(contentRoot);

  try {
    root = await realpath(root);
    for await (const path of indexFiles(root)) {
      const file = relative(root, path);
      count++;
      const report = (message: string, level: Diagnostic["level"] = "error") => {
        diagnostics.push({ file, level, message });
      };

      let parsed: ReturnType<typeof readFrontmatter>;
      try {
        parsed = readFrontmatter(await readFile(path, "utf8"));
      } catch (error) {
        report(`Frontmatter / 文件读取失败：${error instanceof Error ? error.message : String(error)}`);
        continue;
      }

      const data: unknown = parsed.data;
      if (!data || typeof data !== "object" || Object.getPrototypeOf(data) !== Object.prototype) {
        report("Frontmatter 必须是 YAML 字段映射。");
        continue;
      }

      if (!Object.hasOwn(data, "visibility")) {
        report('缺少 visibility，运行时按 "private" 处理。', "warning");
      }

      const id = postId.safeParse(parsed.data.id);
      if (id.success) {
        const previous = ids.get(id.data);
        if (previous) report(`重复 id "${id.data}"，首次出现于 ${previous}`);
        else ids.set(id.data, file);
      }

      const metadata = frontmatterSchema.safeParse(parsed.data);
      if (!metadata.success) {
        for (const issue of metadata.error.issues) {
          report(`Frontmatter ${issue.path.join(".") || "(根)"}：${issue.message}`);
        }
      }

      const references = [...imageReferences(parsed.content)].map((reference) => ({ field: "正文图片", reference }));
      const cover = parsed.data.cover;
      if (typeof cover === "string" && cover.trim()) references.unshift({ field: "cover", reference: cover.trim() });

      for (const { field, reference } of references) {
        const segments = imageReferenceSegments(reference);
        if (!segments) {
          report(`${field} "${reference}" 必须在文章目录内，禁止绝对路径或 ../ 越界。`);
        } else if (!(await resolveArticleAsset(dirname(path), segments))) {
          report(`${field} "${reference}" 不存在或不在当前文章目录内。`);
        }
      }
    }
  } catch (error) {
    const path = (error as NodeJS.ErrnoException).path;
    diagnostics.push({
      file: path ? relative(root, path) || contentRoot : contentRoot,
      level: "error",
      message: `无法完成扫描：${error instanceof Error ? error.message : String(error)}`,
    });
  }

  return { diagnostics, count };
}
