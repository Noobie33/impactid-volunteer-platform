import { Suspense } from "react";
import { getServerSessionUser } from "@/lib/api-server";
import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { OpportunitiesClient } from "@/components/features/opportunities/OpportunitiesClient";
import { SkeletonList } from "@/components/layout/FeedbackStates";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage() {
  const user = await getServerSessionUser();
  return (
    <AdaptiveShell>
      <Suspense fallback={<SkeletonList rows={4} />}>
        <OpportunitiesClient user={user} />
      </Suspense>
    </AdaptiveShell>
  );
}
