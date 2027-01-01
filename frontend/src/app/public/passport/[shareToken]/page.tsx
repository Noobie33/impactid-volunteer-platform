import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { serverFetch } from "@/lib/api-server";
import type { PublicPassportResponse } from "@/lib/types";
import { Card, StatusBadge } from "@/components/ui/primitives";
import { CopyPublicUrlButton } from "@/components/features/passport/CopyPublicUrlButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { formatDate, formatHours, getInitials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicPassportPage({
  params,
}: {
  params: Promise<{ shareToken: string }>;
}) {
  const { shareToken } = await params;
  const passport = await serverFetch<PublicPassportResponse>(
    `/public-sharing/passport/${encodeURIComponent(shareToken)}`,
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-[#0F766E] text-white">
                <ShieldCheck className="size-4" />
              </span>
              <span className="text-sm font-bold text-foreground">ImpactID</span>
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-[#0F766E] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 sm:inline-flex">
              <ShieldCheck className="size-3.5" /> Public Read-Only Verification
              · No Login Required
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Back to ImpactID
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!passport ? (
          <Card className="mx-auto max-w-lg p-10 text-center">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <ShieldAlert className="size-7" />
            </div>
            <h1 className="text-xl font-bold text-foreground">
              Public Impact Passport Unavailable
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              This share link is either invalid, has been rotated by the
              volunteer, or public sharing is currently turned off. Private
              records are never exposed.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/"
                className="inline-flex h-10 items-center rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white hover:bg-[#115E59]"
              >
                Inspect Another Token
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Volunteer Header */}
            <Card className="p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#0F766E] text-lg font-bold text-white">
                    {getInitials(passport.volunteer.displayName)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        {passport.volunteer.displayName}
                      </h1>
                      <StatusBadge
                        status="ORGANIZATION_VERIFIED"
                        label="Verified Identity"
                      />
                    </div>
                    {passport.volunteer.bio && (
                      <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                        {passport.volunteer.bio}
                      </p>
                    )}
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                      shareToken: {shareToken}
                    </p>
                  </div>
                </div>

                <CopyPublicUrlButton shareToken={shareToken} />
              </div>
            </Card>

            {/* Recalculated Verified Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Visible Verified Hours
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {formatHours(passport.verifiedSummary.totalVisibleVerifiedHours)}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Recalculated live from PUBLIC + ACTIVE records
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Organization Verified
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatHours(passport.verifiedSummary.organizationVerifiedHours)}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Confirmed by approved NGOs &amp; clubs
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Community Verified
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {formatHours(passport.verifiedSummary.communityVerifiedHours)}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Peer-confirmed community help requests
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Visible Verified Activities
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {passport.verifiedSummary.visibleVerifiedActivityCount}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Private, self-reported &amp; revoked excluded
                </p>
              </Card>
            </div>

            {/* Verified Causes & Skills */}
            {(passport.causes.length > 0 || passport.skills.length > 0) && (
              <Card className="p-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Verified Causes
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {passport.causes.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          None visible yet
                        </span>
                      ) : (
                        passport.causes.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-lg border border-teal-200/80 bg-teal-50/70 px-2.5 py-1 text-xs font-medium text-[#0F766E] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                          >
                            {c.name} ({c.count})
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Demonstrated Skills
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {passport.skills.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          None tagged
                        </span>
                      ) : (
                        passport.skills.map((s) => (
                          <span
                            key={s.id}
                            className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground"
                          >
                            {s.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Public Verification Timeline */}
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">
                  Public Verification Timeline
                </h2>
                <span className="font-mono text-xs text-muted-foreground">
                  {passport.records.length} public record
                  {passport.records.length === 1 ? "" : "s"}
                </span>
              </div>

              {passport.records.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  This volunteer has enabled their passport link but has not
                  marked any individual records as public yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {passport.records.map((rec) => {
                    const isRevoked = rec.currentStatus === "REVOKED";
                    const isSelf = rec.verificationSource === "SELF_REPORTED";
                    return (
                      <div
                        key={rec.id}
                        className={`rounded-xl border p-4 ${
                          isRevoked
                            ? "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30"
                            : "border-border bg-background/50"
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                              status={isRevoked ? "REVOKED" : rec.verificationSource}
                            />
                            <h3 className="text-sm font-bold text-foreground">
                              {rec.title}
                            </h3>
                          </div>
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              isRevoked
                                ? "text-rose-600 dark:text-rose-400"
                                : isSelf
                                  ? "text-amber-600 dark:text-amber-400"
                                  : rec.verificationSource === "COMMUNITY_VERIFIED"
                                    ? "text-indigo-600 dark:text-indigo-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {isRevoked
                              ? "0.00 hrs"
                              : isSelf
                                ? `${Number(rec.selfReportedHours ?? 0).toFixed(2)} hrs (unverified)`
                                : rec.confirmedHours !== null
                                  ? formatHours(rec.confirmedHours)
                                  : "Non-timed"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Confirmed by {rec.confirmingSource}
                          {rec.cause ? ` · ${rec.cause.name}` : ""} ·{" "}
                          {formatDate(rec.activityDate)}
                        </p>
                        {isRevoked && (
                          <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                            Status: REVOKED — Excluded from verified totals.
                            {rec.revocationOrDecisionNote
                              ? ` Note: ${rec.revocationOrDecisionNote}`
                              : ""}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
