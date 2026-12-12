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
            COUNT(DISTINCT q.id)::int AS question_count,
            COALESCE(SUM(q.points), 0)::numeric AS total_points,
            COUNT(DISTINCT at.id) FILTER (
              WHERE at.student_id = $1 AND at.status IN ('submitted', 'graded', 'expired')
            )::int AS attempts_used,
            COUNT(DISTINCT at.id) FILTER (
              WHERE at.student_id = $1 AND at.status = 'in_progress'
                AND (at.expires_at IS NULL OR at.expires_at > NOW())
            )::int AS active_attempts
       FROM assessments a
       JOIN courses c ON c.id = a.course_id
       JOIN enrolments e ON e.course_id = c.id
       LEFT JOIN assessment_questions q ON q.assessment_id = a.id
       LEFT JOIN assessment_attempts at ON at.assessment_id = a.id AND at.student_id = $1
      WHERE e.student_id = $1
        AND e.status IN ('active', 'completed')
        AND a.status = 'published'
        AND (a.available_from IS NULL OR a.available_from <= NOW())
        AND (a.available_until IS NULL OR a.available_until > NOW())
      GROUP BY a.id, c.id
      ORDER BY c.title, a.created_at DESC`,
    [access.profile!.id]
  );

  return NextResponse.json({ assessments: result.rows });
}
