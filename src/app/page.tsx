import { connection } from "next/server";
import { BentoHero } from "@/components/blog/bento-hero";
import { PostFeed } from "@/components/blog/post-feed";
import { SpotlightCard } from "@/components/blog/spotlight-card";
import { TopNav } from "@/components/layout/top-nav";
import { getPublicPosts } from "@/server/content/loader";
import { toPostPreview } from "@/server/content/preview";
import { publicShareMetadata } from "@/server/share/metadata";

export function generateMetadata() {
  return publicShareMetadata();
}

export default async function HomePage() {
  await connection();
  const posts = await getPublicPosts();
  const spotlight = posts.find((post) => post.pinned);

  return (
    <>
      <TopNav />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 pt-5 pb-12 md:gap-7 md:px-8 md:pt-8">
        <BentoHero />
        {spotlight && <SpotlightCard post={spotlight} />}
        <PostFeed posts={posts.map(toPostPreview)} />
      </main>
    </>
  );
}
