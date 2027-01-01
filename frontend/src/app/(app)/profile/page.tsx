import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export default function ProfilePlaceholderPage() {
  return (
    <TeammatePlaceholder
      pageTitle="Profile & Privacy Settings"
      routePath="/profile"
      ownerName="Umme Fahmida Sultana"
      studentId="23-52918-2"
      branchName="feature/umme-auth-org"
      readyEndpoints={[
        "GET /api/users/me",
        "PATCH /api/users/me/profile",
        "GET /api/public-sharing/settings",
        "PATCH /api/public-sharing/settings",
        "POST /api/public-sharing/rotate-token",
      ]}
    />
  );
}
