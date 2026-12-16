import { Database, FileText, Network, Tag, UserRound, XCircle } from "lucide-react";
import analysis from "../../public/data/analysis.json";
import { PageTitle } from "@/components/Deco";

const id = new Intl.NumberFormat("id-ID");
const md = analysis.model_data;
const trainedAt = new Date(md.trained_at * 1000).toLocaleString("id-ID", {
  day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

type Feature = [name: string, meaning: string, source: string];

const EDITOR_GROUPS: { group: string; items: Feature[] }[] = [
  {
    group: "Volume",
    items: [
      ["log_edits", "Jumlah suntingan (log)", "n_edits"],
      ["log_pages", "Jumlah halaman berbeda (log)", "edge EDITED"],
      ["log_wikis", "Jumlah wiki berbeda (log)", "Page.wiki"],
      ["pages_per_edit", "Halaman berbeda per suntingan", "edge EDITED / n_edits"],
    ],
  },
  {
    group: "Jenis suntingan",
    items: [
      ["frac_new", "Porsi suntingan yang membuat halaman baru", "n_new"],
      ["frac_minor", "Porsi suntingan minor", "n_minor"],
      ["frac_nonarticle", "Porsi suntingan di luar artikel (talk, user, file, dll.)", "n_nonarticle"],
      ["log_mean_abs_delta", "Rata-rata besar perubahan byte (log)", "sum_abs_delta"],
      ["log_std_delta", "Simpangan baku perubahan byte (log)", "sum_delta_sq"],
    ],
  },
  {
    group: "Komentar suntingan",
    items: [
      ["frac_empty_comment", "Porsi suntingan tanpa komentar", "n_empty_comment"],
      ["log_mean_comment_len", "Rata-rata panjang komentar (log)", "sum_comment_len"],
      ["frac_batch_tool", "Porsi komentar dengan tanda alat massal (QuickStatements, AWB, Twinkle, ...)", "n_batch_tool"],
      ["frac_hashtag", "Porsi komentar yang memuat hashtag", "n_hashtag"],
      ["frac_autosummary", "Porsi komentar ringkasan otomatis (diawali /*)", "n_autosummary"],
    ],
  },
  {
    group: "Ritme waktu",
    items: [
      ["log_rate", "Suntingan per jam selama akun aktif (log)", "first_seen, last_seen"],
      ["log_mean_gap", "Rata-rata jeda antar-suntingan (log)", "sum_gap, n_gap"],
      ["cv_gap", "Seberapa teratur jedanya (simpangan baku / rata-rata)", "sum_gap_sq"],
      ["has_gap", "Punya minimal dua suntingan", "n_gap"],
      ["frac_fast", "Porsi jeda 5 detik atau kurang", "n_fast"],
      ["hour_entropy", "Seberapa rata suntingan tersebar di 24 jam (1 = rata sekali)", "hours[24]"],
      ["frac_active_hours", "Porsi jam (dari 24) yang pernah dipakai menyunting", "hours[24]"],
    ],
  },
  {
    group: "Status akun",
    items: [["anon", "Akun anonim (IP atau akun sementara)", "anon"]],
  },
];

const PAGE_FEATURES: Feature[] = [
  ["log_edits", "Jumlah suntingan di halaman (log)", "Page.n_edits"],
  ["log_editors", "Jumlah editor berbeda (log)", "edge EDITED"],
  ["frac_anon_editors", "Porsi editor anonim", "Editor.anon"],
  ["wiki_* (4)", "Jenis wiki: wikipedia, wikidata, commons, lainnya", "Page.wiki"],
  ["ns_* (6)", "Jenis halaman: artikel, talk, user, file, templat/kategori, lainnya", "Page.namespace"],
];

function Card({ icon: Icon, title, children }: { icon: typeof Database; title: string; children: React.ReactNode }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <span className="bubble h-10 w-10"><Icon size={18} aria-hidden /></span>
        <h3 className="font-display text-[19px] font-extrabold">{title}</h3>
      </div>
      <div className="mt-4 text-[14px] leading-relaxed text-slate">{children}</div>
    </div>
  );
}

function FeatureTable({ items }: { items: Feature[] }) {
  return (
    <table className="w-full text-left text-[13px]">
      <tbody>
        {items.map(([name, meaning, source]) => (
          <tr key={name} className="border-t border-line align-top">
            <td className="py-1.5 pr-3"><code className="text-[12px] font-semibold text-royal">{name}</code></td>
            <td className="py-1.5 pr-3 text-ink">{meaning}</td>
            <td className="hidden py-1.5 text-[12px] text-slate sm:table-cell"><code>{source}</code></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ModelData() {
  const editorCount = EDITOR_GROUPS.reduce((a, g) => a + g.items.length, 0);
  return (
    <section className="relative mx-auto max-w-[1360px] px-5 pb-16 pt-6 md:px-8">
      <PageTitle as="h2" first="Data untuk " accent="Melatih Model"
        sub="Model tidak membaca isi suntingan. Yang dipakai adalah angka ringkasan perilaku setiap akun dan halaman yang disimpan collector di Neo4j, ditambah siapa menyunting halaman apa. Bagian ini menjelaskan data dan atribut tersebut." />

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card icon={Database} title="Data latih">
          <p>Diambil dari snapshot A pada {trainedAt} WIB.</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
            {[["editor", md.editors], ["akun terdaftar", md.labeled], ["bot", md.bots], ["edge EDITED", md.edges]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-pale py-2">
                <dd className="font-display text-[20px] font-extrabold text-ink">{id.format(v as number)}</dd>
                <dt className="text-[12px]">{k}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-3">Akun terdaftar dibagi 70/15/15: {id.format(md.train)} latih, {id.format(md.val)} validasi, {id.format(md.test)} uji ({md.test_bots} bot di data uji). Pembagian diulang {md.splits} kali dengan seed berbeda.</p>
        </Card>

        <Card icon={Tag} title="Label bot atau manusia">
          <ul className="space-y-2">
            <li><b className="text-ink">Bot</b>: akun yang punya flag bot dari Wikimedia ({md.bots_from_flag} akun), atau akun terdaftar tanpa flag yang namanya jelas nama bot, misalnya ClueBot NG ({md.bots_from_name} akun).</li>
            <li><b className="text-ink">Manusia</b>: akun terdaftar lainnya.</li>
            <li><b className="text-ink">Tidak diberi label</b>: akun anonim (alamat IP dan akun sementara). Akun ini tetap menjadi node di graf, tetapi tidak dipakai untuk melatih atau menilai model.</li>
          </ul>
          <p className="mt-3">Bot hanya sekitar {(md.bots / md.labeled * 100).toFixed(1).replace(".", ",")}% akun, jadi kelas bot diberi bobot lebih besar saat pelatihan.</p>
        </Card>

        <Card icon={XCircle} title="Yang tidak dipakai sebagai fitur">
          <ul className="list-disc space-y-2 pl-5">
            <li>Nama akun. Nama hanya dipakai untuk membuat label, supaya model tidak sekadar mencari kata &quot;bot&quot;.</li>
            <li>Flag bot, karena itu jawabannya (label).</li>
            <li>Isi teks suntingan dan judul halaman.</li>
            <li>Node Wiki. Node ini ada di Neo4j dan di graf live, tetapi model hanya memakai node Editor dan Page. Jenis wiki masuk sebagai fitur halaman (<code>wiki_*</code>).</li>
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card icon={UserRound} title={`${editorCount} fitur Editor`}>
          <p className="mb-3">Dihitung di <code>features.py</code> dari properti node Editor di Neo4j (kolom kanan). Nilai yang sebarannya sangat miring diambil log-nya.</p>
          <div className="space-y-4">
            {EDITOR_GROUPS.map((g) => (
              <div key={g.group}>
                <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-deep">{g.group} ({g.items.length})</p>
                <FeatureTable items={g.items} />
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card icon={FileText} title="13 fitur Page">
            <p className="mb-3">Fitur halaman dipakai GNN saat mengumpulkan informasi dari halaman yang disunting seorang editor. Dua baris terakhir berupa one-hot (4 + 6 kolom).</p>
            <FeatureTable items={PAGE_FEATURES} />
          </Card>
          <Card icon={Network} title="Cara graf ikut dipakai">
            <ul className="list-disc space-y-2 pl-5">
              <li>Setiap editor menerima informasi dari 30 halaman terakhir yang ia sunting, dan setiap halaman dari 10 editor terakhirnya.</li>
              <li>Model GNN punya 2 lapis, jadi skor seorang editor dipengaruhi fiturnya sendiri, halaman yang ia sunting, dan editor lain di halaman itu (co-editor).</li>
              <li>Semua fitur dinormalisasi (z-score) sebelum masuk model.</li>
              <li>MLP sebagai pembanding hanya memakai {editorCount} fitur editor, tanpa graf.</li>
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
