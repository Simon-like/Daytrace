import { z } from "zod";

export const postId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.iso.date();
const text = z.string().trim().min(1);
const relativePath = text.refine(
  (value) =>
    !/^[\/]|[:\\?#]/u.test(value) &&
    !value.split("/").includes(".."),
  "封面必须使用文章目录内的相对路径",
);

export const frontmatterSchema = z.strictObject({
  id: postId,
  title: text,
  category: z.enum(["tech", "life", "reflection"]),
  date,
  updatedAt: date.optional(),
  visibility: z.enum(["public", "private"]).default("private"),
  status: z.enum(["published", "draft"]).default("published"),
  pinned: z.boolean().default(false),
  tags: z.array(text).default([]),
  summary: text.optional(),
  cover: relativePath.optional(),
  related: z.array(postId).default([]),
  revisions: z.array(z.strictObject({ date, note: text })).default([]),
});

export type Frontmatter = z.infer<typeof frontmatterSchema>;
