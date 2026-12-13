import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT a.id, a.course_id, a.module_id, a.title, a.kind, a.status,
            a.duration_minutes, a.attempts_allowed, a.pass_mark, a.created_at,
            c.title AS course_title,
            (SELECT COUNT(*)::int FROM assessment_questions q WHERE q.assessment_id = a.id) AS question_count
       FROM assessments a
       JOIN courses c ON c.id = a.course_id
      WHERE $1::boolean OR EXISTS (
        SELECT 1 FROM course_instructors ci
         WHERE ci.course_id = a.course_id AND ci.instructor_id = $2
      )
      ORDER BY a.created_at DESC
      LIMIT 300`,
    [isAdmin, access.profile!.id]
  );
  return NextResponse.json({ assessments: result.rows });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const courseId = input.courseId;
  const moduleId = input.moduleId === "" ? null : input.moduleId ?? null;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const instructions = typeof input.instructions === "string" ? input.instructions.trim() : "";
  const kind = input.kind ?? "quiz";
  const duration = input.durationMinutes === "" || input.durationMinutes === undefined ? null : Number(input.durationMinutes);
  const attempts = input.attemptsAllowed === undefined ? 1 : Number(input.attemptsAllowed);
  const passMark = input.passMark === undefined ? 50 : Number(input.passMark);
  const from = input.availableFrom ? new Date(String(input.availableFrom)) : null;
  const until = input.availableUntil ? new Date(String(input.availableUntil)) : null;
  if (typeof courseId !== "string" || !/^[0-9a-f-]{36}$/i.test(courseId) ||
      (moduleId !== null && (typeof moduleId !== "string" || !/^[0-9a-f-]{36}$/i.test(moduleId))) ||
      title.length < 3 || title.length > 180 || instructions.length > 10000 ||
      !["quiz", "exam", "assignment"].includes(String(kind)) ||
      (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 600)) ||
      !Number.isInteger(attempts) || attempts < 1 || attempts > 20 ||
      !Number.isFinite(passMark) || passMark < 0 || passMark > 100 ||
      (from && Number.isNaN(from.getTime())) || (until && Number.isNaN(until.getTime())) ||
      (from && until && until <= from)) {
    return NextResponse.json({ error: "Assessment details are invalid." }, { status: 400 });
  }

  const isAdmin = access.profile!.role === "super_admin";
  const course = await db.query(
    `SELECT c.id FROM courses c
      WHERE c.id = $1 AND (
        $2::boolean OR EXISTS (
          SELECT 1 FROM course_instructors ci
           WHERE ci.course_id = c.id AND ci.instructor_id = $3
        )
      )`,
    [courseId, isAdmin, access.profile!.id]
  );
  if (!course.rowCount) return NextResponse.json({ error: "Course not found or not assigned to you." }, { status: 403 });
  if (moduleId) {
    const moduleResult = await db.query("SELECT id FROM course_modules WHERE id = $1 AND course_id = $2", [moduleId, courseId]);
    if (!moduleResult.rowCount) return NextResponse.json({ error: "Selected module does not belong to this course." }, { status: 400 });
  }

  const result = await db.query(
    `INSERT INTO assessments
       (course_id, module_id, title, instructions, kind, duration_minutes,
        attempts_allowed, pass_mark, available_from, available_until, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id, course_id, module_id, title, kind, status, duration_minutes,
               attempts_allowed, pass_mark, available_from, available_until`,
    [courseId, moduleId, title, instructions, kind, duration, attempts, passMark, from, until, access.profile!.id]
  );
  return NextResponse.json({ assessment: result.rows[0] }, { status: 201 });
}
