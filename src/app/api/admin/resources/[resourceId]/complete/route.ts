import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeCourseApi } from "@/lib/auth/api-authorization";
import { verifyResourceObject } from "@/lib/storage/s3";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ resourceId: string }> };

export async function POST(_request: Request, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { resourceId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(resourceId)) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }
  const resourceResult = await db.query(
    `SELECT id, course_id, object_key, file_size_bytes, content_type, status
       FROM course_resources WHERE id = $1 LIMIT 1`,
    [resourceId]
  );
  const resource = resourceResult.rows[0];
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  const access = await authorizeCourseApi(resource.course_id);
  if (access.response) return access.response;
  if (resource.status === "ready") return NextResponse.json({ ready: true });
  if (resource.status !== "pending_upload") {
    return NextResponse.json({ error: "This resource is not awaiting upload." }, { status: 409 });
  }

  try {
    await verifyResourceObject(resource.object_key, Number(resource.file_size_bytes), resource.content_type);
    const updated = await db.query(
      `UPDATE course_resources SET status = 'ready', updated_at = NOW()
        WHERE id = $1 AND status = 'pending_upload'
        RETURNING id, status`,
      [resourceId]
    );
    if (!updated.rowCount) return NextResponse.json({ error: "Resource state changed; refresh and try again." }, { status: 409 });
    return NextResponse.json({ ready: true, resource: updated.rows[0] });
  } catch {
    return NextResponse.json({ error: "The uploaded file could not be verified in storage. Please retry the upload." }, { status: 409 });
  }
}
