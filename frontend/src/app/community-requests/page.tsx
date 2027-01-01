import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export const dynamic = "force-dynamic";

export default function CommunityRequestsPlaceholderPage() {
  return (
    <AdaptiveShell>
      <TeammatePlaceholder
        pageTitle="Community Help Requests"
        routePath="/community-requests"
        ownerName="Intisar Jaman Chowdhoury"
        studentId="23-52359-2"
        branchName="feature/intisar-participation"
        readyEndpoints={[
          "GET /api/community-requests",
          "GET /api/community-requests/my",
          "POST /api/community-requests",
          "PATCH /api/community-requests/:id",
          "DELETE /api/community-requests/:id",
          "POST /api/applications",
        ]}
      />
    </AdaptiveShell>
  );
}
