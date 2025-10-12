"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ClipboardList, Users, Ruler, BarChart3, GraduationCap, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatRole } from "@/lib/utils";
import { useSession } from "@/providers/session-provider";

interface AppShellProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  roles?: Array<"student" | "instructor">;
};

const BASE_NAV: Record<"student" | "instructor", NavItem[]> = {
  student: [
    { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
    { href: "/dashboard/tests", label: "บันทึกผล", icon: ClipboardList },
    { href: "/tests/body-measurements", label: "สัดส่วนร่างกาย", icon: Dumbbell },
    { href: "/comparison", label: "เปรียบเทียบผล", icon: BarChart3 },
    { href: "/standards", label: "เกณฑ์มาตรฐาน", icon: GraduationCap },
  ],
  instructor: [
    { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
    { href: "/classes", label: "จัดการชั้นเรียน", icon: Users },
    { href: "/standards", label: "เกณฑ์มาตรฐาน", icon: Ruler },
  ],
};

export function AppShell({
  title,
  description,
  actions,
  children,
}: AppShellProps) {
  const { session, logout } = useSession();
  const pathname = usePathname();

  const role = session?.user?.role ?? null;
  const navItems =
    role && role in BASE_NAV ? BASE_NAV[role as keyof typeof BASE_NAV] : [];

  const renderNavLink = (item: NavItem, variant: "desktop" | "mobile") => {
    const isActive =
      pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;

    if (variant === "desktop") {
      return (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors",
            isActive
              ? "bg-accent/15 text-accent"
              : "text-muted hover:bg-accent/10 hover:text-primary",
          )}
        >
          <Icon className="h-4 w-4" />
          {item.label}
        </Link>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-[0.72rem] font-medium transition-colors",
          isActive
            ? "bg-accent/10 text-accent"
            : "text-muted hover:bg-accent/10 hover:text-primary",
        )}
      >
        <Icon className="h-5 w-5" />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-surface pb-16 sm:pb-0">
      <header className="border-b border-border bg-surface-strong/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/" className="flex items-center gap-2 text-xl font-semibold">
              <span className="text-accent">🏃‍♀️</span>
              WTH Fitness App
            </Link>
            {session?.user && (
              <div className="mt-1 flex items-center gap-2">
                <p className="text-sm text-muted">
                  {session.user.fullName} · {formatRole(session.user.role)}
                </p>
                <span
                  className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-500"
                  title="เชื่อมต่อแล้ว"
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {session?.user && (
              <nav className="hidden items-center gap-2 text-sm font-medium md:flex">
                {navItems.map((item) => renderNavLink(item, "desktop"))}
              </nav>
            )}
            {session?.user && (
              <Button variant="ghost" size="sm" onClick={logout}>
                ออกจากระบบ
              </Button>
            )}
          </div>
        </div>
        {session?.user && (
          <nav className="mx-auto mt-2 flex max-w-6xl gap-2 px-4 pb-4 text-sm font-medium md:hidden">
            <div className="flex w-full gap-2 overflow-x-auto">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 py-2 text-xs transition-colors",
                    pathname.startsWith(item.href)
                      ? "bg-accent/15 text-accent"
                      : "text-muted hover:bg-accent/10 hover:text-primary",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>
      <main className="mx-auto flex max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-primary">{title}</h1>
            {description && (
              <p className="mt-1 text-sm text-muted">{description}</p>
            )}
          </div>
          {actions}
        </div>
        {children}
      </main>
      {session?.user && navItems.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 py-2 shadow-2xl backdrop-blur md:hidden">
          <div className="flex items-center gap-1">
            {navItems.map((item) => renderNavLink(item, "mobile"))}
          </div>
        </nav>
      )}
    </div>
  );
}
