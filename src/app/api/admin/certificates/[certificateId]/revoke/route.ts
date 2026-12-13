import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";
type Context = { params: Promise<{ certificateId: string }> };

export async function POST(request: NextRequest, context: Context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { certificateId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(certificateId)) return NextResponse.json({ error: "Invalid certificate ID." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const reason = typeof (body as Record<string, unknown>)?.reason === "string" ? (body as Record<string, string>).reason.trim() : "";
  if (reason.length < 8 || reason.length > 1000) {
    return NextResponse.json({ error: "Provide a revocation reason between 8 and 1,000 characters." }, { status: 400 });
  }
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT id, certificate_number, revoked_at, revocation_reason FROM certificates WHERE id = $1 FOR UPDATE",
      [certificateId]
    );
    const cert = current.rows[0];
    if (!cert) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Certificate not found." }, { status: 404 }); }
    if (cert.revoked_at) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Certificate has already been revoked." }, { status: 409 }); }
    await client.query(
      "UPDATE certificates SET revoked_at = NOW(), revoked_by = $1, revocation_reason = $2 WHERE id = $3",
      [access.profile!.id, reason, certificateId]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, before_data, after_data, reason)
       VALUES ($1, 'certificate.revoked', 'certificate', $2, $3::jsonb, $4::jsonb, $5)`,
      [access.profile!.id, certificateId,
       JSON.stringify({ revoked_at: null }),
       JSON.stringify({ certificate_number: cert.certificate_number, revoked: true }),
       reason]
    );
    await client.query("COMMIT");
    return NextResponse.json({ revoked: true, certificateId });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not revoke certificate." }, { status: 500 });
  } finally {
    client.release();
  }
}
