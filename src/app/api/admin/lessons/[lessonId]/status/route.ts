import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeCourseApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ lessonId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { lessonId } = await context.params;
  const ownership = await db.query(
    "SELECT m.course_id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE l.id = $1",
    [lessonId]
  );
  if (!ownership.rowCount) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const access = await authorizeCourseApi(ownership.rows[0].course_id);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const status = (body as Record<string, unknown>)?.status;
  if (!["draft", "published", "archived"].includes(String(status))) {
    return NextResponse.json({ error: "Invalid publication status." }, { status: 400 });
  }
  const result = await db.query(
    "UPDATE lessons SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status",
    [status, lessonId]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  return NextResponse.json({ lesson: result.rows[0] });
}
