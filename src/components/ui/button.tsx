import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink transition duration-200 hover:-translate-y-0.5 hover:bg-cyan active:translate-y-0 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
