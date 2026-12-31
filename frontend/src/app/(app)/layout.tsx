import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api-server";
import { AppShell } from "@/components/layout/AppShell";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/login");
  }
  return <AppShell user={user}>{children}</AppShell>;
}
