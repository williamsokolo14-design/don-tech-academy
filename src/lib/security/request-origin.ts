import "server-only";
import { NextRequest, NextResponse } from "next/server";

/**
 * Reject cross-origin browser mutations before they reach authenticated handlers.
 * Webhooks must use provider signatures instead and should not call this helper.
 */
export function requireSameOrigin(request: NextRequest): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) {
    return NextResponse.json({ error: "Request origin is required." }, { status: 403 });
  }

  let suppliedOrigin: string;
  let expectedOrigin: string;
  try {
    suppliedOrigin = new URL(origin).origin;
    expectedOrigin = new URL(
      process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    ).origin;
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (suppliedOrigin !== expectedOrigin) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return NextResponse.json({ error: "Cross-site request rejected." }, { status: 403 });
  }

  return null;
}
