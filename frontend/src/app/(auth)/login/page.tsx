"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AuthServiceInstance } from "@/Resources/Auth/Services/AuthServices";
import { loginSchema } from "@/lib/schemas";
import { Button, FieldError } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const DEMO_ACCOUNTS = [
  {
    label: "Volunteer (Intisar)",
    email: "intisar@impactid.org",
    pass: "Volunteer@1234",
  },
  {
    label: "Organization (Umme)",
    email: "org@greenearth.org",
    pass: "Org@1234",
  },
  {
    label: "Admin (Setu)",
    email: "admin@impactid.org",
    pass: "Admin@1234",
  },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Silently warm up cloud backend (e.g., Render free tier) as soon as /login opens
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "email" | "password";
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await AuthServiceInstance.login(parsed.data);
      toast.success(`Welcome back, ${res.user?.displayName || "member"}!`);
      const fallback =
        res.user?.role === "ADMINISTRATOR" ? "/admin" : "/dashboard";
      router.replace(nextPath && nextPath.startsWith("/") ? nextPath : fallback);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Invalid email or password.";
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left dark brand panel (matching Figma) */}
      <section className="relative hidden flex-col justify-between bg-[#09090B] p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[#0F766E] text-white">
            <ShieldCheck className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight">ImpactID</span>
        </Link>

        <div className="max-w-md">
          <h1 className="text-4xl font-bold leading-[1.15] tracking-tight">
            Your verified civic record, always in your control.
          </h1>
          <p className="mt-4 text-sm leading-6 text-zinc-400">
            Sign in as a Volunteer, Organization Owner, or Administrator to
            manage activities, confirm hours, and share your Impact Passport.
          </p>

          <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
              <span className="text-teal-400">Verified Impact Summary</span>
              <span className="text-zinc-500">Active · Private Default</span>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold tabular-nums">
                100%
              </span>
              <span className="text-xs text-zinc-400">
                Source-separated verification ledger
              </span>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              ACID-backed verification · Zero duplicate credits · Audit logged
            </p>
          </div>
        </div>

        <p className="font-mono text-xs text-zinc-500">
          Protected by httpOnly JWT cookies · bcrypt password hashing
        </p>
      </section>

      {/* Right form panel */}
      <section className="relative flex flex-col items-center justify-center bg-background px-4 py-10 sm:px-8">
        <div className="absolute right-5 top-5 flex items-center gap-2">
          <Link
            href="/"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            ← Back to Home
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-full max-w-[420px]">
          <div className="mb-6 flex items-center justify-center gap-2 lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-[#0F766E] text-white">
              <ShieldCheck className="size-5" />
            </span>
            <span className="text-lg font-bold text-foreground">ImpactID</span>
          </div>

          <div className="rounded-2xl border border-border bg-card p-7 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in with your ImpactID account credentials.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Email address
                </label>
                <div
                  className={`flex h-11 items-center gap-2.5 rounded-xl border bg-card px-3.5 transition focus-within:ring-2 ${
                    fieldErrors.email
                      ? "border-rose-400 focus-within:ring-rose-500/20"
                      : "border-input focus-within:border-[#0F766E] focus-within:ring-[#0F766E]/15"
                  }`}
                >
                  <Mail className="size-4 shrink-0 text-muted-foreground" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      setFormError("");
                    }}
                    placeholder="you@impactid.org"
                    className="h-full w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                </div>
                <FieldError message={fieldErrors.email} />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Password
                </label>
                <div
                  className={`flex h-11 items-center gap-2.5 rounded-xl border bg-card px-3.5 transition focus-within:ring-2 ${
                    fieldErrors.password
                      ? "border-rose-400 focus-within:ring-rose-500/20"
                      : "border-input focus-within:border-[#0F766E] focus-within:ring-[#0F766E]/15"
                  }`}
                >
                  <Lock className="size-4 shrink-0 text-muted-foreground" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                      setFormError("");
                    }}
                    placeholder="Enter your password"
                    className="h-full w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                <FieldError message={fieldErrors.password} />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? "Signing in..." : "Sign in"}
                {!submitting && <ArrowRight className="size-4" />}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="size-3.5 text-[#0F766E] dark:text-teal-400" />
              Session stored in secure httpOnly cookie
            </div>

            <p className="mt-5 border-t border-border pt-4 text-center text-xs text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#0F766E] hover:underline dark:text-teal-400"
              >
                Create an account
              </Link>
            </p>
          </div>

          {/* Quick Demo Credentials Helper for Defense */}
          <div className="mt-5 rounded-2xl border border-dashed border-border bg-card/70 p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="size-3.5 text-[#0F766E]" /> Quick Fill Demo
              Accounts
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    setFieldErrors({});
                    setFormError("");
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:border-teal-400 hover:text-[#0F766E] cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginContent />
    </Suspense>
  );
}
