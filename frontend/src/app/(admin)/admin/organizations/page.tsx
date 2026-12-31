"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { Building2, Check, X } from "lucide-react";
import { OrganizationServiceInstance } from "@/Resources/Organization/Services/OrganizationServices";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import type { Organization } from "@/lib/types";
import {
  Button,
  Card,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import {
  EmptyState,
  PaginationBar,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate } from "@/lib/utils";

export default function AdminOrganizationsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [decisionTarget, setDecisionTarget] = useState<{
    org: Organization;
    action: "APPROVE" | "REJECT";
  } | null>(null);
  const [reason, setReason] = useState("");

  const orgsQuery = useQuery({
    queryKey: ["admin_orgs_list", { status, page }],
    queryFn: () =>
      OrganizationServiceInstance.list({
        status: status === "ALL" ? undefined : status,
        page,
        limit: 10,
      }),
  });

  const decideMutation = useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string;
      action: "APPROVE" | "REJECT";
      note?: string;
    }) =>
      action === "APPROVE"
        ? AdminServiceInstance.approveOrganization(id, note)
        : AdminServiceInstance.rejectOrganization(id, note),
    onSuccess: (_r, vars) => {
      toast.success(
        vars.action === "APPROVE"
          ? "Organization approved!"
          : "Organization rejected.",
      );
      setDecisionTarget(null);
      setReason("");
      qc.invalidateQueries({ queryKey: ["admin_orgs_list"] });
      qc.invalidateQueries({ queryKey: ["admin_pending_orgs"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const orgs = orgsQuery.data?.data ?? [];
  const meta = orgsQuery.data?.meta;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">
          Organization Approval Queue
        </h2>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-48"
        >
          <option value="PENDING">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ALL">All Organizations</option>
        </Select>
      </div>

      {orgsQuery.isLoading ? (
        <SkeletonList rows={3} />
      ) : orgs.length === 0 ? (
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="No organizations in this view"
          description="Try switching the approval status filter above."
        />
      ) : (
        <div className="space-y-3">
          {orgs.map((org) => (
            <Card
              key={org.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {org.name}
                  </h3>
                  <StatusBadge status={org.approvalStatus} />
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {org.description}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Owner: {org.ownerDisplayName ?? org.ownerUserId.slice(0, 8)} ·
                  Registered {formatDate(org.createdAt)}
                </p>
              </div>

              {org.approvalStatus === "PENDING" && (
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="emerald"
                    size="sm"
                    onClick={() => {
                      setDecisionTarget({ org, action: "APPROVE" });
                      setReason("");
                    }}
                  >
                    <Check className="size-3.5" /> Approve
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setDecisionTarget({ org, action: "REJECT" });
                      setReason("");
                    }}
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
              )}
            </Card>
          ))}

          {meta && (
            <PaginationBar
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={meta.limit}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={
          decisionTarget?.action === "APPROVE"
            ? `Approve ${decisionTarget.org.name}?`
            : `Reject ${decisionTarget?.org.name}?`
        }
        description="This decision is executed transactionally and recorded in the immutable audit log."
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Audit Note / Reason (optional)
            </label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Add verification notes for the audit trail..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDecisionTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={
                decisionTarget?.action === "APPROVE" ? "emerald" : "danger"
              }
              disabled={decideMutation.isPending}
              onClick={() => {
                if (!decisionTarget) return;
                decideMutation.mutate({
                  id: decisionTarget.org.id,
                  action: decisionTarget.action,
                  note: reason.trim() || undefined,
                });
              }}
            >
              {decideMutation.isPending ? "Saving..." : "Confirm Decision"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
