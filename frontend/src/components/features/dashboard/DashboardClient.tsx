"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { Card, StatusBadge } from "@/components/ui/primitives";
import {
  EmptyState,
  ErrorBanner,
  SkeletonCards,
} from "@/components/layout/FeedbackStates";
import { formatHours, formatRelativeTime } from "@/lib/utils";

export function DashboardClient() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard_summary"],
    queryFn: () => AdminServiceInstance.getDashboardSummary(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-64 animate-pulse rounded-xl bg-muted" />
        <SkeletonCards count={4} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-card lg:col-span-2" />
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorBanner
        message={
          error instanceof Error
            ? error.message
            : "Could not load dashboard metrics."
        }
        onRetry={() => refetch()}
      />
    );
  }

  const k = data.kpis;
  const primaryAction =
    data.role === "ADMINISTRATOR"
      ? { href: "/admin", label: "Open Admin Console" }
      : data.role === "ORGANIZATION"
        ? { href: "/verifications", label: "Review Verifications" }
        : { href: "/opportunities", label: "Browse Opportunities" };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, <span className="font-semibold text-foreground">{data.displayName}</span> · Role-aware overview backed by live PostgreSQL data.
          </p>
        </div>
        <Link
          href={primaryAction.href}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#115E59]"
        >
          {primaryAction.label} <ArrowRight className="size-4" />
        </Link>
      </div>

      {/* Role-Specific KPI Cards */}
      {data.role === "VOLUNTEER" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Total Verified Hours
              </p>
              <ShieldCheck className="size-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatHours(Number(k.totalVerifiedHours ?? 0))}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.organizationVerifiedHours ?? 0).toFixed(2)} org ·{" "}
              {Number(k.communityVerifiedHours ?? 0).toFixed(2)} community
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Active Participations
              </p>
              <Compass className="size-4 text-[#0F766E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {Number(k.activeParticipations ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Ready to submit completion
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Pending Verifications
              </p>
              <Clock className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {Number(k.pendingVerifications ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Awaiting organizer confirmation
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Public Passport Link
              </p>
              <Award className="size-4 text-[#0F766E]" />
            </div>
            <p
              className={`mt-2 font-mono text-2xl font-bold ${
                k.sharingEnabled
                  ? "text-[#0F766E] dark:text-teal-400"
                  : "text-muted-foreground"
              }`}
            >
              {k.sharingEnabled ? "ENABLED" : "PRIVATE"}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.publicRecordsCount ?? 0)} public record
              {Number(k.publicRecordsCount ?? 0) === 1 ? "" : "s"} visible via
              token
            </p>
          </Card>
        </div>
      )}

      {data.role === "ORGANIZATION" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                My Organizations
              </p>
              <Building2 className="size-4 text-[#0F766E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {Number(k.totalOrganizations ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.approvedOrganizations ?? 0)} approved ·{" "}
              {Number(k.pendingOrganizations ?? 0)} pending
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Open Opportunities
              </p>
              <Compass className="size-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {Number(k.openOpportunities ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.pendingApplications ?? 0)} pending volunteer applications
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Awaiting Verification
              </p>
              <CheckCircle2 className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {Number(k.pendingVerifications ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Completed submissions to review
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Hours Confirmed
              </p>
              <ShieldCheck className="size-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatHours(Number(k.totalApprovedHours ?? 0))}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Across {Number(k.approvedVerificationsCount ?? 0)} approved records
            </p>
          </Card>
        </div>
      )}

      {data.role === "ADMINISTRATOR" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Pending Organizations
              </p>
              <Building2 className="size-4 text-amber-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {Number(k.pendingOrganizations ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Awaiting administrator approval
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Open Fraud Flags
              </p>
              <ShieldAlert className="size-4 text-rose-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {Number(k.openFraudFlags ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Flagged for governance review
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Platform Users
              </p>
              <Users className="size-4 text-[#0F766E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {Number(k.totalUsers ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.activeUsers ?? 0)} active ·{" "}
              {Number(k.suspendedUsers ?? 0)} suspended
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Verified Hours Ledger
              </p>
              <ShieldCheck className="size-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatHours(Number(k.totalVerifiedHours ?? 0))}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {Number(k.totalAuditLogs ?? 0)} immutable audit entries
            </p>
          </Card>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Verified Hours by Month
              </h2>
              <p className="text-xs text-muted-foreground">
                Organization Verified vs Community Verified (last 6 months)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-600" />
                Org Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-indigo-600" />
                Community
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.monthlyHours}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-border"
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "#71717A" }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#71717A" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e4e4e7",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="orgHours"
                  name="Org Verified (hrs)"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="communityHours"
                  name="Community Verified (hrs)"
                  fill="#4F46E5"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Verified Hours by Cause
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Distribution across active verified activities
            </p>

            <div className="mt-5 space-y-4">
              {data.causeBreakdown.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No verified hours recorded yet.
                </p>
              ) : (
                data.causeBreakdown.slice(0, 5).map((item, idx) => {
                  const barColors = [
                    "bg-[#0F766E]",
                    "bg-indigo-600",
                    "bg-emerald-600",
                    "bg-amber-500",
                    "bg-teal-500",
                  ];
                  return (
                    <div key={item.id}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {item.name}
                        </span>
                        <span className="font-mono text-muted-foreground tabular-nums">
                          {item.hours.toFixed(1)} hrs · {item.percentage}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                          style={{ width: `${Math.max(4, item.percentage)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <Link
            href={
              data.role === "VOLUNTEER"
                ? "/impact-passport"
                : data.role === "ORGANIZATION"
                  ? "/organizations"
                  : "/admin/audit-logs"
            }
            className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-muted/40 text-xs font-semibold text-foreground transition hover:bg-muted"
          >
            {data.role === "VOLUNTEER"
              ? "Open Impact Passport"
              : data.role === "ORGANIZATION"
                ? "Manage Organizations"
                : "Inspect Audit Trail"}{" "}
            <ArrowRight className="size-3.5" />
          </Link>
        </Card>
      </div>

      {/* Recent Feed */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-foreground">
          Recent Verification &amp; Activity Feed
        </h2>
        <div className="mt-4 space-y-2.5">
          {data.recentFeed.length === 0 ? (
            <EmptyState
              title="No recent activity yet"
              description="Apply to an opportunity, post a community help request, or verify volunteer hours to populate your activity ledger."
            />
          ) : (
            data.recentFeed.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background/50 px-4 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={item.status} />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {formatRelativeTime(item.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
