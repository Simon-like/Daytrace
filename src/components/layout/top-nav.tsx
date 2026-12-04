"use client";

import { LockKeyhole, Menu, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { siteConfig } from "@/lib/site-config";

const links = [
  { href: "/", label: "首页" },
  { href: "/archive", label: "归档" },
  { href: "/about", label: "关于" },
];

export function TopNav() {
  const pathname = usePathname();
  const searchTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function openSearch(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]')
      ) {
        event.preventDefault();
        searchTrigger.current?.click();
      }
    }

    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, []);

  const navLinks = links.map(({ href, label }) => (
    <Button
      key={href}
      asChild
      variant="ghost"
      size="sm"
      className="justify-start aria-[current=page]:bg-pop-yellow/60"
    >
      <Link href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
    </Button>
  ));

  return (
    <header className="border-b border-ink/10">
      <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between gap-2 px-4 md:grid md:grid-cols-[1fr_auto_1fr] md:px-8">
        <Button asChild variant="sticker" size="sm" className="justify-self-start">
          <Link href="/">
            <Sparkles aria-hidden="true" />
            <span className="text-base font-bold">{siteConfig.name}</span>
            <span className="hidden md:inline">{siteConfig.englishName}</span>
          </Link>
        </Button>
        <nav aria-label="主导航" className="hidden items-center gap-1 md:flex">
          {navLinks}
        </nav>
        <div className="flex items-center gap-2 justify-self-end">
          <Dialog>
            <DialogTrigger asChild>
              <Button ref={searchTrigger} variant="paper" size="sm" className="gap-1.5">
                <Search aria-hidden="true" />
                <span className="md:hidden">搜索</span>
                <span className="hidden md:inline">搜文章</span>
                <kbd className="hidden font-mono text-xs text-muted md:inline" aria-hidden="true">⌘K</kbd>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>搜文章</DialogTitle>
              <DialogDescription>M2 上线全局检索。</DialogDescription>
            </DialogContent>
          </Dialog>
          <Button asChild variant="private" size="icon">
            <Link href="/owner" aria-label="私密空间"><LockKeyhole aria-hidden="true" /></Link>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="打开菜单">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" aria-describedby={undefined}>
              <SheetTitle>站点导航</SheetTitle>
              <nav aria-label="移动端导航" className="mt-4 grid gap-1">
                {navLinks.map((link) => <SheetClose key={link.key} asChild>{link}</SheetClose>)}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
