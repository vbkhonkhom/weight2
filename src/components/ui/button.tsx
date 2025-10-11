"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
  size?: "md" | "sm";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      type = "button",
      disabled,
      loading,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center rounded-full font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-65",
          variant === "primary" &&
            "bg-accent text-white shadow-sm hover:brightness-95",
          variant === "secondary" &&
            "bg-surface-strong text-primary border border-border hover:bg-accent/10",
          variant === "ghost" &&
            "bg-transparent text-primary hover:bg-accent/10",
          variant === "destructive" &&
            "bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:outline-rose-600",
          size === "md" && "px-5 py-2.5 text-sm",
          size === "sm" && "px-4 py-1.5 text-xs",
          className,
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <span className="mr-2 h-3 w-3 animate-spin rounded-full border-[2px] border-white border-t-transparent" />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
