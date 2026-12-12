import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT c.id, c.title, c.slug, c.summary, c.price_kobo, c.currency, p.title AS programme_title
       FROM courses c
       LEFT JOIN programmes p ON p.id = c.programme_id
      WHERE c.status = 'published'
        AND NOT EXISTS (
          SELECT 1 FROM enrolments e
           WHERE e.course_id = c.id AND e.student_id = $1
             AND e.status IN ('active', 'completed', 'pending')
        )
      ORDER BY c.created_at DESC`,
    [access.profile!.id]
  );
  return NextResponse.json({ courses: result.rows });
}
