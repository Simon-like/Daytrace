import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs leading-5 font-semibold", {
  variants: {
    variant: {
      tech: "sp-pill bg-pop-blue text-ink",
      life: "sp-pill bg-pop-yellow text-ink",
      reflection: "sp-pill bg-pop-pink text-ink",
      mint: "sp-pill bg-pop-mint text-ink",
      private: "sp-pill bg-pop-lavender text-ink",
      ink: "sp-pill bg-ink text-surface",
      subtle: "border border-ink/15 bg-canvas text-muted",
    },
  },
  defaultVariants: { variant: "subtle" },
});

export function Badge({ className, variant, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
