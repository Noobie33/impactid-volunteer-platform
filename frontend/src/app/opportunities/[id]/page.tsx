import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPlaceholderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AdaptiveShell>
      <TeammatePlaceholder
        pageTitle="Opportunity Detail"
        routePath={`/opportunities/${id}`}
        ownerName="Intisar Jaman Chowdhoury"
        studentId="23-52359-2"
        branchName="feature/intisar-participation"
        readyEndpoints={[
          "GET /api/opportunities/:id",
          "PATCH /api/opportunities/:id",
          "DELETE /api/opportunities/:id",
          "POST /api/applications",
          "GET /api/applications?opportunityId=:id",
        ]}
      />
    </AdaptiveShell>
  );
}
