"""Build the Milestone 2 progress report (docx) from the real result files."""
import json
import sys
from datetime import datetime, timedelta, timezone

import docx
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = sys.argv[1]
T = json.load(open("results/m2_temporal.json"))
H = json.load(open("results/m2_analysis.json"))
M = json.load(open("models/metrics.json"))
WIB = timezone(timedelta(hours=7))
BULAN = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
tgl = lambda t: (lambda d: f"{d.day} {BULAN[d.month]} {d.year}, {d:%H.%M} WIB")(datetime.fromtimestamp(t, WIB))
n = lambda v: f"{v:,}".replace(",", ".")
f3 = lambda v: f"{v:.3f}".replace(".", ",")
pc = lambda v: f"{v * 100:.1f}%".replace(".", ",")

NAVY, ROYAL = RGBColor(0x0B, 0x1B, 0x3F), RGBColor(0x25, 0x63, 0xEB)
d = docx.Document()
for s in d.sections:
    s.left_margin = s.right_margin = Cm(2.2); s.top_margin = s.bottom_margin = Cm(2)
st = d.styles["Normal"]; st.font.name = "Open Sans"; st.font.size = Pt(11)
st.element.rPr.rFonts.set(qn("w:eastAsia"), "Open Sans")
st.paragraph_format.space_after = Pt(6); st.paragraph_format.line_spacing = 1.15


def H1(t):
    p = d.add_paragraph(); r = p.add_run(t); r.bold = True; r.font.size = Pt(14); r.font.color.rgb = NAVY
    p.paragraph_format.space_before = Pt(14); p.paragraph_format.space_after = Pt(6)


def P(t, italic_terms=()):
    p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    import re
    parts = re.split("(" + "|".join(re.escape(x) for x in italic_terms) + ")", t) if italic_terms else [t]
    for part in parts:
        if part:
            r = p.add_run(part); r.italic = part in italic_terms
    return p


def bullet(t):
    p = d.add_paragraph(style="List Bullet"); p.add_run(t); p.paragraph_format.space_after = Pt(2)


def shade(cell, hex_):
    tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement("w:shd")
    s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), hex_); tcPr.append(s)


def table(header, rows, widths=None):
    t = d.add_table(rows=1, cols=len(header)); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]; c.text = ""; r = c.paragraphs[0].add_run(h); r.bold = True; r.font.color.rgb = RGBColor(255, 255, 255); r.font.size = Pt(10)
        shade(c, "2563EB")
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""; r = cells[i].paragraphs[0].add_run(str(v)); r.font.size = Pt(10)
    if widths:
        t.autofit = False
        for i, w in enumerate(widths):
            t.columns[i].width = Cm(w)
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    d.add_paragraph().paragraph_format.space_after = Pt(2)


def caption(t):
    p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; r = p.add_run(t); r.italic = True; r.font.size = Pt(9.5)


# ---------------------------------------------------------------- title
p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("LAPORAN PROGRES MILESTONE 2\nPROJECT GRAF SAINS DATA"); r.bold = True; r.font.size = Pt(15); r.font.color.rgb = NAVY
p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Deteksi Akun Bot secara Realtime pada Jaringan Editor-Halaman Wikimedia\nMenggunakan Graph Neural Network Heterogen dan Neo4j"); r.font.size = Pt(11.5); r.font.color.rgb = ROYAL
table(["Kelas", "Kelompok", "Anggota"], [["2024C", "11",
      "M. Habiburrohman Al-Fathir (24031554145)\nMuhammad Habib Nur Aiman (24031554142)\nMuhamad Fadly Syaifullah (24031554173)\nAnggoro Daru Prasetyo (24031554070)"]], [2.2, 2.2, 12])
P(f"Tanggal laporan: {tgl(T['window']['to']).split(',')[0]}")

# ---------------------------------------------------------------- 1
H1("1. Ringkasan progres")
P("Milestone 1 menghasilkan prototipe yang berjalan dari ujung ke ujung: aliran suntingan Wikimedia disimpan sebagai graf di Neo4j, empat model dilatih untuk klasifikasi node, dan hasilnya tampil di dashboard. Pada milestone 2 kami mengerjakan empat hal berikut.")
for t in [
    "Membuat sistem pengumpulan data yang tahan mati dan mengambil snapshot kedua (12 sampai 14 Desember 2026).",
    "Menjalankan analisis graf lanjutan: PageRank, community detection dengan Louvain dan Leiden, serta homophily per jenis wiki.",
    "Menguji model secara temporal: model yang dilatih pada data akhir November dipakai menilai data dua minggu kemudian tanpa pelatihan ulang.",
    "Memindahkan dashboard ke Next.js sebagai situs statis yang membaca stream langsung dari browser, lalu menambahkan hasil milestone 2 ke halaman analisisnya.",
]:
    bullet(t)

