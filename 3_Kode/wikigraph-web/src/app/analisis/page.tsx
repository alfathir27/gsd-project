import type { Metadata } from "next";
import { Boxes, CalendarClock, Crown, FileText, Globe, Link2, Network, PieChart, Share2, UserRound, UsersRound } from "lucide-react";
import analysis from "../../../public/data/analysis.json";
import m2 from "../../../public/data/m2.json";
import { TeX } from "@/components/Math";
import SubgraphView from "@/components/SubgraphView";
import { DegreeChart, HomophilyChart, HomophilyWikiChart, ModelChart, TemporalChart } from "@/components/AnalysisCharts";
import { Blobs, HandNote, PageTitle } from "@/components/Deco";

export const metadata: Metadata = { title: "Analisis graf | WikiGraph Live" };

const id = new Intl.NumberFormat("id-ID");
const pct = (v: number, d = 1) => `${(v * 100).toLocaleString("id-ID", { maximumFractionDigits: d })}%`;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sci = (v: number) => {
  const [m, e] = v.toExponential(1).split("e");
  return `${m.replace(".", ",")} × 10${[...String(Number(e))].map((ch) => SUP[ch]).join("")}`;
};
const date = (t: number) => new Date(t * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

type Icon = typeof Network;

function Pill({ icon: I, value, label, orange = false }: { icon: Icon; value: string; label: string; orange?: boolean }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={orange ? "bubble bubble-orange h-12 w-12" : "bubble h-12 w-12"}><I size={22} aria-hidden /></span>
      <div className="min-w-0">
        <div className="text-[12.5px] text-slate">{label}</div>
        <div className="font-display text-[26px] font-black leading-tight">{value}</div>
      </div>
    </div>
  );
}

function Section({ first, accent, lead, children }: { first: string; accent: string; lead?: string; children: React.ReactNode }) {
  return (
    <section className="py-12 md:py-16">
      <PageTitle as="h2" first={first} accent={accent} sub={lead} />
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px] font-bold text-royal">{children}</p>;
}

