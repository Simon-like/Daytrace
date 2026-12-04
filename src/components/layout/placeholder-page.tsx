import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import { TopNav } from "./top-nav";

export function PlaceholderPage({ title, note }: { title: string; note: string }) {
  return (
    <>
      <TopNav />
      <main className="mx-auto max-w-3xl px-4 py-8 md:px-8">
        <PopCard>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-3 leading-relaxed text-muted">{note}</p>
          <Button asChild variant="paper" className="mt-5">
            <Link href="/"><ArrowLeft aria-hidden="true" />返回首页</Link>
          </Button>
        </PopCard>
      </main>
    </>
  );
}
