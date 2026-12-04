import { ArrowRight, Pin } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import { cn } from "@/lib/utils";
import { categoryLabels, type PostPreview } from "./post-preview";

export function SpotlightCard({ post }: { post: Pick<PostPreview, "id" | "category" | "title" | "summary"> }) {
  return (
    <section aria-label="置顶推荐">
      <PopCard tone="yellow" interactive asChild>
        <Link
          href={`/posts/${post.id}`}
          aria-labelledby="spotlight-title"
          className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between md:gap-6"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge variant="ink"><Pin className="size-3" aria-hidden="true" />置顶推荐</Badge>
              <Badge variant={post.category}>{categoryLabels[post.category]}</Badge>
            </div>
            <h2 id="spotlight-title" className="mt-2 text-xl leading-snug font-bold lg:text-2xl">{post.title}</h2>
            {post.summary && <p className="mt-1.5 text-sm leading-6 text-muted">{post.summary}</p>}
          </div>
          <span className={cn(buttonVariants({ variant: "paper" }), "pointer-events-none hidden lg:inline-flex")}>
            阅读全文 <ArrowRight aria-hidden="true" />
          </span>
        </Link>
      </PopCard>
    </section>
  );
}
