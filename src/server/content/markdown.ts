import "server-only";

import { createHash } from "node:crypto";
import { imageReferenceSegments, isLocalImageReference } from "./asset-path";
import GithubSlugger from "github-slugger";
import type { Element, ElementContent, Root, RootContent } from "hast";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import {
  bundledLanguages,
  createHighlighter,
  type BundledLanguage,
  type Highlighter,
} from "shiki";
import { unified } from "unified";
import { visit } from "unist-util-visit";

export type TocItem = {
  id: string;
  text: string;
  depth: 2 | 3;
};

export type RenderedMarkdown = {
  html: string;
  toc: TocItem[];
};

type CalloutKind = "tip" | "revision" | "note";

const CALLOUT_LABELS: Record<CalloutKind, string> = {
  tip: "小贴士",
  revision: "✏️ 后来补充",
  note: "注记",
};

const CALLOUT_PATTERN =
  /^\s*\[!(TIP|NOTE|REVISION)(?:\s+(\d{4}-\d{2}-\d{2}))?\](?:[ \t]*\r?\n|[ \t]+|$)/i;

let highlighterPromise: Promise<Highlighter> | undefined;
const loadingLanguages = new Map<string, Promise<void>>();

async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light"],
      langs: [],
    });
  }
  return highlighterPromise;
}

async function resolveLanguage(highlighter: Highlighter, rawLang: string): Promise<string> {
  const normalized = rawLang.trim().toLowerCase();
  if (!normalized || normalized === "text" || normalized === "plaintext" || normalized === "txt") {
    return "text";
  }
  if (highlighter.getLoadedLanguages().includes(normalized)) {
    return normalized;
  }
  if (!(normalized in bundledLanguages)) {
    return "text";
  }

  let pending = loadingLanguages.get(normalized);
  if (!pending) {
    pending = highlighter
      .loadLanguage(normalized as BundledLanguage)
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        loadingLanguages.delete(normalized);
      });
    loadingLanguages.set(normalized, pending);
  }
  await pending;

  return highlighter.getLoadedLanguages().includes(normalized) ? normalized : "text";
}

function extractText(node: Element | ElementContent): string {
  if (node.type === "text") return node.value;
  if ("children" in node && Array.isArray(node.children)) {
    return node.children.map((child) => extractText(child)).join("");
  }
  return "";
}

function isElement(node: RootContent | ElementContent | undefined, tagName?: string): node is Element {
  if (!node || node.type !== "element") return false;
  return tagName ? node.tagName === tagName : true;
}

function isBlankText(node: ElementContent): boolean {
  return node.type === "text" && node.value.trim().length === 0;
}

function transformCallout(node: Element): void {
  const firstChildIndex = node.children.findIndex((child) => !isBlankText(child));
  if (firstChildIndex === -1) return;

  const firstParagraph = node.children[firstChildIndex];
  if (!isElement(firstParagraph, "p")) return;

  const firstInline = firstParagraph.children[0];
  if (!firstInline || firstInline.type !== "text") return;

  const match = firstInline.value.match(CALLOUT_PATTERN);
  if (!match) return;

  const kind = match[1].toLowerCase() as CalloutKind;
  const date = match[2];

  firstInline.value = firstInline.value.slice(match[0].length);
  if (firstInline.value.length === 0) {
    firstParagraph.children.shift();
    if (isElement(firstParagraph.children[0], "br")) {
      firstParagraph.children.shift();
    }
  }

  const hasRemainingContent = firstParagraph.children.some((child) => !isBlankText(child));
  if (!hasRemainingContent) {
    node.children.splice(firstChildIndex, 1);
  }

  const headerChildren: ElementContent[] = [
    {
      type: "element",
      tagName: "strong",
      properties: {},
      children: [{ type: "text", value: CALLOUT_LABELS[kind] }],
    },
  ];

  if (date) {
    headerChildren.push({
      type: "element",
      tagName: "time",
      properties: { dateTime: date, className: ["sp-callout-date"] },
      children: [{ type: "text", value: date }],
    });
  }

  const header: Element = {
    type: "element",
    tagName: "div",
    properties: { className: ["sp-callout-header"] },
    children: headerChildren,
  };

  node.tagName = "aside";
  node.properties = {
    dataCallout: kind,
    ...(date ? { dataDate: date } : {}),
  };
  node.children = [header, ...node.children];
}

