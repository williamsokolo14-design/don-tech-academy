import { NextResponse } from "next/server";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { db } from "@/lib/db";

export const runtime = "nodejs";
type Context = { params: Promise<{ lessonId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { lessonId } = await context.params;
  const result = await db.query("SELECT id, video_asset_id, title FROM lessons WHERE id = $1 LIMIT 1", [lessonId]);
  if (!result.rowCount) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  return NextResponse.json({ lesson: result.rows[0] });
}
