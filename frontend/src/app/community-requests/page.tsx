import { Suspense } from "react";
import { getServerSessionUser } from "@/lib/api-server";
import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { CommunityRequestsClient } from "@/components/features/community-requests/CommunityRequestsClient";
import { SkeletonList } from "@/components/layout/FeedbackStates";

export const dynamic = "force-dynamic";

export default async function CommunityRequestsPage() {
  const user = await getServerSessionUser();
  return (
    <AdaptiveShell>
      <Suspense fallback={<SkeletonList rows={4} />}>
        <CommunityRequestsClient user={user} />
      </Suspense>
    </AdaptiveShell>
  );
}
