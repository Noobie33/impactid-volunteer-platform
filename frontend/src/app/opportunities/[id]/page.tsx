import { notFound } from "next/navigation";
import { getServerSessionUser, serverFetch } from "@/lib/api-server";
import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { OpportunityDetailClient } from "@/components/features/opportunities/OpportunityDetailClient";
import type { Opportunity } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, opportunity] = await Promise.all([
    getServerSessionUser(),
    serverFetch<Opportunity>(`/opportunities/${encodeURIComponent(id)}`),
  ]);

  if (!opportunity) {
    notFound();
  }

  return (
    <AdaptiveShell>
      <OpportunityDetailClient initialOpportunity={opportunity} user={user} />
    </AdaptiveShell>
  );
}
