import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { MobileMenu } from "@/components/navigation/mobile-menu";

export const dynamic = "force-dynamic";

export default async function InstructorCoursesPage() {
  const profile = await requireRole(["instructor"]);
  const { db } = await import("@/lib/db");
  const result = await db.query(
    `SELECT c.id, c.title, c.slug, c.status,
            COUNT(DISTINCT m.id)::int AS module_count,
            COUNT(DISTINCT l.id)::int AS lesson_count
       FROM course_instructors ci
       JOIN courses c ON c.id = ci.course_id
       LEFT JOIN course_modules m ON m.course_id = c.id
       LEFT JOIN lessons l ON l.module_id = m.id
      WHERE ci.instructor_id = $1
      GROUP BY c.id
      ORDER BY c.title`,
    [profile.id]
  );
  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Instructor navigation" items={[{href:"/instructor",label:"Dashboard"},{href:"/instructor/courses",label:"Assigned courses"},{href:"/instructor/assessments",label:"Assessments"},{href:"/instructor/reviews",label:"Written answer grading"},{href:"/notifications",label:"Notifications"}]} /></header>
    <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">TEACHING WORKSPACE</p><h1 className="mt-3 text-4xl font-black">Assigned courses</h1>
    <div className="mt-8 grid gap-4 md:grid-cols-2">{result.rows.map((course: {id:string;title:string;status:string;module_count:number;lesson_count:number}) => <article key={course.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="text-xl font-bold">{course.title}</h2><p className="mt-2 text-xs text-white/45">{course.status} · {course.module_count} modules · {course.lesson_count} lessons</p><Link href={`/instructor/courses/${course.id}`} className="mt-5 inline-block text-xs font-semibold text-[#d6ad55]">Manage course content →</Link></article>)}</div>
    {!result.rows.length && <p className="mt-8 rounded-xl border border-white/10 p-6 text-sm text-white/40">No courses have been assigned to your instructor account yet. Contact an academy administrator.</p>}
  </div></main>;
}
