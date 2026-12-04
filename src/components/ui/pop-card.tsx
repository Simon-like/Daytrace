import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const popCardVariants = cva("min-w-0 rounded-2xl wrap-anywhere", {
  variants: {
    tone: {
      paper: "bg-surface",
      blue: "bg-pop-blue",
      yellow: "bg-pop-yellow",
      pink: "bg-pop-pink",
      mint: "bg-pop-mint",
      lavender: "bg-pop-lavender",
    },
    size: {
      sm: "sp-box-sm p-4",
      md: "sp-box p-5 sm:p-6",
    },
    interactive: { true: "sp-interactive" },
  },
  defaultVariants: { tone: "paper", size: "md" },
});

type PopCardProps = ComponentProps<"div"> &
  VariantProps<typeof popCardVariants> & { asChild?: boolean };

export function PopCard({ asChild, className, tone, size, interactive, ...props }: PopCardProps) {
  const Component = asChild ? Slot : "div";

  return <Component className={cn(popCardVariants({ tone, size, interactive }), className)} {...props} />;
}
