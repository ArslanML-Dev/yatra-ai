import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "dark" | "outline";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-saffron-600 text-ivory shadow-[3px_3px_0_0_var(--color-navy-950)] hover:-translate-y-0.5 hover:bg-brick-700 hover:shadow-[5px_5px_0_0_var(--color-navy-950)] active:translate-y-0 active:shadow-none",
  // For use on dark/hero backgrounds.
  secondary:
    "bg-transparent text-ivory border border-ivory/40 hover:border-ivory hover:bg-ivory/10",
  ghost: "bg-transparent text-navy-900 hover:bg-sandstone-100",
  dark: "bg-navy-900 text-ivory hover:bg-navy-800",
  // For use on light backgrounds.
  outline: "bg-ivory text-navy-900 border-2 border-navy-900 hover:bg-sandstone-100",
};

interface ButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: Variant;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}

export function Button({
  children,
  href,
  onClick,
  variant = "primary",
  className,
  type = "button",
  disabled,
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold tracking-wide transition-all duration-200 disabled:cursor-wait disabled:opacity-60",
    variantClasses[variant],
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} onClick={onClick}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={classes} disabled={disabled}>
      {children}
    </button>
  );
}