# ---------------------------------------------------------------- 2
H1("2. Pengumpulan data")
c = T["counts"]
P("Pada milestone 1 collector berjalan sebagai proses biasa di laptop dan mati diam-diam ketika sesi terminal ditutup, sehingga data berhenti di 1 Desember. Collector sekarang dijalankan sebagai service systemd dengan restart otomatis, dan setiap batch menyimpan waktu event terakhir di node Meta. Saat hidup kembali, collector melanjutkan dari waktu itu, jadi suntingan tidak hilang dan tidak tercatat dua kali.")
P("Kami juga mencoba memutar ulang stream sampai 30 hari ke belakang. Ternyata EventStreams hanya menyimpan riwayat sekitar satu sampai dua minggu, sehingga data 30 hari harus dikumpulkan secara live. Karena itu kami memakai dua snapshot yang terpisah dua minggu:")
table(["", "Snapshot A (data latih)", "Snapshot B (data uji temporal)"], [
    ["Periode", "29 November sampai 1 Desember 2026", f"{tgl(T['window']['from'])} sampai {tgl(T['window']['to'])}"],
    ["Suntingan", "3.823.631", n(T["window"]["edits"])],
    ["Node editor", n(M["dataset"]["editors"]), n(c["editors"])],
    ["Node halaman", n(M["dataset"]["pages"]), n(c["pages"])],
    ["Edge EDITED (setelah batas tetangga)", n(M["dataset"]["edges"]), n(c["edges"])],
    ["Akun terdaftar / bot", f"{n(M['dataset']['labeled'])} / {n(M['dataset']['bots'])}", f"{n(c['registered'])} / {n(c['bots'])}"],
], [3.6, 6.2, 6.6])

# ---------------------------------------------------------------- 3
H1("3. Analisis graf lanjutan (snapshot A)")
pr = H["pagerank"]
P(f"PageRank. Kami menghitung PageRank pada graf bipartit editor-halaman dengan damping 0,85. Dari 100 editor dengan PageRank tertinggi, {pc(pr['bot_share_top100'])} adalah bot, padahal porsi bot di seluruh akun terdaftar hanya sekitar 1%. Bila PageRank dipakai sendirian sebagai skor bot, ROC-AUC-nya {f3(pr['auc_as_bot_score'])} dan PR-AUC-nya {f3(pr['ap_as_bot_score'])}. Sentralitas jelas membawa sinyal, tetapi PR-AUC-nya masih jauh di bawah GraphSAGE.", ["PageRank"])
lv, ld = H["communities"]
P(f"Community detection. Komunitas dicari pada graf co-edit, yaitu proyeksi B·Bᵀ dengan batas 10 editor terbaru per halaman ({n(H['coedit']['nodes'])} editor dan {n(H['coedit']['edges'])} edge).")
table(["Metode", "Modularity", "Jumlah komunitas", "Komunitas terbesar", "Komunitas ≥5 anggota", "Komunitas mayoritas bot"], [
    [x["method"], f3(x["modularity"]), n(x["communities"]), n(x["largest"]), n(x["size_ge5"]), n(x["bot_majority_communities"])] for x in (lv, ld)
], [2.4, 2.3, 2.6, 2.8, 2.9, 3.4])
P(f"Leiden memberi modularity sedikit lebih tinggi daripada Louvain. Temuan yang lebih penting: tidak ada satu pun komunitas berukuran lima editor atau lebih yang mayoritas anggotanya bot. Sebanyak {n(ld['bots_in_graph'])} bot di graf co-edit tersebar di komunitas yang didominasi manusia, dan komunitas besar terbentuk mengikuti wiki serta topik.")
P("Homophily per jenis wiki. Rasio tetangga bot kami hitung terpisah menurut wiki tempat editor paling sering menyunting (Gambar 1).")
d.add_picture("results/fig/homophily_wiki.png", width=Cm(15)); d.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
caption("Gambar 1. Porsi tetangga co-edit yang bot, dipisah menurut jenis wiki")
hw = {r["wiki"]: r for r in H["homophily_per_wiki"]}
P(f"Di Wikipedia porsinya hampir sama untuk bot ({pc(hw['Wikipedia']['h_bot'])}) dan manusia ({pc(hw['Wikipedia']['h_human'])}). Di Wikidata dan Commons, manusia justru lebih sering bertetangga dengan bot ({pc(hw['Wikidata']['h_human'])} dan {pc(hw['Commons']['h_human'])}), karena halaman yang mereka sunting juga banyak disentuh bot. Heterofili paling kuat ada di kedua wiki ini, dan ini konsisten dengan hasil community detection.")

