import { NextResponse } from "next/server";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { db } from "@/lib/db";
import { createStreamDirectUpload } from "@/lib/video/cloudflare-stream";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ lessonId: string }> };

export async function POST(request: Request, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { lessonId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(lessonId)) return NextResponse.json({ error: "Invalid lesson ID." }, { status: 400 });
  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const name = input && typeof input === "object" && "name" in input && typeof (input as {name?:unknown}).name === "string" ? (input as {name:string}).name.trim() : "";
  if (!name || name.length > 160) return NextResponse.json({ error: "A video name (1–160 characters) is required." }, { status: 400 });
  const lesson = await db.query("SELECT id, title FROM lessons WHERE id = $1 LIMIT 1", [lessonId]);
  if (!lesson.rowCount) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  try {
    const upload = await createStreamDirectUpload({ name });
    await db.query("UPDATE lessons SET video_asset_id = $1, updated_at = NOW() WHERE id = $2", [upload.uid, lessonId]);
    return NextResponse.json({ videoId: upload.uid, uploadUrl: upload.uploadUrl }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Video upload could not be initialized.";
    return NextResponse.json({ error: message }, { status: message.includes("not configured") ? 503 : 502 });
  }
}
