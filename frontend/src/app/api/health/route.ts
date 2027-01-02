import { NextResponse } from "next/server";
import { fetchWithWakeupRetry, getApiBaseUrl } from "@/lib/auth-server";

export const maxDuration = 60;

export async function GET() {
  try {
    const res = await fetchWithWakeupRetry(
      `${getApiBaseUrl()}/health`,
      { method: "GET", cache: "no-store" },
      1,
      2000,
    );
    return NextResponse.json(
      { ok: res.ok, status: res.status },
      { status: res.ok ? 200 : 503 },
    );
  } catch {
    return NextResponse.json({ ok: false, waking: true }, { status: 503 });
  }
}
