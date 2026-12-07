"use client";

import { ListTree } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PopCard } from "@/components/ui/pop-card";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { TocItem } from "@/server/content/markdown";

function scrollToHeading(id: string) {
  const target = document.getElementById(id);
  if (!target) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  window.history.replaceState(null, "", `#${encodeURIComponent(id)}`);
  target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
}

function TocLinkList({
  items,
  onSelect,
}: {
  items: TocItem[];
  onSelect?: (id: string) => void;
}) {
  return (
    <nav aria-label="文章目录">
      <ul className="grid gap-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                if (onSelect) {
                  onSelect(item.id);
                } else {
                  scrollToHeading(item.id);
                }
              }}
              className={cn(
                "block rounded-lg px-2.5 py-1.5 text-ink transition-colors hover:bg-pop-yellow/60",
                item.depth === 3 ? "pl-5 text-xs text-muted hover:text-ink" : "text-sm font-medium",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DesktopPostToc({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;

  return (
    <PopCard size="sm" aria-label="本页目录">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold">
        <ListTree className="size-4" aria-hidden="true" />
        <span>本页目录</span>
      </div>
      <TocLinkList items={items} />
    </PopCard>
  );
}

function ResponsiveTocSheet({
  items,
  side,
  className,
}: {
  items: TocItem[];
  side: "right" | "bottom";
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const pendingTargetId = useRef<string | null>(null);

  return (
    <div className={className}>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="paper" size="sm" className="gap-1.5">
            <ListTree aria-hidden="true" />
            <span>目录</span>
          </Button>
        </SheetTrigger>
        <SheetContent
          side={side}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const targetId = pendingTargetId.current;
            if (!targetId) return;
            pendingTargetId.current = null;
            event.preventDefault();
            scrollToHeading(targetId);
          }}
        >
          <SheetTitle>本页目录</SheetTitle>
          <div className="mt-4">
            <TocLinkList
              items={items}
              onSelect={(id) => {
                pendingTargetId.current = id;
                setOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function MobilePostTocTrigger({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;

  return (
    <>
      <ResponsiveTocSheet items={items} side="right" className="hidden md:inline-flex lg:hidden" />
      <ResponsiveTocSheet items={items} side="bottom" className="inline-flex md:hidden" />
    </>
  );
}
