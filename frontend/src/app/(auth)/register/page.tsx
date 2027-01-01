import { TeammatePlaceholder } from "@/components/layout/TeammatePlaceholder";

export default function RegisterPlaceholderPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <TeammatePlaceholder
        pageTitle="Account Registration"
        routePath="/register"
        ownerName="Umme Fahmida Sultana"
        studentId="23-52918-2"
        branchName="feature/umme-auth-org"
        readyEndpoints={[
          "POST /api/auth/register (Next.js BFF: POST /api/auth/register)",
        ]}
        backHref="/login"
        backLabel="Go to Sign In"
      />
    </main>
  );
}
