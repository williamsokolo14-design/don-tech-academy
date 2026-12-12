import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Programme = { id: string; title: string; slug: string; description: string; course_count: number };
type Course = { id: string; title: string; slug: string; summary: string; programme_title: string | null };

export default async function ProgrammesPage() {
  let programmes: Programme[] = [];
  let courses: Course[] = [];
  let unavailable = false;
  try {
    const [programmeResult, courseResult] = await Promise.all([
      db.query<Programme>(
        `SELECT p.id, p.title, p.slug, p.description, COUNT(c.id)::int AS course_count
           FROM programmes p
           LEFT JOIN courses c ON c.programme_id = p.id AND c.status = 'published'
          WHERE p.status = 'published'
          GROUP BY p.id
          ORDER BY p.created_at DESC`
      ),
      db.query<Course>(
        `SELECT c.id, c.title, c.slug, c.summary, p.title AS programme_title
           FROM courses c
           LEFT JOIN programmes p ON p.id = c.programme_id
          WHERE c.status = 'published'
          ORDER BY c.created_at DESC`
      )
    ]);
    programmes = programmeResult.rows;
    courses = courseResult.rows;
  } catch {
    unavailable = true;
  }

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-12 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
        <div className="mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">LEARN. BUILD. INNOVATE.</p>
          <h1 className="mt-4 text-4xl font-black">Programmes & courses</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Explore learning paths and courses currently published by the academy.</p>
        </div>
        {unavailable ? (
          <div className="mt-10 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-6 text-sm text-amber-200">The course catalogue is temporarily unavailable. Please try again later.</div>
        ) : programmes.length === 0 && courses.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#111] p-8 text-sm text-white/50">No programmes have been published yet. Please check back soon.</div>
        ) : (
          <>
            {programmes.length > 0 && <section className="mt-12"><h2 className="text-2xl font-bold">Programmes</h2><div className="mt-5 grid gap-5 md:grid-cols-2">{programmes.map(p => <article key={p.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><h3 className="text-xl font-bold">{p.title}</h3><p className="mt-3 text-sm leading-7 text-white/50">{p.description}</p><p className="mt-5 text-xs text-[#d6ad55]">{p.course_count} published courses</p></article>)}</div></section>}
            {courses.length > 0 && <section className="mt-12"><h2 className="text-2xl font-bold">Published courses</h2><div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{courses.map(c => <article key={c.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-[10px] tracking-[0.15em] text-[#d6ad55]">{c.programme_title || "ACADEMY COURSE"}</p><h3 className="mt-3 text-lg font-bold">{c.title}</h3><p className="mt-3 text-sm leading-7 text-white/50">{c.summary}</p><Link href={`/courses/${c.slug}`} className="mt-5 inline-block text-xs font-bold text-[#d6ad55]">View course →</Link></article>)}</div></section>}
          </>
        )}
      </div>
    </main>
  );
}
