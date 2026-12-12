import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { CurriculumManager } from "@/components/admin/curriculum-manager";
import { db } from "@/lib/db";
import { InstructorAssignmentManager } from "@/components/admin/instructor-assignment-manager";
import { CourseResourceManager } from "@/components/admin/course-resource-manager";

export const dynamic = "force-dynamic";

export default async function CurriculumPage({ params }: { params: Promise<{ courseId: string }> }) {
  await requireRole(["super_admin"]);
  const { courseId } = await params;
  const result = await db.query("SELECT id, title FROM courses WHERE id = $1", [courseId]);
  const course = result.rows[0] as { id: string; title: string } | undefined;
  if (!course) notFound();
  return <><CurriculumManager courseId={course.id} courseTitle={course.title} /><div className="mx-auto max-w-5xl px-5 pb-12"><InstructorAssignmentManager courseId={course.id} /><CourseResourceManager courseId={course.id} /></div></>;
}
