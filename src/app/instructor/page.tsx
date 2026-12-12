import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function instructorDashboardPage() {
  const profile = await requireRole(["instructor"]);
  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <div className="flex items-center gap-4"><Link href="/announcements" className="text-xs text-white/50">Announcements</Link><Link href="/notifications" className="text-xs text-white/50">Notifications</Link><SignOutButton /></div>
        </header>
        <section className="mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">INSTRUCTOR PORTAL</p>
          <h1 className="mt-4 text-4xl font-black">Welcome, {profile.full_name}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Manage your assigned courses, create learning content, prepare assessments, and review learner submissions.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Written answer reviews</h2><p className="mt-3 text-sm leading-6 text-white/45">Grade short-answer and essay submissions.</p><Link href="/instructor/reviews" className="mt-5 inline-block text-xs text-[#d6ad55]">Review submissions →</Link></article><article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Assessments & exams</h2><p className="mt-3 text-sm leading-6 text-white/45">Create quizzes and examinations for courses assigned to you.</p><Link href="/instructor/assessments" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage assessments →</Link></article><article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Assigned courses</h2><p className="mt-3 text-sm leading-6 text-white/45">Manage only the courses assigned to your instructor profile.</p><Link href="/instructor/courses" className="mt-5 inline-block text-xs text-[#d6ad55]">View assigned courses →</Link></article>
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Course content</h2><p className="mt-3 text-sm leading-6 text-white/45">Create modules, lessons, and learning resources for assigned courses.</p><Link href="/instructor/courses" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage course content →</Link></article>
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Learner assessments</h2><p className="mt-3 text-sm leading-6 text-white/45">Review submissions, grade work, and provide feedback.</p><Link href="/instructor/reviews" className="mt-5 inline-block text-xs text-[#d6ad55]">Review learner work →</Link></article>
          </div>
        </section>
      </div>
    </main>
  );
}
