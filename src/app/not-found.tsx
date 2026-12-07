import { Archive, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CommandSearch } from "@/components/blog/command-search";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-20">
      <PopCard tone="yellow" className="p-6 sm:p-8">
        <Badge variant="ink" className="font-mono">404</Badge>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">没有找到这个页面</h1>
        <p className="mt-3 leading-relaxed text-muted">可以从首页继续逛逛，或去归档和搜索里找找。</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild><Link href="/"><ArrowLeft aria-hidden="true" />回首页</Link></Button>
          <Button asChild variant="paper"><Link href="/archive"><Archive aria-hidden="true" />去归档</Link></Button>
          <CommandSearch />
        </div>
      </PopCard>
    </main>
  );
}
