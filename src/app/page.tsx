import Link from "next/link";
import Image from "next/image";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { getCurrentProfile } from "@/lib/auth/authorization";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Code2,
  GraduationCap,
  Laptop,
  ShieldCheck,
  Sparkles,
  Users
} from "lucide-react";

const programmes = [
  {
    category: "CYBERSECURITY",
    title: "Cybersecurity Foundations",
    description:
      "Build a practical foundation in digital security, networks, threats, and defensive thinking.",
    level: "Beginner friendly",
    duration: "Structured learning path",
    icon: ShieldCheck
  },
  {
    category: "SOFTWARE DEVELOPMENT",
    title: "Web Development",
    description:
      "Learn how modern websites and applications are designed, developed, and shipped.",
    level: "Beginner to intermediate",
    duration: "Project-based",
    icon: Code2
  },
  {
    category: "DIGITAL TECHNOLOGY",
    title: "Technology & Innovation",
    description:
      "Explore practical technology skills and turn ideas into useful digital solutions.",
    level: "All levels",
    duration: "Guided programme",
    icon: Laptop
  }
];

const benefits = [
  "Practical, skill-focused learning",
  "Clear learning paths and progress tracking",
  "Assignments and knowledge assessments",
  "Certificates after programme requirements are met"
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  return (
    <main className="min-h-screen overflow-hidden bg-academy-ink text-academy-cream">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4 lg:px-8">
          <Link href={profile ? "/dashboard" : "/"} className="flex min-w-0 shrink items-center gap-2 sm:gap-3" aria-label="DON TECH ACADEMY home">
            <Image src="/don-tech-logo.png" alt="DON TECH original metallic circuit logo" width={400} height={200} priority className="h-12 w-24 object-contain sm:h-14 sm:w-28" unoptimized />
            <span className="hidden text-[9px] font-bold tracking-[0.28em] text-academy-gold sm:block">ACADEMY</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-white/70 md:flex">
            <a href="#programmes" className="transition hover:text-academy-gold">Programmes</a>
            <a href="#about" className="transition hover:text-academy-gold">Why learn with us</a>
            <a href="#how-it-works" className="transition hover:text-academy-gold">How it works</a>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            {profile ? (
              <Link href="/dashboard" className="hidden rounded-full border border-academy-gold/60 px-3 py-2 text-[11px] font-bold text-academy-gold transition hover:bg-academy-gold/10 sm:inline-flex sm:px-4 sm:text-sm">My dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="rounded-full px-2 py-2 text-[11px] text-white/75 transition hover:text-academy-gold sm:px-4 sm:text-sm">Sign in</Link>
                <Link href="/register" className="inline-flex min-h-10 items-center rounded-full border border-academy-gold/60 px-3 py-2 text-[11px] font-bold text-academy-gold transition hover:bg-academy-gold/10 sm:px-4 sm:text-sm">Sign up</Link>
              </>
            )}
            <Link href="/programmes" className="hidden items-center gap-2 rounded-full bg-academy-gold px-5 py-2.5 text-xs font-bold text-black transition hover:bg-[#e6c477] sm:inline-flex">Explore courses <ArrowRight size={15} /></Link>
            <MobileMenu items={[...(profile ? [{ href: "/dashboard", label: "My dashboard" }] : []), { href: "#programmes", label: "Programmes" }, { href: "#about", label: "Why learn with us" }, { href: "#how-it-works", label: "How it works" }, { href: "/programmes", label: "Explore courses" }, ...(!profile ? [{ href: "/login", label: "Sign in" }, { href: "/register", label: "Sign up" }] : [])]} />
            <MobileMenu items={[...(profile ? [{ href: "/dashboard", label: "My dashboard" }] : []), { href: "#programmes", label: "Programmes" }, { href: "#about", label: "Why learn with us" }, { href: "#how-it-works", label: "How it works" }, { href: "/programmes", label: "Explore courses" }, ...(!profile ? [{ href: "/login", label: "Sign in" }, { href: "/register", label: "Sign up" }] : [])]} />
          </div>
        </div>
      </header>

      <section className="relative">
        <div className="pointer-events-none absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-academy-gold/10 blur-[130px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-5 sm:py-20 md:grid-cols-[1.08fr_0.92fr] md:gap-14 md:py-32 lg:px-8">
          <div className="relative z-10">
            <div className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-academy-gold/30 bg-academy-gold/5 px-4 py-2 text-[10px] font-semibold tracking-[0.2em] text-academy-gold">
              <Sparkles size={13} /> YOUR NEXT CHAPTER STARTS HERE
            </div>
            <h1 className="max-w-3xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Turn your curiosity into <span className="text-academy-gold">capability.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/60 sm:mt-7 sm:text-lg sm:leading-8">
              Develop practical technology skills, work on meaningful projects, and prepare to create your place in the digital world.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row">
              <Link href="/programmes" className="inline-flex items-center justify-center gap-3 rounded-full bg-academy-gold px-7 py-4 text-sm font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#e6c477]">
                Explore programmes <ArrowRight size={17} />
              </Link>
              <a href="#about" className="inline-flex items-center justify-center rounded-full border border-white/15 px-7 py-4 text-sm font-semibold text-white/80 transition hover:border-academy-gold/60 hover:text-academy-gold">
                Discover the academy
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-5 gap-y-3 border-t border-white/10 pt-7 text-xs text-white/45">
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-academy-gold" /> Learn at your pace</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-academy-gold" /> Build practical skills</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-academy-gold" /> Grow with purpose</span>
            </div>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-lg">
            <div className="absolute inset-8 rounded-full bg-academy-gold/10 blur-3xl" />
            <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1a17] to-[#0d0d0d] p-4 shadow-2xl shadow-black sm:rounded-[2rem] sm:p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-academy-gold">THE LEARNING EXPERIENCE</p>
                  <p className="mt-1 text-sm font-semibold">Your future, in progress.</p>
                </div>
                <span className="rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1 text-[10px] text-green-300">Learn • Build • Grow</span>
              </div>
              <div className="my-5 rounded-2xl border border-academy-gold/20 bg-black/40 p-4 sm:my-6 sm:p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-academy-gold text-black">
                  <GraduationCap size={25} />
                </div>
                <p className="mt-6 text-xs tracking-[0.2em] text-white/40">DON TECH ACADEMY</p>
                <p className="mt-2 text-2xl font-black sm:text-3xl">Learn with direction.</p>
                <p className="mt-3 text-sm leading-6 text-white/50">A focused environment for learning technology and developing real-world ability.</p>
                <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-2/3 rounded-full bg-academy-gold" />
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-white/35"><span>Ideas become skills</span><span>Keep moving forward</span></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <BookOpen size={18} className="text-academy-gold" />
                  <p className="mt-3 text-sm font-bold">Structured learning</p>
                  <p className="mt-1 text-xs text-white/40">Clear paths to follow</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <BriefcaseBusiness size={18} className="text-academy-gold" />
                  <p className="mt-3 text-sm font-bold">Practical projects</p>
                  <p className="mt-1 text-xs text-white/40">Learn by doing</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="programmes" className="border-y border-white/10 bg-[#0e0e0e] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-academy-gold">EXPLORE YOUR POTENTIAL</p>
              <h2 className="mt-4 text-3xl font-black sm:text-4xl">Learn skills that move you forward.</h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-white/45">Explore the learning areas planned for the academy. Programme availability and enrolment will be activated as the platform is completed.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {programmes.map((programme) => {
              const Icon = programme.icon;
              return (
                <article key={programme.title} className="group rounded-2xl border border-white/10 bg-black p-7 transition hover:-translate-y-1 hover:border-academy-gold/40">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-academy-gold/20 bg-academy-gold/10 text-academy-gold">
                    <Icon size={22} />
                  </div>
                  <p className="mt-7 text-[10px] font-bold tracking-[0.2em] text-academy-gold">{programme.category}</p>
                  <h3 className="mt-3 text-xl font-bold">{programme.title}</h3>
                  <p className="mt-3 min-h-20 text-sm leading-7 text-white/45">{programme.description}</p>
                  <div className="mt-6 flex flex-wrap gap-2 text-[10px] text-white/45">
                    <span className="rounded-full bg-white/[0.06] px-3 py-2">{programme.level}</span>
                    <span className="rounded-full bg-white/[0.06] px-3 py-2">{programme.duration}</span>
                  </div>
                  <Link href="/programmes" className="mt-7 inline-flex items-center gap-2 text-xs font-bold text-academy-gold transition group-hover:gap-3">Explore published courses <ArrowRight size={14} /></Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="about" className="py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-2 md:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-academy-gold">MORE THAN JUST LESSONS</p>
            <h2 className="mt-4 text-4xl font-black leading-tight">A learning experience built around progress.</h2>
            <p className="mt-6 text-sm leading-8 text-white/50">Technology keeps changing. Your ability to learn, adapt, and build should keep growing too. The academy is being designed to connect guided learning with practical work.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {benefits.map((benefit) => (
                <div key={benefit} className="flex gap-3 text-sm leading-6 text-white/70">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-academy-gold" /> {benefit}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-academy-gold/20 bg-gradient-to-br from-[#1b1811] to-[#0d0d0d] p-8 sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-academy-gold text-black"><Users size={27} /></div>
            <p className="mt-8 text-xs font-bold tracking-[0.2em] text-academy-gold">OUR PROMISE</p>
            <p className="mt-3 text-3xl font-black leading-tight">Learn with purpose. Build with confidence.</p>
            <p className="mt-5 text-sm leading-7 text-white/50">A good learning platform should make it easier to know what to learn next, practise what you have learned, and see the progress you are making.</p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-white/10 bg-[#0e0e0e] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 text-center lg:px-8">
          <p className="text-xs font-bold tracking-[0.25em] text-academy-gold">YOUR LEARNING JOURNEY</p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">Three steps. A stronger future.</h2>
          <div className="mt-12 grid gap-8 text-left md:grid-cols-3">
            {[
              ["01", "Choose your path", "Find a programme that matches your interests and goals."],
              ["02", "Learn and practise", "Work through lessons, resources, and practical assignments."],
              ["03", "Show your progress", "Complete programme requirements and earn recognition for your work."]
            ].map(([number, title, description]) => (
              <div key={number} className="border-t border-academy-gold/40 pt-5">
                <p className="text-sm font-black text-academy-gold">{number}</p>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-white/45">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-5 sm:py-24">
        <div className="mx-auto max-w-5xl rounded-2xl border border-academy-gold/25 bg-gradient-to-r from-[#211b10] to-[#11100d] px-5 py-10 text-center sm:rounded-3xl sm:px-14 sm:py-14">
          <p className="text-xs font-bold tracking-[0.25em] text-academy-gold">LEARN. BUILD. INNOVATE.</p>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black sm:text-5xl">Your next opportunity begins with what you learn today.</h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/50">Take the first step towards building useful skills and creating meaningful work.</p>
          <Link href="/programmes" className="mt-8 inline-flex items-center gap-3 rounded-full bg-academy-gold px-7 py-4 text-sm font-bold text-black transition hover:bg-[#e6c477]">Explore programmes <ArrowRight size={16} /></Link>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-xs text-white/35 sm:flex-row sm:items-center lg:px-3">
          <span>© {new Date().getFullYear()} DON TECH ACADEMY. All rights reserved.</span>
          <span className="tracking-[0.18em] text-academy-gold/70">LEARN. BUILD. INNOVATE.</span>
        </div>
      </footer>
    </main>
  );
}
