import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";
import { requireSameOrigin } from "@/lib/security/request-origin";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin"]);
  if (access.response) return access.response;
  const result = await db.query(
    `SELECT p.id, p.title, p.slug, p.description, p.status, p.created_at,
            COUNT(c.id)::int AS course_count
       FROM programmes p
       LEFT JOIN courses c ON c.programme_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC`
  );
  return NextResponse.json({ programmes: result.rows });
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
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (title.length < 3 || title.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || description.length > 5000) {
    return NextResponse.json({ error: "Provide a valid title, slug, and description." }, { status: 400 });
  }
  try {
    const result = await db.query(
      `INSERT INTO programmes (title, slug, description, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, slug, description, status, created_at`,
      [title, slug, description, access.profile!.id]
    );
    return NextResponse.json({ programme: result.rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "That programme slug is already in use." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create programme." }, { status: 500 });
  }
}
