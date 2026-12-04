"use client";

import type { ComponentProps } from "react";
import { OverlayContent } from "./dialog";

export {
  Dialog as Sheet,
  DialogTrigger as SheetTrigger,
  DialogClose as SheetClose,
  DialogTitle as SheetTitle,
  DialogDescription as SheetDescription,
} from "./dialog";

type SheetContentProps = Omit<ComponentProps<typeof OverlayContent>, "placement"> & {
  side?: "right" | "bottom";
};

export function SheetContent({ side = "right", ...props }: SheetContentProps) {
  return <OverlayContent placement={side} {...props} />;
}
