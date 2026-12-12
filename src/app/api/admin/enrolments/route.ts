import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT e.id, e.status, e.created_at, p.full_name AS student_name,
            p.email AS student_email, c.title AS course_title, c.id AS course_id
       FROM enrolments e
       JOIN profiles p ON p.id = e.student_id
       JOIN courses c ON c.id = e.course_id
      WHERE e.status = 'pending'
      ORDER BY e.created_at ASC
      LIMIT 200`
  );
  return NextResponse.json({ enrolments: result.rows });
}
