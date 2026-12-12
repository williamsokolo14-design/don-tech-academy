import Link from "next/link";
import { requireProfile } from "@/lib/auth/authorization";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function DashboardPage() {
  const profile = await requireProfile();

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <SignOutButton />
        </header>
        <section className="mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">LEARN. BUILD. INNOVATE.</p>
          <h1 className="mt-4 text-4xl font-black">Welcome, {profile.full_name}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Your account is authenticated and linked to an academy learner profile. Course enrolments, lesson progress, assignments, and certificates will appear here as those modules are delivered.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#111] p-7">
              <p className="text-sm font-semibold">Account status</p>
              <p className="mt-2 text-sm text-green-300">Active</p>
              <p className="mt-4 break-all text-xs text-white/40">{profile.email}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#111] p-7">
              <p className="text-sm font-semibold">Academy role</p>
              <p className="mt-2 text-sm capitalize text-[#d6ad55]">{profile.role.replace("_", " ")}</p>
              <p className="mt-4 text-xs text-white/40">Permissions are checked on the server.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
