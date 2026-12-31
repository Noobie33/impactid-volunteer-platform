"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { Card, StatusBadge } from "@/components/ui/primitives";
import {
  ErrorBanner,
  PaginationBar,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate } from "@/lib/utils";

export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);

  const logsQuery = useQuery({
    queryKey: ["admin_audit_logs", page],
    queryFn: () => AdminServiceInstance.listAuditLogs({ page, limit: 15 }),
  });

  if (logsQuery.isLoading) return <SkeletonList rows={5} />;
  if (logsQuery.error) {
    return (
      <ErrorBanner
        message="Unable to load audit trail."
        onRetry={() => logsQuery.refetch()}
      />
    );
  }

  const logs = logsQuery.data?.data ?? [];
  const meta = logsQuery.data?.meta;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-6 py-4">
        <h2 className="text-base font-bold text-foreground">
          Append-Only Governance Audit Trail ({meta?.total ?? logs.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          Immutable log of every verification decision, revocation, organization
          approval, user suspension, and fraud flag review. Read-only — entries
          cannot be edited or deleted.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-3">Action</th>
              <th className="px-6 py-3">Actor</th>
              <th className="px-6 py-3">Target</th>
              <th className="px-6 py-3">Reason / Details</th>
              <th className="px-6 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-muted/20">
                <td className="px-6 py-3.5">
                  <StatusBadge status={log.action} showDot={false} />
                </td>
                <td className="px-6 py-3.5 text-xs font-semibold text-foreground">
                  {log.actorName ?? "System"}
                </td>
                <td className="px-6 py-3.5 font-mono text-xs text-muted-foreground">
                  {log.targetType} · {log.targetId.slice(0, 8)}
                </td>
                <td className="max-w-xs px-6 py-3.5 text-xs text-muted-foreground">
                  {log.reason || "—"}
                </td>
                <td className="px-6 py-3.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(log.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && (
        <div className="px-6 pb-5">
          <PaginationBar
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}
    </Card>
  );
}
