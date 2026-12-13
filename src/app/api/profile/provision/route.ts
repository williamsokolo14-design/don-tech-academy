import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const { data, error } = await auth.getSession();
  const user = data?.user;

  if (error || !user?.id || !user.email) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (user.emailVerified !== true) {
    return NextResponse.json(
      { error: "Please verify your email address before continuing." },
      { status: 403 }
    );
  }

  const fullName =
    typeof user.name === "string" && user.name.trim().length > 0
      ? user.name.trim().slice(0, 160)
      : user.email;

  try {
    const result = await db.query(
      `INSERT INTO profiles (auth_subject, email, full_name, role)
       VALUES ($1, $2, $3, 'student')
       ON CONFLICT (auth_subject)
       DO UPDATE SET
         email = EXCLUDED.email,
         full_name = CASE
           WHEN profiles.full_name = '' THEN EXCLUDED.full_name
           ELSE profiles.full_name
         END,
         updated_at = NOW()
       RETURNING id, role, is_active`,
      [user.id, user.email.toLowerCase(), fullName]
    );

    const profile = result.rows[0];
    if (!profile?.is_active) {
      return NextResponse.json({ error: "This account is disabled." }, { status: 403 });
    }

    return NextResponse.json({ profile: { id: profile.id, role: profile.role } });
  } catch {
    return NextResponse.json(
      { error: "Profile provisioning is unavailable. Please contact the academy." },
      { status: 503 }
    );
  }
}
