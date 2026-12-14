"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Assessment = { id: string; title: string; instructions: string; kind: string; duration_minutes: number | null; attempts_allowed: number; attempts_used: number; active_attempts: number; question_count: number; total_points: number; course_title: string };

export function StudentAssessmentList() {
  const router = useRouter();
  const [items, setItems] = useState<Assessment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/student/assessments");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load assessments.");
    setItems(data.assessments);
  }, []);
  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function start(id: string) {
    setBusy(id); setError("");
    try {
      const response = await fetch(`/api/student/assessments/${id}/attempts`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start assessment.");
      router.push(`/student/assessments/${data.attempt.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-5xl">
    <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Student navigation" items={[{href:"/student",label:"Dashboard"},{href:"/student/assessments",label:"Assessments"},{href:"/student/certificates",label:"My certificates"}]} /></header>
    <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">ASSESSMENTS</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Quizzes & examinations</h1><p className="mt-3 text-sm text-white/50">Only assessments attached to your enrolled courses are shown.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    <div className="mt-8 space-y-4">{items.map(a => <article key={a.id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] tracking-[0.15em] text-[#d6ad55]">{a.course_title} · {a.kind.toUpperCase()}</p><h2 className="mt-2 text-xl font-bold">{a.title}</h2><p className="mt-2 text-xs text-white/45">{a.question_count} questions · {a.total_points} points · {a.duration_minutes ? `${a.duration_minutes} minutes` : "No time limit"}</p></div><button onClick={() => start(a.id)} disabled={busy === a.id || (a.attempts_used >= a.attempts_allowed && a.active_attempts === 0)} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-40">{busy === a.id ? "Opening..." : a.active_attempts ? "Resume attempt" : a.attempts_used >= a.attempts_allowed ? "No attempts left" : "Start assessment"}</button></div><p className="mt-4 text-xs text-white/40">{a.attempts_used} of {a.attempts_allowed} completed attempts used.</p></article>)}{!items.length && <p className="rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">There are no available assessments for your enrolled courses yet.</p>}</div>
  </div></main>;
}
