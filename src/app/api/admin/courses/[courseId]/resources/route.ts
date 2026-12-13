import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeCourseApi } from "@/lib/auth/api-authorization";
import { createResourceObjectKey, createResourceUploadUrl } from "@/lib/storage/s3";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ courseId: string }> };

const allowedTypes = new Set([
  "application/pdf", "text/plain", "text/markdown", "text/csv", "application/zip",
  "image/png", "image/jpeg",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation"
]);

export async function GET(_request: NextRequest, context: Context) {
  const { courseId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
  const access = await authorizeCourseApi(courseId);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT r.id, r.title, r.description, r.file_name, r.content_type,
            r.file_size_bytes, r.is_preview, r.status, r.created_at,
            r.lesson_id, l.title AS lesson_title
       FROM course_resources r
       LEFT JOIN lessons l ON l.id = r.lesson_id
      WHERE r.course_id = $1
      ORDER BY r.created_at DESC
      LIMIT 200`,
    [courseId]
  );
  return NextResponse.json({ resources: result.rows });
}

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { courseId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
  const access = await authorizeCourseApi(courseId);
  if (access.response) return access.response;

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const fileName = typeof input.fileName === "string" ? input.fileName.trim() : "";
  const contentType = typeof input.contentType === "string" ? input.contentType.trim().toLowerCase() : "";
  const fileSizeBytes = Number(input.fileSizeBytes);
  const lessonId = input.lessonId === undefined || input.lessonId === "" ? null : input.lessonId;
  const isPreview = input.isPreview === true;

  if (title.length < 2 || title.length > 180 || description.length > 2000 ||
      fileName.length < 1 || fileName.length > 255 ||
      !allowedTypes.has(contentType) ||
      !Number.isInteger(fileSizeBytes) || fileSizeBytes < 1 || fileSizeBytes > 52428800 ||
      (lessonId !== null && (typeof lessonId !== "string" || !/^[0-9a-f-]{36}$/i.test(lessonId)))) {
    return NextResponse.json({ error: "Invalid resource details. Files must be supported documents up to 50 MB." }, { status: 400 });
  }

  if (lessonId) {
    const lesson = await db.query(
      `SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id
        WHERE l.id = $1 AND m.course_id = $2`,
      [lessonId, courseId]
    );
    if (!lesson.rowCount) return NextResponse.json({ error: "Selected lesson does not belong to this course." }, { status: 400 });
  }

  try {
    const objectKey = createResourceObjectKey(courseId, fileName);
    const upload = await createResourceUploadUrl({ objectKey, contentType });
    const saved = await db.query(
      `INSERT INTO course_resources
         (course_id, lesson_id, title, description, file_name, content_type,
          file_size_bytes, object_key, is_preview, status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending_upload',$10)
       RETURNING id, title, file_name, file_size_bytes, status`,
      [courseId, lessonId, title, description, fileName, contentType, fileSizeBytes, objectKey, isPreview, access.profile!.id]
    );
    return NextResponse.json({
      resource: saved.rows[0],
      uploadUrl: upload.uploadUrl,
      uploadHeaders: upload.headers
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Storage upload could not be prepared.";
    return NextResponse.json({ error: message.includes("not configured") ? message : "Resource upload could not be prepared." }, { status: 503 });
  }
}
