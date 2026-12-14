"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Result = { title: string; status: string; attempt_number: number; score: string | null; max_score: string | null; percentage: string | null; passed: boolean | null; graded_at: string | null };
type Answer = { question_id: string; prompt: string; question_type: string; response: unknown; awarded_points: string | null; is_correct: boolean | null; feedback: string; correct_answers: string[] | null };

export function StudentAssessmentResult({ attemptId }: { attemptId: string }) {
  const [attempt, setAttempt] = useState<Result | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [resultState, setResultState] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(`/api/student/attempts/${attemptId}/result`).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load result.");
      setAttempt(data.attempt); setAnswers(data.answers || []); setResultState(data.resultState || "");
    }).catch(e => setError(e.message));
  }, [attemptId]);

  const pendingMessage = resultState === "awaiting_grading"
    ? "Your written responses are waiting for instructor grading. Your result will then be sent for administrator approval."
    : resultState === "awaiting_approval"
      ? "Your assessment has been fully graded. The final score and answer review will appear here after an administrator approves the result."
      : "This attempt has been closed. No final result has been released.";

  return <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]"><div className="mx-auto max-w-4xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><div className="flex items-center gap-4"><MobileMenu label="Account navigation" items={[{href:"/student",label:"Dashboard"},{href:"/student/assessments",label:"Assessments"},{href:"/student/certificates",label:"My certificates"}]} /></div></header>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {!attempt && !error && <p className="mt-10 text-sm text-white/50">Loading your result...</p>}
    {attempt && <><p className="mt-12 text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ASSESSMENT RESULT</p><h1 className="mt-3 text-3xl font-black">{attempt.title}</h1>
      {resultState !== "released" ? <section className="mt-7 rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-xs uppercase tracking-widest text-[#d6ad55]">{resultState === "awaiting_approval" ? "Awaiting administrator approval" : resultState === "awaiting_grading" ? "Awaiting instructor grading" : "Attempt closed"}</p><p className="mt-3 text-sm leading-7 text-white/55">{pendingMessage}</p></section> :
      <><section className="mt-7 rounded-2xl border border-white/10 bg-[#111] p-6"><p className="text-xs uppercase tracking-widest text-white/40">{attempt.passed ? "Passed" : "Not passed"}</p><div className="mt-3 flex flex-wrap items-end gap-3"><span className="text-4xl font-black text-[#d6ad55]">{attempt.percentage === null ? "Pending" : `${Number(attempt.percentage).toFixed(1)}%`}</span>{attempt.score !== null && <span className="pb-1 text-sm text-white/45">{attempt.score} / {attempt.max_score} points</span>}</div><p className="mt-3 text-sm text-white/50">Your final result has been approved and released.</p></section>
      <h2 className="mt-10 text-xl font-bold">Answer review</h2><div className="mt-4 space-y-4">{answers.map((a,i) => <article key={a.question_id} className="rounded-xl border border-white/10 bg-[#111] p-5"><p className="text-xs text-[#d6ad55]">QUESTION {i+1}</p><h3 className="mt-2 font-semibold">{a.prompt}</h3><p className="mt-3 text-sm text-white/60">Your answer: {Array.isArray(a.response) ? a.response.join(", ") : String(a.response ?? "No answer")}</p>{a.awarded_points !== null && <p className="mt-2 text-xs text-white/40">Awarded: {a.awarded_points} points · {a.is_correct ? "Correct" : "Incorrect"}</p>}{a.feedback && <p className="mt-2 text-sm text-white/50">Feedback: {a.feedback}</p>}</article>)}</div></>}
    </>}
  </div></main>;
}
