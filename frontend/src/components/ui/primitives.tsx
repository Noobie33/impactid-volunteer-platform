"use client";

import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import {
  useEffect,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "emerald";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-[#0F766E] text-white hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 shadow-xs",
    emerald:
      "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs",
    secondary:
      "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 shadow-xs",
    outline:
      "border border-border bg-card text-foreground hover:bg-muted/70",
    ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 shadow-xs",
  };
  const sizes: Record<ButtonSize, string> = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-10 px-4 text-sm rounded-xl gap-2",
    lg: "h-11 px-5 text-sm rounded-xl gap-2",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition focus:outline-none focus:ring-2",
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
          : "border-input focus:border-[#0F766E] focus:ring-[#0F766E]/15 dark:focus:border-teal-400",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  error,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return (
    <textarea
      className={cn(
        "min-h-[90px] w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition focus:outline-none focus:ring-2",
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
          : "border-input focus:border-[#0F766E] focus:ring-[#0F766E]/15 dark:focus:border-teal-400",
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  error,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-xl border bg-card px-3 text-sm text-foreground transition focus:outline-none focus:ring-2",
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
          : "border-input focus:border-[#0F766E] focus:ring-[#0F766E]/15 dark:focus:border-teal-400",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

type BadgeTone = "emerald" | "indigo" | "amber" | "rose" | "teal" | "zinc";

const BADGE_STYLES: Record<BadgeTone, { wrap: string; dot: string }> = {
  emerald: {
    wrap: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    dot: "bg-emerald-500",
  },
  indigo: {
    wrap: "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
    dot: "bg-indigo-500",
  },
  amber: {
    wrap: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    dot: "bg-amber-500",
  },
  rose: {
    wrap: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
    dot: "bg-rose-500",
  },
  teal: {
    wrap: "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
    dot: "bg-teal-500",
  },
  zinc: {
    wrap: "bg-zinc-100 text-zinc-700 border-zinc-200/80 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700",
    dot: "bg-zinc-400",
  },
};

export function StatusBadge({
  status,
  label,
  showDot = true,
  className,
}: {
  status: string;
  label?: string;
  showDot?: boolean;
  className?: string;
}) {
  const upper = status.toUpperCase();
  let tone: BadgeTone = "zinc";
  let display = label ?? upper.replace(/_/g, " ");

  if (
    [
      "ORGANIZATION_VERIFIED",
      "APPROVED",
      "VERIFIED",
      "ACTIVE",
      "OPEN",
      "ORGANIZATION",
      "ORGANIZATION_APPROVED",
      "VERIFICATION_APPROVED",
    ].includes(upper)
  ) {
    tone = "emerald";
    if (!label && upper === "ORGANIZATION_VERIFIED") display = "Organization Verified";
    if (!label && upper === "OPEN") display = "Open";
  } else if (["COMMUNITY_VERIFIED", "COMMUNITY"].includes(upper)) {
    tone = "indigo";
    if (!label && upper === "COMMUNITY_VERIFIED") display = "Community Verified";
  } else if (
    ["PENDING", "PENDING_VERIFICATION", "SELF_REPORTED", "ACCEPTED"].includes(upper)
  ) {
    tone = upper === "ACCEPTED" ? "teal" : "amber";
    if (!label && upper === "PENDING_VERIFICATION") display = "Pending Review";
    if (!label && upper === "SELF_REPORTED") display = "Self-Reported";
  } else if (
    [
      "REVOKED",
      "REJECTED",
      "SUSPENDED",
      "CANCELLED",
      "CONFIRMED",
      "VERIFICATION_REVOKED",
      "USER_SUSPENDED",
      "ORGANIZATION_REJECTED",
      "OVERLAPPING_TIME",
      "RAPID_COMPLETION",
    ].includes(upper)
  ) {
    tone = "rose";
  } else if (upper === "PUBLIC") {
    tone = "teal";
  }

  const style = BADGE_STYLES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap",
        style.wrap,
        className,
      )}
    >
      {showDot && <span className={cn("size-1.5 rounded-full shrink-0", style.dot)} />}
      {display}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={cn(
          "relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl",
          maxWidth,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
      {message}
    </p>
  );
}
