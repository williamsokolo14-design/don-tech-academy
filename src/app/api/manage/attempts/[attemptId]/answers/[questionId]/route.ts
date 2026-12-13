import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string; questionId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { attemptId, questionId } = await context.params;
  if (![attemptId, questionId].every(id => /^[0-9a-f-]{36}$/i.test(id))) {
    return NextResponse.json({ error: "Invalid attempt or question ID." }, { status: 400 });
  }
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT q.id AS question_id, q.prompt, q.question_type, q.points AS max_points,
            ans.response, ans.awarded_points, ans.feedback, ans.graded_at,
            p.full_name AS student_name, a.title AS assessment_title,
            at.submitted_at, at.status
       FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
       JOIN courses c ON c.id = a.course_id
       JOIN profiles p ON p.id = at.student_id
       JOIN assessment_questions q ON q.assessment_id = a.id
       JOIN assessment_answers ans ON ans.attempt_id = at.id AND ans.question_id = q.id
      WHERE at.id = $1 AND q.id = $2
        AND q.question_type IN ('short_answer', 'essay')
        AND ($3::boolean OR EXISTS (
          SELECT 1 FROM course_instructors ci
           WHERE ci.course_id = c.id AND ci.instructor_id = $4
        ))
      LIMIT 1`,
    [attemptId, questionId, isAdmin, access.profile!.id]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Written response not found or course is not assigned to you." }, { status: 404 });
  return NextResponse.json({ answer: result.rows[0] });
}

export async function PATCH(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { attemptId, questionId } = await context.params;
  if (![attemptId, questionId].every(id => /^[0-9a-f-]{36}$/i.test(id))) {
    return NextResponse.json({ error: "Invalid attempt or question ID." }, { status: 400 });
  }
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const points = Number(input.awardedPoints);
  const feedback = typeof input.feedback === "string" ? input.feedback.trim() : "";
  if (!Number.isFinite(points) || points < 0 || points > 10000 || feedback.length > 5000) {
    return NextResponse.json({ error: "Invalid grading values." }, { status: 400 });
  }

  const isAdmin = access.profile!.role === "super_admin";
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const target = await client.query(
      `SELECT at.id, at.assessment_id, at.status, a.course_id,
              q.id AS question_id, q.question_type, q.points AS max_points
         FROM assessment_attempts at
         JOIN assessments a ON a.id = at.assessment_id
         JOIN assessment_questions q ON q.assessment_id = a.id
        WHERE at.id = $1 AND q.id = $2
          AND ($3::boolean OR EXISTS (
            SELECT 1 FROM course_instructors ci
             WHERE ci.course_id = a.course_id AND ci.instructor_id = $4
          ))
        FOR UPDATE OF at`,
      [attemptId, questionId, isAdmin, access.profile!.id]
    );
    const row = target.rows[0];
    if (!row) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Attempt or question not found, or course is not assigned to you." }, { status: 404 }); }
    if (row.status !== "submitted") { await client.query("ROLLBACK"); return NextResponse.json({ error: "This attempt is not awaiting review." }, { status: 409 }); }
    if (!["short_answer", "essay"].includes(row.question_type)) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Only written answers require manual grading." }, { status: 400 }); }
    if (points > Number(row.max_points)) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Awarded points cannot exceed the question's maximum." }, { status: 400 }); }

    const answer = await client.query(
      `UPDATE assessment_answers
          SET awarded_points = $1, feedback = $2, graded_by = $3,
              graded_at = NOW(), is_correct = NULL, updated_at = NOW()
        WHERE attempt_id = $4 AND question_id = $5
        RETURNING id`,
      [points, feedback, access.profile!.id, attemptId, questionId]
    );
    if (!answer.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Answer record not found." }, { status: 404 }); }

    const totals = await client.query(
      `SELECT
          (SELECT COALESCE(SUM(q.points), 0) FROM assessment_questions q WHERE q.assessment_id = $1) AS max_score,
          (SELECT COALESCE(SUM(ans.awarded_points), 0) FROM assessment_answers ans
            JOIN assessment_questions q ON q.id = ans.question_id
           WHERE ans.attempt_id = $2) AS score,
          (SELECT COUNT(*)::int FROM assessment_questions q
            JOIN assessment_answers ans ON ans.question_id = q.id AND ans.attempt_id = $2
           WHERE q.assessment_id = $1 AND q.question_type IN ('short_answer','essay')
             AND ans.graded_at IS NULL) AS pending
       FROM assessments a WHERE a.id = $1`,
      [row.assessment_id, attemptId]
    );
    const total = totals.rows[0];
    const maxScore = Number(total.max_score);
    const score = Number(total.score);
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
    if (Number(total.pending) === 0) {
      const pass = await client.query("SELECT pass_mark FROM assessments WHERE id = $1", [row.assessment_id]);
      await client.query(
        `UPDATE assessment_attempts
            SET status = 'graded', score = $1, max_score = $2, percentage = $3,
                passed = $3 >= $4, graded_at = NOW(), reviewer_id = $5, updated_at = NOW()
          WHERE id = $6`,
        [score, maxScore, percentage, Number(pass.rows[0].pass_mark), access.profile!.id, attemptId]
      );
    } else {
      await client.query(
        "UPDATE assessment_attempts SET score = $1, max_score = $2, percentage = $3, updated_at = NOW() WHERE id = $4",
        [score, maxScore, percentage, attemptId]
      );
    }
    await client.query("COMMIT");
    return NextResponse.json({ graded: true, score, maxScore, percentage, pendingWrittenReviews: Number(total.pending) });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not save the grade." }, { status: 500 });
  } finally {
    client.release();
  }
}
