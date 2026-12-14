import Link from "next/link";
import Image from "next/image";
import { requireRole } from "@/lib/auth/authorization";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { MobileMenu } from "@/components/navigation/mobile-menu";

export const dynamic = "force-dynamic";

export default async function instructorDashboardPage() {
  const profile = await requireRole(["instructor"]);
  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6">
          <Link href="/" aria-label="DON TECH ACADEMY home" className="inline-flex items-center"><Image src="/don-tech-logo.png" alt="DON TECH original metallic circuit logo" width={400} height={200} className="h-14 w-28 object-contain" unoptimized /><span className="ml-1 text-[9px] font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY</span></Link>
          <div className="flex w-full items-center justify-end gap-3 sm:w-auto"><nav className="hidden items-center gap-4 md:flex"><Link href="/instructor/courses" className="text-xs text-white/50">Courses</Link><Link href="/instructor/assessments" className="text-xs text-white/50">Assessments</Link><Link href="/announcements" className="text-xs text-white/50">Announcements</Link><Link href="/notifications" className="text-xs text-white/50">Notifications</Link></nav><div className="hidden md:block"><SignOutButton /></div><MobileMenu label="Instructor navigation" items={[{ href: "/instructor", label: "Dashboard" }, { href: "/instructor/courses", label: "Assigned courses" }, { href: "/instructor/assessments", label: "Assessments" }, { href: "/instructor/reviews", label: "Written reviews" }, { href: "/announcements", label: "Announcements" }, { href: "/notifications", label: "Notifications" }]} /></div>
        </header>
        <section className="mt-8 sm:mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">INSTRUCTOR PORTAL</p>
          <h1 className="mt-3 text-3xl font-black leading-tight sm:mt-4 sm:text-4xl">Welcome, {profile.full_name}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Manage your assigned courses, create learning content, prepare assessments, and review learner submissions.</p>
          <div className="mt-7 grid gap-3 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Written answer reviews</h2><p className="mt-3 text-sm leading-6 text-white/45">Grade short-answer and essay submissions.</p><Link href="/instructor/reviews" className="mt-5 inline-block text-xs text-[#d6ad55]">Review submissions →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Assessments & exams</h2><p className="mt-3 text-sm leading-6 text-white/45">Create quizzes and examinations for courses assigned to you.</p><Link href="/instructor/assessments" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage assessments →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Assigned courses</h2><p className="mt-3 text-sm leading-6 text-white/45">Manage only the courses assigned to your instructor profile.</p><Link href="/instructor/courses" className="mt-5 inline-block text-xs text-[#d6ad55]">View assigned courses →</Link></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Course content</h2><p className="mt-3 text-sm leading-6 text-white/45">Create modules, lessons, and learning resources for assigned courses.</p><Link href="/instructor/courses" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage course content →</Link></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Learner assessments</h2><p className="mt-3 text-sm leading-6 text-white/45">Review submissions, grade work, and provide feedback.</p><Link href="/instructor/reviews" className="mt-5 inline-block text-xs text-[#d6ad55]">Review learner work →</Link></article>
          </div>
        </section>
      </div>
    </main>
  );
}
