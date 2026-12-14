import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });

  const result = await db.query(
    `SELECT at.id, at.status, at.attempt_number, at.submitted_at,
            at.graded_at, at.approved_at, at.score, at.max_score, at.percentage, at.passed,
            a.title, a.kind, a.pass_mark
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
      WHERE at.id = $1 AND at.student_id = $2
      LIMIT 1`,
    [attemptId, access.profile!.id]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Result not found." }, { status: 404 });
  const attempt = result.rows[0];
  if (attempt.status === "in_progress") return NextResponse.json({ error: "This attempt has not been submitted." }, { status: 409 });

  if (attempt.status !== "graded" || !attempt.approved_at) {
    const resultState = attempt.status === "graded" ? "awaiting_approval" : attempt.status === "submitted" ? "awaiting_grading" : "closed";
    return NextResponse.json({
      resultState,
      attempt: {
        id: attempt.id, status: attempt.status, attempt_number: attempt.attempt_number,
        submitted_at: attempt.submitted_at, graded_at: attempt.graded_at,
        title: attempt.title, score: null, max_score: null, percentage: null, passed: null
      },
      answers: []
    });
  }

  const answers = await db.query(
    `SELECT q.id AS question_id, q.prompt, q.question_type, q.points,
            ans.response, ans.awarded_points, ans.is_correct, ans.feedback,
            CASE WHEN ans.graded_at IS NOT NULL THEN
              COALESCE((SELECT json_agg(o.option_text ORDER BY o.position)
                FROM assessment_options o
               WHERE o.question_id = q.id AND o.is_correct = TRUE), '[]'::json)
              ELSE NULL END AS correct_answers
       FROM assessment_questions q
       LEFT JOIN assessment_answers ans ON ans.question_id = q.id AND ans.attempt_id = $1
      WHERE q.assessment_id = (SELECT assessment_id FROM assessment_attempts WHERE id = $1)
      ORDER BY q.position`,
    [attempt.id]
  );
  return NextResponse.json({ resultState: "released", attempt, answers: answers.rows });
}
