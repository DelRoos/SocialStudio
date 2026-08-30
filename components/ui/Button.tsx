import { clsx } from "clsx";
import { forwardRef, ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", children, ...props }, ref) => (
    <button
      ref={ref}
      {...props}
      className={clsx(
        "inline-flex items-center justify-center gap-2 font-semibold border transition-all duration-[var(--dur-fast)] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap",
        size === "sm" && "px-2.5 py-1.5 text-[12px] rounded-sm",
        size === "md" && "px-3.5 py-2 text-[13px] rounded-md",
        size === "lg" && "px-[18px] py-[11px] text-[14px] rounded-md",
        variant === "primary" && "bg-accent-cyan text-bg-base border-accent-cyan hover:bg-accent-cyan-hover hover:-translate-y-px hover:shadow-md active:translate-y-0",
        variant === "secondary" && "bg-bg-input text-text-primary border-border-strong hover:bg-bg-hover hover:border-text-muted",
        variant === "ghost" && "bg-transparent text-text-secondary border-transparent hover:bg-bg-hover hover:text-text-primary",
        variant === "danger" && "bg-[rgba(248,113,113,0.15)] text-danger border-[rgba(248,113,113,0.3)] hover:bg-danger hover:text-bg-base",
        className
      )}
    >
      {children}
    </button>
  )
);
Button.displayName = "Button";
