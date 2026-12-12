import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";

type CourseRow = { id: string; title: string; slug: string; summary: string; description: string; programme_title: string | null; price_kobo: number; currency: string };
type ModuleRow = { id: string; title: string; description: string; position: number };
type LessonRow = { id: string; module_id: string; title: string; summary: string; duration_seconds: number | null; is_preview: boolean; position: number };
type ResourceRow = { id: string; title: string; description: string; file_name: string; file_size_bytes: number; is_preview: boolean };

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await db.query<CourseRow>(
    `SELECT c.id, c.title, c.slug, c.summary, c.description, c.price_kobo, c.currency, p.title AS programme_title
       FROM courses c LEFT JOIN programmes p ON p.id = c.programme_id
      WHERE c.slug = $1 AND c.status = 'published'
      LIMIT 1`,
    [slug]
  );
  const course = result.rows[0];
  if (!course) notFound();

  const profile = await getCurrentProfile();
  const enrolmentResult = profile ? await db.query("SELECT status FROM enrolments WHERE student_id = $1 AND course_id = $2 LIMIT 1", [profile.id, course.id]) : { rows: [] as { status: string }[] };
  const hasAccess = enrolmentResult.rows[0]?.status === "active" || enrolmentResult.rows[0]?.status === "completed";

  const [moduleResult, lessonResult, resourceResult] = await Promise.all([
    db.query<ModuleRow>(
      `SELECT id, title, description, position FROM course_modules
        WHERE course_id = $1
          AND EXISTS (SELECT 1 FROM lessons l WHERE l.module_id = course_modules.id AND l.status = 'published')
        ORDER BY position ASC`,
      [course.id]
    ),
    db.query<LessonRow>(
      `SELECT l.id, l.module_id, l.title, l.summary, l.duration_seconds, l.is_preview, l.position
         FROM lessons l JOIN course_modules m ON m.id = l.module_id
        WHERE m.course_id = $1 AND l.status = 'published'
        ORDER BY m.position, l.position`,
      [course.id]
    ),
    db.query<ResourceRow>(
      `SELECT id, title, description, file_name, file_size_bytes, is_preview
         FROM course_resources
        WHERE course_id = $1 AND status = 'ready'
          AND (lesson_id IS NULL OR EXISTS (SELECT 1 FROM lessons l WHERE l.id = course_resources.lesson_id AND l.status = 'published'))
        ORDER BY created_at DESC`,
      [course.id]
    )
  ]);

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-12 text-[#f5f0e6]">
      <div className="mx-auto max-w-5xl">
        <Link href="/programmes" className="text-xs text-[#d6ad55]">← Back to programmes</Link>
        <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">{course.programme_title || "DON TECH ACADEMY"}</p>
        <h1 className="mt-4 text-4xl font-black">{course.title}</h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-white/55">{course.summary}</p><p className="mt-4 text-lg font-bold text-[#d6ad55]">{Number(course.price_kobo) > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency: course.currency }).format(Number(course.price_kobo) / 100) : "Free course"}</p>
        <div className="mt-8 rounded-2xl border border-white/10 bg-[#111] p-6"><p className="whitespace-pre-wrap text-sm leading-8 text-white/65">{course.description}</p></div>
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Course curriculum</h2>
          {moduleResult.rows.length === 0 ? <p className="mt-5 text-sm text-white/45">The curriculum is being prepared.</p> : <div className="mt-5 space-y-4">{moduleResult.rows.map(module => {
            const lessons = lessonResult.rows.filter(lesson => lesson.module_id === module.id);
            return <article key={module.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><h3 className="font-bold">{module.position + 1}. {module.title}</h3>{module.description && <p className="mt-2 text-sm text-white/45">{module.description}</p>}<ul className="mt-4 space-y-3">{lessons.map(lesson => <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3 text-sm">{lesson.is_preview || hasAccess ? <Link href={`/learn/${course.slug}/${lesson.id}`} className="hover:text-[#d6ad55]">{lesson.title}{lesson.is_preview && <span className="ml-2 text-[10px] text-[#d6ad55]">PREVIEW</span>}</Link> : <span>{lesson.title}<span className="ml-2 text-[10px] text-white/30">ENROLMENT REQUIRED</span></span>}<span className="text-xs text-white/35">{lesson.duration_seconds ? Math.ceil(lesson.duration_seconds / 60) + " min" : "Lesson"}</span></li>)}{lessons.length === 0 && <li className="text-xs text-white/35">Lessons will be published here.</li>}</ul></article>;
          })}</div>}
        </section>
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Downloadable resources</h2>
          {resourceResult.rows.length === 0 ? <p className="mt-4 text-sm text-white/40">No downloadable resources have been added yet.</p> :
            <div className="mt-5 space-y-3">{resourceResult.rows.map(resource => <article key={resource.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111] p-5"><div><h3 className="font-semibold">{resource.title}{resource.is_preview && <span className="ml-2 text-[10px] text-[#d6ad55]">PREVIEW</span>}</h3><p className="mt-1 text-xs text-white/40">{resource.file_name} · {(Number(resource.file_size_bytes) / (1024 * 1024)).toFixed(1)} MB</p>{resource.description && <p className="mt-2 text-xs text-white/45">{resource.description}</p>}</div>{resource.is_preview || hasAccess ? <a href={`/api/resources/${resource.id}/download`} className="text-xs font-semibold text-[#d6ad55]">Download →</a> : <span className="text-xs text-white/35">Enrolment required</span>}</article>)}</div>}
        </section>
        <div className="mt-12 rounded-2xl border border-[#d6ad55]/20 bg-[#d6ad55]/5 p-6"><h2 className="text-lg font-bold">Ready to start learning?</h2><p className="mt-2 text-sm text-white/50">Create a learner account to request enrolment or pay securely for this course.</p><Link href="/register" className="mt-5 inline-flex rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black">Create learner account</Link></div>
      </div>
    </main>
  );
}
