import { getServerSessionUser } from "@/lib/api-server";
import { AppShell } from "@/components/layout/AppShell";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import type { ReactNode } from "react";

export async function AdaptiveShell({ children }: { children: ReactNode }) {
  const user = await getServerSessionUser();

  if (user) {
    return <AppShell user={user}>{children}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar user={null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-border bg-card py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p>© 2026 ImpactID · CSC4161 Group 06 · American International University-Bangladesh</p>
          <p className="font-mono text-[11px]">
            NestJS 11 REST API · Next.js 16 App Router · PostgreSQL 18
          </p>
        </div>
      </footer>
    </div>
  );
}
