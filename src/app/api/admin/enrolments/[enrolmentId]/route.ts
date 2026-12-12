import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ enrolmentId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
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
