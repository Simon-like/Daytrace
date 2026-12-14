import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { validateContent } from "../../src/server/content/validator";

let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "daytrace-validation-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function article(folder: string, frontmatter: string, body = "", id = folder) {
  const directory = join(root, folder);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "index.md"), `---
id: ${id}
title: "合成校验样本"
category: tech
${frontmatter}
---
${body}
`);
  return directory;
}

describe("content validation", () => {
  it("identifies duplicate IDs, invalid calendar dates and malformed metadata by file", async () => {
    await article("a", 'date: "2026-11-01"\nvisibility: public', "", "same");
    await article("b", 'date: "2026-02-30"\nvisibility: public', "", "same");
    await article("c", 'date: "2026-11-01"\ntags: [');
    const broken = await article("d", 'date: "2026-11-01"');
    await writeFile(join(broken, "index.md"), '---\nid: d\nvisibility: public\n');
    const scalar = await article("e", 'date: "2026-11-01"');
    await writeFile(join(scalar, "index.md"), "---\n- scalar-item\n---\n");
    await article("f", 'date: "2026-11-01"');
    const { count, diagnostics } = await validateContent(root);

    expect(count).toBe(6);
    expect(diagnostics).toEqual(expect.arrayContaining([
      { file: "b/index.md", level: "error", message: expect.stringMatching(/重复 id.*same.*a\/index\.md/) },
      { file: "b/index.md", level: "error", message: expect.stringContaining("Frontmatter date") },
      { file: "c/index.md", level: "error", message: expect.stringContaining("Frontmatter") },
      { file: "d/index.md", level: "error", message: expect.stringContaining("结束标记") },
      { file: "e/index.md", level: "error", message: expect.stringContaining("YAML 字段映射") },
      { file: "f/index.md", level: "warning", message: expect.stringContaining("visibility") },
    ]));
  });

  it("checks inline and reference images, covers, encoded traversal and symlink escape", async () => {
    const dir = await article("media", 'date: "2026-11-01"\nvisibility: public\ncover: ./missing-cover.png', [
      "![缺失][broken]",
      "[broken]: ./missing.jpg",
      "![越界](../outside.png)",
      "![编码越界](%2e%2e/outside.png)",
      "![符号链接](./alias.png)",
      "![正常](./valid%20image.png)",
      "![远程](https://example.invalid/image.png)",
      "`![代码示例](./skip.png)`",
    ].join("\n\n"));
    await writeFile(join(dir, "valid image.png"), "");
    await writeFile(join(root, "outside.png"), "");
    await symlink(join(root, "outside.png"), join(dir, "alias.png"));

    const { diagnostics } = await validateContent(root);
    expect(diagnostics).toHaveLength(5);
    expect(diagnostics.every(({ file, level }) => file === "media/index.md" && level === "error")).toBe(true);
    const messages = diagnostics.map(({ message }) => message).join("\n");
    for (const expected of ["missing-cover.png", "missing.jpg", "../outside.png", "%2e%2e/outside.png", "alias.png"]) {
      expect(messages).toContain(expected);
    }
  });

  it("warns on missing visibility without failing the CLI, then exits nonzero for a broken image", async () => {
    await article("default-private", 'date: "2026-11-01"');
    const cli = () => spawnSync(process.execPath, [
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
      resolve("scripts/validate-content.ts"),
    ], {
      env: { ...process.env, CONTENT_ROOT: root },
      encoding: "utf8",
    });

    const warning = cli();
    expect(warning.status).toBe(0);
    expect(warning.stderr).toMatch(/default-private\/index\.md.*visibility.*private/);

    await article("broken-image", 'date: "2026-11-01"\nvisibility: public', "![缺失](./broken.png)");
    const failure = cli();
    expect(failure.status).toBe(1);
    expect(failure.stderr).toMatch(/broken-image\/index\.md.*broken\.png/);
  });

  it("validates checked-in public content with zero errors or warnings", async () => {
    const { count, diagnostics } = await validateContent(resolve("content/public"));
    expect(count).toBeGreaterThanOrEqual(0);
    expect(diagnostics).toEqual([]);
  });
});
