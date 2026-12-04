import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PopCard } from "@/components/ui/pop-card";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "组件预览",
  robots: { index: false, follow: false },
};

export default function DesignPage() {
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold">Sunny Pop 组件预览</h1>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Button</h2>
        <div className="flex flex-wrap items-center gap-3">
          {(["ink", "sticker", "paper", "ghost", "private"] as const).map((variant) => (
            <Button key={variant} variant={variant}>{variant}</Button>
          ))}
          <Button variant="paper" size="sm">sm</Button>
          <Button variant="paper" size="icon" aria-label="图标按钮"><ArrowRight /></Button>
          <Button disabled>禁用</Button>
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Badge</h2>
        <div className="flex flex-wrap gap-2">
          {(["tech", "life", "reflection", "mint", "private", "ink", "subtle"] as const).map((variant) => (
            <Badge key={variant} variant={variant}>{variant}</Badge>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">PopCard</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {(["paper", "blue", "yellow", "pink", "mint", "lavender"] as const).map((tone) => (
            <PopCard key={tone} tone={tone} size="sm">{tone} / sm</PopCard>
          ))}
          <PopCard tone="yellow" interactive asChild>
            <a href="#inputs" className="col-span-2 block">md / 跳转到输入框</a>
          </PopCard>
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Tabs</h2>
        <Tabs defaultValue="first">
          <TabsList aria-label="组件示例标签页">
            <TabsTrigger value="first">第一个</TabsTrigger>
            <TabsTrigger value="second">第二个</TabsTrigger>
            <TabsTrigger value="disabled" disabled>禁用</TabsTrigger>
          </TabsList>
          <TabsContent value="first" className="mt-3">第一个面板</TabsContent>
          <TabsContent value="second" className="mt-3">第二个面板</TabsContent>
        </Tabs>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Dialog / Sheet</h2>
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild><Button>打开弹窗</Button></DialogTrigger>
            <DialogContent>
              <DialogTitle>弹窗示例</DialogTitle>
              <DialogDescription>按 Esc 或点击遮罩关闭。</DialogDescription>
            </DialogContent>
          </Dialog>
          {(["right", "bottom"] as const).map((side) => (
            <Sheet key={side}>
              <SheetTrigger asChild><Button variant="paper">{side === "right" ? "打开右侧抽屉" : "打开底部抽屉"}</Button></SheetTrigger>
              <SheetContent side={side}>
                <SheetTitle>{side === "right" ? "右侧抽屉" : "底部抽屉"}</SheetTitle>
                <SheetDescription>按 Esc 或点击遮罩关闭。</SheetDescription>
              </SheetContent>
            </Sheet>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Callout</h2>
        <Callout variant="revision" title="后来补充" date="2026-11-05">试了两次，现在会先称好水。</Callout>
        <Callout variant="tip" title="小贴士">先写下想验证的那一个变量。</Callout>
        <Callout variant="note">这一条留给下次翻到这里的自己。</Callout>
      </section>
      <section id="inputs" className="grid gap-3">
        <h2 className="text-lg font-bold">Input</h2>
        <label className="grid max-w-xs gap-2">关键词<Input placeholder="输入关键词" /></label>
        <label className="grid max-w-xs gap-2">禁用状态<Input disabled defaultValue="暂不可编辑" /></label>
      </section>
    </main>
  );
}
