import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export default function MyActivitiesPlaceholderPage() {
  return (
    <TeammatePlaceholder
      pageTitle="My Activities (Applications & Participations)"
      routePath="/my-activities"
      ownerName="Intisar Jaman Chowdhoury"
      studentId="23-52359-2"
      branchName="feature/intisar-participation"
      readyEndpoints={[
        "GET /api/applications/my",
        "GET /api/applications/incoming",
        "PATCH /api/applications/:id/withdraw",
        "PATCH /api/applications/:id/decision",
        "GET /api/participations/my",
        "PATCH /api/participations/:id/complete",
      ]}
    />
  );
}
