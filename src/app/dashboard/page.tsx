import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function DashboardPage() {
  const { data } = await auth.getSession();
  const user = data?.user;

  if (!user) redirect("/login");

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-[#f5f0e6]">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-xs font-black tracking-[0.25em] text-[#d6ad55]">DON TECH ACADEMY</Link>
          <SignOutButton />
        </header>
        <section className="mt-14">
          <p className="text-xs font-bold tracking-[0.2em] text-[#d6ad55]">LEARN. BUILD. INNOVATE.</p>
          <h1 className="mt-4 text-4xl font-black">Welcome, {user.name || user.email}.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/50">Your account is authenticated. Your learning dashboard will show enrolled courses, lesson progress, assignments, and certificates as those LMS modules are implemented.</p>
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#111] p-7">
            <p className="text-sm font-semibold">Account status</p>
            <p className="mt-2 text-sm text-green-300">Signed in successfully</p>
            <p className="mt-4 break-all text-xs text-white/40">Account email: {user.email}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