function getCodeBlockInfo(pre: Element): { rawLang: string; code: string } {
  const codeEl = pre.children.find((child) => isElement(child, "code"));
  const rawClasses = codeEl?.properties?.className;
  const classes = Array.isArray(rawClasses) ? rawClasses.map(String) : [];
  const langClass = classes.find((cls) => cls.startsWith("language-"));
  const rawLang = langClass ? langClass.slice("language-".length) : "";
  const code = extractText(codeEl ?? pre).replace(/\r?\n$/, "");
  return { rawLang, code };
}

function buildCodeBlockElement(displayLang: string, shikiPre: Element): Element {
  return {
    type: "element",
    tagName: "div",
    properties: {
      className: ["sp-code-block"],
      dataCodeBlock: "",
      dataLang: displayLang,
    },
    children: [
      {
        type: "element",
        tagName: "div",
        properties: { className: ["sp-code-header"] },
        children: [
          {
            type: "element",
            tagName: "span",
            properties: { className: ["sp-code-lang"] },
            children: [{ type: "text", value: displayLang }],
          },
          {
            type: "element",
            tagName: "button",
            properties: {
              type: "button",
              className: ["sp-code-copy"],
              dataCopyCode: "",
              ariaLabel: `复制 ${displayLang} 代码`,
            },
            children: [{ type: "text", value: "复制代码" }],
          },
        ],
      },
      {
        type: "element",
        tagName: "div",
        properties: { className: ["sp-code-scroll"] },
        children: [shikiPre],
      },
    ],
  };
}

export type MarkdownCacheStats = {
  hits: number;
  misses: number;
  compilations: number;
  size: number;
};

type MarkdownCacheStore = {
  entries: Map<string, RenderedMarkdown>;
  inFlight: Map<string, Promise<RenderedMarkdown>>;
  hits: number;
  misses: number;
  compilations: number;
};

const MAX_RENDER_CACHE_SIZE = 256;
const MARKDOWN_CACHE_SYMBOL = Symbol.for("daytrace.markdownCacheStore");

type GlobalWithMarkdownCache = typeof globalThis & {
  [MARKDOWN_CACHE_SYMBOL]?: MarkdownCacheStore;
};

function getMarkdownStore(): MarkdownCacheStore {
  const globalTarget = globalThis as GlobalWithMarkdownCache;
  if (!globalTarget[MARKDOWN_CACHE_SYMBOL]) {
    globalTarget[MARKDOWN_CACHE_SYMBOL] = {
      entries: new Map(),
      inFlight: new Map(),
      hits: 0,
      misses: 0,
      compilations: 0,
    };
  }
  return globalTarget[MARKDOWN_CACHE_SYMBOL];
}

function getRenderCacheKey(source: string, postId?: string): string {
  const digest = createHash("sha256").update(source).digest("hex");
  const scope = postId === undefined ? "<none>" : encodeURIComponent(postId);
  return `${scope}:${digest}`;
}

function cloneRenderedMarkdown(rendered: RenderedMarkdown): RenderedMarkdown {
  return {
    html: rendered.html,
    toc: rendered.toc.map((item) => ({ ...item })),
  };
}

function setBoundedRenderEntry(
  entries: Map<string, RenderedMarkdown>,
  key: string,
  value: RenderedMarkdown,
): void {
  if (entries.has(key)) {
    entries.delete(key);
  } else if (entries.size >= MAX_RENDER_CACHE_SIZE) {
    const oldestKey = entries.keys().next().value;
    if (oldestKey !== undefined) {
      entries.delete(oldestKey);
    }
  }
  entries.set(key, value);
}

export function clearMarkdownCache(): void {
  const store = getMarkdownStore();
  store.entries.clear();
  store.inFlight.clear();
  store.hits = 0;
  store.misses = 0;
  store.compilations = 0;
}

export function getMarkdownCacheStats(): MarkdownCacheStats {
  const store = getMarkdownStore();
  return {
    hits: store.hits,
    misses: store.misses,
    compilations: store.compilations,
    size: store.entries.size,
  };
}

