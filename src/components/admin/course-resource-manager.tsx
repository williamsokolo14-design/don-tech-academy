"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Resource = { id: string; title: string; description: string; file_name: string; file_size_bytes: number; is_preview: boolean; status: string; lesson_title: string | null };

const maxBytes = 50 * 1024 * 1024;
const mimeByExtension: Record<string, string> = {
  pdf: "application/pdf", txt: "text/plain", md: "text/markdown", csv: "text/csv", zip: "application/zip",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
};

export function CourseResourceManager({ courseId }: { courseId: string }) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/courses/${courseId}/resources`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load course resources.");
    setResources(data.resources);
  }, [courseId]);

  useEffect(() => { void Promise.resolve().then(load).catch(e => setError(e.message)); }, [load]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    const form = event.currentTarget;
    const fields = new FormData(form);
    try {
      if (file.size > maxBytes) throw new Error("This file is larger than the 50 MB limit.");
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      const contentType = file.type || mimeByExtension[extension] || "application/octet-stream";
      const preparedResponse = await fetch(`/api/admin/courses/${courseId}/resources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fields.get("title"),
          description: fields.get("description"),
          fileName: file.name,
          contentType,
          fileSizeBytes: file.size,
          isPreview: fields.get("isPreview") === "true"
        })
      });
      const prepared = await preparedResponse.json();
      if (!preparedResponse.ok) throw new Error(prepared.error || "Could not prepare file upload.");

      const uploaded = await fetch(prepared.uploadUrl, {
        method: "PUT",
        headers: prepared.uploadHeaders,
        body: file
      });
      if (!uploaded.ok) throw new Error("Object storage rejected the file. Check storage CORS and try again.");

      const completeResponse = await fetch(`/api/admin/resources/${prepared.resource.id}/complete`, { method: "POST" });
      const completed = await completeResponse.json();
      if (!completeResponse.ok) throw new Error(completed.error || "The file was uploaded but could not be verified.");
      form.reset(); setFile(null);
      setNotice("Resource uploaded and verified. It is now available to its permitted learners.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resource upload failed.");
      await load().catch(() => undefined);
    } finally { setBusy(false); }
  }

  return <section className="mt-8 rounded-2xl border border-white/10 bg-[#111] p-4 sm:mt-10 sm:p-6">
    <h2 className="text-xl font-bold">Downloadable resources</h2>
    <p className="mt-2 text-xs leading-6 text-white/45">Upload private course documents up to 50 MB. Files are stored outside the database and delivered through short-lived signed download links.</p>
    {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}
    <form onSubmit={upload} className="mt-5 grid gap-3 sm:grid-cols-2">
      <input name="title" required minLength={2} maxLength={180} placeholder="Resource title" className="rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
      <input name="description" maxLength={2000} placeholder="Description (optional)" className="rounded-xl border border-white/10 bg-black px-4 py-3 text-sm" />
      <input type="file" required accept=".pdf,.txt,.md,.csv,.zip,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onChange={e => setFile(e.target.files?.[0] || null)} className="block w-full text-xs text-white/60 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-xs file:text-white" />
      <label className="flex items-center gap-2 text-xs text-white/55"><input name="isPreview" type="checkbox" value="true" /> Allow public preview download</label>
      <button disabled={busy || !file} className="w-fit rounded-full bg-[#d6ad55] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">{busy ? "Uploading and verifying…" : "Upload resource"}</button>
    </form>
    <div className="mt-6 space-y-2">{resources.map(resource => <article key={resource.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-4"><div><p className="text-sm font-semibold">{resource.title}</p><p className="mt-1 text-xs text-white/40">{resource.file_name} · {(Number(resource.file_size_bytes) / (1024 * 1024)).toFixed(1)} MB · {resource.is_preview ? "Preview" : "Enrolled learners"}{resource.lesson_title ? ` · ${resource.lesson_title}` : ""}</p></div><span className={resource.status === "ready" ? "text-xs text-emerald-300" : "text-xs text-[#d6ad55]"}>{resource.status}</span></article>)}{!resources.length && <p className="text-xs text-white/35">No downloadable resources have been added to this course.</p>}</div>
  </section>;
}
