import { NextResponse } from "next/server";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { profile, response } = await authorizeApi(["super_admin"]);
  if (response || !profile) return response;

  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!input || typeof input !== "object") return NextResponse.json({ error: "Invalid announcement." }, { status: 400 });

  const data = input as Record<string, unknown>;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";
  const audience = data.audience;
  if (title.length < 3 || title.length > 180 || body.length < 1 || body.length > 12000 ||
      !["all", "students", "instructors"].includes(String(audience))) {
    return NextResponse.json({ error: "Provide a valid title, message, and audience." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const announcement = await client.query(
      `INSERT INTO announcements (title, body, audience, status, published_at, created_by)
       VALUES ($1, $2, $3::announcement_audience, 'published', NOW(), $4)
       RETURNING id, title, body, audience, published_at`,
      [title, body, audience, profile.id]
    );
    const audienceRole = audience === "all" ? null : audience === "students" ? "student" : "instructor";
    const result = await client.query(
      `INSERT INTO notifications (recipient_id, title, body, category, href)
       SELECT id, $1, LEFT($2, 4000), 'announcement', '/announcements'
         FROM profiles
        WHERE is_active = TRUE
          AND ($3::academy_role IS NULL OR role = $3::academy_role)
       RETURNING id`,
      [title, body, audienceRole]
    );
    await client.query("COMMIT");
    return NextResponse.json({ announcement: announcement.rows[0], notifications_created: result.rowCount }, { status: 201 });
  } catch {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Announcement could not be published. Check that migration 006 has been applied." }, { status: 503 });
  } finally {
    client.release();
  }
}
