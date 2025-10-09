"use client";

import { cn } from "@/lib/utils";

export function Alert({
  variant = "error",
  title,
  message,
  className,
}: {
  variant?: "error" | "info";
  title?: string;
  message: string;
  className?: string;
}) {
  const styles =
    variant === "error"
      ? "bg-rose-500/10 text-rose-600 border border-rose-500/30"
      : "bg-sky-500/10 text-sky-700 border border-sky-500/30";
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
