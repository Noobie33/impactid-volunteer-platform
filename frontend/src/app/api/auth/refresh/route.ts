import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  clearSessionCookies,
  getApiBaseUrl,
  readJsonSafe,
  REFRESH_COOKIE,
  setSessionCookies,
  upstreamMessage,
} from "@/lib/auth-server";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: "No refresh session" }, { status: 401 });
  }

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });

    const payload = (await readJsonSafe(res)) as Record<string, unknown> | null;
    if (!res.ok || !payload?.access_token) {
      const errRes = NextResponse.json(
        { message: upstreamMessage(payload, "Session expired") },
        { status: 401 },
      );
      clearSessionCookies(errRes);
      return errRes;
    }

    const user = payload.user as { role?: string } | undefined;
    const response = NextResponse.json({
      success: true,
      user: payload.user ?? null,
    });
    setSessionCookies(response, {
      access_token: String(payload.access_token),
      refresh_token: payload.refresh_token
        ? String(payload.refresh_token)
        : undefined,
      role: user?.role,
    });
    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to refresh session" },
      { status: 503 },
    );
  }
}
