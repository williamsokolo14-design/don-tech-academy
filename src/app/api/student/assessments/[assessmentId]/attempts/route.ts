import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ assessmentId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;

  const { assessmentId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(assessmentId)) {
    return NextResponse.json({ error: "Invalid assessment ID." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const assessmentResult = await client.query(
      `SELECT id, course_id, duration_minutes, attempts_allowed
         FROM assessments
        WHERE id = $1 AND status = 'published'
          AND (available_from IS NULL OR available_from <= NOW())
          AND (available_until IS NULL OR available_until > NOW())
        FOR UPDATE`,
      [assessmentId]
    );
    const assessment = assessmentResult.rows[0];
    if (!assessment) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Assessment is unavailable." }, { status: 404 });
    }

    const enrolment = await client.query(
      `SELECT 1 FROM enrolments
        WHERE student_id = $1 AND course_id = $2
          AND status IN ('active', 'completed')
        LIMIT 1`,
      [access.profile!.id, assessment.course_id]
    );
    if (!enrolment.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "An active course enrolment is required." }, { status: 403 });
    }

    await client.query(
      `UPDATE assessment_attempts
          SET status = 'expired', updated_at = NOW()
        WHERE assessment_id = $1 AND student_id = $2
          AND status = 'in_progress' AND expires_at <= NOW()`,
      [assessmentId, access.profile!.id]
    );

    const activeAttempt = await client.query(
      `SELECT id, attempt_number, started_at, expires_at
         FROM assessment_attempts
        WHERE assessment_id = $1 AND student_id = $2 AND status = 'in_progress'
        ORDER BY attempt_number DESC LIMIT 1`,
      [assessmentId, access.profile!.id]
    );
    if (activeAttempt.rowCount) {
      await client.query("COMMIT");
      return NextResponse.json({ attempt: activeAttempt.rows[0], resumed: true });
    }

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS used
         FROM assessment_attempts
        WHERE assessment_id = $1 AND student_id = $2`,
      [assessmentId, access.profile!.id]
    );
    const used = Number(countResult.rows[0]?.used ?? 0);
    if (used >= Number(assessment.attempts_allowed)) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "You have used all permitted attempts." }, { status: 409 });
    }

    const attemptResult = await client.query(
      `INSERT INTO assessment_attempts
         (assessment_id, student_id, attempt_number, expires_at)
       VALUES (
         $1, $2, $3,
         CASE WHEN $4::int IS NULL THEN NULL
              ELSE NOW() + ($4::int * INTERVAL '1 minute') END
       )
       RETURNING id, attempt_number, started_at, expires_at, status`,
      [assessmentId, access.profile!.id, used + 1, assessment.duration_minutes]
    );

    await client.query("COMMIT");
    return NextResponse.json({ attempt: attemptResult.rows[0], resumed: false }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not start the assessment attempt." }, { status: 500 });
  } finally {
    client.release();
  }
}
