"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import {
  Award,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCircle,
  X,
} from "lucide-react";
import { AuthServiceInstance } from "@/Resources/Auth/Services/AuthServices";
import type { SafeUser } from "@/lib/types";
import { getInitials } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: SafeUser["role"][];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/opportunities",
    label: "Opportunities",
    icon: Compass,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/community-requests",
    label: "Community Requests",
    icon: HeartHandshake,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/my-activities",
    label: "My Activities",
    icon: ClipboardList,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/verifications",
    label: "Verification Queue",
    icon: CheckCircle2,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/impact-passport",
    label: "Impact Passport",
    icon: Award,
    roles: ["VOLUNTEER", "ADMINISTRATOR"],
  },
  {
    href: "/organizations",
    label: "Organizations",
    icon: Building2,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/profile",
    label: "Profile & Privacy",
    icon: UserCircle,
    roles: ["VOLUNTEER", "ORGANIZATION", "ADMINISTRATOR"],
  },
  {
    href: "/admin",
    label: "Admin Console",
    icon: ShieldAlert,
    roles: ["ADMINISTRATOR"],
  },
];

export function AppShell({
  user,
  children,
}: {
  user: SafeUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await AuthServiceInstance.logout();
      toast.success("Signed out safely");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Sign-out encountered an issue");
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <span className="grid size-9 place-items-center rounded-xl bg-[#0F766E] text-white shadow-xs">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <span className="block text-base font-bold tracking-tight text-foreground leading-none">
              ImpactID
            </span>
            <span className="text-[10px] font-medium text-muted-foreground">
              Verified Volunteering
            </span>
          </div>
        </Link>
        <button
          type="button"
          className="grid size-8 place-items-center rounded-lg text-muted-foreground lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-[#F0FDFA] text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              <Icon
                className={`size-[18px] shrink-0 ${
                  active ? "text-[#0F766E] dark:text-teal-400" : ""
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3.5">
        <div className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
            {getInitials(user.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.displayName}
            </p>
            <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400">
              ROLE: {user.role}
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between px-1">
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
          >
            <LogOut className="size-3.5" />
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
          <div className="flex items-center gap-1">
            <Link
              href="/profile"
              title="Account settings"
              className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Settings className="size-4" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid size-9 place-items-center rounded-lg border border-border text-foreground"
          >
            <Menu className="size-5" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-[#0F766E] text-white">
              <ShieldCheck className="size-4" />
            </span>
            <span className="text-sm font-bold text-foreground">ImpactID</span>
          </Link>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
