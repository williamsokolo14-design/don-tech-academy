import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Payment service is not configured." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const reference = (body as Record<string, unknown>)?.reference;
  if (typeof reference !== "string" || reference.length < 8 || reference.length > 100) {
    return NextResponse.json({ error: "A valid payment reference is required." }, { status: 400 });
  }
  const owned = await db.query(
    "SELECT id FROM payments WHERE reference = $1 AND student_id = $2",
    [reference, access.profile!.id]
  );
  if (!owned.rowCount) return NextResponse.json({ error: "Payment record not found." }, { status: 404 });

  // The signed webhook is the authoritative enrolment activation path. This endpoint
  // reports provider status only and deliberately does not activate access.
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` }, cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok || !data.status) return NextResponse.json({ error: "Could not verify payment." }, { status: 502 });
    return NextResponse.json({ status: data.data?.status || "pending", reference });
  } catch {
    return NextResponse.json({ error: "Payment provider is temporarily unavailable." }, { status: 502 });
  }
}
