import { Clock3, PencilLine } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PopCard } from "@/components/ui/pop-card";
import { categoryLabels, type PostPreview } from "./post-preview";

export function PostCard({ post }: { post: PostPreview }) {
  const titleId = `post-${post.id}-title`;

  return (
    <article className="h-full">
      <PopCard size="sm" interactive asChild>
        <Link
          href={`/posts/${post.id}`}
          aria-labelledby={titleId}
          className="flex h-full flex-col justify-between gap-3 lg:flex-row lg:items-center lg:gap-8 lg:px-5"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={post.category}>{categoryLabels[post.category]}</Badge>
              {post.hasRevisions && (
                <Badge variant="subtle"><PencilLine className="size-3" aria-hidden="true" />有补充</Badge>
              )}
            </div>
            <h3 id={titleId} className="mt-2 text-lg leading-snug font-bold">{post.title}</h3>
            {post.summary && <p className="mt-1 text-sm leading-6 text-muted">{post.summary}</p>}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted lg:gap-x-5">
            <time dateTime={post.date} className="font-mono">{post.date}</time>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock3 className="size-3.5" aria-hidden="true" />约 {post.readingMinutes} 分钟
            </span>
          </div>
        </Link>
      </PopCard>
    </article>
  );
}
