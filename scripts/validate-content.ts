import { getContentRoot } from "../src/server/content/source.ts";
import { validateContent } from "../src/server/content/validator.ts";

async function main() {
  const { count, diagnostics } = await validateContent(getContentRoot());

  for (const { level, file, message } of diagnostics) {
    const report = level === "error" ? console.error : console.warn;
    report(`[${level === "error" ? "错误" : "提示"}] ${file} — ${message}`);
  }

  const errors = diagnostics.filter(({ level }) => level === "error").length;
  console.log(`已校验 ${count} 篇文章，${errors} 项错误，${diagnostics.length - errors} 项提示。`);
  process.exitCode = errors > 0 ? 1 : 0;
}

void main();
