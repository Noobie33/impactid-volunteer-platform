import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getServerSessionUser, serverFetch } from "@/lib/api-server";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PassportLookupBar } from "@/components/features/landing/PassportLookupBar";
import { StatusBadge } from "@/components/ui/primitives";
import type { Cause, Opportunity, PaginatedResponse } from "@/lib/types";
import { formatDateTimeRange } from "@/lib/utils";

export default async function LandingPage() {
  const [user, oppRes, causesRes] = await Promise.all([
    getServerSessionUser(),
    serverFetch<PaginatedResponse<Opportunity>>(
      "/opportunities?status=OPEN&limit=6",
      { revalidate: 30 },
    ),
    serverFetch<PaginatedResponse<Cause>>("/causes?limit=12", {
      revalidate: 60,
    }),
  ]);

  const opportunities = oppRes?.data ?? [];
  const totalOpen = oppRes?.meta?.total ?? opportunities.length;
  const causes = causesRes?.data ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNavbar user={user} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-teal-50/45 via-background to-background dark:from-teal-950/20">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/90 px-3.5 py-1 text-xs font-semibold text-[#0F766E] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              <ShieldCheck className="size-3.5" />
              Verification-Based Volunteer Identity Platform
            </div>

            <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              Verified volunteering,{" "}
              <span className="text-[#0F766E] dark:text-teal-400">
                one portable Impact Passport.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Discover approved organization drives or neighbor help requests,
              submit completed hours, earn tamper-evident confirmations, and
              share a privacy-controlled verification link reviewers can trust.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/opportunities"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F766E] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#115E59]"
              >
                Browse Opportunities <ArrowRight className="size-4" />
              </Link>
              <Link
                href={user ? "/dashboard" : "/login"}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition hover:bg-muted"
              >
                {user ? "Open My Dashboard" : "Sign in to Dashboard"}
              </Link>
            </div>

            <PassportLookupBar />

            {causes.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                {causes.map((cause) => (
                  <Link
                    key={cause.id}
                    href={`/opportunities?causeId=${cause.id}&status=OPEN`}
                    className="rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground transition hover:border-teal-300 hover:text-[#0F766E] dark:hover:text-teal-300"
                  >
                    {cause.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Three Trust Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Building2 className="size-5" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">
                Organization Verified
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Administrator-approved NGOs and student clubs confirm attendance
                and exact hours inside a single atomic transaction with full
                audit history.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
              <span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <HeartHandshake className="size-5" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">
                Community Verified
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Peer community help requests earn distinct Community Verified
                credit without exposing private requester addresses or contact
                details.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
              <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-400">
                <Lock className="size-5" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">
                Privacy-First Sharing
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Every verified record starts private by default. Choose which
                records appear publicly, toggle sharing anytime, or rotate your
                public link instantly.
              </p>
            </div>
          </div>
        </section>

        {/* Live Open Opportunities */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Open Opportunities
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live volunteer drives published by administrator-approved
                organizations.
              </p>
            </div>
            <Link
              href="/opportunities"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              View all {totalOpen} open <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {opportunities.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No open opportunities are available right now. Check back soon or{" "}
              <Link
                href="/community-requests"
                className="font-semibold text-[#0F766E] underline"
              >
                browse community help requests
              </Link>
              .
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((opp) => (
                <Link
                  key={opp.id}
                  href={`/opportunities/${opp.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition hover:border-teal-300 hover:shadow-md dark:hover:border-teal-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#0F766E] dark:text-teal-400">
                        {opp.organization?.name ?? "Verified Org"} ·{" "}
                        {opp.cause?.name ?? "General"}
                      </span>
                      <StatusBadge status={opp.status} />
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-foreground group-hover:text-[#0F766E] dark:group-hover:text-teal-300">
                      {opp.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {opp.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" />
                        {opp.location || "Dhaka"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5" />
                        {formatDateTimeRange(opp.startsAt, opp.endsAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <Users className="size-3.5" />
                        {opp.acceptedCount ?? 0}/{opp.capacity} spots
                      </span>
                      <span className="text-xs font-semibold text-[#0F766E] group-hover:translate-x-0.5 transition dark:text-teal-400">
                        View &amp; Apply →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border bg-card py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p>
            © 2026 ImpactID · CSC4161 Group 06 · American International
            University-Bangladesh
          </p>
          <p className="font-mono text-[11px]">
            NestJS 11 REST API · Next.js 16 App Router · PostgreSQL 18
          </p>
        </div>
      </footer>
    </div>
  );
}
