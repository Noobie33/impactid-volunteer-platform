"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Check,
  CheckCircle2,
  History,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { ActivityServiceInstance } from "@/Resources/Activity/Services/ActivityServices";
import { VerificationServiceInstance } from "@/Resources/Verification/Services/VerificationServices";
import type { Participation } from "@/lib/types";
import {
  Button,
  Card,
  FieldError,
  Input,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  EmptyState,
  ErrorBanner,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate, formatHours, formatRelativeTime } from "@/lib/utils";

export default function VerificationQueuePage() {
  const qc = useQueryClient();
  const [view, setView] = useState<"QUEUE" | "HISTORY">("QUEUE");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmedHoursInput, setConfirmedHoursInput] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const queueQuery = useQuery({
    queryKey: ["verification_queue_pending"],
    queryFn: () =>
      ActivityServiceInstance.incomingParticipations({
        status: "PENDING_VERIFICATION",
        limit: 50,
      }),
  });

  const historyQuery = useQuery({
    queryKey: ["verification_history"],
    queryFn: () => VerificationServiceInstance.list({ limit: 50 }),
  });

  const pendingList = queueQuery.data?.data ?? [];
  const selected: Participation | null =
    pendingList.find((p) => p.id === selectedId) ?? pendingList[0] ?? null;

  useEffect(() => {
    if (selected) {
      setConfirmedHoursInput(
        selected.proposedHours ? String(Number(selected.proposedHours)) : "",
      );
      setRejectReason("");
      setReasonError("");
    }
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const approveMutation = useMutation({
    mutationFn: ({
      participationId,
      hours,
    }: {
      participationId: string;
      hours?: number;
    }) =>
      VerificationServiceInstance.approve(
        participationId,
        hours !== undefined ? { confirmedHours: hours } : {},
      ),
    onSuccess: () => {
      toast.success(
        "Approved! Atomic 4-table transaction credited the volunteer's Impact Passport.",
      );
      qc.invalidateQueries({ queryKey: ["verification_queue_pending"] });
      qc.invalidateQueries({ queryKey: ["verification_history"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rejectMutation = useMutation({
    mutationFn: ({
      participationId,
      reason,
    }: {
      participationId: string;
      reason: string;
    }) => VerificationServiceInstance.reject(participationId, { reason }),
    onSuccess: () => {
      toast.success("Completion rejected and recorded in audit log.");
      setRejectReason("");
      qc.invalidateQueries({ queryKey: ["verification_queue_pending"] });
      qc.invalidateQueries({ queryKey: ["verification_history"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const selectedActivity =
    selected?.application?.opportunity ?? selected?.application?.request;
  const isTimeBased = selectedActivity?.isTimeBased ?? true;

  function handleApprove() {
    if (!selected) return;
    const hours =
      isTimeBased && confirmedHoursInput.trim() !== ""
        ? Number(confirmedHoursInput)
        : undefined;
    approveMutation.mutate({ participationId: selected.id, hours });
  }

  function handleReject() {
    if (!selected) return;
    if (rejectReason.trim().length < 3) {
      setReasonError("Please enter a clear rejection reason (at least 3 characters).");
      return;
    }
    setReasonError("");
    rejectMutation.mutate({
      participationId: selected.id,
      reason: rejectReason.trim(),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Verification Queue
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review volunteer completions and approve or reject inside an atomic
            4-table ACID transaction.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={view === "QUEUE" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setView("QUEUE")}
          >
            Pending Queue ({pendingList.length})
          </Button>
          <Button
            variant={view === "HISTORY" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setView("HISTORY")}
          >
            <History className="size-3.5" /> History (
            {historyQuery.data?.meta.total ?? 0})
          </Button>
        </div>
      </div>

      {view === "QUEUE" ? (
        queueQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : queueQuery.error ? (
          <ErrorBanner
            message="Unable to load pending verification submissions."
            onRetry={() => queueQuery.refetch()}
          />
        ) : pendingList.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="size-6 text-emerald-600" />}
            title="Verification queue is all caught up"
            description="There are no volunteer completions awaiting your decision right now. Submissions on your organization drives or community requests appear here."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left List */}
            <div className="space-y-3 lg:col-span-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Awaiting Decision ({pendingList.length})
              </p>
              {pendingList.map((p) => {
                const act =
                  p.application?.opportunity ?? p.application?.request;
                const active = selected?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
                      active
                        ? "border-[#0F766E] bg-teal-50/40 shadow-xs dark:border-teal-500 dark:bg-teal-950/30"
                        : "border-border bg-card hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-foreground">
                        {p.volunteerDisplayName ?? "Volunteer"}
                      </p>
                      <StatusBadge status="PENDING_VERIFICATION" />
                    </div>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      {act?.title ?? "Volunteer Activity"}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                      {p.proposedHours
                        ? `${Number(p.proposedHours).toFixed(2)} hrs proposed`
                        : "Non-time-based"}{" "}
                      · {p.completedAt ? formatRelativeTime(p.completedAt) : ""}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right Detail Decision Panel */}
            {selected && (
              <Card className="p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground">
                      {selected.volunteerDisplayName ?? "Volunteer"}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {selectedActivity?.title} · Participation{" "}
                      <span className="font-mono">
                        #{selected.id.slice(0, 8)}
                      </span>
                    </p>
                  </div>
                  <StatusBadge status="PENDING_VERIFICATION" />
                </div>

                {/* Volunteer Completion Note */}
                <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Volunteer Completion Note
                  </p>
                  <p className="mt-2 text-sm leading-6 text-foreground">
                    &ldquo;{selected.completionNote || "No note provided."}&rdquo;
                  </p>
                  <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    ✓ Accepted {formatDate(selected.acceptedAt)} · Completed{" "}
                    {formatDate(selected.completedAt)} ·{" "}
                    {isTimeBased
                      ? `Proposed ${selected.proposedHours ?? "0"} hrs`
                      : "Non-time-based contribution"}
                  </p>
                </div>

                {/* Decision Controls */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Confirmed Hours (Override)
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      disabled={!isTimeBased}
                      value={confirmedHoursInput}
                      onChange={(e) => setConfirmedHoursInput(e.target.value)}
                      placeholder={
                        isTimeBased ? "e.g., 4.00" : "Non-time-based (N/A)"
                      }
                      className="font-mono"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Rejection Reason (Required only when rejecting)
                    </label>
                    <Input
                      value={rejectReason}
                      error={Boolean(reasonError)}
                      onChange={(e) => {
                        setRejectReason(e.target.value);
                        setReasonError("");
                      }}
                      placeholder="Enter non-blank reason if rejecting..."
                    />
                    <FieldError message={reasonError} />
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    variant="emerald"
                    size="lg"
                    className="flex-1"
                    disabled={
                      approveMutation.isPending || rejectMutation.isPending
                    }
                    onClick={handleApprove}
                  >
                    <Check className="size-4" />
                    {approveMutation.isPending
                      ? "Processing Transaction..."
                      : "Approve & Credit Impact Passport"}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    disabled={
                      approveMutation.isPending || rejectMutation.isPending
                    }
                    onClick={handleReject}
                    className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <XCircle className="size-4" />
                    {rejectMutation.isPending
                      ? "Rejecting..."
                      : "Reject Completion"}
                  </Button>
                </div>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                  <p>
                    <strong>Atomic 4-Table Transaction:</strong> Approving
                    creates a Verification record, updates Participation →
                    VERIFIED, inserts a PRIVATE ImpactRecord, and appends an
                    immutable AuditLog entry together.
                  </p>
                </div>
              </Card>
            )}
          </div>
        )
      ) : (
        /* Verification History Tab */
        <Card className="p-6">
          <h2 className="mb-4 text-base font-bold text-foreground">
            Past Verification Decisions
          </h2>
          {historyQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : (historyQuery.data?.data ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No past verification decisions found.
            </p>
          ) : (
            <div className="space-y-2.5">
              {(historyQuery.data?.data ?? []).map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center"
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
                      Volunteer: <strong>{v.volunteerName}</strong> · Decided by{" "}
                      {v.verifierName} on {formatDate(v.decidedAt)}
                      {v.reason ? ` · Reason: ${v.reason}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {v.confirmedHours !== null
                      ? formatHours(v.confirmedHours)
                      : "Non-timed"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
