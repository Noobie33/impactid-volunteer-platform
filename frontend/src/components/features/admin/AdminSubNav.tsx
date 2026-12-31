"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileSearch,
  LayoutGrid,
  ShieldAlert,
  Tags,
  Users,
} from "lucide-react";

const TABS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/organizations", label: "Organizations", icon: Building2 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/fraud-flags", label: "Fraud & Revocations", icon: ShieldAlert },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: FileSearch },
  { href: "/admin/catalogs", label: "Causes & Skills", icon: Tags },
];

export function AdminSubNav() {
  const pathname = usePathname();

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#0F766E] dark:text-teal-400">
            Governance &amp; Trust Oversight
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Administrator Console
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve organizations, manage accounts, review fraud flags, revoke
            verified credits atomically, and inspect the append-only audit trail.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
