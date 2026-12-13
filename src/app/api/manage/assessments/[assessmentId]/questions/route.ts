import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ assessmentId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { assessmentId } = await context.params;
  const isAdmin = access.profile!.role === "super_admin";
  const assessment = await db.query(
    `SELECT a.id FROM assessments a
      WHERE a.id = $1 AND (
        $2::boolean OR EXISTS (
          SELECT 1 FROM course_instructors ci
           WHERE ci.course_id = a.course_id AND ci.instructor_id = $3
        )
      )`,
    [assessmentId, isAdmin, access.profile!.id]
  );
  if (!assessment.rowCount) return NextResponse.json({ error: "Assessment not found or not assigned to you." }, { status: 404 });

  const questions = await db.query(
    `SELECT q.id, q.question_type, q.prompt, q.points, q.explanation, q.position,
            COALESCE((SELECT json_agg(json_build_object(
              'id', o.id, 'text', o.option_text, 'isCorrect', o.is_correct, 'position', o.position
            ) ORDER BY o.position) FROM assessment_options o WHERE o.question_id = q.id), '[]'::json) AS options
       FROM assessment_questions q
      WHERE q.assessment_id = $1 ORDER BY q.position`,
    [assessmentId]
  );
  return NextResponse.json({ questions: questions.rows });
}

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { assessmentId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const type = input.questionType;
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  const explanation = typeof input.explanation === "string" ? input.explanation.trim() : "";
  const points = input.points === undefined ? 1 : Number(input.points);
  const position = input.position === undefined || input.position === "" ? null : Number(input.position);
  const options = Array.isArray(input.options) ? input.options as unknown[] : [];
  if (!["single_choice", "multiple_choice", "true_false", "short_answer", "essay"].includes(String(type)) ||
      prompt.length < 1 || prompt.length > 10000 || explanation.length > 5000 ||
      !Number.isFinite(points) || points <= 0 || points > 10000 ||
      (position !== null && (!Number.isInteger(position) || position < 0)) || options.length > 20) {
    return NextResponse.json({ error: "Question details are invalid." }, { status: 400 });
  }
  const objective = ["single_choice", "multiple_choice", "true_false"].includes(String(type));
  const normalized = options.map((raw) => {
    const item = raw as Record<string, unknown>;
    return {
      text: typeof item.text === "string" ? item.text.trim() : "",
      correct: item.isCorrect === true
    };
  });
  if (objective && (normalized.length < 2 || normalized.some(o => !o.text || o.text.length > 2000))) {
    return NextResponse.json({ error: "Objective questions require at least two valid options." }, { status: 400 });
  }
  if (type === "true_false" && normalized.length !== 2) {
    return NextResponse.json({ error: "True/false questions must have exactly two options." }, { status: 400 });
  }
  const correctCount = normalized.filter(o => o.correct).length;
  if ((type === "single_choice" || type === "true_false") && correctCount !== 1) {
    return NextResponse.json({ error: "Select exactly one correct option." }, { status: 400 });
  }
  if (type === "multiple_choice" && correctCount < 1) {
    return NextResponse.json({ error: "Select at least one correct option." }, { status: 400 });
  }
  if (!objective && options.length > 0) {
    return NextResponse.json({ error: "Written questions cannot have choice options." }, { status: 400 });
  }

  const isAdmin = access.profile!.role === "super_admin";
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const owned = await client.query(
      `SELECT a.id, a.status FROM assessments a
        WHERE a.id = $1 AND (
          $2::boolean OR EXISTS (
            SELECT 1 FROM course_instructors ci
             WHERE ci.course_id = a.course_id AND ci.instructor_id = $3
          )
        )
        FOR UPDATE`,
      [assessmentId, isAdmin, access.profile!.id]
    );
    if (!owned.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Assessment not found or not assigned to you." }, { status: 404 });
    }
    if (owned.rows[0].status !== "draft") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Unpublish the assessment before changing its questions." }, { status: 409 });
    }
    const inserted = await client.query(
      `INSERT INTO assessment_questions (assessment_id, question_type, prompt, points, explanation, position)
       VALUES ($1,$2,$3,$4,$5,COALESCE($6::integer, (SELECT COALESCE(MAX(position) + 1, 0) FROM assessment_questions WHERE assessment_id = $1)))
       RETURNING id, assessment_id, question_type, prompt, points, explanation, position`,
      [assessmentId, type, prompt, points, explanation, position]
    );
    const question = inserted.rows[0];
    for (let index = 0; index < normalized.length; index++) {
      const option = normalized[index];
      await client.query(
        `INSERT INTO assessment_options (question_id, option_text, is_correct, position)
         VALUES ($1,$2,$3,$4)`,
        [question.id, option.text, option.correct, index]
      );
    }
    await client.query("COMMIT");
    return NextResponse.json({ question: { ...question, options: normalized } }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if ((error as { code?: string }).code === "23505") return NextResponse.json({ error: "That question position is already used." }, { status: 409 });
    return NextResponse.json({ error: "Could not save the question." }, { status: 500 });
  } finally {
    client.release();
  }
}
