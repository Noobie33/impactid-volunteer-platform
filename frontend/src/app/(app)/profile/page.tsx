"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  RefreshCw,
  Save,
  ShieldAlert,
} from "lucide-react";
import { UserServiceInstance } from "@/Resources/User/Services/UserServices";
import { PassportServiceInstance } from "@/Resources/Passport/Services/PassportServices";
import { profileSchema } from "@/lib/schemas";
import {
  Button,
  Card,
  FieldError,
  Input,
  Modal,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { ErrorBanner, SkeletonList } from "@/components/layout/FeedbackStates";

export default function ProfilePrivacyPage() {
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [rotateModalOpen, setRotateModalOpen] = useState(false);

  const meQuery = useQuery({
    queryKey: ["user_me_profile"],
    queryFn: () => UserServiceInstance.getMe(),
  });

  const sharingQuery = useQuery({
    queryKey: ["public_sharing_settings"],
    queryFn: () => PassportServiceInstance.getSharingSettings(),
  });

  useEffect(() => {
    const raw = meQuery.data as
      | { profile?: { displayName?: string; bio?: string | null } }
      | undefined;
    if (raw?.profile) {
      setDisplayName(raw.profile.displayName ?? "");
      setBio(raw.profile.bio ?? "");
    }
  }, [meQuery.data]);

  const updateProfileMutation = useMutation({
    mutationFn: (payload: { displayName: string; bio?: string }) =>
      UserServiceInstance.updateProfile(payload),
    onSuccess: () => {
      toast.success("Profile saved successfully");
      qc.invalidateQueries({ queryKey: ["user_me_profile"] });
      qc.invalidateQueries({ queryKey: ["public_sharing_settings"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleSharingMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      PassportServiceInstance.updateSharingSettings(enabled),
    onSuccess: (res) => {
      toast.success(
        res.sharingEnabled
          ? "Public Impact Passport link enabled"
          : "Public Impact Passport link disabled",
      );
      qc.invalidateQueries({ queryKey: ["public_sharing_settings"] });
      qc.invalidateQueries({ queryKey: ["dashboard_summary"] });
      qc.invalidateQueries({ queryKey: ["impact_passport_me"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rotateTokenMutation = useMutation({
    mutationFn: () => PassportServiceInstance.rotateShareToken(),
    onSuccess: () => {
      toast.success("Share token rotated. Previous link is now invalid.");
      setRotateModalOpen(false);
      qc.invalidateQueries({ queryKey: ["public_sharing_settings"] });
      qc.invalidateQueries({ queryKey: ["impact_passport_me"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ displayName, bio });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    updateProfileMutation.mutate(parsed.data);
  }

  async function copyShareLink(token: string) {
    const fullUrl = `${window.location.origin}/public/passport/${token}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    toast.success("Shareable passport link copied");
    setTimeout(() => setCopied(false), 2000);
  }

  if (meQuery.isLoading || sharingQuery.isLoading) {
    return <SkeletonList rows={3} />;
  }

  if (meQuery.error || sharingQuery.error) {
    return (
      <ErrorBanner
        message="Unable to load your profile and privacy settings."
        onRetry={() => {
          meQuery.refetch();
          sharingQuery.refetch();
        }}
      />
    );
  }

  const user = meQuery.data as {
    email?: string;
    role?: string;
    status?: string;
  };
  const sharing = sharingQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Profile &amp; Privacy
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your public display details, control Impact Passport sharing,
          and rotate your share link anytime.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Details Form */}
        <Card className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Account Identity
              </h2>
              <p className="text-xs text-muted-foreground">
                Shown on applications, verifications, and your public passport.
              </p>
            </div>
            {user?.role && <StatusBadge status={user.status ?? "ACTIVE"} label={user.role} />}
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Email Address (Read-only)
              </label>
              <Input value={user?.email ?? ""} disabled className="opacity-70" />
            </div>

            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Display Name
              </label>
              <Input
                id="profile-name"
                value={displayName}
                error={Boolean(fieldErrors.displayName)}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setFieldErrors((p) => ({ ...p, displayName: "" }));
                }}
              />
              <FieldError message={fieldErrors.displayName} />
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Short Bio (optional, max 500 characters)
              </label>
              <Textarea
                id="profile-bio"
                value={bio}
                error={Boolean(fieldErrors.bio)}
                onChange={(e) => {
                  setBio(e.target.value);
                  setFieldErrors((p) => ({ ...p, bio: "" }));
                }}
                placeholder="Tell organizations or reviewers about your volunteer interests..."
              />
              <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                <FieldError message={fieldErrors.bio} />
                <span className="ml-auto font-mono">{bio.length}/500</span>
              </div>
            </div>

            <Button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="w-full sm:w-auto"
            >
              <Save className="size-4" />
              {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </Card>

        {/* Public Sharing & Token Rotation */}
        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Public Impact Passport Sharing
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Allow universities, scholarship committees, or employers to
                  verify your public records without signing in.
                </p>
              </div>
              <StatusBadge
                status={sharing?.sharingEnabled ? "PUBLIC" : "PRIVATE"}
                label={sharing?.sharingEnabled ? "Enabled" : "Disabled"}
              />
            </div>

            <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {sharing?.sharingEnabled ? (
                    <Globe className="size-5 text-[#0F766E] dark:text-teal-400" />
                  ) : (
                    <Lock className="size-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {sharing?.sharingEnabled
                        ? "Public Link Active"
                        : "Public Link Turned Off"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Only records individually marked PUBLIC will be shown.
                    </p>
                  </div>
                </div>
                <Button
                  variant={sharing?.sharingEnabled ? "outline" : "primary"}
                  size="sm"
                  disabled={toggleSharingMutation.isPending}
                  onClick={() =>
                    toggleSharingMutation.mutate(!sharing?.sharingEnabled)
                  }
                >
                  {sharing?.sharingEnabled ? "Turn Off" : "Enable Link"}
                </Button>
              </div>
            </div>

            {sharing?.shareToken && (
              <div className="mt-5 space-y-2">
                <label className="block text-xs font-semibold text-foreground">
                  Your Unguessable Share Token
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
                  <code className="flex-1 truncate font-mono text-xs text-foreground">
                    {sharing.shareToken}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyShareLink(sharing.shareToken)}
                  >
                    {copied ? (
                      <>
                        <Check className="size-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" /> Copy URL
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Link
                    href={`/public/passport/${sharing.shareToken}`}
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 text-xs font-semibold text-white hover:bg-[#115E59]"
                  >
                    Preview Public Passport <ExternalLink className="size-3.5" />
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRotateModalOpen(true)}
                  >
                    <RefreshCw className="size-3.5" /> Rotate Share Token
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-teal-200/70 bg-teal-50/50 p-3.5 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/30 dark:text-teal-300">
            Rotating your token creates a brand-new UUID link immediately and
            revokes access for anyone holding your older link.
          </div>
        </Card>
      </div>

      <Modal
        open={rotateModalOpen}
        onClose={() => setRotateModalOpen(false)}
        title="Rotate Public Share Token?"
        description="This action invalidates your current public passport URL immediately."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <p>
              Anyone with your previous share link will immediately see an
              unavailable message until you send them the new link.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setRotateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={rotateTokenMutation.isPending}
              onClick={() => rotateTokenMutation.mutate()}
            >
              {rotateTokenMutation.isPending
                ? "Rotating..."
                : "Confirm Rotation"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
