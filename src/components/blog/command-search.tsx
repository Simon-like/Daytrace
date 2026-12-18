"use client";

import { CornerDownLeft, Loader2, RotateCcw, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { HighlightText } from "@/components/blog/highlight-text";
import { categoryLabels } from "@/components/blog/post-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Frontmatter } from "@/server/content/schema";

type SearchHit = {
  id: string;
  title: string;
  category: Frontmatter["category"];
  date: string;
  tags: string[];
  snippet: string;
  matchedTerms?: string[];
};

type SearchResponse = {
  query: string;
  results: SearchHit[];
};

export function CommandSearch({ owner = false }: { owner?: boolean }) {
  const scope = owner ? "" : "公开";
  const articlePath = owner ? "/owner/posts" : "/posts";
  const router = useRouter();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (owner) return;

    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [owner]);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const delay = query.trim().length === 0 ? 0 : 140;
    const timer = window.setTimeout(async () => {
      setStatus("loading");
      try {
        const response = await fetch(`/api/${owner ? "owner/" : ""}search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Search request failed");
        const data = (await response.json()) as SearchResponse;
        setResults(data.results);
        setActiveIndex(0);
        setStatus("idle");
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setStatus("error");
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, owner, query, retryNonce]);

  const navigateToResult = useCallback(
    (hit: SearchHit) => {
      setOpen(false);
      router.push(`${articlePath}/${hit.id}`);
    },
    [articlePath, router],
  );

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      const active = results[activeIndex];
      if (active) {
        event.preventDefault();
        navigateToResult(active);
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="paper" size="sm" className="gap-1.5">
          <Search aria-hidden="true" />
          {owner ? "私密检索" : (
            <>
              <span className="md:hidden">搜索</span>
              <span className="hidden md:inline">搜文章</span>
              <kbd className="hidden font-mono text-xs text-muted md:inline" aria-hidden="true">⌘K</kbd>
            </>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent
        aria-describedby={undefined}
        className="max-w-xl p-4 sm:p-5"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <DialogTitle className="text-lg">{owner ? "私密检索" : "全局搜索"}</DialogTitle>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            type="text"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="搜标题、标签或正文关键词（支持中英文）..."
            aria-label={owner ? "搜索主人空间" : "搜索公开文章"}
            aria-controls={listboxId}
            aria-activedescendant={results[activeIndex] ? `${listboxId}-${results[activeIndex].id}` : undefined}
            className="pr-10 pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="清空搜索词"
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-ink/8 hover:text-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>{query.trim() ? `找到 ${results.length} 篇${scope}记录` : owner ? "最近记录" : "最近公开记录"}</span>
          <span className="hidden items-center gap-1 font-mono sm:inline-flex">
            ↑↓ 切换 · Enter 打开 · Esc 关闭
          </span>
        </div>

        <div className="mt-2.5 max-h-[52dvh] overflow-y-auto overscroll-contain pr-0.5">
          {status === "loading" && results.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              正在检索…
            </div>
          ) : status === "error" ? (
            <div className="rounded-2xl border border-ink/15 bg-pop-yellow/50 p-5 text-center">
              <p className="text-sm font-semibold">检索暂时失败</p>
              <p className="mt-1 text-xs text-muted">请检查本地服务状态后重试。</p>
              <Button
                variant="paper"
                size="sm"
                className="mt-3"
                onClick={() => setRetryNonce((n) => n + 1)}
              >
                <RotateCcw aria-hidden="true" />
                重新搜索
              </Button>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-ink/15 bg-canvas p-6 text-center">
              <p className="text-sm font-semibold">没有找到匹配“{query.trim()}”的{scope}记录</p>
              <p className="mt-1 text-xs text-muted">{owner ? "试试更短的关键词。" : "试试更短的关键词，或去归档按标签浏览。"}</p>
            </div>
          ) : (
            <ul id={listboxId} role="listbox" aria-label="搜索结果" className="grid gap-2">
              {results.map((hit, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={hit.id}
                    id={`${listboxId}-${hit.id}`}
                    role="option"
                    aria-selected={isActive}
                  >
                    <Link
                      href={`${articlePath}/${hit.id}`}
                      prefetch={owner ? false : undefined}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cn(
                        "block rounded-2xl border p-3.5 transition-colors",
                        isActive
                          ? "border-ink bg-pop-yellow/60"
                          : "border-ink/12 bg-canvas hover:border-ink/40",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={hit.category}>{categoryLabels[hit.category]}</Badge>
                          {hit.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="text-xs text-muted">
                              #{tag}
                            </span>
                          ))}
                        </div>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
                          {hit.date}
                          {isActive && <CornerDownLeft className="size-3.5 text-ink" aria-hidden="true" />}
                        </span>
                      </div>
                      <p className="mt-1.5 font-bold leading-snug text-ink">
                        <HighlightText text={hit.title} terms={hit.matchedTerms} active={isActive} />
                      </p>
                      {hit.snippet && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          <HighlightText text={hit.snippet} terms={hit.matchedTerms} active={isActive} />
                        </p>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
