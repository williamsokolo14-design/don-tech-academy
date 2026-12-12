import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
type Context = { params: Promise<{ code: string }> };

export async function GET(_request: Request, context: Context) {
  const { code } = await context.params;
  if (!/^[A-F0-9]{48}$/i.test(code)) {
    return NextResponse.json({ valid: false, error: "Invalid verification code." }, { status: 400 });
  }
  const result = await db.query(
    `SELECT certificate_number, student_name_snapshot, course_title_snapshot,
            issued_at, revoked_at
       FROM certificates
      WHERE verification_code = $1
      LIMIT 1`,
    [code.toUpperCase()]
  );
  if (!result.rowCount) return NextResponse.json({ valid: false, error: "Certificate not found." }, { status: 404 });
  const cert = result.rows[0];
  if (cert.revoked_at) {
    return NextResponse.json({ valid: false, status: "revoked", certificate: {
      certificateNumber: cert.certificate_number,
      studentName: cert.student_name_snapshot,
      courseTitle: cert.course_title_snapshot,
      issuedAt: cert.issued_at,
      revokedAt: cert.revoked_at
    } });
  }
  return NextResponse.json({ valid: true, status: "valid", certificate: {
    certificateNumber: cert.certificate_number,
    studentName: cert.student_name_snapshot,
    courseTitle: cert.course_title_snapshot,
    issuedAt: cert.issued_at
  } });
}
