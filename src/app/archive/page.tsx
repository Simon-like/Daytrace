import { Archive, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArchiveFilters } from "@/components/blog/archive-filters";
import { PostCard } from "@/components/blog/post-card";
import { categoryLabels } from "@/components/blog/post-preview";
import { TopNav } from "@/components/layout/top-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import {
  collectArchiveTags,
  filterAndGroupArchivePosts,
  parseArchiveCategory,
  parseArchiveTag,
} from "@/server/content/archive";
import { getPublicPosts } from "@/server/content/loader";

export const metadata: Metadata = {
  title: "归档",
  description: "按年份、分类与标签浏览公开的技术实践、生活经验与随想。",
};

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const activeCategory = parseArchiveCategory(params.category);
  const activeTag = parseArchiveTag(params.tag);

  const allPosts = await getPublicPosts();
  const tags = collectArchiveTags(allPosts);
  const yearGroups = filterAndGroupArchivePosts(allPosts, {
    category: activeCategory,
    tag: activeTag,
  });
  const matchedCount = yearGroups.reduce((total, group) => total + group.posts.length, 0);

  return (
    <>
      <TopNav />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 pt-5 pb-14 md:px-8 md:pt-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-muted">
              <Archive className="size-4" aria-hidden="true" />
              <span>时间线归档</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">全部记录</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeCategory && (
              <Badge variant={activeCategory}>{categoryLabels[activeCategory]}</Badge>
            )}
            {activeTag && <Badge variant="ink">#{activeTag}</Badge>}
            <Badge variant="subtle" className="font-mono">
              {matchedCount === allPosts.length
                ? `共 ${allPosts.length} 篇`
                : `筛选 ${matchedCount} / ${allPosts.length} 篇`}
            </Badge>
          </div>
        </header>

        <ArchiveFilters tags={tags} activeCategory={activeCategory} activeTag={activeTag} />

        {yearGroups.length > 0 ? (
          <div className="grid gap-8">
            {yearGroups.map((group) => (
              <section key={group.year} aria-labelledby={`archive-year-${group.year}`}>
                <div className="mb-3.5 flex items-center gap-2.5">
                  <h2 id={`archive-year-${group.year}`} className="font-mono text-xl font-bold">
                    {group.year}
                  </h2>
                  <Badge variant="subtle" className="font-mono">
                    {group.posts.length} 篇
                  </Badge>
                </div>
                <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-1">
                  {group.posts.map((post) => (
                    <li key={post.id}>
                      <PostCard post={post} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <PopCard tone="yellow" className="text-center">
            <h2 className="text-lg font-bold">当前筛选下没有记录</h2>
            <p className="mt-1.5 text-sm text-muted">
              试试切换其他分类或标签，或者重置回全部公开归档。
            </p>
            <Button asChild variant="paper" className="mt-4">
              <Link href="/archive">
                <RotateCcw aria-hidden="true" />
                清除筛选
              </Link>
            </Button>
          </PopCard>
        )}
      </main>
    </>
  );
}
