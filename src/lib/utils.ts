import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Role, TestType } from "./types";
import { ROLE_LABELS, TEST_LABELS } from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRole(role: Role) {
  return ROLE_LABELS[role] ?? role;
}

export function formatTestName(test: TestType) {
  return TEST_LABELS[test] ?? test;
}

export function formatNumber(value: number, fractionDigits = 2) {
  return Number.isFinite(value)
    ? value.toLocaleString("th-TH", {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      })
    : "-";
}
