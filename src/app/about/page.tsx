import { ArrowUpRight, Rss, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { TopNav } from "@/components/layout/top-nav";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { title: "关于", description: siteConfig.about.intro };

export default function AboutPage() {
  const { intro, principles, githubUrl } = siteConfig.about;

  return (
    <>
      <TopNav />
      <main className="mx-auto grid max-w-3xl gap-5 px-4 py-8 md:px-8 md:py-12">
        <PopCard tone="blue" className="p-6 sm:p-8">
          <Sparkles aria-hidden="true" />
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">关于有迹</h1>
          <p className="mt-4 max-w-[58ch] leading-relaxed text-muted">{intro}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="paper"><a href="/rss.xml"><Rss aria-hidden="true" />RSS 订阅</a></Button>
            {githubUrl && (
              <Button asChild variant="paper">
                <a href={githubUrl}>GitHub <ArrowUpRight aria-hidden="true" /></a>
              </Button>
            )}
          </div>
        </PopCard>
        <PopCard className="p-6 sm:p-8">
          <h2 className="text-xl font-bold">写作原则</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            {principles.map((principle) => <li key={principle}>{principle}</li>)}
          </ul>
        </PopCard>
      </main>
    </>
  );
}
