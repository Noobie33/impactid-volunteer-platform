"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { UserServiceInstance } from "@/Resources/User/Services/UserServices";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import {
  ErrorBanner,
  PaginationBar,
  SkeletonList,
} from "@/components/layout/FeedbackStates";
import { formatDate } from "@/lib/utils";

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);

  const usersQuery = useQuery({
    queryKey: ["admin_users", page],
    queryFn: () => UserServiceInstance.getAllUsers({ page, limit: 15 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "ACTIVE" | "SUSPENDED";
    }) => AdminServiceInstance.setUserStatus(id, status),
    onSuccess: (_r, vars) => {
      toast.success(`User account marked ${vars.status} and logged.`);
      qc.invalidateQueries({ queryKey: ["admin_users"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (usersQuery.isLoading) return <SkeletonList rows={5} />;
  if (usersQuery.error) {
    return (
      <ErrorBanner
        message="Unable to load platform users."
        onRetry={() => usersQuery.refetch()}
      />
    );
  }

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-6 py-4">
        <h2 className="text-base font-bold text-foreground">
          Platform User Accounts ({meta?.total ?? users.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          Suspended users are immediately blocked from signing in and accessing
          protected endpoints.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-3">User</th>
              <th className="px-6 py-3">Role</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Joined</th>
              <th className="px-6 py-3 text-right">Governance Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => {
              const name = u.profile?.displayName ?? u.displayName ?? u.email;
              const isAdmin = u.role === "ADMINISTRATOR";
              return (
                <tr key={u.id} className="hover:bg-muted/20">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-foreground">{name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {isAdmin ? (
                      <span className="text-xs text-muted-foreground">
                        Protected Admin
                      </span>
                    ) : u.status === "ACTIVE" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            id: u.id,
                            status: "SUSPENDED",
                          })
                        }
                        className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                      >
                        <ShieldOff className="size-3.5" /> Suspend
                      </Button>
                    ) : (
                      <Button
                        variant="emerald"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            id: u.id,
                            status: "ACTIVE",
                          })
                        }
                      >
                        <ShieldCheck className="size-3.5" /> Reactivate
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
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
