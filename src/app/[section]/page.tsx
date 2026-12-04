import { notFound } from "next/navigation";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

const sections = new Map([
  ["archive", { title: "归档", note: "M2 上线文章归档。" }],
  ["about", { title: "关于", note: "M4 上线关于页。" }],
  ["owner", { title: "私密空间", note: "M3 上线主人私密空间。" }],
]);

export function generateStaticParams() {
  return Array.from(sections.keys(), (section) => ({ section }));
}

export const dynamicParams = false;

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const page = sections.get((await params).section);

  if (!page) notFound();

  return <PlaceholderPage {...page} />;
}
