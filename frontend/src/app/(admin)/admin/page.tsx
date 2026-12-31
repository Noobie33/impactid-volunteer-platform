"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Building2,
  Check,
  FileSearch,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { OrganizationServiceInstance } from "@/Resources/Organization/Services/OrganizationServices";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import {
  ErrorBanner,
  SkeletonCards,
} from "@/components/layout/FeedbackStates";
import { formatRelativeTime } from "@/lib/utils";

export default function AdminOverviewPage() {
  const qc = useQueryClient();

  const summaryQuery = useQuery({
    queryKey: ["dashboard_summary"],
    queryFn: () => AdminServiceInstance.getDashboardSummary(),
  });

  const pendingOrgsQuery = useQuery({
    queryKey: ["admin_pending_orgs"],
    queryFn: () =>
      OrganizationServiceInstance.list({ status: "PENDING", limit: 10 }),
  });

  const flagsQuery = useQuery({
    queryKey: ["admin_fraud_flags_preview"],
    queryFn: () => AdminServiceInstance.listFraudFlags({ page: 1, limit: 6 }),
  });

  const auditQuery = useQuery({
    queryKey: ["admin_audit_logs_preview"],
    queryFn: () => AdminServiceInstance.listAuditLogs({ page: 1, limit: 6 }),
  });

  const decideOrgMutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "APPROVE" | "REJECT";
    }) =>
      decision === "APPROVE"
        ? AdminServiceInstance.approveOrganization(id)
        : AdminServiceInstance.rejectOrganization(id, "Did not meet verification criteria"),
    onSuccess: (_r, vars) => {
      toast.success(
        vars.decision === "APPROVE"
          ? "Organization approved and logged!"
          : "Organization rejected and logged.",
      );
      qc.invalidateQueries({ queryKey: ["admin_pending_orgs"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
      qc.invalidateQueries({ queryKey: ["admin_audit_logs_preview"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reviewFlagMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "CONFIRMED" | "DISMISSED";
    }) => AdminServiceInstance.reviewFraudFlag(id, status),
    onSuccess: (_r, vars) => {
      toast.success(`Fraud flag marked ${vars.status}`);
      qc.invalidateQueries({ queryKey: ["admin_fraud_flags_preview"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
      qc.invalidateQueries({ queryKey: ["admin_audit_logs_preview"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (summaryQuery.isLoading) {
    return <SkeletonCards count={4} />;
  }
  if (summaryQuery.error) {
    return (
      <ErrorBanner
        message="Unable to load administrator summary."
        onRetry={() => summaryQuery.refetch()}
      />
    );
  }

  const k = summaryQuery.data?.kpis ?? {};
  const pendingOrgs = pendingOrgsQuery.data?.data ?? [];
  const openFlags = (flagsQuery.data?.data ?? []).filter(
    (f) => f.status === "OPEN",
  );
  const audits = auditQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Pending Organizations
            </p>
            <Building2 className="size-4 text-amber-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
            {Number(k.pendingOrganizations ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Awaiting admin verification
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Open Fraud Flags
            </p>
            <ShieldAlert className="size-4 text-rose-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-rose-600 dark:text-rose-400">
            {Number(k.openFraudFlags ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Overlapping time / rapid completion
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Platform Users
            </p>
            <Users className="size-4 text-[#0F766E]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {Number(k.totalUsers ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {Number(k.activeUsers ?? 0)} active ·{" "}
            {Number(k.suspendedUsers ?? 0)} suspended
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Immutable Audit Logs
            </p>
            <FileSearch className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {Number(k.totalAuditLogs ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Append-only governance history
          </p>
        </Card>
      </div>

      {/* Pending Organizations Queue */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">
            Pending Organization Registrations ({pendingOrgs.length})
          </h2>
          <Link
            href="/admin/organizations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
          >
            Manage all <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {pendingOrgs.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            All submitted organizations have been reviewed.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingOrgs.map((org) => (
              <div
                key={org.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/50 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {org.name}
                    </h3>
                    <StatusBadge status={org.approvalStatus} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {org.description}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Submitted by {org.ownerDisplayName ?? "Organization Owner"} ·{" "}
                    {formatRelativeTime(org.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="emerald"
                    size="sm"
                    disabled={decideOrgMutation.isPending}
                    onClick={() =>
                      decideOrgMutation.mutate({
                        id: org.id,
                        decision: "APPROVE",
                      })
                    }
                  >
                    <Check className="size-3.5" /> Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={decideOrgMutation.isPending}
                    onClick={() =>
                      decideOrgMutation.mutate({
                        id: org.id,
                        decision: "REJECT",
                      })
                    }
                    className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Bottom Split: Open Fraud Flags + Recent Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Open Fraud Flags ({openFlags.length})
            </h2>
            <Link
              href="/admin/fraud-flags"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Fraud &amp; Revocations <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {openFlags.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No open fraud flags require review.
            </p>
          ) : (
            <div className="space-y-3">
              {openFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/60 dark:bg-rose-950/20 sm:flex-row sm:items-center"
                >
                  <div>
                    <StatusBadge status={flag.ruleCode} showDot={false} />
                    <p className="mt-1.5 text-xs font-semibold text-foreground">
                      {flag.volunteerName ?? "Volunteer"} · {flag.activityTitle}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      Participation #{flag.participationId.slice(0, 8)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={reviewFlagMutation.isPending}
                      onClick={() =>
                        reviewFlagMutation.mutate({
                          id: flag.id,
                          status: "CONFIRMED",
                        })
                      }
                    >
                      Confirm
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={reviewFlagMutation.isPending}
                      onClick={() =>
                        reviewFlagMutation.mutate({
                          id: flag.id,
                          status: "DISMISSED",
                        })
                      }
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Append-Only Audit Trail
            </h2>
            <Link
              href="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Full Trail <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {audits.map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <StatusBadge status={log.action} showDot={false} />
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {log.actorName} · {log.targetType} #{log.targetId.slice(0, 8)}
                    {log.reason ? ` — ${log.reason}` : ""}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
