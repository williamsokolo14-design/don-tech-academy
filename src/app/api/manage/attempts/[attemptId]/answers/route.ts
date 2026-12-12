import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT q.id AS question_id, q.prompt, q.question_type, q.points AS max_points,
            ans.response, ans.awarded_points, ans.feedback, ans.graded_at,
            p.full_name AS student_name, a.title AS assessment_title,
            at.submitted_at, at.status
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
       JOIN profiles p ON p.id = at.student_id
       JOIN assessment_questions q ON q.assessment_id = a.id
       JOIN assessment_answers ans ON ans.attempt_id = at.id AND ans.question_id = q.id
      WHERE at.id = $1 AND q.question_type IN ('short_answer','essay')
        AND ($2::boolean OR EXISTS (
          SELECT 1 FROM course_instructors ci
           WHERE ci.course_id = a.course_id AND ci.instructor_id = $3
        ))
      ORDER BY q.position`,
    [attemptId, isAdmin, access.profile!.id]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Written responses not found or course is not assigned to you." }, { status: 404 });
  return NextResponse.json({ answers: result.rows });
}
