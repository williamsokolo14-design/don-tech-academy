import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT e.id, e.status, e.enrolled_at, e.completed_at,
            c.id AS course_id, c.title, c.slug, c.summary,
            COUNT(DISTINCT l.id)::int AS total_lessons,
            COUNT(DISTINCT lp.lesson_id) FILTER (WHERE lp.completed_at IS NOT NULL)::int AS completed_lessons
       FROM enrolments e
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN course_modules m ON m.course_id = c.id
       LEFT JOIN lessons l ON l.module_id = m.id AND l.status = 'published'
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = e.student_id
      WHERE e.student_id = $1
      GROUP BY e.id, c.id
      ORDER BY e.created_at DESC`,
    [access.profile!.id]
  );
  return NextResponse.json({ enrolments: result.rows });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["student"]);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const courseId = (body as Record<string, unknown>)?.courseId;
  if (typeof courseId !== "string" || !/^[0-9a-f-]{36}$/i.test(courseId)) {
    return NextResponse.json({ error: "A valid course ID is required." }, { status: 400 });
  }
  const course = await db.query("SELECT id, price_kobo FROM courses WHERE id = $1 AND status = 'published'", [courseId]);
  if (!course.rowCount) return NextResponse.json({ error: "Published course not found." }, { status: 404 });
  if (Number(course.rows[0].price_kobo) > 0) {
    return NextResponse.json({ error: "This course requires payment. Use the Pay and enrol checkout." }, { status: 402 });
  }
  try {
    const result = await db.query(
      `INSERT INTO enrolments (student_id, course_id, status)
       VALUES ($1, $2, 'pending')
       ON CONFLICT (student_id, course_id) DO UPDATE
         SET status = CASE WHEN enrolments.status = 'cancelled' THEN 'pending'::enrolment_status ELSE enrolments.status END,
             updated_at = NOW()
       RETURNING id, status, course_id`,
      [access.profile!.id, courseId]
    );
    return NextResponse.json({ enrolment: result.rows[0], message: "Enrolment request recorded. Access is granted only after approval or verified payment." }, { status: 202 });
  } catch {
    return NextResponse.json({ error: "Could not submit enrolment request." }, { status: 500 });
  }
}
