"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { OpportunityServiceInstance } from "@/Resources/Opportunity/Services/OpportunityServices";
import { ActivityServiceInstance } from "@/Resources/Activity/Services/ActivityServices";
import type { Opportunity, SafeUser } from "@/lib/types";
import {
  Button,
  Card,
  Input,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { formatDate, formatDateTimeRange } from "@/lib/utils";

export function OpportunityDetailClient({
  initialOpportunity,
  user,
}: {
  initialOpportunity: Opportunity;
  user: SafeUser | null;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);

  const oppQuery = useQuery({
    queryKey: ["opportunity_detail", initialOpportunity.id],
    queryFn: () => OpportunityServiceInstance.getById(initialOpportunity.id),
    initialData: initialOpportunity,
  });

  const opp = oppQuery.data;
  const isOwnerOrAdmin =
    Boolean(user) &&
    (user?.role === "ADMINISTRATOR" ||
      user?.id === opp.organization?.ownerUserId);

  const applicantsQuery = useQuery({
    queryKey: ["opportunity_applicants", opp.id],
    queryFn: () =>
      ActivityServiceInstance.listApplications({
        opportunityId: opp.id,
        limit: 50,
      }),
    enabled: isOwnerOrAdmin,
  });

  // Edit state
  const [title, setTitle] = useState(opp.title);
  const [description, setDescription] = useState(opp.description);
  const [location, setLocation] = useState(opp.location ?? "");
  const [capacity, setCapacity] = useState(String(opp.capacity));
  const [status, setStatus] = useState(opp.status);

  const applyMutation = useMutation({
    mutationFn: () => ActivityServiceInstance.apply({ opportunityId: opp.id }),
    onSuccess: () => {
      toast.success(
        "Application submitted! Track its status in My Activities.",
      );
      qc.invalidateQueries({ queryKey: ["my_applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      OpportunityServiceInstance.update(opp.id, payload),
    onSuccess: () => {
      toast.success("Opportunity updated");
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["opportunity_detail", opp.id] });
      qc.invalidateQueries({ queryKey: ["opportunities"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => OpportunityServiceInstance.remove(opp.id),
    onSuccess: () => {
      toast.success("Opportunity archived");
      router.push("/opportunities");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const decideMutation = useMutation({
    mutationFn: ({
      appId,
      decision,
    }: {
      appId: string;
      decision: "ACCEPTED" | "REJECTED";
    }) => ActivityServiceInstance.decideApplication(appId, decision),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.decision === "ACCEPTED"
          ? "Volunteer accepted & participation created!"
          : "Application rejected",
      );
      qc.invalidateQueries({ queryKey: ["opportunity_applicants", opp.id] });
      qc.invalidateQueries({ queryKey: ["opportunity_detail", opp.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    updateMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      location: location.trim() || undefined,
      capacity: Number(capacity),
      status,
    });
  }

  const acceptedCount = opp.acceptedCount ?? 0;
  const capacityPct = Math.min(
    100,
    Math.round((acceptedCount / Math.max(1, opp.capacity)) * 100),
  );
  const isFull = acceptedCount >= opp.capacity;

  return (
    <div className="space-y-6">
      <Link
        href="/opportunities"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Back to Opportunities
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Detail Column */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-teal-400">
              <Building2 className="size-4" />
              <span>{opp.organization?.name ?? "Organization"}</span>
              {opp.cause && (
                <>
                  <span>·</span>
                  <span>{opp.cause.name}</span>
                </>
              )}
            </div>
            <StatusBadge status={opp.status} />
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {opp.title}
          </h1>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 text-[#0F766E]" />
              {opp.location || "Dhaka"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-4 text-[#0F766E]" />
              {formatDateTimeRange(opp.startsAt, opp.endsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4 text-[#0F766E]" />
              {opp.isTimeBased
                ? "Time-Based (Earns Verified Hours)"
                : "Non-Time-Based Contribution"}
            </span>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <h2 className="text-sm font-bold text-foreground">
              About This Opportunity
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {opp.description}
            </p>
          </div>

          {opp.skills && opp.skills.length > 0 && (
            <div className="mt-6 border-t border-border pt-5">
              <h2 className="text-sm font-bold text-foreground">
                Skills Demonstrated
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {opp.skills.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Action & Capacity Sidebar */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                Volunteer Capacity
              </span>
              <span className="font-mono font-bold text-[#0F766E] dark:text-teal-400">
                {acceptedCount} / {opp.capacity} spots
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all ${
                  isFull ? "bg-rose-500" : "bg-[#0F766E]"
                }`}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {isFull
                ? "All volunteer spots are currently filled."
                : `${opp.capacity - acceptedCount} spot${opp.capacity - acceptedCount === 1 ? "" : "s"} remaining.`}
            </p>

            <div className="mt-5 space-y-2.5">
              {!user ? (
                <Link
                  href={`/login?next=/opportunities/${opp.id}`}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F766E] text-sm font-semibold text-white hover:bg-[#115E59]"
                >
                  Sign in to Apply
                </Link>
              ) : user.role === "VOLUNTEER" && !isOwnerOrAdmin ? (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={
                    opp.status !== "OPEN" || isFull || applyMutation.isPending
                  }
                  onClick={() => applyMutation.mutate()}
                >
                  <CheckCircle2 className="size-4" />
                  {applyMutation.isPending
                    ? "Submitting Application..."
                    : opp.status !== "OPEN"
                      ? `Opportunity ${opp.status}`
                      : isFull
                        ? "Capacity Full"
                        : "Apply to Volunteer"}
                </Button>
              ) : null}

              {isOwnerOrAdmin && (
                <div className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setEditOpen(true)}
                  >
                    <Edit3 className="size-4" /> Edit / Change Status
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (confirm(`Archive "${opp.title}"?`)) {
                        deleteMutation.mutate();
                      }
                    }}
                  >
                    <Trash2 className="size-4" /> Archive Opportunity
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {opp.organization && (
            <Card className="p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Host Organization
              </p>
              <p className="mt-1.5 text-sm font-bold text-foreground">
                {opp.organization.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {opp.organization.description}
              </p>
              <div className="mt-3">
                <StatusBadge status={opp.organization.approvalStatus} />
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Owner/Admin Applicants List */}
      {isOwnerOrAdmin && (
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Users className="size-4 text-[#0F766E]" /> Volunteer Applicants (
              {applicantsQuery.data?.meta.total ?? 0})
            </h2>
            <Link
              href="/verifications"
              className="text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Go to Verification Queue →
            </Link>
          </div>

          {(applicantsQuery.data?.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No volunteers have applied to this opportunity yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {(applicantsQuery.data?.data ?? []).map((app) => (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {app.volunteerDisplayName ?? "Volunteer"}
                      </p>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Applied on {formatDate(app.appliedAt)}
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
                            appId: app.id,
                            decision: "ACCEPTED",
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
                            appId: app.id,
                            decision: "REJECTED",
                          })
                        }
                      >
                        <X className="size-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Opportunity"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Location
              </label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Capacity
              </label>
              <Input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Status</label>
            <Select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as Opportunity["status"])
              }
            >
              <option value="OPEN">OPEN</option>
              <option value="CLOSED">CLOSED</option>
              <option value="CANCELLED">CANCELLED</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
