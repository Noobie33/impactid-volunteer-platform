"use client";
 
import { Check, Copy, Printer } from "lucide-react";

import { useEffect, useRef, useState } from "react";

import toast from "react-hot-toast";
 
export function CopyPublicUrlButton({ shareToken }: { shareToken: string }) {

  const [copied, setCopied] = useState(false);

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 
  useEffect(() => {

    return () => {

      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

    };

  }, []);
 
  async function copyWithFallback(url: string) {

    if (navigator.clipboard?.writeText) {

      await navigator.clipboard.writeText(url);

      return;

    }
 
    const input = document.createElement("textarea");

    input.value = url;

    input.setAttribute("readonly", "");

    input.style.position = "fixed";

    input.style.opacity = "0";

    document.body.appendChild(input);

    input.select();

    const ok = document.execCommand("copy");

    document.body.removeChild(input);

    if (!ok) {

      throw new Error("Copy failed");

    }

  }
 
  async function handleCopy() {

    const url = `${window.location.origin}/public/passport/${shareToken}`;

    try {

      await copyWithFallback(url);

      setCopied(true);

      toast.success("Verified passport URL copied");

      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

      resetTimerRef.current = setTimeout(() => setCopied(false), 2000);

    } catch {

      toast.error("Unable to copy URL");

    }

  }
 
  return (
<button

      type="button"

      onClick={handleCopy}

      aria-label={

        copied ? "Verified passport URL copied" : "Copy verified passport URL"

      }

      className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer print:hidden"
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
 
export function PrintPassportButton() {

  return (
<button

      type="button"

      onClick={() => window.print()}

      aria-label="Print verified impact passport"

      className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer print:hidden"
>
<Printer className="size-3.5" /> Print Passport
</button>

  );

}
 