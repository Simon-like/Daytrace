"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

const listVariants = cva("sp-pill inline-flex max-w-full gap-0.5 rounded-full bg-surface p-1");
const triggerVariants = cva(
  "min-h-11 min-w-11 cursor-pointer rounded-full px-2.5 text-sm font-semibold whitespace-nowrap text-muted hover:bg-pop-yellow/50 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-ink data-[state=active]:text-surface sm:px-4",
);

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn(listVariants(), className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger className={cn(triggerVariants(), className)} {...props} />;
}
