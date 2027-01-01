import Link from "next/link";
import { ArrowLeft, GitBranch, Layers } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function TeammatePlaceholder({
  pageTitle,
  routePath,
  ownerName,
  studentId,
  branchName,
  readyEndpoints,
  backHref = "/dashboard",
  backLabel = "Back to Dashboard",
}: {
  pageTitle: string;
  routePath: string;
  ownerName: string;
  studentId: string;
  branchName: string;
  readyEndpoints: string[];
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl py-6">
      <Card className="p-7 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="grid size-11 place-items-center rounded-xl bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300">
            <Layers className="size-5" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-mono text-[11px] font-semibold text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
            Pending Implementation
          </span>
        </div>

        <p className="mt-4 font-mono text-xs font-semibold text-[#0F766E] dark:text-teal-400">
          {routePath}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
          {pageTitle}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          This frontend page is reserved for{" "}
          <strong className="text-foreground">
            {ownerName} ({studentId})
          </strong>{" "}
          to implement and submit via Pull Request from their own feature
          branch.
        </p>

        <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <GitBranch className="size-4 text-[#0F766E]" />
            Assigned Branch:{" "}
            <code className="rounded bg-card px-2 py-0.5 font-mono text-[#0F766E] dark:text-teal-300">
              {branchName}
            </code>
          </p>
          <p className="mt-3 text-xs font-semibold text-foreground">
            Backend APIs Ready to Connect (via{" "}
            <code className="font-mono">/api/proxy/...</code>):
          </p>
          <ul className="mt-2 space-y-1">
            {readyEndpoints.map((ep) => (
              <li
                key={ep}
                className="font-mono text-xs text-muted-foreground"
              >
                • {ep}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
          >
            <ArrowLeft className="size-4" /> {backLabel}
          </Link>
        </div>
      </Card>
    </div>
  );
}
