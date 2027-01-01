"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Send,
  Undo2,
  X,
} from "lucide-react";
import { ActivityServiceInstance } from "@/Resources/Activity/Services/ActivityServices";
import { AuthServiceInstance } from "@/Resources/Auth/Services/AuthServices";
import { completionSchema } from "@/lib/schemas";
import type { Participation } from "@/lib/types";
import {
  Button,
  Card,
  FieldError,
  Input,
  Modal,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import {
  EmptyState,
  ErrorBanner,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate } from "@/lib/utils";

type ActivityTab = "PARTICIPATIONS" | "APPLICATIONS" | "INCOMING";

export default function MyActivitiesPage() {
  const qc = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["auth_me_client"],
    queryFn: () => AuthServiceInstance.me(),
  });
  const role = meQuery.data?.role;

  const [tab, setTab] = useState<ActivityTab>(
    role === "ORGANIZATION" ? "INCOMING" : "PARTICIPATIONS",
  );
  const [completing, setCompleting] = useState<Participation | null>(null);
  const [completionNote, setCompletionNote] = useState("");
  const [proposedHours, setProposedHours] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const myPartsQuery = useQuery({
    queryKey: ["my_participations"],
    queryFn: () => ActivityServiceInstance.myParticipations({ limit: 50 }),
    enabled: tab === "PARTICIPATIONS",
  });

  const myAppsQuery = useQuery({
    queryKey: ["my_applications"],
    queryFn: () => ActivityServiceInstance.myApplications({ limit: 50 }),
    enabled: tab === "APPLICATIONS",
  });

  const incomingAppsQuery = useQuery({
    queryKey: ["incoming_applications"],
    queryFn: () => ActivityServiceInstance.incomingApplications({ limit: 50 }),
    enabled: tab === "INCOMING",
  });

  const withdrawMutation = useMutation({
    mutationFn: (id: string) => ActivityServiceInstance.withdrawApplication(id),
    onSuccess: () => {
      toast.success("Application withdrawn");
      qc.invalidateQueries({ queryKey: ["my_applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const decideMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "ACCEPTED" | "REJECTED";
    }) => ActivityServiceInstance.decideApplication(id, status),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.status === "ACCEPTED"
          ? "Volunteer accepted and participation created!"
          : "Application rejected",
      );
      qc.invalidateQueries({ queryKey: ["incoming_applications"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { completionNote: string; proposedHours?: number };
    }) => ActivityServiceInstance.submitCompletion(id, payload),
    onSuccess: () => {
      toast.success(
        "Completion submitted! Sent to organizer/requester for verification.",
      );
      setCompleting(null);
      setCompletionNote("");
      setProposedHours("");
      setFieldErrors({});
      qc.invalidateQueries({ queryKey: ["my_participations"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completingActivity =
    completing?.application?.opportunity ?? completing?.application?.request;
  const isCompletingTimeBased = completingActivity?.isTimeBased ?? true;

  function handleCompletionSubmit(e: FormEvent) {
    e.preventDefault();
    if (!completing) return;

    const parsed = completionSchema.safeParse({
      completionNote,
      proposedHours: isCompletingTimeBased
        ? proposedHours
          ? Number(proposedHours)
          : undefined
        : undefined,
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    if (isCompletingTimeBased && !parsed.data.proposedHours) {
      setFieldErrors({ proposedHours: "Proposed hours are required for time-based activities" });
      return;
    }

    setFieldErrors({});
    completeMutation.mutate({
      id: completing.id,
      payload: {
        completionNote: parsed.data.completionNote,
        ...(isCompletingTimeBased
          ? { proposedHours: parsed.data.proposedHours }
          : {}),
      },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Activities
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your participations, submit completed volunteer hours, withdraw
          pending applications, or review incoming volunteer offers.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            { key: "PARTICIPATIONS", label: "My Participations" },
            { key: "APPLICATIONS", label: "My Applications" },
            { key: "INCOMING", label: "Incoming Reviews (Owner / Requester)" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === t.key
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: My Participations */}
      {tab === "PARTICIPATIONS" && (
        <>
          {myPartsQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : myPartsQuery.error ? (
            <ErrorBanner
              message="Failed to load your participations."
              onRetry={() => myPartsQuery.refetch()}
            />
          ) : (myPartsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-6" />}
              title="No active participations yet"
              description="Once an organization or community requester accepts your application, it will appear here so you can submit completion hours."
            />
          ) : (
            <div className="space-y-3">
              {(myPartsQuery.data?.data ?? []).map((p) => {
                const opp = p.application?.opportunity;
                const req = p.application?.request;
                const title = opp?.title ?? req?.title ?? "Volunteer Activity";
                const host = opp
                  ? (opp.organization?.name ?? "Organization")
                  : "Community Request";
                return (
                  <Card
                    key={p.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={p.status} />
                        <span className="text-xs font-semibold text-[#0F766E] dark:text-teal-400">
                          {host}
                        </span>
                      </div>
                      <h2 className="mt-2 text-base font-bold text-foreground">
                        {title}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Accepted on {formatDate(p.acceptedAt)}
                        {p.proposedHours
                          ? ` · Proposed: ${Number(p.proposedHours).toFixed(2)} hrs`
                          : ""}
                      </p>
                      {p.completionNote && (
                        <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-foreground">
                          &ldquo;{p.completionNote}&rdquo;
                        </p>
                      )}
                    </div>

                    {p.status === "ACCEPTED" && (
                      <Button
                        onClick={() => {
                          setCompleting(p);
                          setCompletionNote("");
                          setProposedHours("");
                          setFieldErrors({});
                        }}
                      >
                        <Send className="size-4" /> Submit Completion
                      </Button>
                    )}
                    {p.status === "VERIFIED" && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-4" /> Credited to Passport
                      </span>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: My Applications */}
      {tab === "APPLICATIONS" && (
        <>
          {myAppsQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : myAppsQuery.error ? (
            <ErrorBanner
              message="Failed to load your applications."
              onRetry={() => myAppsQuery.refetch()}
            />
          ) : (myAppsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-6" />}
              title="No applications submitted yet"
              description="Explore open opportunities or community help requests to submit your first application."
            />
          ) : (
            <div className="space-y-3">
              {(myAppsQuery.data?.data ?? []).map((app) => {
                const title =
                  app.opportunity?.title ??
                  app.request?.title ??
                  "Volunteer Activity";
                const host = app.opportunity
                  ? (app.opportunity.organization?.name ?? "Organization")
                  : "Community Request";
                return (
                  <Card
                    key={app.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={app.status} />
                        <span className="text-xs font-semibold text-muted-foreground">
                          {host}
                        </span>
                      </div>
                      <h2 className="mt-2 text-base font-bold text-foreground">
                        {title}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Applied on {formatDate(app.appliedAt)}
                      </p>
                    </div>

                    {app.status === "PENDING" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={withdrawMutation.isPending}
                        onClick={() => withdrawMutation.mutate(app.id)}
                      >
                        <Undo2 className="size-3.5" /> Withdraw
                      </Button>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 3: Incoming Reviews */}
      {tab === "INCOMING" && (
        <>
          {incomingAppsQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : incomingAppsQuery.error ? (
            <ErrorBanner
              message="Failed to load incoming volunteer applications."
              onRetry={() => incomingAppsQuery.refetch()}
            />
          ) : (incomingAppsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-6" />}
              title="No incoming applications"
              description="Volunteer applications to your organization's opportunities or offers on your community help requests will appear here."
            />
          ) : (
            <div className="space-y-3">
              {(incomingAppsQuery.data?.data ?? []).map((app) => {
                const title =
                  app.opportunity?.title ??
                  app.request?.title ??
                  "Volunteer Activity";
                return (
                  <Card
                    key={app.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={app.status} />
                        <span className="text-xs font-semibold text-[#0F766E] dark:text-teal-400">
                          {app.opportunity ? "Organization Drive" : "Community Request"}
                        </span>
                      </div>
                      <h2 className="mt-2 text-base font-bold text-foreground">
                        {app.volunteerDisplayName ?? "Volunteer"} → {title}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Submitted {formatDate(app.appliedAt)}
                      </p>
                    </div>

                    {app.status === "PENDING" && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="emerald"
                          size="sm"
                          disabled={decideMutation.isPending}
                          onClick={() =>
                            decideMutation.mutate({
                              id: app.id,
                              status: "ACCEPTED",
                            })
                          }
                        >
                          <Check className="size-3.5" /> Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={decideMutation.isPending}
                          onClick={() =>
                            decideMutation.mutate({
                              id: app.id,
                              status: "REJECTED",
                            })
                          }
                        >
                          <X className="size-3.5" /> Reject
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Submit Completion Modal */}
      <Modal
        open={Boolean(completing)}
        onClose={() => setCompleting(null)}
        title="Submit Volunteer Completion"
        description={
          completingActivity
            ? `Activity: ${completingActivity.title}`
            : undefined
        }
      >
        <form onSubmit={handleCompletionSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Completion Note (what did you accomplish?)
            </label>
            <Textarea
              value={completionNote}
              error={Boolean(fieldErrors.completionNote)}
              onChange={(e) => {
                setCompletionNote(e.target.value);
                setFieldErrors((p) => ({ ...p, completionNote: "" }));
              }}
              placeholder="Summarize your tasks, shift details, or team zone..."
            />
            <FieldError message={fieldErrors.completionNote} />
          </div>

          {isCompletingTimeBased ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Proposed Hours
              </label>
              <Input
                type="number"
                step="0.25"
                min="0.25"
                value={proposedHours}
                error={Boolean(fieldErrors.proposedHours)}
                onChange={(e) => {
                  setProposedHours(e.target.value);
                  setFieldErrors((p) => ({ ...p, proposedHours: "" }));
                }}
                placeholder="e.g., 4.00"
              />
              <FieldError message={fieldErrors.proposedHours} />
            </div>
          ) : (
            <p className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
              This is a non-time-based contribution — it earns verified activity
              recognition without hour counts.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCompleting(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={completeMutation.isPending}>
              {completeMutation.isPending
                ? "Submitting..."
                : "Submit for Verification"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
