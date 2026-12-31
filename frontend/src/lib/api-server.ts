import { cookies } from "next/headers";
import { ACCESS_COOKIE, getApiBaseUrl } from "@/lib/auth-server";
import type { SafeUser } from "@/lib/types";

export async function serverFetch<T>(
  path: string,
  options?: {
    authenticated?: boolean;
    revalidate?: number;
    cache?: RequestCache;
  },
): Promise<T | null> {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${base}/api${normalizedPath}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options?.authenticated) {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;
    if (!token) return null;
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const fetchInit: RequestInit & { next?: { revalidate?: number } } = {
      headers,
      ...(options?.revalidate !== undefined
        ? { next: { revalidate: options.revalidate } }
        : { cache: options?.cache ?? "no-store" }),
    };

    const res = await fetch(url, fetchInit);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getServerSessionUser(): Promise<SafeUser | null> {
  const raw = await serverFetch<{
    id: string;
    email: string;
    role: "VOLUNTEER" | "ORGANIZATION" | "ADMINISTRATOR";
    status: "ACTIVE" | "SUSPENDED";
    profile?: {
      displayName: string;
      bio: string | null;
      sharingEnabled: boolean;
      shareToken: string;
    } | null;
  }>("/users/me", { authenticated: true });

  if (!raw || raw.status === "SUSPENDED") return null;

  return {
    id: raw.id,
    email: raw.email,
    role: raw.role,
    status: raw.status,
    displayName: raw.profile?.displayName ?? raw.email.split("@")[0],
    bio: raw.profile?.bio ?? null,
    sharingEnabled: raw.profile?.sharingEnabled ?? false,
    shareToken: raw.profile?.shareToken ?? null,
  };
}
