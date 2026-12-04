"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PostCard } from "./post-card";
import { categoryLabels, type PostPreview } from "./post-preview";

const filters = [
  ["all", "全部"],
  ...Object.entries(categoryLabels),
];

export function PostFeed({ posts }: { posts: PostPreview[] }) {
  const [selected, setSelected] = useState("all");
  const visiblePosts = selected === "all" ? posts : posts.filter((post) => post.category === selected);

  return (
    <section aria-labelledby="feed-title">
      <h2 id="feed-title" className="mb-3 text-xl font-bold">最近更新</h2>
      <Tabs value={selected} onValueChange={setSelected}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <TabsList aria-label="文章分类">
            {filters.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
          </TabsList>
          <span role="status" className="shrink-0 text-sm text-muted">{visiblePosts.length} 篇</span>
        </div>
        {filters.map(([value]) => (
          <TabsContent key={value} value={value}>
            {selected === value && (
              visiblePosts.length > 0 ? (
                <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-1">
                  {visiblePosts.map((post) => <li key={post.id}><PostCard post={post} /></li>)}
                </ul>
              ) : (
                <p className="rounded-xl bg-surface p-4 text-sm text-muted">这个分类暂时没有文章。</p>
              )
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
