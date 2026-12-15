"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Bot, Flame, Gauge, Pause, Play, Search, Sparkles, UserRound, FileText } from "lucide-react";
import LiveGraph from "@/components/LiveGraph";
import { Blobs, HandNote, PageTitle } from "@/components/Deco";
import { type Edit, useWikiStream, type WikiScope } from "@/lib/stream";
import { type Scores, useScores, verdict, VERDICT_COLOR } from "@/lib/scores";

const SCOPES: { id: WikiScope; label: string }[] = [
  { id: "all", label: "Semua wiki" },
  { id: "wikipedia", label: "Wikipedia" },
  { id: "wikidata", label: "Wikidata" },
  { id: "commons", label: "Commons" },
];
const WINDOWS = [200, 500, 1000];
const fmt = new Intl.NumberFormat("id-ID");
const ago = (ts: number) => {
  const d = Math.max(0, Math.round(Date.now() / 1000 - ts));
  return d < 60 ? `${d} dtk` : `${Math.floor(d / 60)} mnt`;
};

function GlassStat({ icon: Icon, value, label, orange = false }: { icon: typeof Bot; value: string; label: string; orange?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
      <span className={clsx("bubble h-10 w-10", orange ? "bubble-orange" : "bubble-white")}><Icon size={18} aria-hidden /></span>
      <div>
        <div className="font-display text-[26px] font-extrabold leading-none text-white">{value}</div>
        <div className="mt-1 text-[12.5px] text-blue-100/80">{label}</div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={clsx("rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
        active ? "bg-white text-deep shadow-[0_8px_18px_-8px_rgba(0,0,0,0.5)]" : "bg-white/10 text-blue-50/85 hover:bg-white/20")}>
      {children}
    </button>
  );
}

function CardHead({ icon: Icon, title, sub, orange = false }: { icon: typeof Bot; title: string; sub?: string; orange?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <span className={clsx("bubble h-11 w-11", orange && "bubble-orange")}><Icon size={20} aria-hidden /></span>
      <div>
        <h2 className="font-display text-[20px] font-extrabold leading-tight">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] leading-snug text-slate">{sub}</p>}
      </div>
    </div>
  );
}

