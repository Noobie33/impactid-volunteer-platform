import Link from "next/link";
import { ShieldQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300">
        <ShieldQuestion className="size-7" />
      </div>
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The link may have expired, been rotated, or moved. Return to the home page
        or open your dashboard.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl bg-[#0F766E] px-5 text-sm font-medium text-white hover:bg-[#115E59]"
        >
          Back to Home
        </Link>
        <Link
          href="/opportunities"
          className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted"
        >
          Browse Opportunities
        </Link>
      </div>
    </main>
  );
}
