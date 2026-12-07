import { ArrowLeft, ArrowUpRight, Clock3, PencilLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArticleEnhancer } from "@/components/blog/article-enhancer";
import { categoryLabels } from "@/components/blog/post-preview";
import { DesktopPostToc, MobilePostTocTrigger } from "@/components/blog/post-toc";
import { TopNav } from "@/components/layout/top-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PopCard } from "@/components/ui/pop-card";
import { getPublicPostById, getPublicPosts, type PublicPost } from "@/server/content/loader";
import { renderMarkdown } from "@/server/content/markdown";
import { toPostPreview } from "@/server/content/preview";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPublicPostById(id);

  if (!post) {
    return { title: "未找到文章", robots: { index: false, follow: false } };
  }

  return {
    title: post.title,
    description: post.summary ?? `${post.title} · 有迹 Daytrace`,
  };
}

function RelatedPostsCard({ posts }: { posts: PublicPost[] }) {
  if (posts.length === 0) return null;

  return (
    <PopCard size="sm" aria-label="关联记录">
      <h2 className="mb-3 text-sm font-bold">关联记录</h2>
      <ul className="grid gap-2">
        {posts.map((related) => (
          <li key={related.id}>
            <Link
              href={`/posts/${related.id}`}
              className="group flex items-start justify-between gap-2 rounded-xl border border-ink/15 bg-canvas px-3 py-2.5 text-sm transition-colors hover:border-ink hover:bg-pop-yellow/50"
            >
              <div className="min-w-0">
                <p className="font-semibold leading-snug text-ink">{related.title}</p>
                <p className="mt-0.5 font-mono text-xs text-muted">{related.date}</p>
              </div>
              <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted group-hover:text-ink" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </PopCard>
  );
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const allPosts = await getPublicPosts();
  const post = allPosts.find((item) => item.id === id);

  if (!post) notFound();

  const relatedPosts = post.related
    .map((relatedId) => allPosts.find((item) => item.id === relatedId))
    .filter((item): item is PublicPost => Boolean(item && item.id !== post.id));

  const [{ html, toc }, preview] = await Promise.all([
    renderMarkdown(post.body),
    Promise.resolve(toPostPreview(post)),
  ]);

  const hasSidebar = toc.length > 0 || relatedPosts.length > 0;

  return (
    <>
      <TopNav />
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-14 md:px-8 md:pt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft aria-hidden="true" />
              返回首页
            </Link>
          </Button>
          <MobilePostTocTrigger items={toc} />
        </div>

        <div className={hasSidebar ? "grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start" : "mx-auto max-w-3xl"}>
          <article className={hasSidebar ? "min-w-0 lg:col-span-8" : "min-w-0"}>
            <PopCard className="px-5 py-6 sm:px-8 sm:py-8">
              <div className="mx-auto max-w-[66ch]">
                <header className="border-b border-ink/10 pb-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={post.category}>{categoryLabels[post.category]}</Badge>
                    {post.revisions.length > 0 && (
                      <Badge variant="subtle">
                        <PencilLine className="size-3" aria-hidden="true" />
                        有补充
                      </Badge>
                    )}
                    {post.tags.map((tag) => (
                      <Link key={tag} href={`/archive?tag=${encodeURIComponent(tag)}`} className="rounded-full">
                        <Badge variant="subtle" className="hover:border-ink hover:text-ink">
                          #{tag}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                  <h1 className="mt-3 text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
                    {post.title}
                  </h1>
                  {post.summary && (
                    <p className="mt-2.5 text-base leading-relaxed text-muted">{post.summary}</p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    <time dateTime={post.date} className="font-mono">
                      发布于 {post.date}
                    </time>
                    {post.updatedAt && (
                      <time dateTime={post.updatedAt} className="font-mono">
                        更新于 {post.updatedAt}
                      </time>
                    )}
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock3 className="size-3.5" aria-hidden="true" />约 {preview.readingMinutes} 分钟
                    </span>
                  </div>
                </header>

                <div className="mt-6">
                  <ArticleEnhancer html={html} />
                </div>

                {post.revisions.length > 0 && (
                  <section aria-label="后来补充" className="mt-8 grid gap-3 border-t border-ink/10 pt-6">
                    {post.revisions.map((revision, index) => (
                      <Callout
                        key={`${revision.date}-${index}`}
                        variant="revision"
                        title="✏️ 后来补充"
                        date={revision.date}
                      >
                        <p>{revision.note}</p>
                      </Callout>
                    ))}
                  </section>
                )}
              </div>
            </PopCard>

            {relatedPosts.length > 0 && (
              <div className="mt-5 lg:hidden">
                <RelatedPostsCard posts={relatedPosts} />
              </div>
            )}
          </article>

          {hasSidebar && (
            <aside className="hidden lg:sticky lg:top-6 lg:col-span-4 lg:grid lg:gap-4">
              <DesktopPostToc items={toc} />
              <RelatedPostsCard posts={relatedPosts} />
            </aside>
          )}
        </div>
      </main>
    </>
  );
}
