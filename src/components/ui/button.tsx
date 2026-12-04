import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        ink: "sp-pill sp-interactive bg-ink text-surface",
        sticker: "sp-box-sm sp-interactive bg-pop-yellow text-ink",
        paper: "sp-pill sp-interactive bg-surface text-ink",
        ghost: "text-ink hover:bg-pop-yellow/50 active:bg-pop-yellow",
        private: "sp-pill sp-interactive bg-pop-lavender text-ink",
      },
      size: {
        sm: "px-3 text-sm",
        md: "px-4 text-sm",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: { variant: "ink", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ asChild, className, variant, size, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? type : (type ?? "button")}
      {...props}
    />
  );
}
