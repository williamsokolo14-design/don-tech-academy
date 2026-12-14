import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ attemptId: string }> };

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { attemptId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) {
    return NextResponse.json({ error: "Invalid attempt ID." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const target = await client.query(
      `SELECT id, status, approved_at, assessment_id, student_id
         FROM assessment_attempts WHERE id = $1 FOR UPDATE`,
      [attemptId]
    );
    const attempt = target.rows[0];
    if (!attempt) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Assessment attempt not found." }, { status: 404 });
    }
    if (attempt.status !== "graded") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Only fully graded assessment attempts can be approved." }, { status: 409 });
    }
    if (attempt.approved_at) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "This result has already been approved." }, { status: 409 });
    }

    const approved = await client.query(
      `UPDATE assessment_attempts
          SET approved_at = NOW(), approved_by = $1, updated_at = NOW()
        WHERE id = $2 AND approved_at IS NULL
        RETURNING approved_at`,
      [access.profile!.id, attemptId]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
       VALUES ($1, 'assessment.result.approved', 'assessment_attempt', $2, $3::jsonb)`,
      [access.profile!.id, attemptId, JSON.stringify({ assessment_id: attempt.assessment_id, student_id: attempt.student_id })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ approved: true, approvedAt: approved.rows[0].approved_at });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not approve assessment result." }, { status: 500 });
  } finally {
    client.release();
  }
}
