import clsx from "clsx";

/** Soft blue corner blobs, the background motif of the deck's content slides. */
export function Blobs({ variant = "a" }: { variant?: "a" | "b" }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <svg className={clsx("absolute", variant === "a" ? "-right-40 -top-40 w-[620px]" : "-right-48 top-[38rem] w-[560px]")} viewBox="0 0 600 600">
        <defs>
          <linearGradient id={`g1${variant}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dbeafe" /><stop offset="1" stopColor="#93c5fd" /></linearGradient>
          <linearGradient id={`g2${variant}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#93c5fd" /><stop offset="1" stopColor="#2563eb" /></linearGradient>
        </defs>
        <path fill={`url(#g1${variant})`} opacity="0.75" d="M432 58c76 40 138 118 130 204-8 87-86 182-180 214-95 33-206 3-262-66C64 341 63 233 112 158 162 83 262 41 339 36c34-2 64 7 93 22z" />
        <path fill={`url(#g2${variant})`} opacity="0.55" d="M470 168c48 46 66 128 34 186-31 59-112 93-180 84-69-9-124-62-131-125-7-62 35-135 96-166 61-31 133-25 181 21z" />
      </svg>
      <svg className="absolute -bottom-52 -left-44 w-[520px]" viewBox="0 0 600 600">
        <defs><linearGradient id={`g3${variant}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#bfdbfe" /><stop offset="1" stopColor="#eef4ff" /></linearGradient></defs>
        <path fill={`url(#g3${variant})`} opacity="0.7" d="M384 92c70 34 122 108 118 186-5 79-67 162-151 190-84 29-190 3-238-62-48-66-38-171 12-236 50-64 141-90 259-78z" />
      </svg>
    </div>
  );
}

/** Two-tone title with the blue rule, as on every deck slide. */
export function PageTitle({ first, accent, rest, sub, as = "h1" }: { first: string; accent: string; rest?: string; sub?: string; as?: "h1" | "h2" }) {
  const T = as;
  return (
    <div className="rule">
      <T className={clsx("font-display font-extrabold leading-[1.05]", as === "h1" ? "text-4xl md:text-[56px]" : "text-3xl md:text-[38px]")}>
        {first}<span className="text-royal">{accent}</span>{rest}
      </T>
      {sub && <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-slate">{sub}</p>}
    </div>
  );
}

/** Handwritten accent with a curved arrow that points at the element below/left of it. */
export function HandNote({ text, className, dir = "down", light = false }: { text: string; className?: string; dir?: "down" | "down-left" | "left"; light?: boolean }) {
  const color = light ? "#dbeafe" : "#2563eb";
  const path = dir === "left" ? "M118 22 C 80 4, 40 12, 8 36" : dir === "down-left" ? "M100 6 C 96 40, 70 66, 18 78" : "M60 4 C 82 30, 74 58, 52 84";
  const head = dir === "left" ? "M8 36 l16 -2 M8 36 l6 -14" : dir === "down-left" ? "M18 78 l15 -9 M18 78 l12 8" : "M52 84 l-2 -16 M52 84 l14 -8";
  return (
    <div aria-hidden className={clsx("pointer-events-none select-none", className)}>
      <p className="font-hand -rotate-6 text-[26px] leading-none" style={{ color }}>{text}</p>
      <svg width="130" height="90" viewBox="0 0 130 90" className={dir === "left" ? "-mt-1" : "mt-1"}>
        <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <path d={head} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}
