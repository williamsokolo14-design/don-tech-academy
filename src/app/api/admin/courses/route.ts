import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT c.id, c.title, c.slug, c.summary, c.description, c.status,
            c.programme_id, c.price_kobo, c.currency, p.title AS programme_title,
            COUNT(DISTINCT m.id)::int AS module_count
       FROM courses c
       LEFT JOIN programmes p ON p.id = c.programme_id
       LEFT JOIN course_modules m ON m.course_id = c.id
      GROUP BY c.id, p.title
      ORDER BY c.created_at DESC`
  );
  return NextResponse.json({ courses: result.rows });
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
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const priceNaira = input.priceNaira === undefined || input.priceNaira === "" ? 0 : Number(input.priceNaira);
  const priceKobo = Math.round(priceNaira * 100);
  const programmeId = typeof input.programmeId === "string" && input.programmeId.length > 0 ? input.programmeId : null;
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (title.length < 3 || title.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || summary.length > 500 || description.length > 10000 || !Number.isFinite(priceNaira) || priceNaira < 0 || priceNaira > 10000000 || Math.abs(priceNaira * 100 - priceKobo) > 0.0001) {
    return NextResponse.json({ error: "Provide a valid title, slug, summary, and description." }, { status: 400 });
  }
  try {
    const result = await db.query(
      `INSERT INTO courses (programme_id, title, slug, summary, description, price_kobo, currency, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'NGN', $7)
       RETURNING id, programme_id, title, slug, summary, description, price_kobo, currency, status, created_at`,
      [programmeId, title, slug, summary, description, priceKobo, access.profile!.id]
    );
    return NextResponse.json({ course: result.rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "That course slug is already in use." }, { status: 409 });
    }
    if ((error as { code?: string }).code === "23503") {
      return NextResponse.json({ error: "The selected programme does not exist." }, { status: 400 });
    }
    return NextResponse.json({ error: "Could not create course." }, { status: 500 });
  }
}
