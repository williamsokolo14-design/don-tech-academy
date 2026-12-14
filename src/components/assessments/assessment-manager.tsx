"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Course = { id: string; title: string; modules: { id: string; title: string }[] };
type Assessment = { id: string; title: string; course_title: string; kind: string; status: string; question_count: number };

export function AssessmentManager({ role }: { role: "admin" | "instructor" }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selected, setSelected] = useState("");
  const [courseId, setCourseId] = useState("");
  const [questionType, setQuestionType] = useState("single_choice");
  const [optionsText, setOptionsText] = useState("* Option A\nOption B\nOption C");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [c, a] = await Promise.all([fetch("/api/manage/courses"), fetch("/api/manage/assessments")]);
    const cd = await c.json(); const ad = await a.json();
    if (!c.ok || !a.ok) throw new Error(cd.error || ad.error || "Unable to load assessments.");
    setCourses(cd.courses); setAssessments(ad.assessments);
  }, []);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);
  const current = assessments.find(a => a.id === selected);
  const selectedCourse = courses.find(c => c.id === courseId);

  async function createAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch("/api/manage/assessments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create assessment.");
      await load(); setSelected(result.assessment.id); setNotice("Assessment created as a draft. Add questions before publishing.");
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    const formElement = event.currentTarget;
    setBusy(true); setError(""); setNotice("");
    const data = Object.fromEntries(new FormData(formElement).entries());
    const objective = ["single_choice", "multiple_choice", "true_false"].includes(questionType);
    const options = objective ? optionsText.split("\n").map(line => ({ text: line.replace(/^\*\s?/, "").trim(), isCorrect: line.trim().startsWith("*") })).filter(o => o.text) : [];
    try {
      const response = await fetch(`/api/manage/assessments/${selected}/questions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, questionType, options }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not add question.");
      formElement.reset(); await load(); setNotice("Question added successfully.");
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function setStatus(id: string, status: string) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/manage/assessments/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Status update failed.");
      await load(); setNotice(`Assessment ${status}.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
  }

  return <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-6xl">
    <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><MobileMenu label="Account navigation" items={role === "admin" ? [{href:"/admin",label:"Dashboard"},{href:"/admin/catalog",label:"Course catalogue"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/enrolments",label:"Enrolments"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}] : [{href:"/instructor",label:"Dashboard"},{href:"/instructor/courses",label:"Assigned courses"},{href:"/instructor/assessments",label:"Assessments"},{href:"/instructor/reviews",label:"Written answer grading"}]} /></header>
    <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">ASSESSMENT WORKSPACE</p><h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Quizzes & examinations</h1>
    <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Create assessments for courses assigned to you. Draft assessments remain private until published.</p>
    {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">{notice}</p>}
    <div className="mt-7 grid gap-4 sm:mt-9 sm:gap-7 lg:grid-cols-[0.9fr_1.1fr]">
      <form onSubmit={createAssessment} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6">
        <h2 className="text-xl font-bold">Create assessment</h2>
        <input name="title" required minLength={3} maxLength={180} placeholder="Assessment title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
        <select name="courseId" required value={courseId} onChange={e => setCourseId(e.target.value)} className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="">Select course</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <select name="moduleId" defaultValue="" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="">Entire course</option>{selectedCourse?.modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
        <select name="kind" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="quiz">Quiz</option><option value="exam">Examination</option><option value="assignment">Assignment</option></select>
        <textarea name="instructions" rows={3} maxLength={10000} placeholder="Instructions for students" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
        <div className="grid grid-cols-2 gap-3"><label className="text-xs text-white/50">Duration (minutes)<input name="durationMinutes" type="number" min="1" max="600" placeholder="No limit" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label><label className="text-xs text-white/50">Attempts allowed<input name="attemptsAllowed" type="number" min="1" max="20" defaultValue="1" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label></div>
        <label className="block text-xs text-white/50">Pass mark (%)<input name="passMark" type="number" min="0" max="100" defaultValue="50" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label>
        <button disabled={busy || !courses.length} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">Create draft</button>
      </form>
      <div className="space-y-6">
        <section className="rounded-2xl border border-white/10 bg-[#111] p-6"><h2 className="text-xl font-bold">Your assessments</h2><div className="mt-4 space-y-2">{assessments.map(a => <button key={a.id} onClick={() => setSelected(a.id)} className={`block w-full rounded-xl border p-4 text-left ${selected === a.id ? "border-[#d6ad55]/60 bg-[#d6ad55]/5" : "border-white/10 bg-black/30"}`}><span className="block text-sm font-semibold">{a.title}</span><span className="mt-1 block text-xs text-white/40">{a.course_title} · {a.kind} · {a.question_count} questions · {a.status}</span></button>)}{!assessments.length && <p className="text-sm text-white/40">No assessments created yet.</p>}</div></section>
        {current && <section className="rounded-2xl border border-white/10 bg-[#111] p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">{current.title}</h2><p className="mt-1 text-xs text-white/40">{current.question_count} questions · {current.status}</p></div><select value={current.status} onChange={e => setStatus(current.id, e.target.value)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-xs"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
          {current.status === "draft" ? <form onSubmit={addQuestion} className="mt-6 space-y-4 border-t border-white/10 pt-6"><h3 className="font-semibold">Add question</h3><select value={questionType} onChange={e => setQuestionType(e.target.value)} className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="single_choice">Single choice</option><option value="multiple_choice">Multiple choice</option><option value="true_false">True / False</option><option value="short_answer">Short answer (manual grading)</option><option value="essay">Essay (manual grading)</option></select><textarea name="prompt" required maxLength={10000} rows={3} placeholder="Write your question..." className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><label className="block text-xs text-white/50">Points<input name="points" type="number" min="0.01" max="10000" step="0.01" defaultValue="1" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-3 text-sm text-white" /></label>{["single_choice","multiple_choice","true_false"].includes(questionType) && <label className="block text-xs leading-6 text-white/50">Options — put an asterisk (*) before each correct answer, one option per line.<textarea value={optionsText} onChange={e => setOptionsText(e.target.value)} rows={5} className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white" /></label>}<button disabled={busy} className="rounded-full border border-[#d6ad55]/50 px-5 py-3 text-xs font-bold text-[#d6ad55] disabled:opacity-50">Add question</button></form> : <p className="mt-5 text-sm text-white/45">Unpublish this assessment to edit its questions.</p>}
        </section>}
      </div>
    </div>
  </div></main>;
}
