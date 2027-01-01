import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export default function ImpactPassportPlaceholderPage() {
  return (
    <TeammatePlaceholder
      pageTitle="Personal Impact Passport"
      routePath="/impact-passport"
      ownerName="Emran Ahmed Tanzim"
      studentId="23-52867-2"
      branchName="feature/emran-passport"
      readyEndpoints={[
        "GET /api/impact-passport/me",
        "GET /api/impact-passport/records",
        "POST /api/impact-passport/self-reported",
        "PATCH /api/impact-passport/records/:id",
        "DELETE /api/impact-passport/records/:id",
        "PATCH /api/public-sharing/records/:id/visibility",
      ]}
    />
  );
}
