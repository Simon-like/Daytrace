import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const inputVariants = cva(
  "sp-pill block min-h-11 w-full rounded-xl bg-surface px-3 text-base placeholder:text-muted disabled:opacity-50 aria-invalid:border-red-700",
);

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputVariants(), className)} {...props} />;
}
