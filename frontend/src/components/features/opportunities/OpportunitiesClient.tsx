"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { OpportunityServiceInstance } from "@/Resources/Opportunity/Services/OpportunityServices";
import { OrganizationServiceInstance } from "@/Resources/Organization/Services/OrganizationServices";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { opportunitySchema } from "@/lib/schemas";
import type { SafeUser } from "@/lib/types";
import {
  Button,
  Card,
  FieldError,
  Input,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import {
  EmptyState,
  ErrorBanner,
  PaginationBar,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDateTimeRange } from "@/lib/utils";

function getDurationHint(
  startsAt?: string | Date | null,
  endsAt?: string | Date | null,
): string | null {
  if (!startsAt || !endsAt) return null;
  const startMs = new Date(startsAt).getTime();
  const endMs = new Date(endsAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return null;
  }

  const totalMinutes = Math.round((endMs - startMs) / 60000);
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const hours = totalMinutes / 60;
  if (hours < 24) {
    const rounded = Math.round(hours * 10) / 10;
    return `${rounded}h`;
  }

  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function OpportunitiesClient({ user }: { user: SafeUser | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const urlSearch = searchParams.get("search") ?? "";
  const urlCauseId = searchParams.get("causeId") ?? "";
  const urlSkillId = searchParams.get("skillId") ?? "";
  const urlStatus = searchParams.get("status") ?? "OPEN";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);

  const [draftSearch, setDraftSearch] = useState(urlSearch);
  const [createOpen, setCreateOpen] = useState(false);

  // Keep search input synced when navigating with browser back/forward
  useEffect(() => {
    setDraftSearch(urlSearch);
  }, [urlSearch]);

  // Create form state
  const [organizationId, setOrganizationId] = useState("");
  const [causeId, setCauseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [capacity, setCapacity] = useState("20");
  const [isTimeBased, setIsTimeBased] = useState(true);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const canPost =
    user?.role === "ORGANIZATION" || user?.role === "ADMINISTRATOR";

  function updateQuery(next: Record<string, string | number | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === undefined || v === "") params.delete(k);
      else params.set(k, String(v));
    }
    router.replace(`/opportunities?${params.toString()}`, { scroll: false });
  }

  function resetFilters() {
    setDraftSearch("");
    router.replace("/opportunities", { scroll: false });
  }

  const oppsQuery = useQuery({
    queryKey: [
      "opportunities",
      { urlSearch, urlCauseId, urlSkillId, urlStatus, urlPage },
    ],
    queryFn: () =>
      OpportunityServiceInstance.list({
        search: urlSearch || undefined,
        causeId: urlCauseId || undefined,
        skillId: urlSkillId || undefined,
        status: urlStatus === "ALL" ? undefined : urlStatus,
        page: urlPage,
        limit: 8,
      }),
  });

  const causesQuery = useQuery({
    queryKey: ["causes_catalog"],
    queryFn: () => AdminServiceInstance.listCauses({ limit: 50 }),
  });

  const skillsQuery = useQuery({
    queryKey: ["skills_catalog"],
    queryFn: () => AdminServiceInstance.listSkills({ limit: 50 }),
  });

  const myOrgsQuery = useQuery({
    queryKey: ["my_approved_orgs"],
    queryFn: () =>
      user?.role === "ADMINISTRATOR"
        ? OrganizationServiceInstance.list({ status: "APPROVED", limit: 50 })
        : OrganizationServiceInstance.listMine({ status: "APPROVED", limit: 50 }),
    enabled: Boolean(canPost && createOpen),
  });

  const createMutation = useMutation({
    mutationFn: (
      payload: Parameters<typeof OpportunityServiceInstance.create>[0],
    ) => OpportunityServiceInstance.create(payload),
    onSuccess: () => {
      toast.success("Opportunity published successfully!");
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setLocation("");
      setStartsAt("");
      setEndsAt("");
      setSelectedSkills([]);
      setFieldErrors({});
      qc.invalidateQueries({ queryKey: ["opportunities"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    updateQuery({ search: draftSearch.trim(), page: 1 });
  }

  function toggleSkill(id: string) {
    setSelectedSkills((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = opportunitySchema.safeParse({
      organizationId,
      causeId,
      title,
      description,
      location: location || undefined,
      startsAt: startsAt ? new Date(startsAt).toISOString() : "",
      endsAt: endsAt ? new Date(endsAt).toISOString() : "",
      capacity: Number(capacity),
      isTimeBased,
      skillIds: selectedSkills.length > 0 ? selectedSkills : undefined,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    createMutation.mutate(parsed.data);
  }

  const opportunities = oppsQuery.data?.data ?? [];
  const meta = oppsQuery.data?.meta;
  const approvedOrgs = myOrgsQuery.data?.data ?? [];

  const activeFilterCount = [
    Boolean(urlSearch),
    Boolean(urlCauseId),
    Boolean(urlSkillId),
    urlStatus !== "OPEN",
  ].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;

  const draftDurationHint = getDurationHint(startsAt, endsAt);
  const hasInvalidDateOrder = Boolean(
    startsAt &&
      endsAt &&
      new Date(endsAt).getTime() <= new Date(startsAt).getTime(),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Opportunities
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse verified organization volunteer drives · Filters &amp;
            pagination stay synced in the URL.
          </p>
        </div>
        {canPost && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" /> Post Opportunity
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 md:grid-cols-[1fr_170px_160px_135px_auto]"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              placeholder="Search title, description, location..."
              aria-label="Search opportunities"
              className="pl-10"
            />
          </div>

          <Select
            value={urlCauseId}
            aria-label="Filter by cause"
            onChange={(e) => updateQuery({ causeId: e.target.value, page: 1 })}
          >
            <option value="">All Causes</option>
            {(causesQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            value={urlSkillId}
            aria-label="Filter by skill"
            onChange={(e) => updateQuery({ skillId: e.target.value, page: 1 })}
          >
            <option value="">All Skills</option>
            {(skillsQuery.data?.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>

          <Select
            value={urlStatus}
            aria-label="Filter by status"
            onChange={(e) => updateQuery({ status: e.target.value, page: 1 })}
          >
            <option value="OPEN">Status: Open</option>
            <option value="CLOSED">Status: Closed</option>
            <option value="CANCELLED">Status: Cancelled</option>
            <option value="ALL">All Statuses</option>
          </Select>

          <div className="flex gap-2">
            <Button type="submit" variant="secondary">
              Apply
            </Button>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                title="Reset all filters"
              >
                <RotateCcw className="size-4" />
              </Button>
            )}
          </div>
        </form>

        {(meta || hasFilters) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span>
              {meta
                ? `Showing ${opportunities.length} of ${meta.total} ${
                    meta.total === 1 ? "opportunity" : "opportunities"
                  }`
                : "Updating results..."}
            </span>
            {hasFilters ? (
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-teal-50 px-2 py-0.5 font-medium text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300">
                  {activeFilterCount}{" "}
                  {activeFilterCount === 1 ? "active filter" : "active filters"}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-medium text-foreground underline-offset-2 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            ) : (
              <span>Tip: Combine cause, skill, and keyword filters to narrow results.</span>
            )}
          </div>
        )}
      </Card>

      {/* Opportunity Grid */}
      {oppsQuery.isLoading ? (
        <SkeletonList rows={4} />
      ) : oppsQuery.error ? (
        <ErrorBanner
          message={
            oppsQuery.error instanceof Error
              ? oppsQuery.error.message
              : "Could not load opportunities."
          }
          onRetry={() => oppsQuery.refetch()}
        />
      ) : opportunities.length === 0 ? (
        <EmptyState
          icon={<Compass className="size-6" />}
          title="No matching opportunities"
          description="No volunteer opportunities match your current search or filter criteria. Try clearing your filters to view all available drives."
          action={
            <Button variant="outline" onClick={resetFilters}>
              <RotateCcw className="size-4" /> Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {opportunities.map((opp) => {
              const accepted = opp.acceptedCount ?? 0;
              const spotsLeft = Math.max(0, opp.capacity - accepted);
              const durationHint = opp.isTimeBased
                ? getDurationHint(opp.startsAt, opp.endsAt)
                : null;

              return (
                <Card
                  key={opp.id}
                  className="flex flex-col justify-between p-5 transition hover:border-teal-300 hover:shadow-sm dark:hover:border-teal-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0F766E] dark:text-teal-400">
                        {opp.organization?.name ?? "Organization"} ·{" "}
                        {opp.cause?.name ?? "General"}
                      </span>
                      <StatusBadge status={opp.status} />
                    </div>

                    <h2 className="mt-2.5 text-lg font-bold tracking-tight text-foreground">
                      {opp.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                      {opp.description}
                    </p>

                    {opp.skills && opp.skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {opp.skills.map((skill) => (
                          <span
                            key={skill.id}
                            className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {skill.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-col justify-between gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center">
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" />
                          {opp.location || "Dhaka"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3.5" />
                          {opp.isTimeBased
                            ? formatDateTimeRange(opp.startsAt, opp.endsAt)
                            : "Non-time-based"}
                        </span>
                        {durationHint && (
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <Clock className="size-3.5 text-[#0F766E]" />~
                            {durationHint}
                          </span>
                        )}
                      </div>
                      <p className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                        <Users className="size-3.5 text-[#0F766E]" />
                        <span>
                          Capacity: {accepted} / {opp.capacity} spots
                        </span>
                        <span
                          className={
                            spotsLeft === 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground"
                          }
                        >
                          ({spotsLeft === 0 ? "Full" : `${spotsLeft} left`})
                        </span>
                      </p>
                    </div>

                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 text-xs font-semibold text-white transition hover:bg-[#115E59]"
                    >
                      View &amp; Apply <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>

          {meta && (
            <PaginationBar
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={meta.limit}
              onPageChange={(nextPage) => updateQuery({ page: nextPage })}
            />
          )}
        </>
      )}

      {/* Post Opportunity Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish Volunteer Opportunity"
        description="Only administrator-approved organizations can publish new drives."
        maxWidth="max-w-2xl"
      >
        {approvedOrgs.length === 0 && !myOrgsQuery.isLoading ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              You do not have an APPROVED organization yet. Register an
              organization on the Organizations page and wait for an
              administrator to approve it first.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Close
              </Button>
              <Link
                href="/organizations"
                className="inline-flex h-10 items-center rounded-xl bg-[#0F766E] px-4 text-sm font-medium text-white"
              >
                Go to Organizations
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Approved Organization
                </label>
                <Select
                  value={organizationId}
                  error={Boolean(fieldErrors.organizationId)}
                  onChange={(e) => setOrganizationId(e.target.value)}
                >
                  <option value="">Select organization...</option>
                  {approvedOrgs.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </Select>
                <FieldError message={fieldErrors.organizationId} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Cause Category
                </label>
                <Select
                  value={causeId}
                  error={Boolean(fieldErrors.causeId)}
                  onChange={(e) => setCauseId(e.target.value)}
                >
                  <option value="">Select cause...</option>
                  {(causesQuery.data?.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <FieldError message={fieldErrors.causeId} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Opportunity Title
              </label>
              <Input
                value={title}
                error={Boolean(fieldErrors.title)}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Weekend Riverbank Clean-Up Drive"
              />
              <FieldError message={fieldErrors.title} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Description
              </label>
              <Textarea
                value={description}
                error={Boolean(fieldErrors.description)}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe volunteer duties, safety instructions, and meeting details..."
              />
              <FieldError message={fieldErrors.description} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Location
                </label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Sadarghat, Dhaka"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Volunteer Capacity
                </label>
                <Input
                  type="number"
                  min={1}
                  value={capacity}
                  error={Boolean(fieldErrors.capacity)}
                  onChange={(e) => setCapacity(e.target.value)}
                />
                <FieldError message={fieldErrors.capacity} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Starts At
                </label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  error={Boolean(fieldErrors.startsAt)}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
                <FieldError message={fieldErrors.startsAt} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Ends At
                </label>
                <Input
                  type="datetime-local"
                  value={endsAt}
                  error={Boolean(fieldErrors.endsAt)}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
                <FieldError message={fieldErrors.endsAt} />
              </div>
            </div>

            {hasInvalidDateOrder ? (
              <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                End time must be later than start time.
              </p>
            ) : draftDurationHint ? (
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5 text-[#0F766E]" />
                Estimated session duration:{" "}
                <span className="font-semibold text-foreground">
                  {draftDurationHint}
                </span>
                {isTimeBased
                  ? " (used as reference for verified hours)"
                  : ""}
              </p>
            ) : null}

            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={isTimeBased}
                onChange={(e) => setIsTimeBased(e.target.checked)}
                className="size-4 accent-[#0F766E]"
              />
              Time-based activity (earns confirmed volunteer hours)
            </label>

            {(skillsQuery.data?.data ?? []).length > 0 && (
              <div>
                <span className="mb-2 block text-xs font-semibold">
                  Relevant Skills (optional)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(skillsQuery.data?.data ?? []).map((skill) => {
                    const checked = selectedSkills.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                          checked
                            ? "border-[#0F766E] bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300"
                            : "border-border bg-card text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {skill.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending
                  ? "Publishing..."
                  : "Publish Opportunity"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}