export default function AnalisisPage() {
  const a = analysis;
  const c = a.counts;
  const models = [
    { key: "mlp", name: "MLP" }, { key: "sign", name: "SIGN" }, { key: "sage", name: "GraphSAGE" }, { key: "gat", name: "GAT" },
  ].map(({ key, name }) => {
    const m = a.models[key as keyof typeof a.models];
    return { name, pr: m.pr_auc_mean, prStd: m.pr_auc_std, f1: m.f1_mean, roc: m.roc_auc_mean };
  });

  const KEY: Record<string, keyof typeof m2.temporal.models> = { MLP: "mlp", SIGN: "sign", GraphSAGE: "sage", GAT: "gat" };
  const tm = (name: string) => m2.temporal.models[KEY[name]];

  return (
    <main className="relative">
      <Blobs variant="a" />
      <div className="mx-auto max-w-[1360px] px-5 md:px-8">
        <header className="pt-10 md:pt-14">
          <PageTitle first="Analisis " accent="Graf" sub={`${id.format(a.window.edits)} suntingan Wikimedia dari ${date(a.window.from)} sampai ${date(a.window.to)}. Data ini adalah snapshot, yaitu potongan data pada rentang waktu tersebut, yang disimpan di Neo4j (basis data khusus graf). Node adalah titik di graf (editor, halaman, atau wiki) dan edge adalah garis penghubungnya.`} />
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Pill icon={UserRound} value={id.format(c.editors)} label="Node editor" />
            <Pill icon={FileText} value={id.format(c.pages)} label="Node halaman" />
            <Pill icon={Globe} value={id.format(c.wikis)} label="Node wiki" />
            <Pill icon={Link2} value={id.format(c.edges)} label="Edge EDITED (editor menyunting halaman)" />
          </div>
        </header>

        <Section first="Definisi " accent="Graf" lead="Grafnya heterogen, artinya punya lebih dari satu jenis node dan edge. Ada tiga jenis node (Editor, Page, Wiki) dan dua jenis edge: EDITED dari editor ke halaman, dan IN_WIKI dari halaman ke wikinya. Bagian editor ke halaman bersifat bipartit, jadi garis hanya menghubungkan editor dengan halaman, tidak pernah editor dengan editor.">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="card p-6 text-[17px]">
              <Label>Definisi formal</Label>
              <TeX block>{String.raw`\begin{aligned}
G &= (V,\,E,\,\tau,\,\phi)\\
V &= V_{\text{editor}} \cup V_{\text{page}} \cup V_{\text{wiki}}\\
E &\subseteq (V_{\text{editor}}\times V_{\text{page}}) \cup (V_{\text{page}}\times V_{\text{wiki}})\\
\tau &: V \to \{\text{Editor},\ \text{Page},\ \text{Wiki}\}\\
\phi &: E \to \{\texttt{EDITED},\ \texttt{IN\_WIKI}\}
\end{aligned}`}</TeX>
              <p className="mt-3 text-[14px] leading-relaxed text-slate">τ memberi jenis pada setiap node, φ memberi jenis pada setiap edge.</p>
            </div>
            <div className="grid gap-6">
              <div className="card p-6 text-[16px]">
                <Label>Matriks ketetanggaan dan degree</Label>
                <TeX block>{String.raw`A=\begin{pmatrix}\mathbf{0} & B\\ B^{\top} & \mathbf{0}\end{pmatrix},\qquad \deg(e)=\sum_{p}B_{ep}`}</TeX>
                <p className="mt-3 text-[14px] leading-relaxed text-slate">B mencatat editor mana menyunting halaman mana. Degree adalah banyaknya garis yang menempel pada sebuah node, jadi degree editor sama dengan jumlah halaman berbeda yang ia sunting.</p>
              </div>
              <div className="card p-6 text-[16px]">
                <Label>Kemiripan halaman (Jaccard)</Label>
                <TeX block>{String.raw`J(p,q)=\frac{|N(p)\cap N(q)|}{|N(p)\cup N(q)|}`}</TeX>
                <p className="mt-3 text-[14px] leading-relaxed text-slate">Jaccard menilai kemiripan dua halaman dari editornya: jumlah editor yang menyunting keduanya dibagi jumlah editor gabungan. Nilainya 0 bila tidak ada editor yang sama dan 1 bila editornya persis sama.</p>
              </div>
            </div>
          </div>
        </Section>

        <Section first="Seperti apa " accent="Grafnya?" lead="Potongan kecil graf (subgraf) di sekitar satu halaman Wikipedia bahasa Inggris, sampai dua langkah dari halaman itu. Langkah pertama adalah editor yang menyuntingnya, langkah kedua adalah tiga halaman lain yang terakhir disunting tiap editor. Setiap halaman tersambung ke wikinya (garis putus-putus). Nama akun manusia disamarkan, begitu juga halaman pengguna, sehingga wiki halaman pengguna tidak ditampilkan.">
          <div className="relative">
            <div className="card overflow-hidden"><SubgraphView data={a.subgraph} /></div>
            <HandNote text="Data asli dari Neo4j" dir="left" className="absolute -top-16 right-4 hidden md:block" />
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-slate">
            {[["#ff7a45", "Bot", "h-3 w-3 rounded-full"], ["#2563eb", "Editor manusia", "h-3 w-3 rounded-full"], ["#94a3b8", "Anonim", "h-3 w-3 rounded-full"], ["#93c5fd", "Halaman", "h-3 w-3 rounded-[4px]"], ["#1e3a8a", "Wiki", "h-2.5 w-2.5 rotate-45"]].map(([col, l, shape]) => (
              <li key={l} className="flex items-center gap-2"><span className={shape} style={{ background: col }} />{l}</li>
            ))}
          </ul>
        </Section>

        <Section first="Struktur " accent="Graf" lead="Grafnya sangat jarang, tetapi hampir semua node masih berada di satu komponen terhubung, yaitu bagian graf yang node-nya bisa saling dicapai lewat garis. Bot berperan sebagai hub: satu akun bot terhubung ke banyak sekali halaman.">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Pill icon={Boxes} value={sci(a.density)} label="Density (kepadatan) graf editor-halaman" />
            <Pill icon={FileText} value={pct(a.pages_deg1)} label="Halaman dengan satu editor" />
            <Pill icon={Share2} value={pct(a.giant)} label={`Komponen terbesar (${id.format(a.components)} komponen)`} />
            <Pill icon={Network} value={`${a.median_degree.bot} vs ${a.median_degree.human}`} label="Median degree (halaman per akun) bot vs manusia" orange />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="card p-6 text-[16px]">
              <Label>Density (kepadatan)</Label>
              <TeX block>{String.raw`\rho=\frac{|E_{\texttt{EDITED}}|}{|V_{\text{editor}}|\,|V_{\text{page}}|}`}</TeX>
              <p className="mt-3 text-[14px] leading-relaxed text-slate">Density membandingkan jumlah garis yang ada dengan jumlah garis yang mungkin ada. Dari {id.format(c.editors)} editor dan {id.format(c.pages)} halaman, hanya {id.format(c.edges)} pasangan yang benar-benar terhubung.</p>
            </div>
            <div className="card p-6">
              <Label>Sebaran degree editor (% akun)</Label>
              <div className="mt-3"><DegreeChart {...a.degree_hist} /></div>
            </div>
          </div>
        </Section>

        <Section first="Homophily atau " accent="Heterofili" lead="Homophily adalah kecenderungan node terhubung dengan node yang mirip, dan kebalikannya disebut heterofili. Dua editor kami sebut bertetangga bila pernah menyunting halaman yang sama. Kalau bot memang cenderung bertetangga dengan bot, GNN (model yang menebak label node sambil melihat tetangganya) cukup meniru label tetangga. Data kami tidak menunjukkan pola itu.">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <Label>Porsi tetangga bot rata-rata</Label>
              <div className="text-[16px]"><TeX block>{String.raw`\bar{h}_c=\frac{1}{|V_c|}\sum_{v\in V_c}\frac{|\{u\in N(v):\,y_u=\text{bot}\}|}{|N(v)|}`}</TeX></div>
              <div className="mt-2"><HomophilyChart {...a.homophily} /></div>
            </div>
            <div className="hero-grad rounded-[24px] p-7 text-white shadow-[0_24px_50px_-28px_rgba(16,41,109,0.9)]">
              <span className="bubble bubble-white h-12 w-12"><PieChart size={22} aria-hidden /></span>
              <h3 className="font-display mt-4 text-[26px] font-extrabold leading-tight">Graf heterofilik terhadap label</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-blue-50/90">
                Porsi tetangga bot pada akun bot ({pct(a.homophily.bot)}) malah sedikit lebih rendah daripada pada akun manusia ({pct(a.homophily.human)}). Jadi label bot tidak menular lewat tetangga. Batang abu-abu di grafik adalah base rate, yaitu porsi bot di seluruh akun, sebagai pembanding.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-blue-50/90">
                Petunjuk dari graf datang dari bentuk hubungannya: berapa banyak halaman yang disunting, halaman apa saja, dan bagaimana perilaku co-editor (editor lain di halaman yang sama). Karena itu model memakai skip connection, jalur pintas yang membawa fitur akun itu sendiri (ciri angka seperti jumlah suntingan) langsung ke tahap akhir supaya tidak tertutup informasi tetangga.
              </p>
            </div>
          </div>
        </Section>


        <section className="-mt-6 pb-12 md:pb-16">
          <div className="card p-6">
            <Label>Homophily per jenis wiki (porsi tetangga yang bot)</Label>
            <div className="mt-3"><HomophilyWikiChart rows={m2.analysis.homophily_per_wiki} /></div>
            <p className="mt-2 text-[14px] leading-relaxed text-slate">Di Wikipedia porsinya hampir sama untuk bot dan manusia. Di Wikidata dan Commons, manusia justru lebih sering bertetangga dengan bot, karena halaman yang mereka sunting juga banyak disentuh bot.</p>
          </div>
        </section>

        <Section first="Komunitas di " accent="Graf Co-edit" lead={`Di graf co-edit, dua editor terhubung bila menyunting halaman yang sama (proyeksi B·Bᵀ, ${id.format(m2.analysis.coedit.nodes)} editor dan ${id.format(m2.analysis.coedit.edges)} edge). Komunitas adalah kelompok editor yang garis di dalamnya jauh lebih rapat daripada garis ke luar. Kelompok ini dicari dengan dua algoritma, Louvain dan Leiden.`}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="card overflow-hidden">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-royal text-white">
                  <tr><th className="px-5 py-3 font-bold">Metode</th><th className="px-5 py-3 font-bold">Modularity</th><th className="px-5 py-3 font-bold">Komunitas</th><th className="px-5 py-3 font-bold">Terbesar</th></tr>
                </thead>
                <tbody>
                  {m2.analysis.communities.map((c) => (
                    <tr key={c.method} className="border-t border-line">
                      <td className="px-5 py-3 font-bold">{c.method}</td>
                      <td className="px-5 py-3 tabular-nums">{c.modularity.toFixed(3)}</td>
                      <td className="px-5 py-3 tabular-nums">{id.format(c.communities)}</td>
                      <td className="px-5 py-3 tabular-nums">{id.format(c.largest)} editor</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-line px-5 py-4 text-[13px] leading-relaxed text-slate">
                Modularity menilai seberapa jelas pembagian komunitas, dari 0 sampai 1, dan di atas 0,3 sudah dianggap jelas. Leiden adalah perbaikan Louvain yang menjamin setiap komunitas tersambung, dan hasilnya di sini sedikit lebih baik.
              </p>
            </div>
            <div className="hero-grad rounded-[24px] p-7 text-white shadow-[0_24px_50px_-28px_rgba(16,41,109,0.9)]">
              <span className="bubble bubble-white h-12 w-12"><UsersRound size={22} aria-hidden /></span>
              <h3 className="font-display mt-4 text-[26px] font-extrabold leading-tight">Bot tidak punya komunitas sendiri</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-blue-50/90">
                Dari {m2.analysis.communities[1].size_ge5} komunitas Leiden berukuran lima editor atau lebih, tidak ada satu pun yang mayoritas anggotanya bot. {id.format(m2.analysis.communities[1].bots_in_graph)} bot di graf co-edit tersebar di komunitas yang didominasi manusia.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-blue-50/90">Ini sejalan dengan hasil homophily. Komunitas terbentuk mengikuti topik dan wiki yang disunting, dan jenis akun tidak banyak berpengaruh.</p>
            </div>
          </div>
          <div className="card mt-6 overflow-hidden">
            <p className="px-5 pt-5 text-[13px] font-bold text-royal">Delapan komunitas Leiden terbesar</p>
            <ol className="mt-2 divide-y divide-line">
              {m2.analysis.communities[1].top.map((t, i) => (
                <li key={i} className="flex items-center gap-4 px-5 py-2.5 text-[14px]">
                  <span className="font-display w-16 font-black text-royal">{id.format(t.size)}</span>
                  <span className="flex-1 text-slate">editor, wiki dominan <span className="font-semibold text-ink">{t.top_wiki}</span></span>
                  <span className="tabular-nums">{pct(t.bot_share)} bot</span>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        <Section first="Sentralitas " accent="PageRank" lead="PageRank adalah skor kepentingan node, salah satu ukuran sentralitas. Sebuah node dianggap penting kalau terhubung dengan banyak node, terutama node yang juga penting. Kami menghitungnya pada graf editor-halaman yang dibaca tak berarah dan tanpa bobot, dengan damping 0,85 (peluang terus mengikuti garis sebelum melompat acak). Akun yang menyunting banyak halaman ramai mendapat skor tinggi.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Pill icon={Crown} value={pct(m2.analysis.pagerank.bot_share_top100, 0)} label="Bot di 100 PageRank teratas" orange />
            <Pill icon={PieChart} value={m2.analysis.pagerank.auc_as_bot_score.toFixed(3)} label="ROC-AUC PageRank saja sebagai skor bot" />
            <Pill icon={Network} value={m2.analysis.pagerank.ap_as_bot_score.toFixed(3)} label="PR-AUC PageRank saja" />
          </div>
          <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-slate">Dua angka terakhir menilai PageRank kalau dipakai langsung sebagai skor bot. ROC-AUC adalah peluang sebuah bot mendapat skor lebih tinggi daripada manusia yang dipilih acak (0,5 berarti menebak asal, 1 sempurna). PR-AUC mengukur seberapa baik bot ditemukan tanpa banyak salah tuduh. Ukuran ini cocok saat bot sangat sedikit, dan menebak asal hanya mendapat sekitar 0,01.</p>
          <div className="card mt-6 overflow-hidden">
            <p className="px-5 pt-5 text-[13px] font-bold text-royal">Editor dengan PageRank tertinggi (× 10⁻⁴)</p>
            <ol className="mt-2 divide-y divide-line">
              {m2.analysis.pagerank.top_editors.map((e) => (
                <li key={e.name} className="flex items-center gap-4 px-5 py-2.5 text-[14px]">
                  <span className="h-3 w-3 rounded-full" style={{ background: e.bot ? "#ff7a45" : "#2563eb" }} />
                  <span className="flex-1 font-semibold">{e.name}</span>
                  <span className="tabular-nums text-slate">{e.pr.toFixed(2)}</span>
                </li>
              ))}
            </ol>
            <p className="border-t border-line px-5 py-4 text-[13px] leading-relaxed text-slate">
              PageRank saja sudah lumayan memisahkan bot, tetapi PR-AUC-nya jauh di bawah GraphSAGE (0,652). Sentralitas membantu, tetapi model tetap perlu melihat perilaku akun.
            </p>
          </div>
        </Section>

        <Section first="Hasil " accent="Model" lead="Kami membandingkan empat model. MLP hanya melihat fitur akun itu sendiri, tanpa graf. Tiga lainnya GNN: SIGN merata-ratakan informasi tetangga sekali di awal, GraphSAGE belajar cara terbaik merangkum tetangga, dan GAT memberi bobot berbeda untuk tiap tetangga. Data dibagi acak menjadi data latih, validasi, dan uji (70%, 15%, 15%) sebanyak lima kali, dengan porsi bot dijaga sama di tiap bagian. Ukuran utamanya PR-AUC karena bot hanya sekitar satu persen akun terdaftar.">
          <div className="card p-6 text-[16px]">
            <Label>Message passing dua lapis</Label>
            <TeX block>{String.raw`\begin{aligned}
h_p^{(1)} &= \sigma\big(W_1 x_p + \operatorname{AGG}\{x_o : o\to p\}\big)\\
h_e^{(2)} &= \sigma\big(W_2 h_e^{(1)} + \operatorname{AGG}\{h_p^{(1)} : p\in N(e)\}\big)\\
\hat y_e &= \operatorname{softmax}\big(W h_e^{(2)} + W_{\text{skip}}\,x_e\big)
\end{aligned}`}</TeX>
            <p className="mt-3 text-[14px] leading-relaxed text-slate">Message passing adalah cara kerja GNN: setiap node mengumpulkan informasi dari tetangganya (AGG), lalu memperbarui dirinya. Di lapis pertama halaman mengumpulkan informasi dari editor yang menyuntingnya. Di lapis kedua editor mengumpulkan dari halaman-halaman yang ia sunting. Suku W_skip adalah skip connection yang membawa fitur akun langsung ke hasil akhir.</p>
          </div>
          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="card p-6"><ModelChart rows={models} />
              <p className="mt-3 text-[14px] leading-relaxed text-slate">F1 menggabungkan precision (dari akun yang ditebak bot, berapa persen yang benar bot) dan recall (dari semua bot, berapa persen yang berhasil ditemukan) menjadi satu angka 0 sampai 1. F1 dihitung setelah skor dipotong dengan ambang, yaitu batas skor untuk memutuskan bot.</p>
            </div>
            <div className="card overflow-hidden">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-royal text-white">
                  <tr><th className="px-5 py-3 font-bold">Model</th><th className="px-5 py-3 font-bold">PR-AUC</th><th className="px-5 py-3 font-bold">ROC-AUC</th></tr>
                </thead>
                <tbody>
                  {models.map((m) => (
                    <tr key={m.name} className="border-t border-line">
                      <td className="px-5 py-3 font-bold">{m.name}</td>
                      <td className="px-5 py-3 tabular-nums">{m.pr.toFixed(3)} <span className="text-slate">± {m.prStd.toFixed(3)}</span></td>
                      <td className="px-5 py-3 tabular-nums">{m.roc.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-line px-5 py-4 text-[13px] leading-relaxed text-slate">
                Angka setelah ± adalah simpangan baku, yaitu seberapa jauh hasil berubah antar-pembagian data. Selisih GraphSAGE dan MLP masih lebih kecil dari simpangan itu, jadi keduanya belum bisa dibilang berbeda. Data latih: {id.format(a.model_data.labeled)} akun terdaftar, {id.format(a.model_data.bots)} bot.
              </p>
            </div>
          </div>
        
          <div className="mt-10">
            <PageTitle as="h2" first="Uji " accent="Temporal" sub={`Uji temporal menguji model pada data yang lebih baru tanpa melatihnya lagi. Model yang dilatih pada snapshot A (29 November sampai 1 Desember) langsung dipakai menilai snapshot B (${date(m2.temporal.window.from)} sampai ${date(m2.temporal.window.to)}). Akun baru adalah akun yang tidak muncul di snapshot A, jadi model belum pernah melihatnya.`} />
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Pill icon={CalendarClock} value={id.format(m2.temporal.counts.registered)} label="Akun terdaftar di snapshot B" />
              <Pill icon={UserRound} value={id.format(m2.temporal.counts.new_accounts)} label="Akun baru" />
              <Pill icon={Network} value={`${m2.temporal.counts.new_bots}`} label="Bot di antara akun baru" orange />
            </div>
            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
              <div className="card p-6">
                <Label>PR-AUC per model</Label>
                <div className="mt-3"><TemporalChart rows={models.map((m) => ({ name: m.name, a: m.pr, bAll: tm(m.name).semua.pr_auc, bNew: tm(m.name).baru.pr_auc }))} /></div>
              </div>
              <div className="card overflow-hidden">
                <table className="w-full text-left text-[14px]">
                  <thead className="bg-royal text-white">
                    <tr><th className="px-4 py-3 font-bold">Model</th><th className="px-4 py-3 font-bold">PR-AUC akun baru</th><th className="px-4 py-3 font-bold">ROC-AUC akun baru</th></tr>
                  </thead>
                  <tbody>
                    {models.map((m) => (
                      <tr key={m.name} className="border-t border-line">
                        <td className="px-4 py-3 font-bold">{m.name}</td>
                        <td className="px-4 py-3 tabular-nums">{tm(m.name).baru.pr_auc.toFixed(3)}</td>
                        <td className="px-4 py-3 tabular-nums">{tm(m.name).baru.roc_auc.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-line px-4 py-4 text-[13px] leading-relaxed text-slate">
                  Pada semua akun, hasil dua minggu kemudian hampir sama dengan evaluasi awal. Akun baru jauh lebih sulit karena bot hanya 0,3% di antaranya, sehingga menebak asal hanya mendapat PR-AUC sekitar 0,003. Pada kelompok ini SIGN dan GraphSAGE sedikit lebih baik daripada MLP.
                </p>
              </div>
            </div>
          </div>
        </Section>

        <Section first="Degree " accent="Tertinggi" lead="Halaman yang disunting oleh editor berbeda paling banyak selama periode snapshot. Angka di kiri adalah degree halaman, yaitu jumlah editor tersebut.">
          <ol className="card divide-y divide-line overflow-hidden">
            {a.top_pages.map((p) => {
              const [wiki, title] = p.key.split("|");
              return (
                <li key={p.key} className="flex items-center gap-4 px-5 py-3">
                  <span className="font-display grid h-11 w-14 shrink-0 place-items-center rounded-full bg-pale text-[18px] font-black text-royal">{p.degree}</span>
                  <span className="min-w-0 truncate text-[15px] font-medium"><span className="text-slate">{wiki}: </span>{title}</span>
                </li>
              );
            })}
          </ol>
        </Section>
      </div>
    </main>
  );
}
