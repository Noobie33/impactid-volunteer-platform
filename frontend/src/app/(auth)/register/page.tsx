"use client";
 
import Link from "next/link";

import { useRouter } from "next/navigation";

import { useState, type FormEvent } from "react";

import toast from "react-hot-toast";

import {

  AlertCircle,

  ArrowRight,

  Building2,

  Check,

  Eye,

  EyeOff,

  Lock,

  Mail,

  ShieldCheck,

  User,

  Users,

} from "lucide-react";

import { AuthServiceInstance } from "@/Resources/Auth/Services/AuthServices";

import { registerSchema } from "@/lib/schemas";

import { Button, FieldError } from "@/components/ui/primitives";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
 
export default function RegisterPage() {

  const router = useRouter();

  const [role, setRole] = useState<"VOLUNTEER" | "ORGANIZATION">("VOLUNTEER");

  const [displayName, setDisplayName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [formError, setFormError] = useState("");

  const [submitting, setSubmitting] = useState(false);
 
  const hasMinLength = password.length >= 8;

  const hasLetter = /[A-Za-z]/.test(password);

  const hasNumberOrSymbol = /[\d\W_]/.test(password);
 
  async function handleSubmit(e: FormEvent) {

    e.preventDefault();

    setFormError("");
 
    const parsed = registerSchema.safeParse({

      displayName: displayName.trim(),

      email: email.trim(),

      password,

      role,

    });
 
    if (!parsed.success) {

      const errs: Record<string, string> = {};

      for (const issue of parsed.error.issues) {

        const key = String(issue.path[0]);

        if (!errs[key]) errs[key] = issue.message;

      }

      setFieldErrors(errs);

      return;

    }
 
    setFieldErrors({});

    setSubmitting(true);

    try {

      await AuthServiceInstance.register(parsed.data);

      toast.success("Account created! Welcome to ImpactID.");

      router.replace("/dashboard");

      router.refresh();

    } catch (err) {

      setFormError(

        err instanceof Error ? err.message : "Could not create account.",

      );

    } finally {

      setSubmitting(false);

    }

  }
 
  return (
<div className="grid min-h-screen lg:grid-cols-2">
<section className="relative hidden flex-col justify-between bg-[#09090B] p-12 text-white lg:flex">
<Link href="/" className="flex items-center gap-2.5">
<span className="grid size-9 place-items-center rounded-xl bg-[#0F766E] text-white">
<ShieldCheck className="size-5" />
</span>
<span className="text-base font-bold tracking-tight">ImpactID</span>
</Link>
 
        <div className="max-w-md space-y-5">
<h1 className="text-4xl font-bold leading-[1.15] tracking-tight">

            Build a volunteer history reviewers actually trust.
</h1>
<p className="text-sm leading-6 text-zinc-400">

            Register as a Volunteer to join approved drives and earn a portable

            Impact Passport, or register as an Organization Owner to publish

            drives and confirm volunteer hours.
</p>
<ul className="space-y-2.5 text-xs text-zinc-300">
<li className="flex items-center gap-2">
<span className="size-1.5 rounded-full bg-emerald-400" />

              Organization accounts submit their profile for admin approval

              before publishing.
</li>
<li className="flex items-center gap-2">
<span className="size-1.5 rounded-full bg-teal-400" />

              Every verified credit starts private until you choose to share it.
</li>
<li className="flex items-center gap-2">
<span className="size-1.5 rounded-full bg-indigo-400" />

              Administrator accounts are system-managed and cannot be

              self-registered.
</li>
</ul>
</div>
 
        <p className="font-mono text-xs text-zinc-500">

          CSC4161 Group 06 &middot; ImpactID Platform
</p>
</section>
 
      <section className="relative flex flex-col items-center justify-center bg-background px-4 py-10 sm:px-8">
<div className="absolute right-5 top-5 flex items-center gap-2">
<Link

            href="/"

            className="text-xs font-medium text-muted-foreground hover:text-foreground"
>
&larr; Back to Home
</Link>
<ThemeToggle />
</div>
 
        <div className="w-full max-w-[440px]">
<div className="rounded-2xl border border-border bg-card p-7 shadow-sm sm:p-8">
<h2 className="text-2xl font-bold tracking-tight text-foreground">

              Create your account
</h2>
<p className="mt-1.5 text-sm text-muted-foreground">

              Choose your account role and complete your profile details.
</p>
 
            <form

              onSubmit={handleSubmit}

              noValidate

              className="mt-6 space-y-4"
>

              {/* Role Cards */}
<div>
<span className="mb-2 block text-xs font-semibold text-foreground">

                  Account Role
</span>
<div className="grid grid-cols-2 gap-3">
<button

                    type="button"

                    aria-pressed={role === "VOLUNTEER"}

                    onClick={() => {

                      setRole("VOLUNTEER");

                      setFormError("");

                    }}

                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer ${

                      role === "VOLUNTEER"

                        ? "border-[#0F766E] bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/40"

                        : "border-border bg-card hover:bg-muted/60"

                    }`}
>
<Users

                      className={`size-5 ${

                        role === "VOLUNTEER"

                          ? "text-[#0F766E] dark:text-teal-400"

                          : "text-muted-foreground"

                      }`}

                    />
<span className="mt-2 text-sm font-semibold text-foreground">

                      Volunteer
</span>
<span className="mt-0.5 text-[11px] text-muted-foreground">

                      Apply, help &amp; earn passport
</span>
</button>
 
                  <button

                    type="button"

                    aria-pressed={role === "ORGANIZATION"}

                    onClick={() => {

                      setRole("ORGANIZATION");

                      setFormError("");

                    }}

                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer ${

                      role === "ORGANIZATION"

                        ? "border-[#0F766E] bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/40"

                        : "border-border bg-card hover:bg-muted/60"

                    }`}
>
<Building2

                      className={`size-5 ${

                        role === "ORGANIZATION"

                          ? "text-[#0F766E] dark:text-teal-400"

                          : "text-muted-foreground"

                      }`}

                    />
<span className="mt-2 text-sm font-semibold text-foreground">

                      Organization
</span>
<span className="mt-0.5 text-[11px] text-muted-foreground">

                      Publish drives &amp; verify hours
</span>
</button>
</div>
 
                <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">

                  {role === "VOLUNTEER"

                    ? "Volunteers can apply to open drives immediately and control which verified records appear on their public Impact Passport."

                    : "After signing up, register your organization profile for administrator approval before publishing volunteer drives."}
</p>
</div>
 
              <div>
<label

                  htmlFor="displayName"

                  className="mb-1.5 block text-xs font-semibold text-foreground"
>

                  Full Name / Display Name
</label>
<div

                  className={`flex h-11 items-center gap-2.5 rounded-xl border bg-card px-3.5 transition focus-within:ring-2 ${

                    fieldErrors.displayName

                      ? "border-rose-400 focus-within:ring-rose-500/20"

                      : "border-input focus-within:border-[#0F766E] focus-within:ring-[#0F766E]/15"

                  }`}
>
<User className="size-4 shrink-0 text-muted-foreground" />
<input

                    id="displayName"

                    autoComplete="name"

                    aria-invalid={Boolean(fieldErrors.displayName)}

                    value={displayName}

                    onChange={(e) => {

                      setDisplayName(e.target.value);

                      setFieldErrors((p) => ({ ...p, displayName: "" }));

                      setFormError("");

                    }}

                    placeholder="e.g., Rafiqul Hasan"

                    className="h-full w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"

                  />
</div>
<FieldError message={fieldErrors.displayName} />
</div>
 
              <div>
<label

                  htmlFor="reg-email"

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

                    id="reg-email"

                    type="email"

                    autoComplete="email"

                    aria-invalid={Boolean(fieldErrors.email)}

                    value={email}

                    onChange={(e) => {

                      setEmail(e.target.value);

                      setFieldErrors((p) => ({ ...p, email: "" }));

                      setFormError("");

                    }}

                    placeholder="name@example.com"

                    className="h-full w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"

                  />
</div>
<FieldError message={fieldErrors.email} />
</div>
 
              <div>
<label

                  htmlFor="reg-password"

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

                    id="reg-password"

                    type={showPassword ? "text" : "password"}

                    autoComplete="new-password"

                    aria-invalid={Boolean(fieldErrors.password)}

                    value={password}

                    onChange={(e) => {

                      setPassword(e.target.value);

                      setFieldErrors((p) => ({ ...p, password: "" }));

                      setFormError("");

                    }}

                    placeholder="Create a strong password"

                    className="h-full w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"

                  />
<button

                    type="button"

                    aria-label={showPassword ? "Hide password" : "Show password"}

                    onClick={() => setShowPassword((v) => !v)}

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
 
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
<span

                    className={`inline-flex items-center gap-1 ${

                      hasMinLength

                        ? "font-medium text-emerald-600 dark:text-emerald-400"

                        : "text-muted-foreground"

                    }`}
>
<Check className="size-3" />

                    8+ characters
</span>
<span

                    className={`inline-flex items-center gap-1 ${

                      hasLetter

                        ? "font-medium text-emerald-600 dark:text-emerald-400"

                        : "text-muted-foreground"

                    }`}
>
<Check className="size-3" />

                    Includes a letter
</span>
<span

                    className={`inline-flex items-center gap-1 ${

                      hasNumberOrSymbol

                        ? "font-medium text-emerald-600 dark:text-emerald-400"

                        : "text-muted-foreground"

                    }`}
>
<Check className="size-3" />

                    Number or symbol
</span>
</div>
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

                {submitting ? "Creating account..." : "Create Account"}

                {!submitting && <ArrowRight className="size-4" />}
</Button>
</form>
 
            <p className="mt-5 border-t border-border pt-4 text-center text-xs text-muted-foreground">

              Already have an account?{" "}
<Link

                href="/login"

                className="font-semibold text-[#0F766E] hover:underline dark:text-teal-400"
>

                Sign in
</Link>
</p>
</div>
</div>
</section>
</div>

  );

}
 