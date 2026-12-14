import type { Metadata } from "next";
import { Database, GraduationCap, Network, Radio, ScanSearch, TriangleAlert } from "lucide-react";
import { Blobs, PageTitle } from "@/components/Deco";

export const metadata: Metadata = { title: "Tentang | WikiGraph Live" };

const TEAM = [
  ["MH", "M. Habiburrohman Al-Fathir", "24031554145"],
  ["MA", "Muhammad Habib Nur Aiman", "24031554142"],
  ["MF", "Muhamad Fadly Syaifullah", "24031554173"],
  ["AD", "Anggoro Daru Prasetyo", "24031554070"],
];

const STEPS = [
  { icon: Radio, title: "Stream suntingan", text: "Browser kamu tersambung langsung ke Wikimedia EventStreams, sekitar 20 suntingan per detik dari ratusan wiki." },
  { icon: Network, title: "Graf bergulir", text: "Setiap suntingan menambah node editor, node halaman, dan edge di antaranya. Graf menyimpan beberapa ratus suntingan terakhir." },
  { icon: Database, title: "Snapshot Neo4j", text: "Untuk melatih model, suntingan selama sekitar dua hari disimpan di Neo4j sebagai graf properti." },
  { icon: ScanSearch, title: "Skor GraphSAGE", text: "Model menilai setiap akun terdaftar dari fitur perilakunya serta halaman dan co-editor di sekitarnya." },
];

export default function TentangPage() {
  return (
    <main className="relative">
      <Blobs variant="a" />
      <div className="mx-auto max-w-[1360px] px-5 md:px-8">
        <header className="pt-10 md:pt-14">
          <PageTitle first="Cara Kerja " accent="WikiGraph" sub="Proyek mata kuliah Graf Sains Data. Kami ingin tahu apakah struktur graf editor dan halaman membantu mengenali akun bot di Wikimedia, termasuk bot yang tidak memakai flag resmi." />
        </header>

        <section className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card p-6 text-center">
              <span className="bubble mx-auto h-16 w-16"><s.icon size={28} aria-hidden /></span>
              <p className="mt-4 text-[13px] font-bold text-royal">Tahap {i + 1}</p>
              <h2 className="font-display mt-1 text-[22px] font-extrabold">{s.title}</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-slate">{s.text}</p>
            </div>
          ))}
        </section>

        <section className="py-14">
          <PageTitle as="h2" first="Tim " accent="Kami" sub="Kelompok 11, kelas 2024C, S1 Sains Data Universitas Negeri Surabaya." />
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {TEAM.map(([ini, name, nim], i) => (
              <li key={nim} className="card p-6 text-center">
                <span className={`font-display mx-auto grid h-24 w-24 place-items-center rounded-full text-[30px] font-black text-white ring-4 ring-blue-100 ${i % 2 ? "bg-deep" : "bg-royal"} shadow-[0_14px_28px_-12px_rgba(29,78,216,0.7)]`}>{ini}</span>
                <p className="font-display mt-5 text-[18px] font-extrabold leading-snug">{name}</p>
                <span className="mt-3 inline-block rounded-full bg-pale px-4 py-1.5 text-[14px] font-bold tabular-nums text-royal">{nim}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-pale px-5 py-4 text-[14px] text-slate">
            <span className="bubble h-10 w-10"><GraduationCap size={18} aria-hidden /></span>
            Mata kuliah Graf Sains Data, Semester Gasal 2026/2027
          </div>
        </section>

        <section className="pb-6">
          <div className="hero-grad grid gap-6 rounded-[28px] p-7 text-white md:grid-cols-[auto_1fr] md:p-9">
            <span className="bubble bubble-white h-14 w-14"><TriangleAlert size={24} aria-hidden /></span>
            <div className="max-w-3xl space-y-3 text-[15px] leading-relaxed text-blue-50/90">
              <h2 className="font-display text-[26px] font-extrabold text-white">Batasan yang perlu diketahui</h2>
              <p>Skor P(bot) berasal dari snapshot, sedangkan feed dan graf di halaman Live berjalan langsung. Akun yang baru muncul setelah snapshot ditandai &ldquo;belum dinilai&rdquo;.</p>
              <p>Label latih memakai flag bot Wikimedia ditambah akun tanpa flag yang namanya jelas bot. Manusia yang memakai alat batch seperti QuickStatements masih bisa terbaca sebagai bot.</p>
              <p>Akun anonim (alamat IP dan akun sementara) selalu dianggap manusia dan tidak dinilai model.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
