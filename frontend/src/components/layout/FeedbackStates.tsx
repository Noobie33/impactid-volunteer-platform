"use client";

import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import type { ReactNode } from "react";

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-32 animate-pulse rounded-2xl border border-border bg-card p-5"
        >
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="mt-4 h-7 w-32 rounded bg-muted" />
          <div className="mt-3 h-3 w-40 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-48 rounded bg-muted" />
            <div className="h-5 w-20 rounded-full bg-muted" />
          </div>
          <div className="mt-3 h-3 w-3/4 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/60 dark:bg-rose-950/30">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
              Something went wrong
            </p>
            <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300">
              {message}
            </p>
          </div>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="size-3.5" /> Try again
          </Button>
        )}
      </div>
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1 && total <= limit) return null;
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row">
      <p className="font-mono">
        Page {page} of {safeTotalPages} · {total} total result{total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>
        {Array.from({ length: Math.min(5, safeTotalPages) }, (_, idx) => {
          const p =
            safeTotalPages <= 5
              ? idx + 1
              : Math.min(
                  Math.max(1, page - 2) + idx,
                  safeTotalPages - (4 - idx),
                );
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`grid size-8 place-items-center rounded-lg text-xs font-semibold transition cursor-pointer ${
                p === page
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {p}
            </button>
          );
        })}
        <Button
          variant="outline"
          size="sm"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
