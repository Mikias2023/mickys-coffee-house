import * as React from "react";

import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "outline" | "destructive" | "ghost";
type Size = "default" | "lg" | "xl" | "icon";

const variantClasses: Record<Variant, string> = {
  default:
    "bg-zinc-900 text-white hover:bg-zinc-800 active:bg-zinc-900/90",
  secondary:
    "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-100/80",
  outline:
    "border border-zinc-200 bg-white hover:bg-zinc-50 active:bg-zinc-50/80 text-zinc-900",
  destructive:
    "bg-red-600 text-white hover:bg-red-500 active:bg-red-600/90",
  ghost: "hover:bg-zinc-100 active:bg-zinc-100/70 text-zinc-900",
};

const sizeClasses: Record<Size, string> = {
  default: "h-10 px-4 text-sm",
  lg: "h-12 px-5 text-base",
  xl: "h-14 px-6 text-lg",
  icon: "h-10 w-10",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-50 select-none",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

