import Link from "next/link";
import { requireRole } from "@/lib/auth/authorization";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function studentDashboardPage() {
  const profile = await requireRole(["student"]);
  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <SignOutButton />
        </header>
        <section className="mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">STUDENT PORTAL</p>
          <h1 className="mt-4 text-4xl font-black">Welcome, {profile.full_name}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Your learner portal is ready for course enrolments, lesson progress, assessments, and certificates.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">My courses</h2><p className="mt-3 text-sm leading-6 text-white/45">Access courses you are enrolled in and continue your lessons.</p><span className="mt-5 inline-block text-xs text-[#d6ad55]">Module planned</span></article>
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Learning progress</h2><p className="mt-3 text-sm leading-6 text-white/45">Track completed lessons and your course completion status.</p><span className="mt-5 inline-block text-xs text-[#d6ad55]">Module planned</span></article>
            <article className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="font-semibold">Assessments</h2><p className="mt-3 text-sm leading-6 text-white/45">View quizzes, assignments, results, and instructor feedback.</p><span className="mt-5 inline-block text-xs text-[#d6ad55]">Module planned</span></article>
          </div>
        </section>
      </div>
    </main>
  );
}
