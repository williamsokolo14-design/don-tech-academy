import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ certificateId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["student", "super_admin"]);
  if (access.response) return access.response;
  const { certificateId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(certificateId)) {
    return NextResponse.json({ error: "Invalid certificate ID." }, { status: 400 });
  }
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT id, certificate_number, verification_code, student_id,
            student_name_snapshot, course_title_snapshot, issued_at, revoked_at
       FROM certificates
      WHERE id = $1 AND ($2::boolean OR student_id = $3)
      LIMIT 1`,
    [certificateId, isAdmin, access.profile!.id]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  const cert = result.rows[0];
  if (cert.revoked_at) return NextResponse.json({ error: "This certificate has been revoked." }, { status: 410 });

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const titleFont = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const bodyFont = await pdf.embedFont(StandardFonts.Helvetica);
  const gold = rgb(0.78, 0.59, 0.25);
  const dark = rgb(0.07, 0.07, 0.07);
  page.drawRectangle({ x: 18, y: 18, width: 806, height: 559, borderColor: gold, borderWidth: 3 });
  page.drawRectangle({ x: 28, y: 28, width: 786, height: 539, borderColor: gold, borderWidth: 0.8 });
  page.drawText("DON TECH ACADEMY", { x: 0, y: 485, size: 25, font: titleFont, color: gold, maxWidth: 842, align: "center" });
  page.drawText("CERTIFICATE OF COMPLETION", { x: 0, y: 420, size: 27, font: titleFont, color: dark, maxWidth: 842, align: "center" });
  page.drawText("This is proudly presented to", { x: 0, y: 365, size: 14, font: bodyFont, color: dark, maxWidth: 842, align: "center" });
  page.drawText(cert.student_name_snapshot, { x: 70, y: 315, size: 30, font: titleFont, color: gold, maxWidth: 702, align: "center" });
  page.drawText("for successfully completing the course", { x: 0, y: 265, size: 14, font: bodyFont, color: dark, maxWidth: 842, align: "center" });
  page.drawText(cert.course_title_snapshot, { x: 70, y: 225, size: 20, font: titleFont, color: dark, maxWidth: 702, align: "center" });
  page.drawText(`Issued: ${new Date(cert.issued_at).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}`, { x: 60, y: 135, size: 11, font: bodyFont, color: dark });
  page.drawText(`Certificate No: ${cert.certificate_number}`, { x: 60, y: 112, size: 10, font: bodyFont, color: dark });
  page.drawText("Verify this certificate:", { x: 580, y: 135, size: 10, font: bodyFont, color: dark });
  page.drawText(`${process.env.NEXT_PUBLIC_APP_URL || ""}/verify/${cert.verification_code}`, { x: 580, y: 116, size: 8, font: bodyFont, color: gold, maxWidth: 220 });
  page.drawText("Learn. Build. Innovate.", { x: 0, y: 65, size: 11, font: titleFont, color: gold, maxWidth: 842, align: "center" });

  const bytes = await pdf.save();
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cert.certificate_number}.pdf"`,
      "Cache-Control": "private, no-store"
    }
  });
}
