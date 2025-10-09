"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useSession } from "@/providers/session-provider";
import { formatRole } from "@/lib/utils";

interface AppShellProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "ภาพรวม" },
  { href: "/dashboard/tests", label: "บันทึกผลการทดสอบ" },
  { href: "/classes", label: "จัดการชั้นเรียน", roles: ["instructor"] },
];

export function AppShell({
  title,
  description,
  actions,
  children,
}: AppShellProps) {
  const { session, logout } = useSession();
  const pathname = usePathname();

  const navItems = NAV_ITEMS.filter((item) => {
    if (!item.roles) return true;
    return session?.user ? item.roles.includes(session.user.role) : false;
  });

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-border bg-surface-strong/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/" className="flex items-center gap-2 text-xl font-semibold">
              <span className="text-accent">🏃‍♀️</span>
              WTH Fitness App
            </Link>
            {session?.user && (
              <div className="flex items-center gap-2 mt-1">
                <p className="text-sm text-muted">
                  {session.user.fullName} · {formatRole(session.user.role)}
                </p>
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" 
                      title="เชื่อมต่อแล้ว"></span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {session?.user && (
              <nav className="hidden gap-2 text-sm font-medium sm:flex">
                {navItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={
                        isActive
                          ? "rounded-full bg-accent/15 px-4 py-2 text-accent"
                          : "rounded-full px-4 py-2 text-muted hover:bg-accent/10 hover:text-primary"
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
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
          <nav className="mx-auto mt-2 flex max-w-6xl gap-2 px-6 pb-4 text-sm font-medium sm:hidden">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isActive
                      ? "rounded-full bg-accent/15 px-3 py-2 text-accent"
                      : "rounded-full px-3 py-2 text-muted hover:bg-accent/10 hover:text-primary"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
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
    </div>
  );
}
