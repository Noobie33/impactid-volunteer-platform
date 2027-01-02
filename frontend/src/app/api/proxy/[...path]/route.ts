import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  isTransientGatewayStatus,
  readJsonSafe,
  REFRESH_COOKIE,
  setSessionCookies,
  WAKEUP_MESSAGE,
} from "@/lib/auth-server";

export const maxDuration = 60;

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const cookieStore = await cookies();
  let accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  const targetPath = path.join("/");
  const search = request.nextUrl.search || "";
  const upstreamUrl = `${getApiBaseUrl()}/api/${targetPath}${search}`;

  const method = request.method.toUpperCase();
  const hasBody = !["GET", "HEAD"].includes(method);
  const rawBody = hasBody ? await request.text() : undefined;
  const contentType = request.headers.get("content-type");

  const doForward = async (token?: string) => {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (contentType) {
      headers["Content-Type"] = contentType;
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else {
      const clientAuth = request.headers.get("authorization");
      if (clientAuth && !clientAuth.endsWith("null")) {
        headers.Authorization = clientAuth;
      }
    }

    return fetch(upstreamUrl, {
      method,
      headers,
      ...(hasBody && rawBody ? { body: rawBody } : {}),
      cache: "no-store",
    });
  };

  try {
    let upstreamRes = await doForward(accessToken);
    let refreshedTokens: {
      access_token: string;
      refresh_token?: string;
      role?: string;
    } | null = null;

    // Auto-refresh expired access token once when refresh cookie exists
    if (upstreamRes.status === 401 && refreshToken) {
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
        accessToken = String(refreshPayload.access_token);
        const userObj = refreshPayload.user as { role?: string } | undefined;
        refreshedTokens = {
          access_token: accessToken,
          refresh_token: refreshPayload.refresh_token
            ? String(refreshPayload.refresh_token)
            : undefined,
          role: userObj?.role,
        };
        upstreamRes = await doForward(accessToken);
      }
    }

    const resText = await upstreamRes.text();
    let resData: unknown = null;
    try {
      resData = resText ? JSON.parse(resText) : null;
    } catch {
      resData = {
        message: isTransientGatewayStatus(upstreamRes.status)
          ? WAKEUP_MESSAGE
          : resText || WAKEUP_MESSAGE,
      };
    }

    const response =
      upstreamRes.status === 204
        ? new NextResponse(null, { status: 204 })
        : NextResponse.json(resData, { status: upstreamRes.status });

    if (refreshedTokens) {
      setSessionCookies(response, refreshedTokens);
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        statusCode: 503,
        message: "Cannot connect to ImpactID backend server.",
      },
      { status: 503 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
