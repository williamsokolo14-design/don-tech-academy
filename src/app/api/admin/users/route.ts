import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT id, email, full_name, role, is_active, created_at
       FROM profiles
      ORDER BY created_at DESC
      LIMIT 500`
  );
  return NextResponse.json({ users: result.rows });
}

export async function PATCH(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const profileId = input.profileId;
  const role = input.role;
  const isActive = input.isActive;

  if (typeof profileId !== "string" || !/^[0-9a-f-]{36}$/i.test(profileId) ||
      (role !== undefined && !["student", "instructor"].includes(String(role))) ||
      (isActive !== undefined && typeof isActive !== "boolean") ||
      (role === undefined && isActive === undefined)) {
    return NextResponse.json({ error: "Provide a valid user ID and a supported role or active status." }, { status: 400 });
  }
  if (profileId === access.profile!.id) {
    return NextResponse.json({ error: "You cannot change your own role or account status here." }, { status: 409 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const targetResult = await client.query(
      "SELECT id, email, full_name, role, is_active FROM profiles WHERE id = $1 FOR UPDATE",
      [profileId]
    );
    const target = targetResult.rows[0];
    if (!target) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (target.role === "super_admin" && (role !== undefined || isActive === false)) {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('don_tech_academy_super_admin_guard'))");
      const count = await client.query(
        "SELECT COUNT(*)::int AS total FROM profiles WHERE role = 'super_admin' AND is_active = TRUE"
      );
      if (Number(count.rows[0].total) <= 1) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "The last active super-admin cannot be demoted or deactivated." }, { status: 409 });
      }
    }

    const nextRole: string = role === undefined ? String(target.role) : String(role);
    const nextActive: boolean = isActive === undefined ? Boolean(target.is_active) : isActive as boolean;
    const updated = await client.query(
      `UPDATE profiles SET role = $1, is_active = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING id, email, full_name, role, is_active, created_at`,
      [nextRole, nextActive, profileId]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, before_data, after_data, reason)
       VALUES ($1, 'profile.admin_update', 'profile', $2, $3::jsonb, $4::jsonb, 'Super-admin action via user administration screen')`,
      [access.profile!.id, profileId,
        JSON.stringify({ role: target.role, is_active: target.is_active }),
        JSON.stringify({ role: nextRole, is_active: nextActive })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ user: updated.rows[0] });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not update this account." }, { status: 500 });
  } finally {
    client.release();
  }
}
