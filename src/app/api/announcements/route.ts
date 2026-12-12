import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/authorization";
import { db } from "@/lib/db";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const audience = profile.role === "student" ? ["all", "students"] : profile.role === "instructor" ? ["all", "instructors"] : ["all", "students", "instructors"];
  try {
    const result = await db.query(
      `SELECT id, title, body, audience, published_at
         FROM announcements
        WHERE status = 'published' AND audience = ANY($1::announcement_audience[])
        ORDER BY published_at DESC
        LIMIT 50`,
      [audience]
    );
    return NextResponse.json({ announcements: result.rows });
  } catch {
    return NextResponse.json({ error: "Announcements are temporarily unavailable." }, { status: 503 });
  }
}
