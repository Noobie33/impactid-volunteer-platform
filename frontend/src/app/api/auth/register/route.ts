import { NextResponse } from "next/server";
import {
  fetchWithWakeupRetry,
  getApiBaseUrl,
  isTransientGatewayStatus,
  readJsonSafe,
  setSessionCookies,
  upstreamMessage,
  WAKEUP_MESSAGE,
} from "@/lib/auth-server";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetchWithWakeupRetry(
      `${getApiBaseUrl()}/api/auth/register`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    const payload = (await readJsonSafe(res)) as Record<string, unknown> | null;
    if (!res.ok || !payload?.access_token) {
      if (isTransientGatewayStatus(res.status) || (res.status >= 500 && !payload)) {
        return NextResponse.json(
          { message: WAKEUP_MESSAGE },
          { status: 503 },
        );
      }
      return NextResponse.json(
        {
          message: upstreamMessage(
            payload,
            "Registration failed. Please check your details.",
          ),
        },
        { status: res.status || 400 },
      );
    }

    const user = payload.user as { role?: string } | undefined;
    const response = NextResponse.json(
      {
        success: true,
        message: payload.message ?? "Registration successful",
        user: payload.user ?? null,
      },
      { status: 201 },
    );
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
      { message: WAKEUP_MESSAGE },
      { status: 503 },
    );
  }
}
