import { AdaptiveShell } from "@/components/layout/AdaptiveShell";
import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export const dynamic = "force-dynamic";

export default async function PublicPassportPlaceholderPage({
  params,
}: {
  params: Promise<{ shareToken: string }>;
}) {
  const { shareToken } = await params;
  return (
    <AdaptiveShell>
      <TeammatePlaceholder
        pageTitle="Public Verification Impact Passport"
        routePath={`/public/passport/${shareToken}`}
        ownerName="Emran Ahmed Tanzim"
        studentId="23-52867-2"
        branchName="feature/emran-passport"
        readyEndpoints={[
          "GET /api/public-sharing/passport/:shareToken (No authentication required)",
        ]}
        backHref="/"
        backLabel="Back to Home"
      />
    </AdaptiveShell>
  );
}
