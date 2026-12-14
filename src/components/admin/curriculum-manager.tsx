"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { MobileMenu } from "@/components/navigation/mobile-menu";

type Module = { id: string; title: string; description: string; position: number };
type Lesson = { id: string; title: string; summary: string; position: number; status: string; duration_seconds: number | null; is_preview: boolean };

export function CurriculumManager({ courseId, courseTitle, basePath = "/admin" }: { courseId: string; courseTitle: string; basePath?: "/admin" | "/instructor" }) {\n  const menuItems = basePath === "/admin" ? [{href:"/admin",label:"Dashboard"},{href:"/admin/catalog",label:"Course catalogue"},{href:"/admin/enrolments",label:"Enrolments"},{href:"/admin/assessments",label:"Assessments"},{href:"/admin/reviews",label:"Written answer grading"},{href:"/admin/approvals",label:"Result approvals"},{href:"/admin/certificates",label:"Certificates"}] : [{href:"/instructor",label:"Dashboard"},{href:"/instructor/courses",label:"Assigned courses"},{href:"/instructor/assessments",label:"Assessments"},{href:"/instructor/reviews",label:"Written answer grading"}];
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoAssetId, setVideoAssetId] = useState("");
  const [selectedModule, setSelectedModule] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/courses/${courseId}/modules`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load modules.");
    setModules(data.modules);
    if (!selectedModule && data.modules.length) setSelectedModule(data.modules[0].id);
  }, [courseId, selectedModule]);

  const loadLessons = useCallback(async () => {
    if (!selectedModule) { setLessons([]); return; }
    const response = await fetch(`/api/admin/modules/${selectedModule}/lessons`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load lessons.");
    setLessons(data.lessons);
  }, [selectedModule]);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);
  useEffect(() => { void Promise.resolve().then(loadLessons).catch(e => setError(e.message)); }, [loadLessons]);

  async function uploadVideo() {
    if (!videoFile) return;
    setUploading(true); setError(""); setUploadMessage("Preparing secure upload…");
    try {
      const prepare = await fetch("/api/admin/videos/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, name: videoFile.name, maxDurationSeconds: 7200 })
      });
      const prepared = await prepare.json();
      if (!prepare.ok) throw new Error(prepared.error || "Could not prepare video upload.");

      const form = new FormData();
      form.append("file", videoFile);
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", prepared.uploadUrl);
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error("Cloudflare rejected the upload. Check the file format and try again."));
        };
        xhr.onerror = () => reject(new Error("Network error while uploading the video."));
        xhr.onabort = () => reject(new Error("Video upload was cancelled."));
        xhr.upload.onprogress = event => {
          if (event.lengthComputable) setUploadMessage(`Uploading video… ${Math.round((event.loaded / event.total) * 100)}%`);
        };
        xhr.send(form);
      });
      setVideoAssetId(prepared.videoAssetId);
      setUploadMessage("Upload received. Cloudflare may need time to process the video; keep this asset ID with the lesson.");
      setVideoFile(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Video upload failed.");
      setUploadMessage("");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>, kind: "module" | "lesson") {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    if (kind === "lesson") payload.videoAssetId = videoAssetId || String(payload.videoAssetId || "");
    setBusy(true); setError("");
    const endpoint = kind === "module"
      ? `/api/admin/courses/${courseId}/modules`
      : `/api/admin/modules/${selectedModule}/lessons`;
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save curriculum item.");
      form.reset();
      if (kind === "lesson") { setVideoAssetId(""); setVideoFile(null); setUploadMessage(""); await loadLessons(); }
      else await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function changeLessonStatus(id: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/lessons/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update lesson.");
      await loadLessons();
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-5xl">
      <header className="flex flex-col items-start justify-between gap-4 border-b sm:flex-row sm:items-center border-white/10 pb-6"><Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link><div className="flex flex-wrap items-center gap-3"><Link href={basePath === "/admin" ? "/admin/catalog" : "/instructor/courses"} className="text-xs text-white/50">{basePath === "/admin" ? "Catalogue" : "Assigned courses"}</Link><SignOutButton /></div></header>
      <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">CURRICULUM EDITOR</p><h1 className="mt-3 break-words text-3xl font-black leading-tight sm:text-4xl">{courseTitle}</h1>
      {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}</p>}
      <div className="mt-7 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-2">
        <form onSubmit={e => submit(e, "module")} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><h2 className="text-xl font-bold">Add module</h2><input name="title" required minLength={2} maxLength={160} placeholder="Module title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><textarea name="description" rows={3} maxLength={3000} placeholder="Module description" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="position" type="number" min="0" defaultValue={modules.length} className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><button disabled={busy} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black">Add module</button></form>
        <form onSubmit={e => submit(e, "lesson")} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-6"><h2 className="text-xl font-bold">Add lesson</h2><select required value={selectedModule} onChange={e => setSelectedModule(e.target.value)} className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm"><option value="">Choose module</option>{modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select><input name="title" required minLength={2} maxLength={160} placeholder="Lesson title" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="summary" maxLength={1000} placeholder="Lesson summary" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><textarea name="contentMarkdown" rows={4} maxLength={50000} placeholder="Lesson notes / Markdown content" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
          <div className="space-y-3 rounded-xl border border-white/10 bg-black/50 p-4"><p className="text-xs font-semibold text-[#d6ad55]">LESSON VIDEO</p><input type="file" accept="video/*" onChange={e => setVideoFile(e.target.files?.[0] || null)} className="block w-full text-xs text-white/60 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-xs file:text-white" /><button type="button" onClick={uploadVideo} disabled={!videoFile || uploading} className="rounded-full border border-[#d6ad55]/50 px-4 py-2 text-xs font-semibold text-[#d6ad55] disabled:opacity-40">{uploading ? "Uploading…" : "Upload to Cloudflare Stream"}</button>{uploadMessage && <p role="status" className="text-xs text-emerald-300">{uploadMessage}</p>}<label className="block text-xs text-white/45">Cloudflare video asset ID (filled automatically after upload, or enter an existing ID)<input name="videoAssetId" value={videoAssetId} onChange={e => setVideoAssetId(e.target.value)} placeholder="Video asset ID (optional)" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white" /></label></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><input name="durationSeconds" type="number" min="0" placeholder="Duration (seconds)" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /><input name="position" type="number" min="0" placeholder="Position" className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" /></div><label className="flex items-center gap-2 text-xs text-white/60"><input name="isPreview" type="checkbox" value="true" /> Allow as preview lesson</label><button disabled={busy || uploading || !selectedModule} className="rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">Add lesson</button></form>
      </div>
      <section className="mt-12"><h2 className="text-2xl font-bold">Course modules</h2><div className="mt-5 space-y-3">{modules.map(m => <article key={m.id} className="rounded-xl border border-white/10 bg-[#111] p-5"><h3 className="font-semibold">{m.position + 1}. {m.title}</h3><p className="mt-2 text-sm text-white/45">{m.description}</p></article>)}{modules.length === 0 && <p className="text-sm text-white/40">No modules yet. Add the first module above.</p>}</div></section>
      <section className="mt-12"><h2 className="text-2xl font-bold">Lessons in selected module</h2><div className="mt-5 space-y-3">{lessons.map(lesson => <article key={lesson.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111] p-5"><div><h3 className="font-semibold">{lesson.position + 1}. {lesson.title}</h3><p className="mt-1 text-xs text-white/40">{lesson.status} · {lesson.is_preview ? "Preview" : "Enrolled learners"} · {lesson.duration_seconds ? Math.ceil(lesson.duration_seconds / 60) + " min" : "Duration not set"}</p></div><select aria-label={`Publication status for ${lesson.title}`} value={lesson.status} onChange={e => changeLessonStatus(lesson.id, e.target.value)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-xs"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></article>)}{lessons.length === 0 && <p className="text-sm text-white/40">No lessons in this module yet.</p>}</div></section>
    </div></main>
  );
}
