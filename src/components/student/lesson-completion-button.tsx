"use client";

import { useState } from "react";

export function LessonCompletionButton({ lessonId, initiallyCompleted, initialPosition }: { lessonId: string; initiallyCompleted: boolean; initialPosition: number }) {
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initiallyCompleted ? "This lesson is already marked complete." : "");
  async function save() {
    if (completed) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/student/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, lastPositionSeconds: initialPosition, completed: true })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save progress.");
      setCompleted(Boolean(data.progress.completed_at));
      setMessage("Your learning progress has been saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Request failed."); }
    finally { setBusy(false); }
  }
  return <div className="rounded-2xl border border-white/10 bg-[#111] p-5"><button onClick={save} disabled={busy || completed} className="rounded-full bg-[#d6ad55] px-6 py-3 text-xs font-bold text-black disabled:opacity-50">{busy ? "Saving..." : completed ? "Lesson completed ✓" : "Mark lesson as completed"}</button>{message && <p role="status" className="mt-3 text-xs text-white/55">{message}</p>}</div>;
}
