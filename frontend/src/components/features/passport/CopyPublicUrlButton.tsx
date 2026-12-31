"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

export function CopyPublicUrlButton({ shareToken }: { shareToken: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = `${window.location.origin}/public/passport/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Verified passport URL copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy URL");
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-emerald-600" /> Copied
        </>
      ) : (
        <>
          <Copy className="size-3.5" /> Copy Verified URL
        </>
      )}
    </button>
  );
}
