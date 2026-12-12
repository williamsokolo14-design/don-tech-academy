import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { CurriculumManager } from "@/components/admin/curriculum-manager";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CurriculumPage({ params }: { params: Promise<{ courseId: string }> }) {
  await requireRole(["super_admin"]);
  const { courseId } = await params;
  const result = await db.query("SELECT id, title FROM courses WHERE id = $1", [courseId]);
  const course = result.rows[0] as { id: string; title: string } | undefined;
  if (!course) notFound();
  return <CurriculumManager courseId={course.id} courseTitle={course.title} />;
}
