"use client";

import Link from "next/link";
import Image from "next/image";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { useCallback, useEffect, useState } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";

type Enrolment = { id: string; status: string; title: string; slug: string; summary: string; total_lessons: number; completed_lessons: number };
type Course = { id: string; title: string; slug: string; summary: string; programme_title: string | null; price_kobo: number; currency: string };

export function StudentDashboard({ fullName }: { fullName: string }) {
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [e, c] = await Promise.all([fetch("/api/student/enrolments"), fetch("/api/student/courses")]);
    const ed = await e.json(); const cd = await c.json();
    if (!e.ok || !c.ok) throw new Error(ed.error || cd.error || "Unable to load your learning dashboard.");
    setEnrolments(ed.enrolments); setCourses(cd.courses);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)).finally(() => setLoading(false)); }, [load]);

  async function payForCourse(courseId: string) {
    setBusyId(courseId); setError("");
    try {
      const response = await fetch("/api/student/payments/initialize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start payment.");
      window.location.assign(data.authorizationUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Payment initialization failed."); }
    finally { setBusyId(""); }
  }

  async function requestEnrolment(courseId: string) {
    setBusyId(courseId); setError("");
    try {
      const response = await fetch("/api/student/enrolments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId }) });
      const data = await response.json();
      if (!response.ok && response.status !== 202) throw new Error(data.error || "Enrolment request failed.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusyId(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-6xl">
    <header className="flex flex-col items-start justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:pb-6"><Link href="/" aria-label="DON TECH ACADEMY home" className="inline-flex items-center"><Image src="/don-tech-logo.png" alt="DON TECH original metallic circuit logo" width={400} height={200} className="h-14 w-28 object-contain" unoptimized /><span className="ml-1 text-[9px] font-bold tracking-[0.2em] text-[#d6ad55]">ACADEMY</span></Link><div className="flex w-full items-center justify-end gap-3 sm:w-auto"><nav className="hidden items-center gap-4 md:flex"><Link href="/student/certificates" className="text-xs text-[#d6ad55]">My certificates</Link><Link href="/student/assessments" className="text-xs text-[#d6ad55]">Assessments</Link><Link href="/announcements" className="text-xs text-white/50">Announcements</Link><Link href="/notifications" className="text-xs text-white/50">Notifications</Link><Link href="/programmes" className="text-xs text-white/50">Public catalogue</Link></nav><div className="hidden md:block"><SignOutButton /></div><MobileMenu label="Student navigation" items={[{ href: "/student", label: "Dashboard" }, { href: "/student/certificates", label: "My certificates" }, { href: "/student/assessments", label: "Assessments" }, { href: "/announcements", label: "Announcements" }, { href: "/notifications", label: "Notifications" }, { href: "/programmes", label: "Public catalogue" }]} /></div></header>
    <section className="mt-8 sm:mt-12"><p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">STUDENT PORTAL</p><h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">Welcome, {fullName}.</h1><p className="mt-3 text-sm text-white/50">Your learning journey, all in one place.</p></section>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    <section className="mt-9 sm:mt-12"><h2 className="text-xl font-bold sm:text-2xl">My courses</h2>{loading ? <p className="mt-5 text-sm text-white/40">Loading your courses...</p> : enrolments.length === 0 ? <p className="mt-5 rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">You have not requested or received a course enrolment yet.</p> : <div className="mt-5 grid gap-5 md:grid-cols-2">{enrolments.map(e => <article key={e.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><div className="flex items-start justify-between gap-3"><h3 className="text-lg font-bold">{e.title}</h3><span className="rounded-full bg-white/5 px-3 py-1 text-[10px] uppercase text-[#d6ad55]">{e.status}</span></div><p className="mt-3 text-sm text-white/45">{e.summary}</p>{e.status === "active" || e.status === "completed" ? <><div className="mt-5 flex justify-between text-xs text-white/45"><span>Lesson progress</span><span>{e.completed_lessons}/{e.total_lessons}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d6ad55]" style={{ width: e.total_lessons ? `${Math.round(e.completed_lessons / e.total_lessons * 100)}%` : "0%" }} /></div><Link href={`/courses/${e.slug}`} className="mt-5 inline-block text-xs font-bold text-[#d6ad55]">Open course curriculum →</Link></> : <p className="mt-5 text-xs text-white/40">Your request is awaiting academy approval or verified payment.</p>}</article>)}</div>}</section>
    <section className="mt-10 sm:mt-14"><h2 className="text-xl font-bold sm:text-2xl">Explore courses</h2><p className="mt-2 text-sm text-white/45">Request enrolment to begin a course. Access is granted after approval.</p>{courses.length === 0 ? <p className="mt-5 text-sm text-white/40">No additional published courses are available right now.</p> : <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{courses.map(c => <article key={c.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-[10px] tracking-[0.15em] text-[#d6ad55]">{c.programme_title || "DON TECH ACADEMY"}</p><h3 className="mt-3 text-lg font-bold">{c.title}</h3><p className="mt-3 text-sm leading-7 text-white/45">{c.summary}</p><p className="mt-4 text-sm font-bold text-[#d6ad55]">{Number(c.price_kobo) > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(c.price_kobo) / 100) : "Free"}</p><div className="mt-5 flex flex-wrap gap-3"><Link href={`/courses/${c.slug}`} className="min-h-10 rounded-full border border-white/15 px-4 py-2 text-xs">Details</Link>{Number(c.price_kobo) > 0 ? <button onClick={() => payForCourse(c.id)} disabled={busyId === c.id} className="min-h-10 rounded-full bg-[#d6ad55] px-4 py-2 text-xs font-bold text-black disabled:opacity-50">{busyId === c.id ? "Opening checkout..." : "Pay and enrol"}</button> : <button onClick={() => requestEnrolment(c.id)} disabled={busyId === c.id} className="rounded-full bg-[#d6ad55] px-4 py-2 text-xs font-bold text-black disabled:opacity-50">{busyId === c.id ? "Submitting..." : "Request enrolment"}</button>}</div></article>)}</div>}</section>
  </div></main>;
}
