import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const calloutVariants = cva("sp-box-sm rounded-2xl px-4 py-3 text-sm leading-relaxed", {
  variants: {
    variant: { revision: "bg-pop-yellow", tip: "bg-pop-blue", note: "bg-pop-mint" },
  },
  defaultVariants: { variant: "note" },
});

type CalloutProps = ComponentProps<"aside"> & VariantProps<typeof calloutVariants> & { date?: string };

export function Callout({ children, className, date, title, variant, ...props }: CalloutProps) {
  return (
    <aside className={cn(calloutVariants({ variant }), className)} {...props}>
      {(title || date) && (
        <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
          {title && <strong>{title}</strong>}
          {date && <time dateTime={date} className="font-mono text-xs text-muted">{date}</time>}
        </div>
      )}
      {children}
    </aside>
  );
}
