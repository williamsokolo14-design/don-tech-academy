import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeApi } from "@/lib/auth/api-authorization";

export const runtime = "nodejs";

export async function GET() {
  const access = await authorizeApi(["super_admin", "instructor"]);
  if (access.response) return access.response;
  const isAdmin = access.profile!.role === "super_admin";
  const result = await db.query(
    `SELECT c.id, c.title, c.status,
            COALESCE(json_agg(json_build_object('id', m.id, 'title', m.title, 'position', m.position)
              ORDER BY m.position) FILTER (WHERE m.id IS NOT NULL), '[]'::json) AS modules
       FROM courses c
       LEFT JOIN course_modules m ON m.course_id = c.id
      WHERE $1::boolean OR EXISTS (
        SELECT 1 FROM course_instructors ci
         WHERE ci.course_id = c.id AND ci.instructor_id = $2
      )
      GROUP BY c.id
      ORDER BY c.title`,
    [isAdmin, access.profile!.id]
  );
  return NextResponse.json({ courses: result.rows });
}
