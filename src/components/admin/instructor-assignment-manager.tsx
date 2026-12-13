"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Instructor = { id: string; full_name: string; email: string; is_active: boolean; assigned_at: string };

export function InstructorAssignmentManager({ courseId }: { courseId: string }) {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/courses/${courseId}/instructors`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load instructor assignments.");
    setInstructors(data.instructors);
  }, [courseId]);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/courses/${courseId}/instructors`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not assign instructor.");
      setEmail(""); setNotice("Instructor assigned to this course."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/courses/${courseId}/instructors?instructorId=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove instructor.");
      setNotice("Instructor removed from this course."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  return <section className="mt-8 rounded-2xl border border-white/10 bg-[#111] p-4 sm:mt-10 sm:p-6">
    <h2 className="text-xl font-bold">Course instructors</h2>
    <p className="mt-2 text-xs leading-6 text-white/45">Only active accounts with the instructor role can be assigned.</p>
    {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}
    <form onSubmit={assign} className="mt-5 flex flex-col gap-3 sm:flex-row">
      <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Instructor account email" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
      <button disabled={busy} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">Assign instructor</button>
    </form>
    <div className="mt-5 space-y-2">
      {instructors.map(instructor => <div key={instructor.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-4"><div><p className="text-sm font-semibold">{instructor.full_name}</p><p className="mt-1 text-xs text-white/45">{instructor.email}{!instructor.is_active ? " · account disabled" : ""}</p></div><button type="button" disabled={busy} onClick={() => remove(instructor.id)} className="text-xs text-red-300 disabled:opacity-40">Remove</button></div>)}
      {!instructors.length && <p className="text-xs text-white/35">No instructors assigned yet.</p>}
    </div>
  </section>;
}
