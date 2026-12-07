"use client";

import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { categoryLabels } from "@/components/blog/post-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import type { ArchiveCategory, ArchiveTagCount } from "@/server/content/archive";

const COLLAPSED_TAG_LIMIT = 8;

const categoryOptions: Array<{ value?: ArchiveCategory; label: string }> = [
  { label: "全部" },
  { value: "tech", label: categoryLabels.tech },
  { value: "life", label: categoryLabels.life },
  { value: "reflection", label: categoryLabels.reflection },
];

function buildArchiveHref(category?: ArchiveCategory, tag?: string): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (tag) params.set("tag", tag);
  const query = params.toString();
  return query ? `/archive?${query}` : "/archive";
}

export function ArchiveFilters({
  tags,
  activeCategory,
  activeTag,
}: {
  tags: ArchiveTagCount[];
  activeCategory?: ArchiveCategory;
  activeTag?: string;
}) {
  const activeTagOutsideCollapsed =
    Boolean(activeTag) &&
    tags.findIndex((item) => item.name === activeTag) >= COLLAPSED_TAG_LIMIT;

  const [expanded, setExpanded] = useState(activeTagOutsideCollapsed);
  const hasCollapsibleTags = tags.length > COLLAPSED_TAG_LIMIT;
  const visibleTags = expanded || !hasCollapsibleTags ? tags : tags.slice(0, COLLAPSED_TAG_LIMIT);
  const hasActiveFilter = Boolean(activeCategory || activeTag);

  return (
    <PopCard size="sm" aria-label="归档筛选">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="按分类筛选">
            {categoryOptions.map(({ value, label }) => {
              const selected = value === activeCategory;
              return (
                <Button
                  key={label}
                  asChild
                  variant={selected ? "ink" : "paper"}
                  size="sm"
                >
                  <Link
                    href={buildArchiveHref(value, activeTag)}
                    aria-current={selected ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </Button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/archive">
                <RotateCcw aria-hidden="true" />
                清除筛选
              </Link>
            </Button>
          )}
        </div>

        {tags.length > 0 && (
          <div className="border-t border-ink/10 pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">热门标签</span>
              {hasCollapsibleTags && (
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-muted hover:bg-pop-yellow/50 hover:text-ink"
                >
                  {expanded ? (
                    <>
                      收起标签 <ChevronUp className="size-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      展开全部 ({tags.length}) <ChevronDown className="size-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="按标签筛选">
              {visibleTags.map((tag) => {
                const selected = tag.name === activeTag;
                const nextTag = selected ? undefined : tag.name;

                return (
                  <Link
                    key={tag.name}
                    href={buildArchiveHref(activeCategory, nextTag)}
                    aria-current={selected ? "page" : undefined}
                    className="inline-flex min-h-9 items-center rounded-full"
                  >
                    <Badge
                      variant={selected ? "ink" : "subtle"}
                      className="px-3 py-1 text-xs transition-colors hover:border-ink"
                    >
                      #{tag.name}
                      <span className={selected ? "text-surface/80" : "text-subtle"}>
                        {tag.count}
                      </span>
                    </Badge>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PopCard>
  );
}
