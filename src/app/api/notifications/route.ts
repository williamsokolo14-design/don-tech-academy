import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/authorization";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const result = await db.query(
      `SELECT id, title, body, category, href, read_at, created_at
         FROM notifications
        WHERE recipient_id = $1
        ORDER BY created_at DESC
        LIMIT 50`,
      [profile.id]
    );
    return NextResponse.json({ notifications: result.rows });
  } catch {
    return NextResponse.json({ error: "Notifications are temporarily unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const id = typeof body === "object" && body !== null && "id" in body
    ? (body as { id?: unknown }).id : null;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "A valid notification ID is required." }, { status: 400 });
  }

  try {
    const result = await db.query(
      `UPDATE notifications SET read_at = COALESCE(read_at, NOW())
        WHERE id = $1 AND recipient_id = $2
        RETURNING id, read_at`,
      [id, profile.id]
    );
    if (!result.rowCount) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    return NextResponse.json({ notification: result.rows[0] });
  } catch {
    return NextResponse.json({ error: "Could not update notification." }, { status: 503 });
  }
}
