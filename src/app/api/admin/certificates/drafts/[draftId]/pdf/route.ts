import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ draftId: string }> };

export async function GET(_request: Request, context: Context) {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const { draftId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(draftId)) return NextResponse.json({ error: "Invalid draft ID." }, { status: 400 });
  const result = await db.query(
    `SELECT student_name_snapshot, course_title_snapshot, completed_at
       FROM certificate_drafts
      WHERE id = $1 AND status = 'pending'
      LIMIT 1`,
    [draftId]
  );
  if (!result.rowCount) return NextResponse.json({ error: "Pending certificate draft not found." }, { status: 404 });
  const draft = result.rows[0];

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const titleFont = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const bodyFont = await pdf.embedFont(StandardFonts.Helvetica);
  const gold = rgb(0.78, 0.59, 0.25);
  const dark = rgb(0.07, 0.07, 0.07);
  const red = rgb(0.72, 0.12, 0.12);
  page.drawRectangle({ x: 18, y: 18, width: 806, height: 559, borderColor: gold, borderWidth: 3 });
  page.drawRectangle({ x: 28, y: 28, width: 786, height: 539, borderColor: gold, borderWidth: 0.8 });
  const centered = (text: string, y: number, size: number, font: typeof titleFont, color: typeof gold) => {
    const width = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: Math.max(40, (842 - width) / 2), y, size, font, color, maxWidth: 762 });
  };
  centered("DON TECH ACADEMY", 485, 25, titleFont, gold);
  centered("DRAFT CERTIFICATE OF COMPLETION", 420, 25, titleFont, dark);
  centered("This draft is prepared for", 365, 14, bodyFont, dark);
  centered(draft.student_name_snapshot, 315, 30, titleFont, gold);
  centered("for completing the course", 265, 14, bodyFont, dark);
  centered(draft.course_title_snapshot, 225, 20, titleFont, dark);
  centered("PENDING ADMINISTRATOR APPROVAL — NOT VALID", 120, 13, titleFont, red);
  page.drawText(`Completion recorded: ${new Date(draft.completed_at).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}`, { x: 60, y: 75, size: 10, font: bodyFont, color: dark });
  const bytes = await pdf.save();
  return new NextResponse(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="DRAFT-${draftId}.pdf"`, "Cache-Control": "private, no-store" }
  });
}
