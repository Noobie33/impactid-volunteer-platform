"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import type { SafeUser } from "@/lib/types";

export function PublicNavbar({ user }: { user: SafeUser | null }) {
  const pathname = usePathname();
  const links = [
    { href: "/opportunities", label: "Opportunities" },
    { href: "/community-requests", label: "Community Requests" },
    {
      href: "/public/passport/cb5a43c5-5ed4-4888-b185-8957ebe7467d",
      label: "Sample Passport",
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[#0F766E] text-white shadow-xs">
            <ShieldCheck className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">
            ImpactID
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link
              href={user.role === "ADMINISTRATOR" ? "/admin" : "/dashboard"}
              className="inline-flex h-9 items-center rounded-xl bg-[#0F766E] px-4 text-sm font-medium text-white shadow-xs transition hover:bg-[#115E59]"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-xl bg-[#0F766E] px-4 text-sm font-medium text-white shadow-xs transition hover:bg-[#115E59]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
