import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { db } from "@/lib/db";
import { CurriculumManager } from "@/components/admin/curriculum-manager";
import { CourseResourceManager } from "@/components/admin/course-resource-manager";

export const dynamic = "force-dynamic";

export default async function InstructorCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const profile = await requireRole(["instructor"]);
  const { courseId } = await params;
  const result = await db.query(
    `SELECT c.id, c.title
       FROM courses c
       JOIN course_instructors ci ON ci.course_id = c.id
      WHERE c.id = $1 AND ci.instructor_id = $2
      LIMIT 1`,
    [courseId, profile.id]
  );
  const course = result.rows[0] as { id: string; title: string } | undefined;
  if (!course) notFound();
  return <><CurriculumManager courseId={course.id} courseTitle={course.title} basePath="/instructor" /><div className="mx-auto max-w-5xl px-5 pb-12"><CourseResourceManager courseId={course.id} /></div></>;
}
