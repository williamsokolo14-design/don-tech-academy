import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/authorization";
import { LessonCompletionButton } from "@/components/student/lesson-completion-button";
import { createSignedPlaybackToken } from "@/lib/video/cloudflare-stream";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ courseSlug: string; lessonId: string }> };

export default async function LearnLessonPage({ params }: Context) {
  const profile = await requireRole(["student"]);
  const { courseSlug, lessonId } = await params;
  const result = await db.query(
    `SELECT c.id AS course_id, c.title AS course_title, c.slug,
            l.id AS lesson_id, l.title AS lesson_title, l.summary,
            l.content_markdown, l.video_asset_id, l.duration_seconds,
            l.is_preview, m.id AS module_id, m.title AS module_title,
            e.status AS enrolment_status, lp.completed_at, lp.last_position_seconds
       FROM lessons l
       JOIN course_modules m ON m.id = l.module_id
       JOIN courses c ON c.id = m.course_id
       LEFT JOIN enrolments e ON e.course_id = c.id AND e.student_id = $3
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.student_id = $3
      WHERE c.slug = $1 AND l.id = $2
        AND c.status = 'published' AND l.status = 'published'
      LIMIT 1`,
    [courseSlug, lessonId, profile.id]
  );
  const lesson = result.rows[0] as { course_id: string; course_title: string; slug: string; lesson_id: string; lesson_title: string; summary: string; content_markdown: string; video_asset_id: string | null; duration_seconds: number | null; is_preview: boolean; module_title: string; enrolment_status: string | null; completed_at: string | null; last_position_seconds: number } | undefined;
  if (!lesson) notFound();
  const enrolled = lesson.enrolment_status === "active" || lesson.enrolment_status === "completed";
  if (!enrolled && !lesson.is_preview) redirect(`/courses/${courseSlug}`);

  let playbackUrl: string | null = null;
  let videoUnavailable = false;
  if (lesson.video_asset_id && process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN) {
    try {
      const token = await createSignedPlaybackToken(lesson.video_asset_id);
      const customer = process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN;
      playbackUrl = `https://customer-${customer}.cloudflarestream.com/${token}/iframe`;
    } catch { videoUnavailable = true; }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-6 text-[#f5f0e6] sm:px-5 sm:py-10"><div className="mx-auto max-w-4xl">
      <Link href={`/courses/${courseSlug}`} className="text-xs text-[#d6ad55]">← {lesson.course_title}</Link>
      <p className="mt-8 text-xs sm:mt-12 font-bold tracking-[0.2em] text-[#d6ad55]">{lesson.module_title}</p>
      <h1 className="mt-3 break-words text-3xl font-black leading-tight sm:text-4xl">{lesson.lesson_title}</h1>
      {lesson.summary && <p className="mt-4 text-sm leading-7 text-white/50">{lesson.summary}</p>}
      <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#151515]">
        {playbackUrl ? <iframe src={playbackUrl} title={`${lesson.lesson_title} video`} className="aspect-video w-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen /> :
          <div className="flex aspect-video items-center justify-center p-8 text-center"><div><p className="text-sm font-semibold">Lesson video</p><p className="mt-2 text-xs text-white/40">{videoUnavailable ? "The video service could not issue a secure playback token. Please try again later." : lesson.video_asset_id ? "Video playback is not configured. Ask the academy administrator to check the video provider settings." : "No video has been attached to this lesson yet."}</p></div></div>}
      </div>
      <article className="mt-6 rounded-2xl border border-white/10 bg-[#111] p-4 sm:mt-8 sm:p-7"><h2 className="text-xl font-bold">Lesson notes</h2><div className="mt-5 whitespace-pre-wrap text-sm leading-8 text-white/70">{lesson.content_markdown || "Lesson notes will be added by the instructor."}</div></article>
      {enrolled ? <div className="mt-8"><LessonCompletionButton lessonId={lesson.lesson_id} initiallyCompleted={Boolean(lesson.completed_at)} initialPosition={lesson.last_position_seconds || 0} /></div> : <p className="mt-8 rounded-xl border border-[#d6ad55]/20 bg-[#d6ad55]/5 p-4 text-xs text-[#d6ad55]">You are viewing a free preview lesson.</p>}
    </div></main>
  );
}
