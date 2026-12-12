import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ attemptId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;

  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) {
    return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });
  }

  const attemptResult = await db.query(
    `SELECT at.id, at.assessment_id, at.status, at.attempt_number,
            at.started_at AS "startedAt", at.expires_at AS "expiresAt", at.submitted_at AS "submittedAt",
            a.title, a.instructions, a.kind, a.pass_mark
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
      WHERE at.id = $1 AND at.student_id = $2
      LIMIT 1`,
    [attemptId, access.profile!.id]
  );
  const attempt = attemptResult.rows[0];
  if (!attempt) return NextResponse.json({ error: "Attempt not found." }, { status: 404 });

  if (attempt.status !== "in_progress") {
    return NextResponse.json({
      attempt: {
        id: attempt.id,
        assessmentId: attempt.assessment_id,
        status: attempt.status,
        attemptNumber: attempt.attempt_number,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        submittedAt: attempt.submittedAt,
        title: attempt.title,
        instructions: attempt.instructions,
        kind: attempt.kind
      },
      questions: [],
      message: "This attempt is no longer open."
    });
  }

  if (attempt.expiresAt && new Date(attempt.expiresAt).getTime() <= Date.now()) {
    await db.query(
      `UPDATE assessment_attempts
          SET status = 'expired', updated_at = NOW()
        WHERE id = $1 AND student_id = $2 AND status = 'in_progress'`,
      [attemptId, access.profile!.id]
    );
    return NextResponse.json({ error: "The assessment time has expired." }, { status: 410 });
  }

  const questionsResult = await db.query(
    `SELECT q.id, q.question_type, q.prompt, q.points, q.position,
            ans.response AS saved_response,
            COALESCE(
              json_agg(
                json_build_object('id', o.id, 'text', o.option_text, 'position', o.position)
                ORDER BY o.position
              ) FILTER (WHERE o.id IS NOT NULL),
              '[]'::json
            ) AS options
       FROM assessment_questions q
       LEFT JOIN assessment_options o ON o.question_id = q.id
       LEFT JOIN assessment_answers ans ON ans.question_id = q.id AND ans.attempt_id = $2
      WHERE q.assessment_id = $1
      GROUP BY q.id, ans.response
      ORDER BY q.position`,
    [attempt.assessment_id, attemptId]
  );

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      assessmentId: attempt.assessment_id,
      status: attempt.status,
      attemptNumber: attempt.attempt_number,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      title: attempt.title,
      instructions: attempt.instructions,
      kind: attempt.kind
    },
    questions: questionsResult.rows
  });
}
