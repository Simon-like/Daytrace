import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { CommandSearch } from "@/components/blog/command-search";
import type { Metadata } from "next";
import { TopNav } from "@/components/layout/top-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PopCard } from "@/components/ui/pop-card";
import { getOwnerConfig, hasOwnerSession } from "@/server/auth/session";
import { getOwnerPosts } from "@/server/content/loader";

export const metadata: Metadata = {
  title: "私密空间",
  robots: { index: false, follow: false },
};

const loginErrors = new Map([
  ["config", "私密空间尚未配置，请检查 OWNER_PASSPHRASE_HASH 与 SESSION_SECRET。"],
  ["invalid", "口令不正确，请重试。"],
  ["throttled", "尝试次数过多，请稍后再试。"],
]);

export default async function OwnerPage({ searchParams }: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const authenticated = await hasOwnerSession();
  const { error } = await searchParams;
  const configured = Boolean(getOwnerConfig());
  const feedback = !configured ? loginErrors.get("config") :
    typeof error === "string" ? loginErrors.get(error) : undefined;

  return (
    <>
      <TopNav />
      <main className="mx-auto max-w-3xl px-4 py-8 md:px-8">
        <PopCard tone="lavender">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <LockKeyhole className="size-5" aria-hidden="true" />私密空间
            </h1>
            {authenticated && (
              <form action="/api/owner/logout" method="post">
                <Button type="submit" variant="paper">退出</Button>
              </form>
            )}
          </div>
          {authenticated ? <OwnerRecords /> : (
            <form action="/api/owner/login" method="post" className="mt-5 grid max-w-md gap-3">
              <label className="grid gap-2 text-sm font-semibold">
                主人口令
                <Input name="passphrase" type="password" autoComplete="current-password" maxLength={1024}
                  required disabled={!configured} aria-describedby={feedback ? "login-feedback" : undefined} />
              </label>
              {feedback && <p id="login-feedback" role="alert" className="text-sm text-ink">{feedback}</p>}
              <Button type="submit" className="justify-self-start" disabled={!configured}>登录</Button>
            </form>
          )}
        </PopCard>
      </main>
    </>
  );
}

async function OwnerRecords() {
  const posts = (await getOwnerPosts()).filter((post) => post.visibility === "private" || post.status === "draft");

  return (
    <section className="mt-5 grid gap-4" aria-labelledby="owner-records">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="owner-records" className="text-lg font-bold">我的私密记录</h2>
        <CommandSearch owner />
      </div>
      {posts.length === 0 ? <p className="text-sm text-muted">暂无私密记录。</p> : (
        <ul className="grid gap-3">
          {posts.map((post) => (
            <li key={post.id}>
              <PopCard size="sm" interactive asChild>
                <Link href={`/owner/posts/${post.id}`} prefetch={false} className="block">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">{post.title}</h3>
                    {post.status === "draft" && <Badge variant="subtle">草稿</Badge>}
                  </div>
                  <time className="font-mono text-xs text-muted" dateTime={post.date}>{post.date}</time>
                </Link>
              </PopCard>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
