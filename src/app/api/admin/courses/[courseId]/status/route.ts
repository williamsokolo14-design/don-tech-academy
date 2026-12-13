import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ courseId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { courseId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const status = (body as Record<string, unknown>)?.status;
  if (!["draft", "published", "archived"].includes(String(status))) {
    return NextResponse.json({ error: "Invalid publication status." }, { status: 400 });
  }
  const result = await db.query(
    "UPDATE courses SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status",
    [status, courseId]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  return NextResponse.json({ course: result.rows[0] });
}
