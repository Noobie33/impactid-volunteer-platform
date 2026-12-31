import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api-server";
import { AppShell } from "@/components/layout/AppShell";
import { AdminSubNav } from "@/components/features/admin/AdminSubNav";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "ADMINISTRATOR") {
    redirect("/dashboard");
  }

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <AdminSubNav />
        {children}
      </div>
    </AppShell>
  );
}
