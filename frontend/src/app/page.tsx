import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getServerSessionUser } from "@/lib/api-server";
import { PublicNavbar } from "@/components/layout/PublicNavbar";

export const dynamic = "force-dynamic";

export default async function LandingPlaceholderPage() {
  const user = await getServerSessionUser();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar user={user} />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-[#0F766E] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
          <ShieldCheck className="size-3.5" />
          ImpactID · Verification-Based Volunteer Platform
        </div>

        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Verified volunteering,{" "}
          <span className="text-[#0F766E] dark:text-teal-400">
            one portable Impact Passport.
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          Shared frontend foundation &amp; Trust/Governance modules are live.
          Full public Landing Page showcase is assigned to{" "}
          <strong className="text-foreground">Umme Fahmida Sultana</strong>{" "}
          (<code className="font-mono text-xs">feature/umme-auth-org</code>).
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F766E] px-6 text-sm font-semibold text-white shadow-xs hover:bg-[#115E59]"
          >
            {user ? "Open Dashboard" : "Sign in to Workspace"}{" "}
            <ArrowRight className="size-4" />
          </Link>
          {user?.role === "ADMINISTRATOR" && (
            <Link
              href="/admin"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Open Admin Console
            </Link>
          )}
        </div>
      </main>

      <footer className="border-t border-border bg-card py-5 text-center text-xs text-muted-foreground">
        © 2026 ImpactID · CSC4161 Group 06 · Section E · AIUB
      </footer>
    </div>
  );
}
