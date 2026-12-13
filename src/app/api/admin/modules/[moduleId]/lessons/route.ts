import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeCourseApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

type Context = { params: Promise<{ moduleId: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const { moduleId } = await context.params;
  const moduleAccess = await db.query("SELECT course_id FROM course_modules WHERE id = $1", [moduleId]);
  if (!moduleAccess.rowCount) return NextResponse.json({ error: "Module not found." }, { status: 404 });
  const access = await authorizeCourseApi(moduleAccess.rows[0].course_id);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT id, module_id, title, summary, duration_seconds, is_preview, position, status
       FROM lessons WHERE module_id = $1 ORDER BY position ASC`,
    [moduleId]
  );
  return NextResponse.json({ lessons: result.rows });
}

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { moduleId } = await context.params;
  const moduleAccess = await db.query("SELECT course_id FROM course_modules WHERE id = $1", [moduleId]);
  if (!moduleAccess.rowCount) return NextResponse.json({ error: "Module not found." }, { status: 404 });
  const access = await authorizeCourseApi(moduleAccess.rows[0].course_id);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const content = typeof input.contentMarkdown === "string" ? input.contentMarkdown : "";
  const videoAssetId = typeof input.videoAssetId === "string" ? input.videoAssetId.trim() : null;
  const duration = input.durationSeconds !== undefined && input.durationSeconds !== "" ? Number(input.durationSeconds) : null;
  const position = input.position !== undefined && input.position !== "" ? Number(input.position) : 0;
  const isPreview = input.isPreview === true || input.isPreview === "true";
  if (title.length < 2 || title.length > 160 || summary.length > 1000 || content.length > 50000 || (duration !== null && (!Number.isInteger(duration) || duration < 0)) || !Number.isInteger(position) || position < 0 || (videoAssetId && videoAssetId.length > 255)) {
    return NextResponse.json({ error: "Lesson details are invalid or exceed allowed limits." }, { status: 400 });
  }
  const moduleResult = await db.query("SELECT id FROM course_modules WHERE id = $1", [moduleId]);
  if (!moduleResult.rowCount) return NextResponse.json({ error: "Module not found." }, { status: 404 });
  try {
    const result = await db.query(
      `INSERT INTO lessons (module_id, title, summary, content_markdown, video_asset_id, duration_seconds, is_preview, position, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft')
       RETURNING id, module_id, title, summary, duration_seconds, is_preview, position, status`,
      [moduleId, title, summary, content, videoAssetId, duration, isPreview, position]
    );
    return NextResponse.json({ lesson: result.rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "That lesson position is already occupied." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create lesson." }, { status: 500 });
  }
}
