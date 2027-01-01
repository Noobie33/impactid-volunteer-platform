"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Calendar,
  Edit3,
  HeartHandshake,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { CommunityRequestServiceInstance } from "@/Resources/CommunityRequest/Services/CommunityRequestServices";
import { ActivityServiceInstance } from "@/Resources/Activity/Services/ActivityServices";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { communityRequestSchema } from "@/lib/schemas";
import type { CommunityRequest, SafeUser } from "@/lib/types";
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

export function CommunityRequestsClient({ user }: { user: SafeUser | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const urlSearch = searchParams.get("search") ?? "";
  const urlCauseId = searchParams.get("causeId") ?? "";
  const urlStatus = searchParams.get("status") ?? "OPEN";
  const urlMine = searchParams.get("mine") === "1";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);

  const [draftSearch, setDraftSearch] = useState(urlSearch);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CommunityRequest | null>(null);

  const [causeId, setCauseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [approximateArea, setApproximateArea] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isTimeBased, setIsTimeBased] = useState(true);
  const [editStatus, setEditStatus] = useState<CommunityRequest["status"]>("OPEN");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const canCreate =
    user?.role === "VOLUNTEER" || user?.role === "ADMINISTRATOR";

  function updateQuery(next: Record<string, string | number | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === undefined || v === "") params.delete(k);
      else params.set(k, String(v));
    }
    router.replace(`/community-requests?${params.toString()}`, {
      scroll: false,
    });
  }

  const reqsQuery = useQuery({
    queryKey: [
      "community_requests",
      { urlSearch, urlCauseId, urlStatus, urlMine, urlPage },
    ],
    queryFn: () =>
      urlMine && user
        ? CommunityRequestServiceInstance.listMine({
            search: urlSearch || undefined,
            causeId: urlCauseId || undefined,
            status: urlStatus === "ALL" ? undefined : urlStatus,
            page: urlPage,
            limit: 8,
          })
        : CommunityRequestServiceInstance.list({
            search: urlSearch || undefined,
            causeId: urlCauseId || undefined,
            status: urlStatus === "ALL" ? undefined : urlStatus,
            page: urlPage,
            limit: 8,
          }),
  });

  const causesQuery = useQuery({
    queryKey: ["causes_catalog"],
    queryFn: () => AdminServiceInstance.listCauses({ limit: 50 }),
  });

  const offerMutation = useMutation({
    mutationFn: (requestId: string) =>
      ActivityServiceInstance.apply({ requestId }),
    onSuccess: () => {
      toast.success(
        "Help offer sent! The requester can now accept your offer in My Activities.",
      );
      qc.invalidateQueries({ queryKey: ["my_applications"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      editing
        ? CommunityRequestServiceInstance.update(editing.id, payload)
        : CommunityRequestServiceInstance.create(
            payload as Parameters<typeof CommunityRequestServiceInstance.create>[0],
          ),
    onSuccess: () => {
      toast.success(
        editing ? "Community request updated" : "Community help request posted!",
      );
      closeModal();
      qc.invalidateQueries({ queryKey: ["community_requests"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => CommunityRequestServiceInstance.remove(id),
    onSuccess: () => {
      toast.success("Community request removed");
      qc.invalidateQueries({ queryKey: ["community_requests"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function openCreate() {
    setEditing(null);
    setCauseId("");
    setTitle("");
    setDescription("");
    setApproximateArea("");
    setStartsAt("");
    setEndsAt("");
    setIsTimeBased(true);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(req: CommunityRequest) {
    setEditing(req);
    setCauseId(req.causeId);
    setTitle(req.title);
    setDescription(req.description);
    setApproximateArea(req.approximateArea);
    setStartsAt(new Date(req.startsAt).toISOString().slice(0, 16));
    setEndsAt(new Date(req.endsAt).toISOString().slice(0, 16));
    setIsTimeBased(req.isTimeBased);
    setEditStatus(req.status);
    setFieldErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setFieldErrors({});
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    const parsed = communityRequestSchema.safeParse({
      causeId,
      title,
      description,
      approximateArea,
      startsAt: startsAt ? new Date(startsAt).toISOString() : "",
      endsAt: endsAt ? new Date(endsAt).toISOString() : "",
      isTimeBased,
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
    saveMutation.mutate(
      editing ? { ...parsed.data, status: editStatus } : parsed.data,
    );
  }

  const requests = reqsQuery.data?.data ?? [];
  const meta = reqsQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Community Requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Peer-to-peer neighborhood help requests that earn distinct Community
            Verified credit while protecting private contact info.
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="size-4" /> Post Help Request
          </Button>
        )}
      </div>

      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateQuery({ search: draftSearch.trim(), page: 1 });
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              placeholder="Search requests or neighborhood area..."
              className="pl-10"
            />
          </div>
          <Select
            value={urlCauseId}
            onChange={(e) => updateQuery({ causeId: e.target.value, page: 1 })}
            className="sm:w-44"
          >
            <option value="">All Causes</option>
            {(causesQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={urlStatus}
            onChange={(e) => updateQuery({ status: e.target.value, page: 1 })}
            className="sm:w-36"
          >
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
            <option value="ALL">All Statuses</option>
          </Select>
          {canCreate && (
            <Button
              type="button"
              variant={urlMine ? "secondary" : "outline"}
              onClick={() =>
                updateQuery({ mine: urlMine ? undefined : "1", page: 1 })
              }
            >
              {urlMine ? "Showing Mine" : "My Requests"}
            </Button>
          )}
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </Card>

      {reqsQuery.isLoading ? (
        <SkeletonList rows={4} />
      ) : reqsQuery.error ? (
        <ErrorBanner
          message="Could not load community requests."
          onRetry={() => reqsQuery.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake className="size-6" />}
          title="No community requests found"
          description="Try resetting your filters or post a new community help request for neighbors to assist with."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setDraftSearch("");
                router.replace("/community-requests");
              }}
            >
              <RotateCcw className="size-4" /> Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {requests.map((req) => {
              const isOwner =
                Boolean(user) &&
                (user?.id === req.requesterId ||
                  user?.role === "ADMINISTRATOR");
              return (
                <Card
                  key={req.id}
                  className="flex flex-col justify-between p-5 transition hover:border-indigo-300 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Community Request · {req.cause?.name ?? "General"}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <h2 className="mt-2.5 text-base font-bold text-foreground">
                      {req.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      {req.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-col justify-between gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center">
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-indigo-500" />
                        {req.approximateArea} (approx. area)
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        {req.isTimeBased
                          ? formatDateTimeRange(req.startsAt, req.endsAt)
                          : "Non-time-based peer help"}
                      </p>
                      <p className="text-[11px]">
                        Posted by {req.requesterDisplayName ?? "Community Member"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!user ? (
                        <Link
                          href="/login?next=/community-requests"
                          className="inline-flex h-9 items-center rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Sign in to Offer Help
                        </Link>
                      ) : isOwner ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(req)}
                          >
                            <Edit3 className="size-3.5" /> Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${req.title}"?`)) {
                                deleteMutation.mutate(req.id);
                              }
                            }}
                            className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      ) : user.role === "VOLUNTEER" ? (
                        <Button
                          size="sm"
                          disabled={
                            req.status !== "OPEN" || offerMutation.isPending
                          }
                          onClick={() => offerMutation.mutate(req.id)}
                          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                        >
                          <HeartHandshake className="size-3.5" /> Offer Help
                        </Button>
                      ) : null}
                    </div>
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

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={
          editing ? "Edit Community Request" : "Post a Community Help Request"
        }
        description="Only share an approximate neighborhood area — never post full home addresses or phone numbers."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Cause</label>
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

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Title</label>
            <Input
              value={title}
              error={Boolean(fieldErrors.title)}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., SSC Geometry Tutoring Session"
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
              placeholder="Explain what help is needed and what to bring..."
            />
            <FieldError message={fieldErrors.description} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Approximate Area (Privacy-Safe)
            </label>
            <Input
              value={approximateArea}
              error={Boolean(fieldErrors.approximateArea)}
              onChange={(e) => setApproximateArea(e.target.value)}
              placeholder="e.g., Mirpur 10, Dhaka"
            />
            <FieldError message={fieldErrors.approximateArea} />
          </div>

          <div className="grid grid-cols-2 gap-3">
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

          {editing && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Status
              </label>
              <Select
                value={editStatus}
                onChange={(e) =>
                  setEditStatus(e.target.value as CommunityRequest["status"])
                }
              >
                <option value="OPEN">OPEN</option>
                <option value="CLOSED">CLOSED</option>
                <option value="CANCELLED">CANCELLED</option>
              </Select>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isTimeBased}
              onChange={(e) => setIsTimeBased(e.target.checked)}
              className="size-4 accent-[#0F766E]"
            />
            Time-based activity (earns confirmed volunteer hours)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Post Request"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
