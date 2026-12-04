import { AudioLines, CookingPot, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PopCard } from "@/components/ui/pop-card";
import { siteConfig } from "@/lib/site-config";

export function BentoHero() {
  const { welcome, now, listening, kitchen } = siteConfig;

  return (
    <section aria-labelledby="welcome-title" className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
      <PopCard tone="blue" className="flex flex-col justify-center p-6 md:col-span-7 md:p-7 lg:p-9">
        <Sparkles className="mb-4 size-7" aria-hidden="true" />
        <h1 id="welcome-title" className="text-3xl leading-tight font-extrabold tracking-tight lg:text-5xl">
          {welcome.title}
        </h1>
        <p className="mt-3 max-w-[38ch] text-base leading-7 text-muted lg:text-lg">{welcome.intro}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {welcome.interests.map(({ label, variant }) => (
            <li key={label}><Badge variant={variant}>{label}</Badge></li>
          ))}
        </ul>
      </PopCard>
      <div className="grid min-w-0 grid-cols-2 gap-3.5 md:col-span-5">
        <PopCard tone="yellow" size="sm" className="md:col-span-2">
          <h2 className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
            <span className="font-mono text-xs tracking-wide">NOW ·</span>
            {now.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">{now.detail}</p>
        </PopCard>
        <PopCard tone="pink" size="sm" className="hidden md:block">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <AudioLines className="size-4 shrink-0" aria-hidden="true" />{listening.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">{listening.detail}</p>
        </PopCard>
        <PopCard tone="mint" size="sm">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <CookingPot className="size-4 shrink-0" aria-hidden="true" />{kitchen.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">{kitchen.detail}</p>
        </PopCard>
      </div>
    </section>
  );
}
