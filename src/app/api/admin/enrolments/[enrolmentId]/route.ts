import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ enrolmentId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { enrolmentId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const status = (body as Record<string, unknown>)?.status;
  if (status !== "active" && status !== "cancelled") {
    return NextResponse.json({ error: "Only active or cancelled review decisions are allowed." }, { status: 400 });
  }
  if (status === "active") {
    const eligibility = await db.query(
      `SELECT e.id, c.price_kobo,
              EXISTS (SELECT 1 FROM payments p WHERE p.enrolment_id = e.id AND p.status = 'succeeded') AS payment_verified
         FROM enrolments e JOIN courses c ON c.id = e.course_id
        WHERE e.id = $1 AND e.status = 'pending'`,
      [enrolmentId]
    );
    if (!eligibility.rowCount) return NextResponse.json({ error: "Pending enrolment not found or already reviewed." }, { status: 404 });
    if (Number(eligibility.rows[0].price_kobo) > 0 && !eligibility.rows[0].payment_verified) {
      return NextResponse.json({ error: "Paid courses can only be activated after Paystack verifies successful payment." }, { status: 409 });
    }
  }
  const result = await db.query(
    `UPDATE enrolments
        SET status = $1,
            enrolled_at = CASE WHEN $1 = 'active' THEN COALESCE(enrolled_at, NOW()) ELSE enrolled_at END,
            updated_at = NOW()
      WHERE id = $2 AND status = 'pending'
      RETURNING id, status, enrolled_at`,
    [status, enrolmentId]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Pending enrolment not found or already reviewed." }, { status: 404 });
  return NextResponse.json({ enrolment: result.rows[0] });
}
