import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ assessmentId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const { assessmentId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const status = (body as Record<string, unknown>)?.status;
  if (!["draft", "published", "archived"].includes(String(status))) {
    return NextResponse.json({ error: "Invalid publication status." }, { status: 400 });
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
    if (status === "published") {
      const questions = await client.query(
        "SELECT COUNT(*)::int AS count FROM assessment_questions WHERE assessment_id = $1",
        [assessmentId]
      );
      if (Number(questions.rows[0]?.count) < 1) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Add at least one question before publishing." }, { status: 409 });
      }
    }
    const updated = await client.query(
      "UPDATE assessments SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status",
      [status, assessmentId]
    );
    await client.query("COMMIT");
    return NextResponse.json({ assessment: updated.rows[0] });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not update assessment status." }, { status: 500 });
  } finally {
    client.release();
  }
}
