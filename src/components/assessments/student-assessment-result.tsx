"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Result = { title: string; status: string; attempt_number: number; score: string | null; max_score: string | null; percentage: string | null; passed: boolean | null; graded_at: string | null };
type Answer = { question_id: string; prompt: string; question_type: string; response: unknown; awarded_points: string | null; is_correct: boolean | null; feedback: string; correct_answers: string[] | null };

export function StudentAssessmentResult({ attemptId }: { attemptId: string }) {
  const [attempt, setAttempt] = useState<Result | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [error, setError] = useState("");
  const [pendingReview, setPendingReview] = useState(false);
  useEffect(() => {
    fetch(`/api/student/attempts/${attemptId}/result`).then(async response => {
      const data = await response.json();
      if (response.status === 202 && data.pendingReview) { setPendingReview(true); return; }
      if (!response.ok) throw new Error(data.error || "Unable to load result.");
      setAttempt(data.attempt); setAnswers(data.answers);
    }).catch(e => setError(e.message));
  }, [attemptId]);

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-4xl">
    <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.2em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Assessment result navigation" items={[{ href: "/student", label: "Dashboard" }, { href: "/student/assessments", label: "Assessments" }, { href: "/student/certificates", label: "My certificates" }]} /></header>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}{pendingReview && <section role="status" className="mt-8 rounded-2xl border border-[#d6ad55]/30 bg-[#d6ad55]/5 p-6"><p className="text-xs font-bold tracking-[0.18em] text-[#d6ad55]">SUBMITTED · AWAITING REVIEW</p><h1 className="mt-3 text-2xl font-bold">Your assessment is awaiting final review</h1><p className="mt-3 text-sm leading-7 text-white/65">Your objective answers have been automatically marked. Your written answers are with the instructor for grading. Your final score and result will appear here after all written answers have been reviewed.</p><Link href="/student/assessments" className="mt-5 inline-flex rounded-full border border-white/15 px-5 py-3 text-xs font-semibold">Back to assessments</Link></section>}
    {!attempt && !error && !pendingReview && <p className="mt-10 text-sm text-white/50">Loading your result...</p>}
    {attempt && <><p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ASSESSMENT RESULT</p><h1 className="mt-3 text-3xl font-black">{attempt.title}</h1><section className="mt-7 rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-xs uppercase tracking-widest text-white/40">{attempt.status === "submitted" ? "Awaiting manual review" : attempt.status === "expired" ? "Expired" : attempt.passed ? "Passed" : "Not passed"}</p><div className="mt-3 flex flex-wrap items-end gap-3"><span className="text-4xl font-black text-[#d6ad55]">{attempt.percentage === null ? "Pending" : `${Number(attempt.percentage).toFixed(1)}%`}</span>{attempt.score !== null && <span className="pb-1 text-sm text-white/45">{attempt.score} / {attempt.max_score} points</span>}</div><p className="mt-3 text-sm text-white/50">{attempt.status === "submitted" ? "Your written responses are waiting for instructor grading. Your final result will be available after review." : attempt.status === "expired" ? "The time limit expired before submission. This attempt was closed." : "Your objective responses have been graded."}</p></section>
      <h2 className="mt-10 text-xl font-bold">Answer review</h2><div className="mt-4 space-y-4">{answers.map((a,i) => <article key={a.question_id} className="rounded-xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-[#d6ad55]">QUESTION {i+1}</p><h3 className="mt-2 font-semibold">{a.prompt}</h3><p className="mt-3 text-sm text-white/60">Your answer: {Array.isArray(a.response) ? a.response.join(", ") : String(a.response ?? "No answer")}</p>{a.awarded_points !== null && <p className="mt-2 text-xs text-white/40">Awarded: {a.awarded_points} points · {a.is_correct ? "Correct" : "Incorrect"}</p>}{a.feedback && <p className="mt-2 text-sm text-white/50">Feedback: {a.feedback}</p>}</article>)}</div>
    </>}
  </div></main>;
}
