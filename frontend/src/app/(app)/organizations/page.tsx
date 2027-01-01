"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Building2,
  Edit3,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { OrganizationServiceInstance } from "@/Resources/Organization/Services/OrganizationServices";
import { AuthServiceInstance } from "@/Resources/Auth/Services/AuthServices";
import { organizationSchema } from "@/lib/schemas";
import type { Organization } from "@/lib/types";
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
import { formatDate } from "@/lib/utils";

export default function OrganizationsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const meQuery = useQuery({
    queryKey: ["auth_me_client"],
    queryFn: () => AuthServiceInstance.me(),
  });
  const currentUser = meQuery.data;
  const canCreate =
    currentUser?.role === "ORGANIZATION" ||
    currentUser?.role === "ADMINISTRATOR";

  const orgsQuery = useQuery({
    queryKey: ["organizations", { search, statusFilter, mineOnly, page }],
    queryFn: () =>
      mineOnly && canCreate
        ? OrganizationServiceInstance.listMine({
            status: statusFilter || undefined,
            search: search || undefined,
            page,
            limit: 9,
          })
        : OrganizationServiceInstance.list({
            status: statusFilter || undefined,
            search: search || undefined,
            page,
            limit: 9,
          }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: { name: string; description: string }) =>
      editing
        ? OrganizationServiceInstance.update(editing.id, payload)
        : OrganizationServiceInstance.create(payload),
    onSuccess: () => {
      toast.success(
        editing
          ? "Organization updated successfully"
          : "Organization registered! Waiting for administrator approval.",
      );
      closeModal();
      qc.invalidateQueries({ queryKey: ["organizations"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => OrganizationServiceInstance.remove(id),
    onSuccess: () => {
      toast.success("Organization archived");
      qc.invalidateQueries({ queryKey: ["organizations"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(org: Organization) {
    setEditing(org);
    setName(org.name);
    setDescription(org.description ?? "");
    setFieldErrors({});
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setFieldErrors({});
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = organizationSchema.safeParse({ name, description });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    saveMutation.mutate(parsed.data);
  }

  const orgs = orgsQuery.data?.data ?? [];
  const meta = orgsQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Organizations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse verified partner NGOs and clubs, or register and manage your
            own organization profile.
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="size-4" /> Register Organization
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search organizations by name or mission..."
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-44"
          >
            <option value="">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending Review</option>
            <option value="REJECTED">Rejected</option>
          </Select>
          {canCreate && (
            <Button
              variant={mineOnly ? "secondary" : "outline"}
              onClick={() => {
                setMineOnly((v) => !v);
                setPage(1);
              }}
            >
              {mineOnly ? "Showing Mine" : "My Organizations"}
            </Button>
          )}
        </div>
      </Card>

      {orgsQuery.isLoading ? (
        <SkeletonList rows={4} />
      ) : orgsQuery.error ? (
        <ErrorBanner
          message={
            orgsQuery.error instanceof Error
              ? orgsQuery.error.message
              : "Failed to load organizations"
          }
          onRetry={() => orgsQuery.refetch()}
        />
      ) : orgs.length === 0 ? (
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="No organizations found"
          description="Adjust your search or status filter, or register a new organization profile."
          action={
            canCreate ? (
              <Button onClick={openCreate}>
                <Plus className="size-4" /> Register Organization
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orgs.map((org) => {
              const isOwner =
                currentUser?.id === org.ownerUserId ||
                currentUser?.role === "ADMINISTRATOR";
              return (
                <Card
                  key={org.id}
                  className="flex flex-col justify-between p-5 transition hover:border-teal-300 dark:hover:border-teal-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300">
                        <Building2 className="size-5" />
                      </span>
                      <StatusBadge status={org.approvalStatus} />
                    </div>
                    <h2 className="mt-3.5 text-base font-bold text-foreground">
                      {org.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-muted-foreground">
                      {org.description || "No description provided."}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3.5 text-xs text-muted-foreground">
                    <span>
                      {org.ownerDisplayName ? `By ${org.ownerDisplayName}` : ""}{" "}
                      · {formatDate(org.createdAt)}
                    </span>
                    {isOwner && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(org)}
                          title="Edit organization"
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Archive "${org.name}"?`)) {
                              deleteMutation.mutate(org.id);
                            }
                          }}
                          title="Archive organization"
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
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
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? "Edit Organization" : "Register New Organization"}
        description={
          editing
            ? "Update your organization name or mission description."
            : "New organizations start as PENDING until approved by an administrator."
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Organization Name
            </label>
            <Input
              value={name}
              error={Boolean(fieldErrors.name)}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((p) => ({ ...p, name: "" }));
              }}
              placeholder="e.g., Green Earth Bangladesh"
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Mission &amp; Description
            </label>
            <Textarea
              value={description}
              error={Boolean(fieldErrors.description)}
              onChange={(e) => {
                setDescription(e.target.value);
                setFieldErrors((p) => ({ ...p, description: "" }));
              }}
              placeholder="Describe the community drives your organization conducts..."
            />
            <FieldError message={fieldErrors.description} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Submit for Approval"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
