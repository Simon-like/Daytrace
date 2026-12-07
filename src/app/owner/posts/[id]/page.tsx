import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostReader } from "@/components/blog/post-reader";
import { hasOwnerSession } from "@/server/auth/session";
import { getOwnerPostById, getOwnerPosts } from "@/server/content/loader";

export const metadata: Metadata = {
  title: "主人阅读",
  robots: { index: false, follow: false },
};

export default async function OwnerPostPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await hasOwnerSession())) redirect("/owner");

  const { id } = await params;
  const post = await getOwnerPostById(id);
  if (!post) notFound();

  return <PostReader post={post} allPosts={await getOwnerPosts()} owner />;
}