/**
 * Render Markdown on the server with sanitization, GFM, TOC extraction,
 * Sunny Pop callouts, responsive table wrappers, and Shiki code blocks.
 */
export async function renderMarkdown(source: string, postId?: string): Promise<RenderedMarkdown> {
  const store = getMarkdownStore();
  const cacheKey = getRenderCacheKey(source, postId);
  const cached = store.entries.get(cacheKey);
  if (cached) {
    store.entries.delete(cacheKey);
    store.entries.set(cacheKey, cached);
    store.hits += 1;
    return cloneRenderedMarkdown(cached);
  }

  store.misses += 1;
  let pending = store.inFlight.get(cacheKey);
  if (!pending) {
    pending = compileMarkdown(source, postId)
      .then((rendered) => {
        store.compilations += 1;
        setBoundedRenderEntry(store.entries, cacheKey, rendered);
        return rendered;
      })
      .finally(() => {
        store.inFlight.delete(cacheKey);
      });
    store.inFlight.set(cacheKey, pending);
  }

  return cloneRenderedMarkdown(await pending);
}

async function compileMarkdown(source: string, postId?: string): Promise<RenderedMarkdown> {
  const toc: TocItem[] = [];
  const slugger = new GithubSlugger();
  const pendingCodeBlocks: Array<{
    parent: Root | Element;
    node: Element;
    rawLang: string;
    code: string;
  }> = [];

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(() => async (tree: Root) => {
      visit(tree, "element", (node, index, parent) => {
        if (node.tagName === "h2" || node.tagName === "h3") {
          const text = extractText(node).trim();
          if (text) {
            const generated = slugger.slug(text);
            const id = generated || slugger.slug(`section-${toc.length + 1}`);
            node.properties = { ...node.properties, id };
            toc.push({ id, text, depth: node.tagName === "h2" ? 2 : 3 });
          }
          return;
        }

        if (node.tagName === "blockquote") {
          transformCallout(node);
          return;
        }

        if (node.tagName === "a") {
          const href = typeof node.properties?.href === "string" ? node.properties.href : "";
          if (/^https?:\/\//i.test(href)) {
            node.properties = {
              ...node.properties,
              target: "_blank",
              rel: ["noopener", "noreferrer"],
            };
          }
          return;
        }

        if (node.tagName === "img") {
          const source = node.properties.src;
          if (postId && typeof source === "string" && isLocalImageReference(source)) {
            const segments = imageReferenceSegments(source);
            if (segments) {
              node.properties.src = `/api/media/${encodeURIComponent(postId)}/${segments.map(encodeURIComponent).join("/")}`;
            } else {
              delete node.properties.src;
            }
          }
          node.properties = {
            ...node.properties,
            loading: "lazy",
            decoding: "async",
          };
          return;
        }

        if (node.tagName === "table" && parent && typeof index === "number") {
          const wrapper: Element = {
            type: "element",
            tagName: "div",
            properties: { className: ["table-scroll"] },
            children: [node],
          };
          parent.children[index] = wrapper;
          return;
        }

        if (node.tagName === "pre" && parent && typeof index === "number") {
          const { rawLang, code } = getCodeBlockInfo(node);
          pendingCodeBlocks.push({ parent, node, rawLang, code });
        }
      });

      if (pendingCodeBlocks.length > 0) {
        const highlighter = await getHighlighter();
        for (const item of pendingCodeBlocks) {
          const currentIndex = item.parent.children.indexOf(item.node);
          if (currentIndex === -1) continue;
          const displayLang = item.rawLang.trim() || "text";
          const lang = await resolveLanguage(highlighter, item.rawLang);
          const highlighted = highlighter.codeToHast(item.code, {
            lang,
            theme: "github-light",
          });
          const shikiPre = highlighted.children.find((child) => isElement(child, "pre"));
          if (shikiPre) {
            item.parent.children[currentIndex] = buildCodeBlockElement(displayLang, shikiPre);
          }
        }
      }
    })
    .use(rehypeStringify);

  const file = await processor.process(source);
  return { html: String(file), toc };
}
