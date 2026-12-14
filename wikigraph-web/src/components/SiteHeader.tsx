"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const NAV = [
  { href: "/", label: "Live" },
  { href: "/analisis", label: "Analisis" },
  { href: "/tentang", label: "Tentang" },
];

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="bubble" style={{ width: size, height: size }}>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="6" cy="6" r="2.6" fill="currentColor" /><circle cx="18" cy="8" r="2.6" fill="currentColor" /><circle cx="9" cy="18" r="2.6" fill="currentColor" />
        <path d="M8.4 6.6 15.6 7.6M7 8.4l1.6 7.2M16.6 10.2l-5.4 6" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center gap-4 px-5 md:gap-10 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="leading-tight">
            <span className="font-display block text-[19px] font-extrabold">Wiki<span className="text-royal">Graph</span></span>
            <span className="hidden text-[11px] text-slate sm:block">Graf untuk deteksi bot</span>
          </span>
        </Link>
        <nav className="flex gap-1.5 whitespace-nowrap text-[15px]">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href}
                className={clsx("rounded-full px-4 py-1.5 font-semibold transition-colors",
                  active ? "bg-royal text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,0.8)]" : "text-slate hover:bg-pale hover:text-royal")}>
                {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
