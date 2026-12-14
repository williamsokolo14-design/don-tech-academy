"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Option = { id: string; text: string; position: number };
type Question = { id: string; question_type: string; prompt: string; points: string | number; position: number; options: Option[]; saved_response: string | string[] | null };
type AttemptData = { id: string; status: string; expiresAt: string | null; title: string; instructions: string };

export function StudentAttempt({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptData | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/student/attempts/${attemptId}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to open this attempt.");
    setAttempt(data.attempt); setQuestions(data.questions || []);
    setAnswers(Object.fromEntries((data.questions || []).filter((q: Question) => q.saved_response !== null && q.saved_response !== undefined).map((q: Question) => [q.id, q.saved_response as string | string[]])));
  }, [attemptId]);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);
  useEffect(() => {
    if (!attempt?.expiresAt) return;
    const update = () => {
      const seconds = Math.max(0, Math.floor((new Date(attempt.expiresAt!).getTime() - Date.now()) / 1000));
      setRemaining(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`);
    };
    const initial = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 1000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [attempt?.expiresAt]);

  function changeAnswer(id: string, value: string | string[]) {
    setAnswers(current => ({ ...current, [id]: value }));
  }

  async function submit() {
    if (!window.confirm("Submit your answers? You cannot edit them after submission.")) return;
    setBusy(true); setError("");
    try {
      for (const question of questions) {
        const response = answers[question.id] ?? (question.question_type === "multiple_choice" ? [] : "");
        const saved = await fetch(`/api/student/attempts/${attemptId}/answers`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId: question.id, response })
        });
        const savedData = await saved.json();
        if (!saved.ok) throw new Error(savedData.error || "Could not save all answers.");
      }
      const response = await fetch(`/api/student/attempts/${attemptId}/submit`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Submission failed.");
      router.push(`/student/assessments/${attemptId}/result`);
    } catch (e) { setError(e instanceof Error ? e.message : "Submission failed."); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-4xl">
    <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Student navigation" items={[{href:"/student",label:"Dashboard"},{href:"/student/assessments",label:"Assessments"},{href:"/student/certificates",label:"My certificates"}]} /></header>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {!attempt && !error && <p className="mt-10 text-sm text-white/50">Loading assessment...</p>}
    {attempt && <><div className="mt-7 flex flex-col items-stretch justify-between gap-4 sm:mt-10 sm:flex-row sm:items-start"><div><p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">ASSESSMENT IN PROGRESS</p><h1 className="mt-3 text-3xl font-black">{attempt.title}</h1><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/50">{attempt.instructions}</p></div>{remaining && <div className="rounded-xl border border-[#d6ad55]/30 px-4 py-3 text-sm font-bold text-[#d6ad55]">Time left: {remaining}</div>}</div>
      {attempt.status !== "in_progress" ? <div className="mt-8 rounded-xl border border-white/10 bg-[#111] p-6"><p className="text-sm text-white/60">This attempt is closed.</p><Link href={`/student/assessments/${attemptId}/result`} className="mt-4 inline-block text-sm text-[#d6ad55]">View result →</Link></div> :
      <><div className="mt-8 space-y-5">{questions.map((q, index) => <section key={q.id} className="rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><div className="flex flex-wrap justify-between gap-3"><p className="text-xs text-[#d6ad55]">QUESTION {index + 1}</p><p className="text-xs text-white/40">{q.points} points</p></div><h2 className="mt-3 whitespace-pre-wrap font-semibold leading-7">{q.prompt}</h2>
        {q.question_type === "multiple_choice" ? <div className="mt-5 space-y-3">{q.options.map(o => { const selected = Array.isArray(answers[q.id]) ? answers[q.id] as string[] : []; return <label key={o.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/70"><input type="checkbox" checked={selected.includes(o.id)} onChange={e => changeAnswer(q.id, e.target.checked ? [...selected, o.id] : selected.filter(id => id !== o.id))} className="accent-[#d6ad55]" />{o.text}</label>; })}</div> :
        ["single_choice", "true_false"].includes(q.question_type) ? <div className="mt-5 space-y-3">{q.options.map(o => <label key={o.id} className="flex items-center gap-3 text-sm text-white/70"><input type="radio" name={q.id} value={o.id} checked={answers[q.id] === o.id} onChange={() => changeAnswer(q.id, o.id)} className="accent-[#d6ad55]" />{o.text}</label>)}</div> :
        <textarea value={typeof answers[q.id] === "string" ? answers[q.id] as string : ""} onChange={e => changeAnswer(q.id, e.target.value)} rows={q.question_type === "essay" ? 7 : 3} maxLength={10000} placeholder="Type your answer..." className="mt-5 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />}
      </section>)}</div><button onClick={submit} disabled={busy || questions.length === 0} className="mt-8 rounded-full bg-[#d6ad55] px-7 py-4 text-xs font-black text-black disabled:opacity-50">{busy ? "Submitting..." : "Submit assessment"}</button></>}
    </>}
  </div></main>;
}