# ---------------------------------------------------------------- 4
H1("4. Uji temporal")
P(f"Model hasil milestone 1 (dilatih pada snapshot A, split 0) langsung dipakai menilai snapshot B tanpa pelatihan ulang dan dengan scaler yang sama. Hasil dipisah menjadi akun yang juga muncul di snapshot A dan akun baru. Akun baru adalah ukuran generalisasi yang paling jujur karena model belum pernah melihatnya. Ada {n(c['new_accounts'])} akun baru dengan {n(c['new_bots'])} bot di antaranya, atau sekitar {pc(c['new_bots'] / c['new_accounts'])}.")
rows = []
for k, nm in zip(["mlp", "sign", "sage", "gat"], ["MLP", "SIGN", "GraphSAGE", "GAT"]):
    r = T["models"][k]
    rows.append([nm, f3(M["models"][k]["pr_auc_mean"]), f3(r["semua"]["pr_auc"]), f3(r["baru"]["pr_auc"]), f3(r["baru"]["roc_auc"]), f3(r["baru"]["f1"])])
table(["Model", "PR-AUC A (5 split)", "PR-AUC B, semua", "PR-AUC B, akun baru", "ROC-AUC B, akun baru", "F1 B, akun baru"], rows, [2.6, 2.7, 2.7, 2.9, 3.0, 2.5])
d.add_picture("results/fig/temporal.png", width=Cm(15)); d.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
caption("Gambar 2. PR-AUC pada snapshot A dan snapshot B")
sg = T["models"]["sage"]
P(f"Pada semua akun terdaftar, PR-AUC GraphSAGE dua minggu kemudian {f3(sg['semua']['pr_auc'])}, hampir sama dengan evaluasi awal ({f3(M['models']['sage']['pr_auc_mean'])}). Angka ini sedikit optimistis karena kelompok tersebut juga memuat akun lama, dan sebagian akun lama sudah dipakai saat pelatihan (PR-AUC akun lama {f3(sg['lama']['pr_auc'])}). Pada akun baru PR-AUC turun ke sekitar 0,3. Angka ini masih sekitar seratus kali porsi bot di kelompok itu, tetapi menunjukkan bahwa akun bot yang baru muncul jauh lebih sulit dikenali. Untuk akun baru, SIGN dan GraphSAGE sedikit lebih baik daripada MLP, sedangkan GAT tertinggal. Karena bot baru hanya {c['new_bots']} akun, selisih antarmodel ini masih bisa bergeser dan perlu diuji pada data yang lebih panjang.")

# ---------------------------------------------------------------- 5
H1("5. Dashboard")
P("Dashboard Streamlit dari milestone 1 kami ganti dengan aplikasi Next.js yang diekspor sebagai situs statis, sehingga bisa dihosting gratis di Cloudflare Pages. Browser pengunjung membaca Wikimedia EventStreams secara langsung, lalu membangun graf editor-halaman yang bergulir, grafik suntingan per menit, dan daftar halaman paling ramai (degree centrality). Skor P(bot) GraphSAGE dimuat dari berkas JSON hasil snapshot. Setelah milestone 2 berkas ini berisi skor untuk 75.934 akun, gabungan snapshot A dan B. Halaman Analisis kini memuat definisi graf, struktur, homophily, komunitas, PageRank, perbandingan model, dan uji temporal. Rumus ditampilkan dengan KaTeX.")

# ---------------------------------------------------------------- 6
H1("6. Kendala")
for t in [
    "Riwayat EventStreams hanya sekitar satu sampai dua minggu, jadi rencana data 30 hari tidak bisa dipenuhi lewat backfill.",
    "Collector sempat mati selama sekitar 12 hari karena berjalan sebagai proses terminal biasa. Masalah ini sudah diatasi dengan service systemd dan fitur resume.",
    "GPU 8 GB tidak cukup untuk GAT dengan hidden 64 pada graf berukuran 2,4 juta halaman, sehingga GAT memakai hidden 32.",
    "Model PyTorch tidak dapat berjalan di hosting gratis, sehingga skor bot di dashboard bersifat snapshot dan perlu diperbarui secara berkala.",
]:
    bullet(t)

# ---------------------------------------------------------------- 7
H1("7. Rencana menuju pengumpulan final")
for t in [
    "Menyusun laporan akhir GSD_2024C_11.pdf: analisis, interpretasi, kesimpulan, dan saran.",
    "Memperbarui slide presentasi dengan hasil milestone 2.",
    "Men-deploy dashboard ke Cloudflare Pages dan memasang domain kelompok.",
    "Menjaga collector tetap berjalan supaya snapshot berikutnya bisa dipakai untuk uji temporal yang lebih panjang.",
]:
    bullet(t)
d.save(OUT)
print("saved", OUT)
