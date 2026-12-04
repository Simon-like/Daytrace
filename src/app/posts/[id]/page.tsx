import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PlaceholderPage } from "@/components/layout/placeholder-page";
import { getPublicPostById } from "@/server/content/loader";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const post = await getPublicPostById(id);

  if (!post) notFound();

  return <PlaceholderPage title={post.title} note="M2 实现完整阅读页。" />;
}
