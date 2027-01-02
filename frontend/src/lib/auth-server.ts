import type { NextResponse } from "next/server";

export const ACCESS_COOKIE = "impactid_access_token";
export const REFRESH_COOKIE = "impactid_refresh_token";
export const ROLE_COOKIE = "impactid_user_role";

export function getApiBaseUrl(): string {
  const value = (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:5000"
  )
    .trim()
    .replace(/\/+$/, "");
  return /^https?:\/\//i.test(value) ? value : `http://${value}`;
}

export function cookieOptions(maxAgeSeconds: number, httpOnly = true) {
  const envSecure = process.env.AUTH_COOKIE_SECURE;
  const secure =
    envSecure === "true"
      ? true
      : envSecure === "false"
        ? false
        : process.env.NODE_ENV === "production";

  return {
    httpOnly,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

export function setSessionCookies(
  response: NextResponse,
  tokens: { access_token: string; refresh_token?: string; role?: string },
) {
  response.cookies.set(
    ACCESS_COOKIE,
    tokens.access_token,
    cookieOptions(60 * 60 * 24 * 7, true),
  );
  if (tokens.refresh_token) {
    response.cookies.set(
      REFRESH_COOKIE,
      tokens.refresh_token,
      cookieOptions(60 * 60 * 24 * 14, true),
    );
  }
  if (tokens.role) {
    response.cookies.set(
      ROLE_COOKIE,
      tokens.role,
      cookieOptions(60 * 60 * 24 * 7, true),
    );
  }
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, "", cookieOptions(0, true));
  response.cookies.set(REFRESH_COOKIE, "", cookieOptions(0, true));
  response.cookies.set(ROLE_COOKIE, "", cookieOptions(0, true));
}

export async function readJsonSafe(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export const WAKEUP_MESSAGE =
  "The backend server is waking up from sleep. Please wait a few seconds and try again.";

export function isTransientGatewayStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export async function fetchWithWakeupRetry(
  url: string,
  init: RequestInit,
  retries = 1,
  delayMs = 2500,
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (!isTransientGatewayStatus(res.status) || attempt === retries) {
        return res;
      }
    } catch (err) {
      lastError = err;
      if (attempt === retries) {
        throw err;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw lastError ?? new Error(WAKEUP_MESSAGE);
}

export function upstreamMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object" || !("message" in payload)) {
    return fallback;
  }
  const msg = (payload as { message?: unknown }).message;
  if (Array.isArray(msg)) {
    return msg.filter((x): x is string => typeof x === "string").join(" • ");
  }
  return typeof msg === "string" && msg.trim() ? msg : fallback;
}
