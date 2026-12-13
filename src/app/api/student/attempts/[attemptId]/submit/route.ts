import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string }> };

export async function POST(_request: Request, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT at.id, at.assessment_id, at.status, at.expires_at,
              a.pass_mark
         FROM assessment_attempts at
         JOIN assessments a ON a.id = at.assessment_id
        WHERE at.id = $1 AND at.student_id = $2
        FOR UPDATE OF at`,
      [attemptId, access.profile!.id]
    );
    const attempt = result.rows[0];
    if (!attempt) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Attempt not found." }, { status: 404 }); }
    if (attempt.status !== "in_progress") { await client.query("ROLLBACK"); return NextResponse.json({ error: "This attempt has already been closed." }, { status: 409 }); }

    if (attempt.expires_at && new Date(attempt.expires_at).getTime() <= Date.now()) {
      await client.query(
        "UPDATE assessment_attempts SET status = 'expired', updated_at = NOW() WHERE id = $1",
        [attemptId]
      );
      await client.query("COMMIT");
      return NextResponse.json({ error: "The assessment time has expired." }, { status: 410 });
    }

    await client.query(
      `INSERT INTO assessment_answers (attempt_id, question_id, response)
       SELECT $1, q.id, 'null'::jsonb
         FROM assessment_questions q
        WHERE q.assessment_id = $2
       ON CONFLICT (attempt_id, question_id) DO NOTHING`,
      [attemptId, attempt.assessment_id]
    );

    const grading = await client.query(
      `SELECT q.id, q.question_type, q.points, ans.id AS answer_id, ans.response,
              COALESCE(
                (SELECT json_agg(o.id ORDER BY o.id) FROM assessment_options o
                  WHERE o.question_id = q.id AND o.is_correct = TRUE),
                '[]'::json
              ) AS correct_ids
         FROM assessment_questions q
         LEFT JOIN assessment_answers ans ON ans.question_id = q.id AND ans.attempt_id = $2
        WHERE q.assessment_id = $1
        ORDER BY q.position`,
      [attempt.assessment_id, attemptId]
    );
    let score = 0;
    let maxScore = 0;
    let requiresReview = false;

    for (const q of grading.rows) {
      const points = Number(q.points);
      maxScore += points;
      if (["short_answer", "essay"].includes(q.question_type)) {
        requiresReview = true;
        continue;
      }
      const response = q.response;
      let selected: string[] = [];
      if (q.question_type === "single_choice" || q.question_type === "true_false") {
        if (typeof response === "string") selected = [response];
      } else if (q.question_type === "multiple_choice" && Array.isArray(response)) {
        selected = response.filter((v: unknown): v is string => typeof v === "string");
      }
      const correct = (q.correct_ids as string[]).slice().sort();
      selected.sort();
      const isCorrect = selected.length > 0 && selected.length === correct.length && selected.every((id, i) => id === correct[i]);
      const awarded = isCorrect ? points : 0;
      score += awarded;
      if (q.answer_id) {
        await client.query(
          `UPDATE assessment_answers
              SET awarded_points = $1, is_correct = $2, graded_at = NOW(), updated_at = NOW()
            WHERE id = $3`,
          [awarded, isCorrect, q.answer_id]
        );
      }
    }

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
    const status = requiresReview ? "submitted" : "graded";
    await client.query(
      `UPDATE assessment_attempts
          SET status = $1, submitted_at = NOW(), score = $2, max_score = $3,
              percentage = $4, passed = CASE WHEN $5 THEN NULL ELSE $4 >= $6 END,
              graded_at = CASE WHEN $5 THEN NULL ELSE NOW() END, updated_at = NOW()
        WHERE id = $7`,
      [status, score, maxScore, percentage, requiresReview, Number(attempt.pass_mark), attemptId]
    );
    await client.query("COMMIT");
    return NextResponse.json({
      submitted: true,
      status,
      score,
      maxScore,
      percentage,
      pendingManualReview: requiresReview,
      message: requiresReview
        ? "Your objective answers have been graded. Written responses are awaiting instructor review."
        : "Your assessment has been graded."
    });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not submit this assessment." }, { status: 500 });
  } finally {
    client.release();
  }
}