function ProbBar({ p, threshold }: { p: number | null; threshold: number }) {
  if (p === null) return <span className="text-[12px] text-slate">tanpa skor</span>;
  return (
    <span className="flex items-center gap-2">
      <span className="relative h-2 w-16 overflow-hidden rounded-full bg-pale">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(p * 100, 3)}%`, background: p >= threshold ? "#ff7a45" : "#2563eb" }} />
      </span>
      <span className="font-display w-9 text-right text-[13px] font-bold tabular-nums">{p.toFixed(2)}</span>
    </span>
  );
}

function Feed({ feed, scores, onSelect }: { feed: Edit[]; scores: Scores | null; onSelect: (u: string) => void }) {
  return (
    <ol className="divide-y divide-line">
      {feed.map((e) => {
        const { v, p } = verdict(e.user, e.bot, e.anon, scores);
        return (
          <li key={e.id} className="grid grid-cols-[1fr_auto] gap-x-3 py-2.5">
            <button type="button" disabled={e.anon} onClick={() => onSelect(e.user)}
              className="truncate text-left text-[14px] font-bold text-ink enabled:hover:text-royal disabled:cursor-default">
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: VERDICT_COLOR[v] }} />
              {e.anon ? "Anonim" : e.user}
            </button>
            <ProbBar p={p} threshold={scores?.threshold ?? 0.5} />
            <a href={e.url} target="_blank" rel="noreferrer" className="truncate text-[12.5px] text-slate hover:text-royal">
              {e.wiki}: {e.title}
            </a>
            <span className="text-right text-[12px] text-slate">{ago(e.ts)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Lookup({ scores, editsByUser, value, setValue }: { scores: Scores | null; editsByUser: Map<string, Edit[]>; value: string; setValue: (v: string) => void }) {
  const row = value ? scores?.editors[value.trim()] : undefined;
  const live = value ? editsByUser.get(value.trim()) ?? [] : [];
  const isBot = row ? row[0] >= scores!.threshold : false;
  const labelText = row ? (row[1] === 1 ? "Label: bot menurut flag Wikimedia" : row[1] === 2 ? "Label: bot menurut nama akun" : "Label: manusia") : "";
  return (
    <div>
      <CardHead icon={Search} title="Cek akun" sub="Ketik username persis, atau klik nama di daftar suntingan maupun di graf." />
      <label htmlFor="lookup" className="sr-only">Username</label>
      <div className="mt-4 flex items-center gap-2 rounded-2xl border border-line bg-pale/60 px-4 focus-within:border-royal focus-within:bg-white">
        <Search size={16} className="text-slate" aria-hidden />
        <input id="lookup" value={value} onChange={(e) => setValue(e.target.value)} placeholder="contoh: InternetArchiveBot"
          className="h-12 w-full bg-transparent text-[15px] outline-none" autoComplete="off" spellCheck={false} />
      </div>
      {value && !scores && <p className="mt-3 text-[14px] text-slate">Skor model masih dimuat.</p>}
      {value && scores && !row && (
        <p className="mt-3 text-[14px] text-slate">Akun ini tidak ada di snapshot yang dinilai model. Biasanya karena akunnya baru aktif setelah data itu diambil.</p>
      )}
      {row && (
        <div className="mt-4 rounded-2xl bg-pale p-4">
          <div className="flex items-center gap-3">
            <span className={clsx("bubble h-12 w-12", isBot && "bubble-orange")}>{isBot ? <Bot size={22} aria-hidden /> : <UserRound size={22} aria-hidden />}</span>
            <div>
              <div className="font-display text-[34px] font-black leading-none" style={{ color: isBot ? "#f2622e" : "#1d4ed8" }}>{row[0].toFixed(2)}</div>
              <div className="text-[13px] font-semibold">{isBot ? "Terdeteksi bot" : "Terlihat seperti manusia"}</div>
            </div>
          </div>
          <p className="mt-2 text-[12.5px] text-slate">P(bot) dari GraphSAGE, sejenis GNN (model yang menilai akun sambil melihat halaman dan editor di sekitarnya). Akun dianggap bot bila skornya melewati ambang {scores!.threshold.toFixed(2)}. {labelText}.</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["edit", row[2]], ["halaman", row[3]], ["wiki", row[4]]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-white py-2">
                <dt className="text-[12px] text-slate">{k}</dt>
                <dd className="font-display text-lg font-extrabold">{fmt.format(v as number)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {live.length > 0 && (
        <div className="mt-4">
          <p className="text-[13px] font-bold">Suntingan sejak halaman dibuka</p>
          <ul className="mt-1 space-y-1">
            {live.slice(0, 5).map((e) => <li key={e.id} className="truncate text-[13px] text-slate">{e.wiki}: {e.title}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function Legend() {
  const items: [string, string, boolean | "diamond"][] = [
    ["#ff7a45", "Bot (flag Wikimedia)", false], ["#ffb088", "Bot menurut model", false], ["#4f8cff", "Manusia", false],
    ["#b4c6ff", "Belum dinilai", false], ["#94a3b8", "Anonim", false], ["#93c5fd", "Halaman", true], ["#e2e8f0", "Wiki", "diamond"],
  ];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-blue-50/85">
      {items.map(([c, l, sq]) => (
        <li key={l} className="flex items-center gap-2">
          <span className={sq === "diamond" ? "h-2.5 w-2.5 rotate-45" : sq ? "h-3 w-3 rounded-[4px]" : "h-3 w-3 rounded-full"} style={{ background: c }} />{l}
        </li>
      ))}
    </ul>
  );
}

export default function LiveDashboard() {
  const [scope, setScope] = useState<WikiScope>("all");
  const [windowSize, setWindowSize] = useState(500);
  const [paused, setPaused] = useState(false);
  const [showWiki, setShowWiki] = useState(true);
  const [lookup, setLookup] = useState("");
  const snap = useWikiStream({ windowSize, scope, paused });
  const { scores, error } = useScores();
  const [graphH, setGraphH] = useState(560);
  useEffect(() => {
    const update = () => setGraphH(window.innerWidth < 640 ? 380 : 560);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const chart = useMemo(() => snap.minutes.slice(-15).map((m) => ({
    t: new Date(m.t * 1000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), Manusia: m.human, Bot: m.bot,
  })), [snap.minutes]);
  const modelBots = useMemo(() => snap.graph.nodes.filter((n) => n.kind === "editor" && !n.flagBot && verdict(n.label, false, !!n.anon, scores).v === "bot-model").length, [snap.graph, scores]);
  const graph = useMemo(() => showWiki ? snap.graph : {
    nodes: snap.graph.nodes.filter((n) => n.kind !== "wiki"),
    links: snap.graph.links.filter((l) => l.kind !== "in_wiki"),
  }, [snap.graph, showWiki]);
  const snapDate = scores ? new Date(scores.generated_at * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";

  return (
    <main className="relative">
      <Blobs />
      <div className="mx-auto max-w-[1360px] px-5 pb-6 md:px-8">
        <section className="relative pt-10 md:pt-14">
          <PageTitle first="Graf suntingan " accent="Wikimedia" rest=", langsung saat terjadi"
            sub="Suntingan masuk lewat EventStreams, layanan Wikimedia yang mengirim setiap suntingan saat itu juga. Editor, halaman, dan wiki digambar sebagai titik (node). Setiap suntingan menjadi garis (edge) dari editor ke halaman, dan setiap halaman tersambung ke wikinya dengan garis putus-putus. Bot, yaitu akun yang menyunting otomatis lewat program, ditandai oranye. Tandanya diambil dari flag bot (tanda resmi dari Wikimedia) atau dari skor model GraphSAGE." />
          <HandNote text="Titik oranye itu bot!" dir="down" className="absolute bottom-[-84px] right-[29%] z-10 hidden lg:block" />
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="hero-grad relative overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_rgba(16,41,109,0.8)]">
            <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4 md:p-6">
              <GlassStat icon={Gauge} value={snap.perSecond.toFixed(1)} label="suntingan per detik" />
              <GlassStat icon={UserRound} value={fmt.format(snap.windowStats.editors)} label="editor di graf saat ini" />
              <GlassStat icon={FileText} value={fmt.format(snap.windowStats.pages)} label="halaman" />
              <GlassStat icon={Bot} value={fmt.format(snap.windowStats.flagBots + modelBots)} label="akun bot" orange />
            </div>
            <div className="flex flex-wrap items-center gap-2 px-5 md:px-6">
              {SCOPES.map((s) => <Chip key={s.id} active={scope === s.id} onClick={() => setScope(s.id)}>{s.label}</Chip>)}
              <span className="mx-1 h-5 w-px bg-white/20" aria-hidden />
              {WINDOWS.map((w) => <Chip key={w} active={windowSize === w} onClick={() => setWindowSize(w)}>{w} suntingan</Chip>)}
              <Chip active={showWiki} onClick={() => setShowWiki((v) => !v)}>Node Wiki</Chip>
              <button type="button" onClick={() => setPaused((p) => !p)}
                className="ml-auto flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-white/20">
                {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}{paused ? "Lanjutkan" : "Jeda graf"}
              </button>
            </div>
            <LiveGraph graph={graph} scores={scores} height={graphH} onSelect={setLookup} />
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5 md:px-6">
              <Legend />
              <span className="flex items-center gap-2 text-[13px] font-semibold text-blue-50/85">
                <span className={clsx("live-dot h-2.5 w-2.5 rounded-full", snap.connected ? "bg-[#34d399]" : "bg-white/40")} />
                {snap.connected ? "Tersambung ke EventStreams" : "Menyambungkan..."}
              </span>
            </div>
          </div>

          <aside className="card flex max-h-[780px] flex-col">
            <div className="border-b border-line p-5">
              <CardHead icon={Activity} title="Suntingan terbaru"
                sub={error ? "Skor model gagal dimuat, jadi warna hanya memakai flag bot Wikimedia." : scores ? `Angka di kanan adalah P(bot), skor 0 sampai 1 dari model (makin besar, makin mungkin bot). Dihitung dari snapshot, yaitu potongan data per ${snapDate}.` : "Memuat skor model..."} />
            </div>
            <div className="flex-1 overflow-y-auto px-5">
              {snap.feed.length === 0 ? <p className="py-6 text-[14px] text-slate">Menunggu suntingan pertama masuk.</p> : <Feed feed={snap.feed} scores={scores} onSelect={setLookup} />}
            </div>
          </aside>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-6">
            <CardHead icon={Sparkles} title="Suntingan per menit" sub="Semua wiki, dipisah menurut ada atau tidaknya flag bot." />
            {chart.length < 2 ? (
              <p className="mt-4 text-[14px] text-slate">Grafik mulai terisi setelah dua menit penuh sejak halaman dibuka.</p>
            ) : (
              <div className="mt-4 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart} margin={{ left: -18, right: 4, top: 6 }}>
                    <XAxis dataKey="t" tick={{ fontSize: 11, fill: "#475569" }} tickLine={false} axisLine={false} minTickGap={24} />
                    <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #e3ecfb", fontSize: 13 }} />
                    <Area type="monotone" dataKey="Manusia" stackId="1" stroke="#2563eb" fill="#2563eb" fillOpacity={0.2} strokeWidth={2.5} isAnimationActive={false} />
                    <Area type="monotone" dataKey="Bot" stackId="1" stroke="#ff7a45" fill="#ff7a45" fillOpacity={0.25} strokeWidth={2.5} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card p-6">
            <CardHead icon={Flame} title="Halaman paling ramai" sub="Diurutkan menurut degree centrality, yaitu banyaknya editor berbeda yang menyunting halaman itu dalam 10 menit terakhir." orange />
            {snap.trending.length === 0 ? (
              <p className="mt-4 text-[14px] text-slate">Belum ada halaman yang disunting dua orang atau lebih sejak halaman ini dibuka. Daftar terisi dalam beberapa menit.</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {snap.trending.map((t) => (
                  <li key={t.key} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-pale">
                    <span className="font-display grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pale text-[16px] font-black text-royal">{t.editors}</span>
                    <a href={t.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[14px] font-medium hover:text-royal">
                      <span className="text-slate">{t.wiki}: </span>{t.title}
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="card p-6">
            <Lookup scores={scores} editsByUser={snap.editsByUser} value={lookup} setValue={setLookup} />
          </div>
        </section>
      </div>
    </main>
  );
}
