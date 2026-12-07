import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PostReader } from "@/components/blog/post-reader";
import { getPublicPostById, getPublicPosts } from "@/server/content/loader";
import { publicShareMetadata } from "@/server/share/metadata";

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

  return publicShareMetadata(post);
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const allPosts = await getPublicPosts();
  const post = allPosts.find((item) => item.id === id);

  if (!post) notFound();

  return <PostReader post={post} allPosts={allPosts} />;
}
