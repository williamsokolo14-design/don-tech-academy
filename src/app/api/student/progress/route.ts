import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const lessonId = input.lessonId;
  const position = input.lastPositionSeconds === undefined ? 0 : Number(input.lastPositionSeconds);
  const completed = input.completed === true;
  if (typeof lessonId !== "string" || !/^[0-9a-f-]{36}$/i.test(lessonId) || !Number.isInteger(position) || position < 0 || position > 86400) {
    return NextResponse.json({ error: "Invalid lesson progress details." }, { status: 400 });
  }
  const permitted = await db.query(
    `SELECT l.id
       FROM lessons l
       JOIN course_modules m ON m.id = l.module_id
       JOIN enrolments e ON e.course_id = m.course_id
      WHERE l.id = $1 AND l.status = 'published'
        AND e.student_id = $2 AND e.status IN ('active', 'completed')
      LIMIT 1`,
    [lessonId, access.profile!.id]
  );
  if (!permitted.rowCount) return NextResponse.json({ error: "Active enrolment is required to record progress." }, { status: 403 });
  const result = await db.query(
    `INSERT INTO lesson_progress (student_id, lesson_id, last_position_seconds, completed_at)
     VALUES ($1, $2, $3, CASE WHEN $4 THEN NOW() ELSE NULL END)
     ON CONFLICT (student_id, lesson_id) DO UPDATE
       SET last_position_seconds = GREATEST(lesson_progress.last_position_seconds, EXCLUDED.last_position_seconds),
           completed_at = CASE WHEN $4 THEN COALESCE(lesson_progress.completed_at, NOW()) ELSE lesson_progress.completed_at END,
           updated_at = NOW()
     RETURNING lesson_id, last_position_seconds, completed_at, updated_at`,
    [access.profile!.id, lessonId, position, completed]
  );
  if (completed) {
    await db.query(
      `UPDATE enrolments e
          SET status = 'completed', completed_at = COALESCE(e.completed_at, NOW()), updated_at = NOW()
        WHERE e.student_id = $1
          AND e.status = 'active'
          AND EXISTS (
            SELECT 1 FROM courses c
             WHERE c.id = e.course_id
               AND EXISTS (
                 SELECT 1 FROM course_modules m
                 JOIN lessons l ON l.module_id = m.id
                  WHERE m.course_id = c.id AND l.status = 'published'
               )
          )
          AND NOT EXISTS (
            SELECT 1 FROM course_modules m
            JOIN lessons l ON l.module_id = m.id
             WHERE m.course_id = e.course_id AND l.status = 'published'
               AND NOT EXISTS (
                 SELECT 1 FROM lesson_progress lp
                  WHERE lp.lesson_id = l.id AND lp.student_id = e.student_id
                    AND lp.completed_at IS NOT NULL
               )
          )`,
      [access.profile!.id]
    );
  }
  return NextResponse.json({ progress: result.rows[0] });
}
