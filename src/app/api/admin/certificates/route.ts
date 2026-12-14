import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT cert.id, cert.certificate_number, cert.verification_code,
            cert.student_name_snapshot, cert.course_title_snapshot,
            cert.issued_at, cert.revoked_at, p.email AS student_email
       FROM certificates cert
       JOIN profiles p ON p.id = cert.student_id
      ORDER BY cert.issued_at DESC
      LIMIT 250`
  );
  const drafts = await db.query(
    `SELECT d.id AS draft_id, d.enrolment_id, d.student_id, d.course_id,
            d.student_name_snapshot AS student_name,
            d.course_title_snapshot AS course_title, d.completed_at, d.created_at
       FROM certificate_drafts d
      WHERE d.status = 'pending'
      ORDER BY d.completed_at DESC
      LIMIT 250`
  );
  return NextResponse.json({ certificates: result.rows, pendingDrafts: drafts.rows });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const draftId = (body as Record<string, unknown>)?.draftId;
  if (typeof draftId !== "string" || !/^[0-9a-f-]{36}$/i.test(draftId)) {
    return NextResponse.json({ error: "A valid certificate draft ID is required." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const draftResult = await client.query(
      `SELECT d.id, d.enrolment_id, d.student_id, d.course_id,
              d.student_name_snapshot, d.course_title_snapshot, d.status,
              e.status AS enrolment_status
         FROM certificate_drafts d
         JOIN enrolments e ON e.id = d.enrolment_id
        WHERE d.id = $1
        FOR UPDATE OF d, e`,
      [draftId]
    );
    const draft = draftResult.rows[0];
    if (!draft) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Certificate draft not found." }, { status: 404 });
    }
    if (draft.status !== "pending" || draft.enrolment_status !== "completed") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Only pending drafts for completed courses can be approved." }, { status: 409 });
    }
    const existing = await client.query("SELECT id FROM certificates WHERE enrolment_id = $1", [draft.enrolment_id]);
    if (existing.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "A certificate has already been issued for this enrolment." }, { status: 409 });
    }

    const year = new Date().getUTCFullYear();
    const certificateNumber = `DTA-${year}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const verificationCode = randomBytes(24).toString("hex").toUpperCase();
    const created = await client.query(
      `INSERT INTO certificates
        (enrolment_id, student_id, course_id, certificate_number, verification_code,
         student_name_snapshot, course_title_snapshot, issued_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, certificate_number, verification_code, issued_at`,
      [draft.enrolment_id, draft.student_id, draft.course_id, certificateNumber, verificationCode,
       draft.student_name_snapshot, draft.course_title_snapshot, access.profile!.id]
    );
    await client.query(
      `UPDATE certificate_drafts
          SET status = 'issued', certificate_id = $1, updated_at = NOW()
        WHERE id = $2`,
      [created.rows[0].id, draftId]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
       VALUES ($1, 'certificate.issued', 'certificate', $2, $3::jsonb)`,
      [access.profile!.id, created.rows[0].id, JSON.stringify({ certificate_number: certificateNumber, enrolment_id: draft.enrolment_id, draft_id: draftId })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ certificate: created.rows[0] }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not approve and issue certificate." }, { status: 500 });
  } finally {
    client.release();
  }
}
