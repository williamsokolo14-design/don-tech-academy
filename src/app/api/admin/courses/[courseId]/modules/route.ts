import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeCourseApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

type Context = { params: Promise<{ courseId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const { courseId } = await context.params;
  const access = await authorizeCourseApi(courseId);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT id, course_id, title, description, position, created_at
       FROM course_modules WHERE course_id = $1 ORDER BY position ASC`,
    [courseId]
  );
  return NextResponse.json({ modules: result.rows });
}

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { courseId } = await context.params;
  const access = await authorizeCourseApi(courseId);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const position = input.position !== undefined && input.position !== "" ? Number(input.position) : 0;
  if (title.length < 2 || title.length > 160 || description.length > 3000 || !Number.isInteger(position) || position < 0) {
    return NextResponse.json({ error: "Provide a valid module title, description, and position." }, { status: 400 });
  }
  const course = await db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
  if (!course.rowCount) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  try {
    const result = await db.query(
      `INSERT INTO course_modules (course_id, title, description, position)
       VALUES ($1, $2, $3, $4)
       RETURNING id, course_id, title, description, position`,
      [courseId, title, description, position]
    );
    return NextResponse.json({ module: result.rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "That module position is already occupied." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create module." }, { status: 500 });
  }
}
