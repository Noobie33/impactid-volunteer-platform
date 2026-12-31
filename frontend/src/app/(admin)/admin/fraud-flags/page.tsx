"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, ShieldAlert, Undo2 } from "lucide-react";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { VerificationServiceInstance } from "@/Resources/Verification/Services/VerificationServices";
import { reasonSchema } from "@/lib/schemas";
import type { VerificationItem } from "@/lib/types";
import {
  Button,
  Card,
  FieldError,
  Modal,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import {
  EmptyState,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate, formatHours } from "@/lib/utils";

export default function AdminFraudAndRevocationsPage() {
  const qc = useQueryClient();
  const [revokeTarget, setRevokeTarget] = useState<VerificationItem | null>(
    null,
  );
  const [revokeReason, setRevokeReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const flagsQuery = useQuery({
    queryKey: ["admin_fraud_flags_full"],
    queryFn: () => AdminServiceInstance.listFraudFlags({ page: 1, limit: 30 }),
  });

  const verificationsQuery = useQuery({
    queryKey: ["admin_all_verifications"],
    queryFn: () => VerificationServiceInstance.list({ page: 1, limit: 30 }),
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
      qc.invalidateQueries({ queryKey: ["admin_fraud_flags_full"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const revokeMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      AdminServiceInstance.revokeVerification(id, reason),
    onSuccess: () => {
      toast.success(
        "Verification revoked atomically across Verification, Participation, ImpactRecord, and AuditLog!",
      );
      setRevokeTarget(null);
      setRevokeReason("");
      qc.invalidateQueries({ queryKey: ["admin_all_verifications"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleRevokeSubmit(e: FormEvent) {
    e.preventDefault();
    if (!revokeTarget) return;
    const parsed = reasonSchema.safeParse({ reason: revokeReason });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? "Reason is required");
      return;
    }
    setReasonError("");
    revokeMutation.mutate({ id: revokeTarget.id, reason: parsed.data.reason });
  }

  const flags = flagsQuery.data?.data ?? [];
  const verifications = verificationsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Fraud Flag Triage Queue */}
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-foreground">
            Automated Fraud Flag Queue ({flags.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Suspicious overlapping schedules or rapid completion submissions
            awaiting administrator triage.
          </p>
        </div>

        {flagsQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : flags.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="size-6" />}
            title="No fraud flags recorded"
            description="Automated fraud flags appear here when suspicious timing overlaps or rapid completions are detected."
          />
        ) : (
          <div className="space-y-3">
            {flags.map((flag) => (
              <div
                key={flag.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={flag.ruleCode} showDot={false} />
                    <StatusBadge status={flag.status} />
                    <span className="text-sm font-bold text-foreground">
                      {flag.volunteerName ?? "Volunteer"} · {flag.activityTitle}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    Participation #{flag.participationId.slice(0, 8)} · Flagged{" "}
                    {formatDate(flag.createdAt)}
                  </p>
                </div>

                {flag.status === "OPEN" && (
                  <div className="flex shrink-0 items-center gap-2">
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
                      Confirm Fraud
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
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Atomic Credit Revocation Ledger */}
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-foreground">
            Verification Ledger &amp; Atomic Credit Revocation
          </h2>
          <p className="text-xs text-muted-foreground">
            Revoking an APPROVED verification atomically updates Verification,
            Participation, and ImpactRecord to REVOKED and removes the hours
            from all personal and public passport totals.
          </p>
        </div>

        {verificationsQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : verifications.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No verifications recorded yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {verifications.map((v) => (
              <div
                key={v.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={v.status} />
                    <StatusBadge status={v.type} showDot={false} />
                    <span className="text-sm font-bold text-foreground">
                      {v.activityTitle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Volunteer: <strong>{v.volunteerName}</strong> · Verified by{" "}
                    {v.verifierName} ·{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {v.confirmedHours !== null
                        ? formatHours(v.confirmedHours)
                        : "Non-timed"}
                    </span>{" "}
                    · {formatDate(v.decidedAt)}
                  </p>
                  {v.reason && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      Note: {v.reason}
                    </p>
                  )}
                </div>

                {v.status === "APPROVED" && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setRevokeTarget(v);
                      setRevokeReason("");
                      setReasonError("");
                    }}
                  >
                    <Undo2 className="size-3.5" /> Revoke Credit
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Revoke Credit Modal */}
      <Modal
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title="Revoke Verified Impact Credit?"
        description={
          revokeTarget
            ? `${revokeTarget.volunteerName} · ${revokeTarget.activityTitle} (${revokeTarget.confirmedHours ?? "0"} hrs)`
            : undefined
        }
      >
        <form onSubmit={handleRevokeSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              This executes a rollback-safe ACID transaction updating
              Verification, Participation, and ImpactRecord to{" "}
              <strong>REVOKED</strong>, and appends your reason to the permanent
              audit log.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Mandatory Revocation Reason
            </label>
            <Textarea
              value={revokeReason}
              error={Boolean(reasonError)}
              onChange={(e) => {
                setRevokeReason(e.target.value);
                setReasonError("");
              }}
              placeholder="Explain why this verified credit is being withdrawn..."
            />
            <FieldError message={reasonError} />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRevokeTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              disabled={revokeMutation.isPending}
            >
              {revokeMutation.isPending
                ? "Revoking..."
                : "Confirm Atomic Revocation"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
