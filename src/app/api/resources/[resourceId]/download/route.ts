import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth/authorization";
import { createResourceDownloadUrl } from "@/lib/storage/s3";

export const runtime = "nodejs";
type Context = { params: Promise<{ resourceId: string }> };

export async function GET(_request: Request, context: Context) {
  const { resourceId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(resourceId)) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  const result = await db.query(
    `SELECT r.id, r.object_key, r.file_name, r.content_type, r.is_preview,
            r.status AS resource_status, c.status AS course_status,
            l.status AS lesson_status
       FROM course_resources r
       JOIN courses c ON c.id = r.course_id
       LEFT JOIN lessons l ON l.id = r.lesson_id
      WHERE r.id = $1 LIMIT 1`,
    [resourceId]
  );
  const resource = result.rows[0];
  if (!resource || resource.course_status !== "published" ||
      resource.resource_status !== "ready" ||
      (resource.lesson_status !== null && resource.lesson_status !== "published")) {
    return NextResponse.json({ error: "Resource not found or unavailable." }, { status: 404 });
  }

  if (!resource.is_preview) {
    const profile = await getCurrentProfile();
    if (!profile) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (profile.role !== "super_admin") {
      const enrolment = await db.query(
        "SELECT 1 FROM enrolments WHERE student_id = $1 AND course_id = (SELECT course_id FROM course_resources WHERE id = $2) AND status IN ('active','completed') LIMIT 1",
        [profile.id, resourceId]
      );
      if (!enrolment.rowCount) return NextResponse.json({ error: "An active course enrolment is required." }, { status: 403 });
    }
  }

  try {
    const url = await createResourceDownloadUrl(resource.object_key, resource.file_name, resource.content_type);
    return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return NextResponse.json({ error: "The download service is temporarily unavailable." }, { status: 503 });
  }
}
