import Link from "next/link";
import Image from "next/image";
import { requireRole } from "@/lib/auth/authorization";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { db } from "@/lib/db";

export default async function super_adminDashboardPage() {
  const profile = await requireRole(["super_admin"]);
  const metrics = await db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM profiles WHERE role = 'student' AND is_active = TRUE) AS active_students,
       (SELECT COUNT(*)::int FROM courses WHERE status = 'published') AS published_courses,
       (SELECT COUNT(*)::int FROM enrolments WHERE status = 'active') AS active_enrolments,
       (SELECT COUNT(*)::int FROM enrolments WHERE status = 'completed') AS completed_courses`
  );
  const totals = metrics.rows[0];
  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6">
          <Link href="/" aria-label="DON TECH ACADEMY home" className="inline-flex items-center"><Image src="/don-tech-logo.png" alt="DON TECH original metallic circuit logo" width={400} height={200} className="h-14 w-28 object-contain" unoptimized /><span className="ml-1 text-[9px] font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY</span></Link>
          <div className="flex w-full items-center justify-end gap-3 sm:w-auto"><div className="hidden md:block"><SignOutButton /></div><MobileMenu label="Admin navigation" items={[{ href: "/admin", label: "Dashboard" }, { href: "/admin/catalog", label: "Programmes & courses" }, { href: "/admin/users", label: "Users" }, { href: "/admin/enrolments", label: "Enrolments" }, { href: "/admin/assessments", label: "Assessments" }, { href: "/admin/reviews", label: "Written reviews" }, { href: "/admin/certificates", label: "Certificates" }, { href: "/admin/announcements", label: "Announcements" }, { href: "/admin/payments", label: "Payments" }]} /></div>
        </header>
        <section className="mt-8 sm:mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">SUPER_ADMIN PORTAL</p>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl leading-tight sm:mt-4 sm:text-4xl">Welcome, {profile.full_name}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Your academy control centre will manage users, programmes, courses, payments, certificates, and platform reporting.</p>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-5"><p className="text-xs text-white/40">Active students</p><p className="mt-3 text-2xl font-black sm:text-3xl text-[#d6ad55]">{totals.active_students}</p></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-5"><p className="text-xs text-white/40">Published courses</p><p className="mt-3 text-2xl font-black sm:text-3xl">{totals.published_courses}</p></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-5"><p className="text-xs text-white/40">Active enrolments</p><p className="mt-3 text-2xl font-black sm:text-3xl">{totals.active_enrolments}</p></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-5"><p className="text-xs text-white/40">Course completions</p><p className="mt-3 text-2xl font-black sm:text-3xl">{totals.completed_courses}</p></article>
          </div>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Certificates</h2><p className="mt-3 text-sm leading-6 text-white/45">Issue completion certificates and review issued records.</p><Link href="/admin/certificates" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage certificates →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">User administration</h2><p className="mt-3 text-sm leading-6 text-white/45">Manage learner and instructor accounts and controlled role assignments.</p><Link href="/admin/users" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage users →</Link></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Programmes and courses</h2><p className="mt-3 text-sm leading-6 text-white/45">Create programmes, courses, modules, lessons and control publication.</p><Link href="/admin/catalog" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage catalogue →</Link></article>
            <article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Written answer reviews</h2><p className="mt-3 text-sm leading-6 text-white/45">Grade written submissions and release final results.</p><Link href="/admin/reviews" className="mt-5 inline-block text-xs text-[#d6ad55]">Review submissions →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Assessments & exams</h2><p className="mt-3 text-sm leading-6 text-white/45">Create quizzes and examinations, manage questions and publish assessments.</p><Link href="/admin/assessments" className="mt-5 inline-block text-xs text-[#d6ad55]">Manage assessments →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Enrolment requests</h2><p className="mt-3 text-sm leading-6 text-white/45">Review learner requests and approve or decline course access.</p><Link href="/admin/enrolments" className="mt-5 inline-block text-xs text-[#d6ad55]">Review requests →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Announcements</h2><p className="mt-3 text-sm leading-6 text-white/45">Publish academy-wide updates and notify students or instructors.</p><Link href="/admin/announcements" className="mt-5 inline-block text-xs text-[#d6ad55]">Publish announcement →</Link></article><article className="min-w-0 rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-6"><h2 className="font-semibold">Payments</h2><p className="mt-3 text-sm leading-6 text-white/45">Review the payment ledger and successful course revenue.</p><Link href="/admin/payments" className="mt-5 inline-block text-xs text-[#d6ad55]">View transactions →</Link></article>
          </div>
        </section>
      </div>
    </main>
  );
}
