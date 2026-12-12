import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;

  const result = await db.query(
    `SELECT a.id, a.title, a.instructions, a.kind, a.duration_minutes,
            a.attempts_allowed, a.pass_mark, a.available_from, a.available_until,
            c.id AS course_id, c.title AS course_title,
            (SELECT COUNT(*)::int FROM assessment_questions q
              WHERE q.assessment_id = a.id) AS question_count,
            (SELECT COALESCE(SUM(q.points), 0)::numeric FROM assessment_questions q
              WHERE q.assessment_id = a.id) AS total_points,
            (SELECT COUNT(*)::int FROM assessment_attempts at
              WHERE at.assessment_id = a.id AND at.student_id = $1
                AND at.status IN ('submitted', 'graded', 'expired')) AS attempts_used,
            (SELECT COUNT(*)::int FROM assessment_attempts at
              WHERE at.assessment_id = a.id AND at.student_id = $1
                AND at.status = 'in_progress'
                AND (at.expires_at IS NULL OR at.expires_at > NOW())) AS active_attempts
       FROM assessments a
       JOIN courses c ON c.id = a.course_id
       JOIN enrolments e ON e.course_id = c.id
      WHERE e.student_id = $1
        AND e.status IN ('active', 'completed')
        AND a.status = 'published'
        AND (a.available_from IS NULL OR a.available_from <= NOW())
        AND (a.available_until IS NULL OR a.available_until > NOW())
      ORDER BY c.title, a.created_at DESC`,
    [access.profile!.id]
  );

  return NextResponse.json({ assessments: result.rows });
}
