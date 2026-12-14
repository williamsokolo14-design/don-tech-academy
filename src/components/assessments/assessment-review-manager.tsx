"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Review = { attempt_id: string; assessment_title: string; course_title: string; student_name: string; student_email: string; submitted_at: string; pending_written: number };
type Answer = { question_id: string; prompt: string; question_type: string; max_points: string; response: unknown; awarded_points: string | null; feedback: string; graded_at: string | null };

export function AssessmentReviewManager({ role }: { role: "admin" | "instructor" }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selected, setSelected] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [grades, setGrades] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/manage/reviews");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load review queue.");
    setReviews(data.reviews);
  }, []);
  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function openReview(id: string) {
    setSelected(id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/manage/attempts/${id}/answers`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load written responses.");
      setAnswers(data.answers);
      setGrades(Object.fromEntries(data.answers.map((a: Answer) => [a.question_id, a.awarded_points ?? ""])));
      setFeedback(Object.fromEntries(data.answers.map((a: Answer) => [a.question_id, a.feedback ?? ""])));
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
  }

  async function grade(questionId: string) {
    setBusy(questionId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/manage/attempts/${selected}/answers/${questionId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ awardedPoints: Number(grades[questionId]), feedback: feedback[questionId] || "" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save grade.");
      setNotice(data.pendingWrittenReviews ? `Grade saved. ${data.pendingWrittenReviews} written response(s) remain.` : "All written responses have been graded. The final result is awaiting administrator approval before release.");
      await openReview(selected); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(""); }
  }

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><div className="flex items-center gap-4"><MobileMenu label="Account navigation" items={role === "admin" ? [{href:"/admin",label:"Dashboard"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/reviews",label:"Written reviews"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}] : [{href:"/instructor",label:"Dashboard"},{href:"/instructor/assessments",label:"Assessments"},{href:"/instructor/reviews",label:"Written reviews"}]} /></div></header>
    <p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">{role === "admin" ? "ACADEMY ADMINISTRATION" : "INSTRUCTOR WORKSPACE"}</p><h1 className="mt-3 text-4xl font-black">Written answer review</h1><p className="mt-3 text-sm text-white/50">Grade short-answer and essay responses for courses assigned to you.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <section className="rounded-2xl border border-white/10 bg-[#111] p-5"><h2 className="font-bold">Pending submissions</h2><div className="mt-4 space-y-2">{reviews.map(r => <button key={r.attempt_id} onClick={() => openReview(r.attempt_id)} className={`block w-full rounded-xl border p-4 text-left ${selected === r.attempt_id ? "border-[#d6ad55]/60 bg-[#d6ad55]/5" : "border-white/10 bg-black/30"}`}><span className="block text-sm font-semibold">{r.student_name}</span><span className="mt-1 block text-xs text-white/40">{r.assessment_title} · {r.course_title}</span><span className="mt-2 block text-xs text-[#d6ad55]">{r.pending_written} response(s) pending</span></button>)}{!reviews.length && <p className="text-sm text-white/40">No written submissions are waiting for review.</p>}</div></section>
      <section className="space-y-4">{answers.map(a => <article key={a.question_id} className="rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-xs text-[#d6ad55]">{a.question_type.replace("_", " ").toUpperCase()} · MAX {a.max_points} POINTS</p><h3 className="mt-3 font-semibold leading-7">{a.prompt}</h3><div className="mt-4 whitespace-pre-wrap rounded-xl bg-black/50 p-4 text-sm leading-7 text-white/70">{typeof a.response === "string" ? a.response : JSON.stringify(a.response ?? "No answer")}</div><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs text-white/50">Awarded points<input type="number" min="0" max={a.max_points} step="0.01" value={grades[a.question_id] ?? ""} onChange={e => setGrades(v => ({ ...v, [a.question_id]: e.target.value }))} className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label><label className="text-xs text-white/50">Feedback<textarea rows={2} maxLength={5000} value={feedback[a.question_id] ?? ""} onChange={e => setFeedback(v => ({ ...v, [a.question_id]: e.target.value }))} className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label></div><button disabled={busy === a.question_id || a.graded_at !== null} onClick={() => grade(a.question_id)} className="mt-4 rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-40">{busy === a.question_id ? "Saving..." : a.graded_at ? "Graded" : "Save grade"}</button></article>)}{selected && !answers.length && <p className="rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">No written responses found for this attempt.</p>}{!selected && <p className="rounded-xl border border-white/10 bg-[#111] p-6 text-sm text-white/45">Select a submission to review its written responses.</p>}</section>
    </div>
  </div></main>;
}
