"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const dialogVariants = cva("sp-box fixed z-50 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-surface p-6", {
  variants: {
    placement: {
      center: "top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-md -translate-1/2 rounded-2xl",
      right: "sp-sheet-right inset-y-3 right-3 w-[calc(100%-1.5rem)] max-w-sm rounded-2xl",
      bottom: "sp-sheet-bottom inset-x-3 bottom-3 rounded-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]",
    },
  },
  defaultVariants: { placement: "center" },
});

type OverlayContentProps = ComponentProps<typeof DialogPrimitive.Content>;

export function OverlayContent({
  placement,
  className,
  children,
  ...props
}: OverlayContentProps & { placement?: "center" | "right" | "bottom" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-ink/35" />
      <DialogPrimitive.Content className={cn(dialogVariants({ placement }), className)} {...props}>
        <DialogClose asChild>
          <Button variant="ghost" size="icon" className="absolute top-2 right-2" aria-label="关闭">
            <X aria-hidden="true" />
          </Button>
        </DialogClose>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogContent(props: OverlayContentProps) {
  return <OverlayContent {...props} />;
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("pr-9 text-xl font-bold", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn("mt-2 leading-relaxed text-muted", className)} {...props} />;
}
