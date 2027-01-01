"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search, Sparkles } from "lucide-react";

const SAMPLE_TOKEN = "cb5a43c5-5ed4-4888-b185-8957ebe7467d";

export function PassportLookupBar() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = token.trim();
    if (!cleaned) {
      setError("Enter a volunteer share token UUID to inspect their public passport.");
      return;
    }
    setError("");
    router.push(`/public/passport/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="mx-auto mt-7 max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-sm sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5 px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={token}
            onChange={(e) => {
              setToken(e.target.value);
              setError("");
            }}
            placeholder="Verify a volunteer passport — paste shareToken UUID..."
            className="h-9 w-full bg-transparent font-mono text-xs text-foreground placeholder:font-sans placeholder:text-sm placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
        >
          Inspect Passport
        </button>
      </form>
      {error && (
        <p className="mt-1.5 text-center text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      <div className="mt-2.5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <span>Try live demo passport:</span>
        <button
          type="button"
          onClick={() => {
            setToken(SAMPLE_TOKEN);
            setError("");
          }}
          className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F766E] hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300 cursor-pointer"
        >
          <Sparkles className="size-3" /> Fill Intisar&apos;s Token
        </button>
      </div>
    </div>
  );
}
