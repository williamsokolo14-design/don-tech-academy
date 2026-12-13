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
  const eligible = await db.query(
    `SELECT e.id AS enrolment_id, p.full_name AS student_name, p.email AS student_email,
            c.title AS course_title, e.completed_at
       FROM enrolments e
       JOIN profiles p ON p.id = e.student_id
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN certificates cert ON cert.enrolment_id = e.id
      WHERE e.status = 'completed' AND cert.id IS NULL
      ORDER BY e.completed_at DESC NULLS LAST
      LIMIT 250`
  );
  return NextResponse.json({ certificates: result.rows, eligibleEnrolments: eligible.rows });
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
  const enrolmentId = (body as Record<string, unknown>)?.enrolmentId;
  if (typeof enrolmentId !== "string" || !/^[0-9a-f-]{36}$/i.test(enrolmentId)) {
    return NextResponse.json({ error: "A valid completed enrolment ID is required." }, { status: 400 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const enrolment = await client.query(
      `SELECT e.id, e.student_id, e.course_id, e.status,
              p.full_name, c.title AS course_title
         FROM enrolments e
         JOIN profiles p ON p.id = e.student_id
         JOIN courses c ON c.id = e.course_id
        WHERE e.id = $1
        FOR UPDATE OF e`,
      [enrolmentId]
    );
    const row = enrolment.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Enrolment not found." }, { status: 404 });
    }
    if (row.status !== "completed") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Certificates can only be issued for completed courses." }, { status: 409 });
    }
    const existing = await client.query("SELECT id FROM certificates WHERE enrolment_id = $1", [enrolmentId]);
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
      [row.id, row.student_id, row.course_id, certificateNumber, verificationCode,
       row.full_name, row.course_title, access.profile!.id]
    );
    await client.query(
      `INSERT INTO audit_events (actor_profile_id, action, entity_type, entity_id, after_data)
       VALUES ($1, 'certificate.issued', 'certificate', $2, $3::jsonb)`,
      [access.profile!.id, created.rows[0].id, JSON.stringify({ certificate_number: certificateNumber, enrolment_id: enrolmentId })]
    );
    await client.query("COMMIT");
    return NextResponse.json({ certificate: created.rows[0] }, { status: 201 });
  } catch {
    await client.query("ROLLBACK").catch(() => undefined);
    return NextResponse.json({ error: "Could not issue certificate." }, { status: 500 });
  } finally {
    client.release();
  }
}
