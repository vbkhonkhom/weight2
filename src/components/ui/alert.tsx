"use client";

import { cn } from "@/lib/utils";

type AlertVariant = "error" | "info" | "warning";

const variantStyles: Record<AlertVariant, string> = {
  error: "bg-rose-500/10 text-rose-600 border border-rose-500/30",
  info: "bg-sky-500/10 text-sky-700 border border-sky-500/30",
  warning: "bg-amber-500/10 text-amber-700 border border-amber-500/30",
};

export function Alert({
  variant = "error",
  title,
  message,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  message: string;
  className?: string;
}) {
  const styles = variantStyles[variant];
  return (
    <div
      className={cn(
        "rounded-2xl px-4 py-3 text-sm leading-snug shadow-sm",
        styles,
        className,
      )}
    >
      {title && <div className="font-semibold">{title}</div>}
      <p>{message}</p>
    </div>
  );
}
