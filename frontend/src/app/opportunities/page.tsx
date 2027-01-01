import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export const dynamic = "force-dynamic";

export default function OpportunitiesPlaceholderPage() {
  return (
    <AdaptiveShell>
      <TeammatePlaceholder
        pageTitle="Volunteer Opportunities"
        routePath="/opportunities"
        ownerName="Intisar Jaman Chowdhoury"
        studentId="23-52359-2"
        branchName="feature/intisar-participation"
        readyEndpoints={[
          "GET /api/opportunities?search=&causeId=&skillId=&status=&page=",
          "POST /api/opportunities",
          "GET /api/causes",
          "GET /api/skills",
        ]}
      />
    </AdaptiveShell>
  );
}
