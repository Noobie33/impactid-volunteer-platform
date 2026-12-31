import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  clearSessionCookies,
  getApiBaseUrl,
  readJsonSafe,
  REFRESH_COOKIE,
  setSessionCookies,
} from "@/lib/auth-server";

function mapUserPayload(raw: Record<string, unknown>) {
  const profile = raw.profile as
    | {
        displayName?: string;
        bio?: string | null;
        sharingEnabled?: boolean;
        shareToken?: string | null;
      }
    | null
    | undefined;
  return {
    id: String(raw.id),
    email: String(raw.email),
    role: String(raw.role),
    status: String(raw.status),
    displayName:
      profile?.displayName ??
      (raw.displayName as string | undefined) ??
      String(raw.email).split("@")[0],
    bio: profile?.bio ?? (raw.bio as string | null | undefined) ?? null,
    sharingEnabled:
      profile?.sharingEnabled ?? Boolean(raw.sharingEnabled ?? false),
    shareToken:
      profile?.shareToken ?? (raw.shareToken as string | null | undefined) ?? null,
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
  };
}

export async function GET() {
  const cookieStore = await cookies();
  let token = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (!token && !refreshToken) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  let refreshedTokens: {
    access_token: string;
    refresh_token?: string;
    role?: string;
  } | null = null;

  const fetchMe = async (accessToken: string) =>
    fetch(`${getApiBaseUrl()}/api/users/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

  try {
    let res = token ? await fetchMe(token) : null;

    if ((!res || res.status === 401) && refreshToken) {
      const refreshRes = await fetch(`${getApiBaseUrl()}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });
      const refreshPayload = (await readJsonSafe(refreshRes)) as Record<
        string,
        unknown
      > | null;
      if (refreshRes.ok && refreshPayload?.access_token) {
        token = String(refreshPayload.access_token);
        const userObj = refreshPayload.user as { role?: string } | undefined;
        refreshedTokens = {
          access_token: token,
          refresh_token: refreshPayload.refresh_token
            ? String(refreshPayload.refresh_token)
            : undefined,
          role: userObj?.role,
        };
        res = await fetchMe(token);
      }
    }

    if (!res || !res.ok) {
      const errRes = NextResponse.json({ user: null }, { status: 401 });
      clearSessionCookies(errRes);
      return errRes;
    }

    const raw = (await readJsonSafe(res)) as Record<string, unknown> | null;
    if (!raw || raw.status === "SUSPENDED") {
      const errRes = NextResponse.json({ user: null }, { status: 401 });
      clearSessionCookies(errRes);
      return errRes;
    }

    const user = mapUserPayload(raw);
    const response = NextResponse.json({ user });
    if (refreshedTokens) {
      setSessionCookies(response, { ...refreshedTokens, role: user.role });
    }
    return response;
  } catch {
    return NextResponse.json(
      { user: null, message: "Backend unavailable" },
      { status: 503 },
    );
  }
}
