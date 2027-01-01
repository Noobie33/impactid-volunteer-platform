"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Award,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react";
import { PassportServiceInstance } from "@/Resources/Passport/Services/PassportServices";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { selfReportedSchema } from "@/lib/schemas";
import type { PassportTimelineItem } from "@/lib/types";
import {
  Button,
  Card,
  FieldError,
  Input,
  Modal,
  Select,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  EmptyState,
  ErrorBanner,
  SkeletonCards,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate, formatHours } from "@/lib/utils";

type FilterTab = "ALL" | "ORGANIZATION" | "COMMUNITY" | "SELF_REPORTED" | "REVOKED";

export default function ImpactPassportPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PassportTimelineItem | null>(null);

  const [title, setTitle] = useState("");
  const [activityDate, setActivityDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [causeId, setCauseId] = useState("");
  const [selfReportedHours, setSelfReportedHours] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC">("PRIVATE");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const passportQuery = useQuery({
    queryKey: ["impact_passport_me"],
    queryFn: () => PassportServiceInstance.getMyPassport(),
  });

  const causesQuery = useQuery({
    queryKey: ["causes_catalog"],
    queryFn: () => AdminServiceInstance.listCauses({ limit: 50 }),
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: "PUBLIC" | "PRIVATE" }) =>
      PassportServiceInstance.updateRecordVisibility(id, next),
    onSuccess: (_res, vars) => {
      toast.success(`Record visibility set to ${vars.next}`);
      qc.invalidateQueries({ queryKey: ["impact_passport_me"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const saveSelfMutation = useMutation({
    mutationFn: (payload: {
      title: string;
      activityDate: string;
      causeId?: string;
      selfReportedHours?: number;
      visibility: "PUBLIC" | "PRIVATE";
    }) =>
      editing
        ? PassportServiceInstance.updateRecord(editing.id, payload)
        : PassportServiceInstance.createSelfReported(payload),
    onSuccess: () => {
      toast.success(
        editing
          ? "Self-reported record updated"
          : "Self-reported activity added (clearly marked unverified)",
      );
      closeModal();
      qc.invalidateQueries({ queryKey: ["impact_passport_me"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteSelfMutation = useMutation({
    mutationFn: (id: string) => PassportServiceInstance.deleteSelfReported(id),
    onSuccess: () => {
      toast.success("Self-reported record deleted");
      qc.invalidateQueries({ queryKey: ["impact_passport_me"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function openAdd() {
    setEditing(null);
    setTitle("");
    setActivityDate(new Date().toISOString().slice(0, 10));
    setCauseId("");
    setSelfReportedHours("");
    setVisibility("PRIVATE");
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(rec: PassportTimelineItem) {
    setEditing(rec);
    setTitle(rec.title);
    setActivityDate(String(rec.activityDate).slice(0, 10));
    setCauseId(rec.cause?.id ?? "");
    setSelfReportedHours(
      rec.selfReportedHours !== null ? String(rec.selfReportedHours) : "",
    );
    setVisibility(rec.visibility);
    setFieldErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setFieldErrors({});
  }

  function handleSaveSelf(e: FormEvent) {
    e.preventDefault();
    const parsed = selfReportedSchema.safeParse({
      title,
      activityDate,
      causeId: causeId || undefined,
      selfReportedHours: selfReportedHours ? Number(selfReportedHours) : undefined,
      visibility,
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    saveSelfMutation.mutate({
      title: parsed.data.title,
      activityDate: parsed.data.activityDate,
      causeId: parsed.data.causeId || undefined,
      selfReportedHours: parsed.data.selfReportedHours,
      visibility: parsed.data.visibility,
    });
  }

  if (passportQuery.isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCards count={4} />
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (passportQuery.error || !passportQuery.data) {
    return (
      <ErrorBanner
        message={
          passportQuery.error instanceof Error
            ? passportQuery.error.message
            : "Failed to load your Impact Passport."
        }
        onRetry={() => passportQuery.refetch()}
      />
    );
  }

  const passport = passportQuery.data;
  const s = passport.summary;
  const filtered = passport.timeline.filter((rec) => {
    if (tab === "ALL") return true;
    if (tab === "REVOKED") return rec.status === "REVOKED";
    if (tab === "ORGANIZATION")
      return rec.sourceType === "ORGANIZATION_VERIFIED" && rec.status === "ACTIVE";
    if (tab === "COMMUNITY")
      return rec.sourceType === "COMMUNITY_VERIFIED" && rec.status === "ACTIVE";
    if (tab === "SELF_REPORTED") return rec.sourceType === "SELF_REPORTED";
    return true;
  });

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "ALL", label: "All Records", count: passport.timeline.length },
    {
      key: "ORGANIZATION",
      label: "Organization",
      count: s.organizationVerifiedCount,
    },
    { key: "COMMUNITY", label: "Community", count: s.communityVerifiedCount },
    { key: "SELF_REPORTED", label: "Self-Reported", count: s.selfReportedCount },
    { key: "REVOKED", label: "Revoked", count: s.revokedCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Impact Passport
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage record visibility, log past self-reported volunteering, and
            share your verified record.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={openAdd}>
            <Plus className="size-4" /> Add Self-Reported
          </Button>
          {passport.profile?.shareToken && (
            <Link
              href={`/public/passport/${passport.profile.shareToken}`}
              target="_blank"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
            >
              View Public Passport <ExternalLink className="size-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Total Verified Hours
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {formatHours(s.hoursBySource.totalVerifiedHours)}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {s.verifiedActivityCount} ACTIVE verified activities
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Organization Verified
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatHours(s.hoursBySource.organizationVerifiedHours)}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {s.organizationVerifiedCount} NGO &amp; club confirmations
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Community Verified
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {formatHours(s.hoursBySource.communityVerifiedHours)}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {s.communityVerifiedCount} peer requester confirmations
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Self-Reported (Unverified)
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {formatHours(s.hoursBySource.selfReportedHoursUnverified)}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {s.selfReportedCount} entr{s.selfReportedCount === 1 ? "y" : "ies"}{" "}
            · never counted in verified totals
          </p>
        </Card>
      </div>

      {/* Filter Tabs + Privacy Note */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === t.key
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>
        <p className="text-xs font-medium text-[#0F766E] dark:text-teal-400">
          New verified records start PRIVATE by default ·{" "}
          <Link href="/profile" className="underline">
            Sharing is {passport.profile?.sharingEnabled ? "ON" : "OFF"}
          </Link>
        </p>
      </div>

      {/* Timeline List */}
      <Card className="p-6">
        <h2 className="mb-4 text-base font-bold text-foreground">
          Passport Records &amp; Per-Record Visibility Controls
        </h2>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Award className="size-6" />}
            title="No records in this category"
            description="Complete verified volunteer activities or add a self-reported entry to build your Impact Passport."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => {
              const isRevoked = rec.status === "REVOKED";
              const isSelf = rec.sourceType === "SELF_REPORTED";
              const isPublic = rec.visibility === "PUBLIC";
              return (
                <div
                  key={rec.id}
                  className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                    isRevoked
                      ? "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30"
                      : "border-border bg-background/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={isRevoked ? "REVOKED" : rec.sourceType}
                      />
                      <h3 className="text-sm font-bold text-foreground">
                        {rec.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {isRevoked
                        ? `REVOKED by Admin · Excluded from all verified totals · ${formatDate(rec.activityDate)}`
                        : isSelf
                          ? `Self-Reported (Unverified) · Editable & deletable by owner${rec.cause ? ` · ${rec.cause.name}` : ""} · ${formatDate(rec.activityDate)}`
                          : `Confirmed by ${rec.confirmingSource}${rec.cause ? ` · ${rec.cause.name}` : ""} · ${formatDate(rec.activityDate)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isRevoked
                          ? "text-rose-600 dark:text-rose-400"
                          : isSelf
                            ? "text-amber-600 dark:text-amber-400"
                            : rec.sourceType === "COMMUNITY_VERIFIED"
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

                    <button
                      type="button"
                      disabled={visibilityMutation.isPending}
                      onClick={() =>
                        visibilityMutation.mutate({
                          id: rec.id,
                          next: isPublic ? "PRIVATE" : "PUBLIC",
                        })
                      }
                      title="Toggle public/private visibility"
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
                        isPublic
                          ? "border-teal-300 bg-teal-50 text-[#0F766E] hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                          : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {isPublic ? (
                        <>
                          <Eye className="size-3.5" /> PUBLIC
                        </>
                      ) : (
                        <>
                          <EyeOff className="size-3.5" /> PRIVATE
                        </>
                      )}
                    </button>

                    {isSelf && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(rec)}
                        >
                          <Edit3 className="size-3.5" /> Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete "${rec.title}"?`)) {
                              deleteSelfMutation.mutate(rec.id);
                            }
                          }}
                          className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete self-reported record"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Self-Reported Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={
          editing
            ? "Edit Self-Reported Record"
            : "Add Self-Reported Volunteer Activity"
        }
        description="Self-reported activities are always clearly marked Unverified and never mixed into verified hour totals."
      >
        <form onSubmit={handleSaveSelf} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Activity Title
            </label>
            <Input
              value={title}
              error={Boolean(fieldErrors.title)}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((p) => ({ ...p, title: "" }));
              }}
              placeholder="e.g., Campus Winter Clothing Drive 2026"
            />
            <FieldError message={fieldErrors.title} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Activity Date
              </label>
              <Input
                type="date"
                value={activityDate}
                error={Boolean(fieldErrors.activityDate)}
                onChange={(e) => setActivityDate(e.target.value)}
              />
              <FieldError message={fieldErrors.activityDate} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Hours (optional)
              </label>
              <Input
                type="number"
                step="0.25"
                min="0.25"
                value={selfReportedHours}
                error={Boolean(fieldErrors.selfReportedHours)}
                onChange={(e) => setSelfReportedHours(e.target.value)}
                placeholder="e.g., 4.5"
              />
              <FieldError message={fieldErrors.selfReportedHours} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Cause (optional)
              </label>
              <Select
                value={causeId}
                onChange={(e) => setCauseId(e.target.value)}
              >
                <option value="">Select cause...</option>
                {(causesQuery.data?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Initial Visibility
              </label>
              <Select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "PRIVATE" | "PUBLIC")
                }
              >
                <option value="PRIVATE">Private (default)</option>
                <option value="PUBLIC">Public</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveSelfMutation.isPending}>
              {saveSelfMutation.isPending
                ? "Saving..."
                : editing
                  ? "Update Entry"
                  : "Add Unverified Entry"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
