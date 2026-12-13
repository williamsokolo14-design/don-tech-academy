import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ courseId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { courseId } = await context.params;
  const result = await db.query(
    `SELECT p.id, p.full_name, p.email, p.is_active, ci.assigned_at
       FROM course_instructors ci
       JOIN profiles p ON p.id = ci.instructor_id
      WHERE ci.course_id = $1
      ORDER BY p.full_name`,
    [courseId]
  );
  return NextResponse.json({ instructors: result.rows });
}

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { courseId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const email = typeof (body as Record<string, unknown>)?.email === "string"
    ? String((body as Record<string, unknown>).email).trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
    return NextResponse.json({ error: "Enter a valid instructor email address." }, { status: 400 });
  }
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const course = await client.query("SELECT id FROM courses WHERE id = $1", [courseId]);
    if (!course.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Course not found." }, { status: 404 }); }
    const profile = await client.query(
      "SELECT id, full_name, email, role, is_active FROM profiles WHERE lower(email) = $1 FOR UPDATE",
      [email]
    );
    const instructor = profile.rows[0];
    if (!instructor || instructor.role !== "instructor" || !instructor.is_active) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "An active instructor account with that email was not found. Assign the instructor role first." }, { status: 404 });
    }
    await client.query(
      "INSERT INTO course_instructors (course_id, instructor_id, assigned_by) VALUES ($1,$2,$3) ON CONFLICT (course_id, instructor_id) DO NOTHING",
      [courseId, instructor.id, access.profile!.id]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
       VALUES ($1, 'course.instructor_assigned', 'course', $2, $3::jsonb)`,
      [access.profile!.id, courseId, JSON.stringify({ instructor_id: instructor.id, email })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ instructor: { id: instructor.id, full_name: instructor.full_name, email: instructor.email } }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not assign instructor." }, { status: 500 });
  } finally { client.release(); }
}

export async function DELETE(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { courseId } = await context.params;
  const instructorId = request.nextUrl.searchParams.get("instructorId") || "";
  if (!/^[0-9a-f-]{36}$/i.test(courseId) || !/^[0-9a-f-]{36}$/i.test(instructorId)) {
    return NextResponse.json({ error: "Invalid course or instructor ID." }, { status: 400 });
  }
  const result = await db.query(
    "DELETE FROM course_instructors WHERE course_id = $1 AND instructor_id = $2 RETURNING instructor_id",
    [courseId, instructorId]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Instructor assignment not found." }, { status: 404 });
  await db.query(
    `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
     VALUES ($1, 'course.instructor_removed', 'course', $2, $3::jsonb)`,
    [access.profile!.id, courseId, JSON.stringify({ instructor_id: instructorId })]
  );
  return NextResponse.json({ removed: true });
}
