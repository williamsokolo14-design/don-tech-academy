import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT id, certificate_number, verification_code,
            student_name_snapshot, course_title_snapshot, issued_at, revoked_at
       FROM certificates
      WHERE student_id = $1
      ORDER BY issued_at DESC`,
    [access.profile!.id]
  );
  return NextResponse.json({ certificates: result.rows });
}
