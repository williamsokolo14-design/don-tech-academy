import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT at.id AS attempt_id, at.attempt_number, at.submitted_at, at.graded_at,
            at.score, at.max_score, at.percentage, at.passed,
            a.title AS assessment_title, c.title AS course_title,
            p.full_name AS student_name, p.email AS student_email
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
       JOIN courses c ON c.id = a.course_id
       JOIN profiles p ON p.id = at.student_id
      WHERE at.status = 'graded' AND at.approved_at IS NULL
      ORDER BY at.graded_at ASC NULLS LAST
      LIMIT 250`
  );
  return NextResponse.json({ pendingApprovals: result.rows });
}
