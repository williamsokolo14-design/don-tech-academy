import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string }> };

export async function PUT(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const questionId = input.questionId;
  const response = input.response;
  if (typeof questionId !== "string" || !/^[0-9a-f-]{36}$/i.test(questionId)) {
    return NextResponse.json({ error: "A valid question ID is required." }, { status: 400 });
  }
  if (typeof response === "string" && response.length > 10000) return NextResponse.json({ error: "Answer is too long." }, { status: 400 });
  if (Array.isArray(response) && (response.length > 50 || response.some(v => typeof v !== "string" || v.length > 36))) {
    return NextResponse.json({ error: "Invalid selected options." }, { status: 400 });
  }
  if (response !== null && typeof response !== "string" && !Array.isArray(response) && typeof response !== "boolean") {
    return NextResponse.json({ error: "Unsupported answer format." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const attemptResult = await client.query(
      `SELECT id, assessment_id, status, expires_at
         FROM assessment_attempts
        WHERE id = $1 AND student_id = $2
        FOR UPDATE`,
      [attemptId, access.profile!.id]
    );
    const attempt = attemptResult.rows[0];
    if (!attempt) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Attempt not found." }, { status: 404 }); }
    if (attempt.status !== "in_progress") { await client.query("ROLLBACK"); return NextResponse.json({ error: "This attempt is closed." }, { status: 409 }); }
    if (attempt.expires_at && new Date(attempt.expires_at).getTime() <= Date.now()) {
      await client.query("UPDATE assessment_attempts SET status = 'expired', updated_at = NOW() WHERE id = $1", [attemptId]);
      await client.query("COMMIT");
      return NextResponse.json({ error: "The assessment time has expired." }, { status: 410 });
    }

    const question = await client.query(
      "SELECT id FROM assessment_questions WHERE id = $1 AND assessment_id = $2",
      [questionId, attempt.assessment_id]
    );
    if (!question.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Question does not belong to this assessment." }, { status: 400 }); }

    if (Array.isArray(response)) {
      const optionIds = [...new Set(response as string[])];
      if (optionIds.length !== response.length) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Duplicate options are not allowed." }, { status: 400 }); }
      if (optionIds.length) {
        const valid = await client.query(
          "SELECT COUNT(*)::int AS count FROM assessment_options WHERE question_id = $1 AND id = ANY($2::uuid[])",
          [questionId, optionIds]
        );
        if (Number(valid.rows[0]?.count) !== optionIds.length) { await client.query("ROLLBACK"); return NextResponse.json({ error: "One or more selected options are invalid." }, { status: 400 }); }
      }
    } else if (typeof response === "string") {
      const type = await client.query("SELECT question_type FROM assessment_questions WHERE id = $1", [questionId]);
      if (["single_choice", "multiple_choice", "true_false"].includes(type.rows[0]?.question_type) && response !== "") {
        const valid = await client.query("SELECT 1 FROM assessment_options WHERE question_id = $1 AND id = $2", [questionId, response]);
        if (!valid.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Selected option is invalid." }, { status: 400 }); }
      }
    }

    await client.query(
      `INSERT INTO assessment_answers (attempt_id, question_id, response)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (attempt_id, question_id) DO UPDATE
         SET response = EXCLUDED.response, updated_at = NOW(),
             awarded_points = NULL, is_correct = NULL, graded_at = NULL, graded_by = NULL`,
      [attemptId, questionId, JSON.stringify(response)]
    );
    await client.query("COMMIT");
    return NextResponse.json({ saved: true });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not save this answer." }, { status: 500 });
  } finally {
    client.release();
  }
}
