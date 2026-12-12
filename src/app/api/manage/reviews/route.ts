import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT at.id AS attempt_id, at.submitted_at, at.attempt_number,
            a.id AS assessment_id, a.title AS assessment_title,
            c.title AS course_title, p.full_name AS student_name, p.email AS student_email,
            COUNT(ans.id) FILTER (WHERE q.question_type IN ('short_answer', 'essay') AND ans.graded_at IS NULL)::int AS pending_written
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
       JOIN courses c ON c.id = a.course_id
       JOIN profiles p ON p.id = at.student_id
       JOIN assessment_answers ans ON ans.attempt_id = at.id
       JOIN assessment_questions q ON q.id = ans.question_id
      WHERE at.status = 'submitted'
        AND q.question_type IN ('short_answer', 'essay')
        AND ($1::boolean OR EXISTS (
          SELECT 1 FROM course_instructors ci
           WHERE ci.course_id = a.course_id AND ci.instructor_id = $2
        ))
      GROUP BY at.id, a.id, c.id, p.id
      ORDER BY at.submitted_at ASC
      LIMIT 200`,
    [isAdmin, access.profile!.id]
  );
  return NextResponse.json({ reviews: result.rows });
}
