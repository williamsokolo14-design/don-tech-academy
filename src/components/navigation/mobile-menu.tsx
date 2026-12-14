import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";

export type MenuItem = { href: string; label: string };

export function MobileMenu({ items, label = "Menu" }: { items: MenuItem[]; label?: string }) {
  return (
    <details className="relative shrink-0">
      <summary
        aria-label={label}
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-white/15 text-[#d6ad55] transition hover:border-[#d6ad55]/60 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ad55] [&::-webkit-details-marker]:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <span className="sr-only">Open navigation menu</span>
      </summary>
      <nav aria-label="Account navigation" className="absolute right-0 top-12 z-[70] max-h-[min(75vh,34rem)] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#111] p-2 shadow-2xl shadow-black">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="block min-h-11 rounded-xl px-4 py-3 text-sm text-white/75 transition hover:bg-white/5 hover:text-[#d6ad55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ad55]">
            {item.label}
          </Link>
        ))}
        <div className="mt-2 border-t border-white/10 px-2 pt-3">
          <SignOutButton />
        </div>
      </nav>
    </details>
  );
}
