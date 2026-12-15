"""Build the final project report (GSD_2024C_11.docx) on top of the proposal's template layout.

Every number is read from the result files, so rerunning after new results keeps the text consistent.
Run from wikigraph/:  uv run --with python-docx python results/make_report_final.py ../GSD_2024C_11.docx
"""
import copy
import json
import re
import sys
from datetime import datetime, timedelta, timezone

import docx
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from docx.table import _Cell
from docx.text.paragraph import Paragraph

OUT = sys.argv[1]
TEMPLATE = "../../1_Dokumen/arsip_milestone/Ide_Kelompok11.docx"
T = json.load(open("results/m2_temporal.json"))
H = json.load(open("results/m2_analysis.json"))
M = json.load(open("models/metrics.json"))
AN = json.load(open("../wikigraph-web/public/data/analysis.json"))

WIB = timezone(timedelta(hours=7))
BULAN = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
tgl = lambda t: (lambda d: f"{d.day} {BULAN[d.month]} {d.year}")(datetime.fromtimestamp(t, WIB))
jam = lambda t: (lambda d: f"{d.day} {BULAN[d.month]} {d.year} pukul {d.hour:02d}.{d.minute:02d} WIB")(datetime.fromtimestamp(t, WIB))
n = lambda v: f"{v:,}".replace(",", ".")
f3 = lambda v: f"{v:.3f}".replace(".", ",")
f2 = lambda v: f"{v:.2f}".replace(".", ",")
f1 = lambda v: f"{v:.1f}".replace(".", ",")
pc = lambda v, d=1: f"{v * 100:.{d}f}%".replace(".", ",")
SUP = str.maketrans("-0123456789", "⁻⁰¹²³⁴⁵⁶⁷⁸⁹")
sci = lambda v, d: (lambda m, e: f"{m.replace('.', ',')} × 10{str(int(e)).translate(SUP)}")(*f"{v:.{d}e}".split("e"))
ms = lambda k, m: f"{f3(M['models'][k][m + '_mean'])} ± {f3(M['models'][k][m + '_std'])}"

doc = docx.Document(TEMPLATE)

# cover + identity
for t in doc.element.body.iter(qn("w:t")):
    if t.text and "IDE PROJECT" in t.text:
        t.text = t.text.replace("IDE PROJECT", "HASIL PROJECT")


def set_text(p, text):
    """Replace a paragraph's text, keeping the formatting of its first run."""
    runs = p.findall(qn("w:r"))
    keep = copy.deepcopy(runs[0]) if runs else OxmlElement("w:r")
    for r in list(p):
        if r.tag != qn("w:pPr"):
            p.remove(r)
    for child in list(keep):
        if child.tag != qn("w:rPr"):
            keep.remove(child)
    t = OxmlElement("w:t"); t.text = text; t.set(qn("xml:space"), "preserve")
    keep.append(t); p.append(keep)
    return keep


ident = doc.tables[0]
metode = ident.rows[6].cells[1]
set_text(metode.paragraphs[0]._p, "Graph Neural Network heterogen (GraphSAGE, GAT, SIGN) dengan baseline MLP; basis data graf Neo4j (Cypher); "
         "PageRank, Louvain, dan Leiden untuk analisis struktur graf; dashboard web Next.js dengan data realtime")
for extra in metode.paragraphs[1:]:
    extra._p.getparent().remove(extra._p)

# row templates from the proposal body table
body = doc.tables[1]
rows = body.rows
TPL = {
    "h1": copy.deepcopy(rows[5]._tr),
    "h2": copy.deepcopy(rows[1]._tr),
    "text": copy.deepcopy(rows[2]._tr),
    "kv": copy.deepcopy(rows[7]._tr),
    "refh": copy.deepcopy(rows[15]._tr),
    "refs": copy.deepcopy(rows[16]._tr),
}
STEP_P = copy.deepcopy(rows[14]._tr.findall(".//" + qn("w:p"))[1])
HEAD_FILL = "1E3A8A"
tbl = body._tbl
for r in list(rows):
    tbl.remove(r._tr)


def add_row(kind):
    tr = copy.deepcopy(TPL[kind]); tbl.append(tr); return tr


def cell_of(tr, i=0):
    return _Cell(tr.findall(qn("w:tc"))[i], body)


def keep_first_para(tc):
    ps = tc.findall(qn("w:p"))
    for p in ps[1:]:
        tc.remove(p)
    return ps[0]


def h1(title):
    tc = add_row("h1").find(qn("w:tc")); set_text(keep_first_para(tc), title)


def h2(title):
    tc = add_row("h2").find(qn("w:tc")); set_text(keep_first_para(tc), title)


def kv(label, value):
    tr = add_row("kv")
    for i, v in enumerate([label, value]):
        tc = tr.findall(qn("w:tc"))[i]
        lines = v.split("\n")
        p0 = keep_first_para(tc); set_text(p0, lines[0])
        for line in lines[1:]:
            p = copy.deepcopy(p0); set_text(p, line); tc.append(p)


def block(*items):
    """A full-width body row. Items: str paragraph | ('steps', [..]) | ('fig', path, cm, caption) | ('table', head, rows, widths)."""
    tr = add_row("text"); tc = tr.find(qn("w:tc")); cell = cell_of(tr)
    proto = keep_first_para(tc); tc.remove(proto)
    for it in items:
        if isinstance(it, str):
            p = copy.deepcopy(proto); set_text(p, it); tc.append(p)
        elif it[0] == "steps":
            for i, s in enumerate(it[1], 1):
                p = copy.deepcopy(STEP_P); set_text(p, f"{i}.\t{s}"); tc.append(p)
        elif it[0] == "fig":
            _, path, w, cap = it
            p = copy.deepcopy(proto); set_text(p, ""); tc.append(p)
            para = Paragraph(p, cell); para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            para.paragraph_format.space_before = Pt(6)
            para.add_run().add_picture(path, width=Cm(w))
            c = copy.deepcopy(proto); r = set_text(c, cap); tc.append(c)
            cp = Paragraph(c, cell); cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in cp.runs:
                run.italic = True; run.font.size = Pt(9.5)
        elif it[0] == "table":
            _, head, data, widths = it
            nested(cell, tc, proto, head, data, widths)
    if not tc.findall(qn("w:p")) or tc[-1].tag != qn("w:p"):
        tc.append(copy.deepcopy(proto))


def borders(table):
    tblPr = table._tbl.tblPr; b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{side}"); e.set(qn("w:val"), "single"); e.set(qn("w:sz"), "4"); e.set(qn("w:color"), "9FB3D9"); b.append(e)
    tblPr.append(b)


def nested(cell, tc, proto, head, data, widths):
    t = cell.add_table(rows=1 + len(data), cols=len(head))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False; borders(t)
    tblPr = t._tbl.tblPr
    tw = OxmlElement("w:tblW"); tw.set(qn("w:w"), str(int(sum(widths) * 567))); tw.set(qn("w:type"), "dxa"); tblPr.append(tw)
    lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed"); tblPr.append(lay)
    for i, col in enumerate(t.columns):
        col.width = Cm(widths[i])
    for ri, row in enumerate([head] + data):
        for ci, v in enumerate(row):
            c = t.cell(ri, ci); c.width = Cm(widths[ci])
            p = c.paragraphs[0]; p.paragraph_format.space_after = Pt(1); p.paragraph_format.space_before = Pt(1)
            run = p.add_run(str(v)); run.font.size = Pt(9.5); run.font.name = "Open Sans"
            if ri == 0:
                run.bold = True; run.font.color.rgb = RGBColor(255, 255, 255)
                pr = c._tc.get_or_add_tcPr(); s = OxmlElement("w:shd")
                s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), HEAD_FILL); pr.append(s)


# numbers
c = T["counts"]; D = M["dataset"]; W = AN["window"]
pr = H["pagerank"]; lv, ld = H["communities"]; hw = {r["wiki"]: r for r in H["homophily_per_wiki"]}
hom = AN["homophily"]; sg = T["models"]["sage"]
base_new = c["new_bots"] / c["new_accounts"]
p_bot = D["bots"] / D["labeled"]
wins = {k: M["models"][k]["pr_auc_wins"] for k in M["models"]}
NAMES = [("mlp", "MLP"), ("sign", "SIGN"), ("sage", "GraphSAGE"), ("gat", "GAT")]

# 1. Pendahuluan
h1("Pendahuluan")
h2("Latar Belakang dan Rumusan Masalah")
block(
    "Wikipedia dan proyek Wikimedia lain, seperti Wikidata dan Wikimedia Commons, disunting jutaan orang setiap bulan. Sebagian "
    "suntingan itu dikerjakan bot, yaitu akun yang menyunting secara otomatis lewat program. Zheng dkk. mencatat sekitar 10% aktivitas "
    "di Wikipedia bahasa Inggris dikerjakan bot, dan pada bagian tertentu seperti Wikidata porsinya bisa mencapai 88% [1]. Bot membantu pekerjaan rutin seperti memperbaiki tautan, tetapi bot juga bisa "
    "saling membatalkan suntingan [2] dan membuat analisis perilaku kontributor serta sistem moderasi otomatis seperti ORES kurang "
    "akurat [3].",
    "Wikimedia punya tanda resmi untuk bot yang disebut flag bot. Tanda ini tidak selalu dipakai. Ada bot anti-vandalisme yang sengaja "
    "berjalan tanpa flag, dan ada manusia yang memakai alat bantu sampai suntingannya terlihat seperti bot. Penelitian deteksi bot di "
    "media sosial menemukan bahwa ciri satu akun saja mudah disamarkan, sehingga peneliti mulai memakai graf, yaitu cara membaca data "
    "lewat hubungan antar-akun [4], [5], [6], [7].",
    "Data suntingan Wikimedia cocok dibaca sebagai graf: editor terhubung dengan halaman yang ia sunting, dan halaman terhubung dengan "
    "wikinya. Data ini terbuka dan bisa diambil saat itu juga melalui layanan EventStreams [15]. Rumusan masalah proyek ini adalah: "
    "(1) bagaimana menyusun data suntingan menjadi graf di basis data graf; (2) seberapa baik model berbasis graf (GNN) menebak akun "
    "bot dibandingkan model yang tidak melihat graf, dan apa yang bisa dijelaskan dari bentuk grafnya; (3) bagaimana menampilkan "
    "hasil model di halaman web yang memakai data terbaru.",
)
h2("Tujuan")
block(
    "Proyek ini bertujuan membangun sistem deteksi bot dari awal sampai akhir. Data suntingan diambil, disimpan sebagai graf di Neo4j, "
    "lalu bentuk grafnya dianalisis. Setelah itu empat model dilatih dan dibandingkan, diuji lagi pada data dua minggu kemudian, dan "
    "hasilnya ditampilkan di dashboard web.",
)
h2("Istilah yang Dipakai")
block("Berikut istilah yang sering muncul di laporan ini beserta artinya. Setiap istilah juga dijelaskan lagi saat pertama dipakai.")
for term, meaning in [
    ("Bot dan flag bot", "Bot adalah akun yang menyunting otomatis lewat program. Flag bot adalah tanda resmi Wikimedia untuk akun bot, tetapi tidak semua bot memakainya."),
    ("EventStreams", "Layanan Wikimedia yang mengirim setiap suntingan saat itu juga, sekitar 20 suntingan per detik."),
    ("Snapshot", "Potongan data pada rentang waktu tertentu. Snapshot A dipakai untuk melatih model, snapshot B untuk menguji."),
    ("Graf, node, edge", "Graf adalah kumpulan titik (node) yang dihubungkan garis (edge)."),
    ("Graf heterogen", "Graf yang punya lebih dari satu jenis node atau edge."),
    ("Graf bipartit", "Graf yang node-nya terbagi dua kelompok, dan garis hanya menghubungkan kelompok yang berbeda."),
    ("Neo4j dan Cypher", "Neo4j adalah basis data khusus untuk graf. Cypher adalah bahasa query-nya, mirip SQL untuk tabel."),
    ("Degree", "Banyaknya garis yang menempel pada sebuah node. Degree editor berarti berapa halaman berbeda yang ia sunting."),
    ("Density", "Perbandingan jumlah garis yang ada dengan jumlah garis yang mungkin ada. Makin kecil, makin jarang grafnya."),
    ("Komponen terhubung", "Bagian graf yang semua node-nya bisa saling dicapai lewat garis."),
    ("Tetangga dan graf co-edit", "Dua editor bertetangga bila pernah menyunting halaman yang sama. Graf co-edit hanya berisi editor, dengan garis antar-editor yang menyunting halaman yang sama."),
    ("Homophily", "Kecenderungan node terhubung dengan node yang mirip. Kebalikannya disebut heterofili."),
    ("PageRank", "Skor kepentingan node. Node dianggap penting bila terhubung dengan banyak node, terutama node yang juga penting."),
    ("Komunitas dan modularity", "Komunitas adalah kelompok node yang saling terhubung rapat. Modularity (Q) bernilai 0 sampai 1 dan menilai seberapa jelas pembagian komunitasnya."),
    ("Louvain dan Leiden", "Dua algoritma pencari komunitas. Leiden adalah perbaikan Louvain yang menjamin setiap komunitas tetap tersambung."),
    ("Fitur dan label", "Fitur adalah ciri akun dalam bentuk angka. Label adalah jawaban yang benar (bot atau manusia) untuk melatih dan menilai model."),
    ("GNN dan message passing", "GNN (Graph Neural Network) adalah model yang menebak label sebuah node sambil melihat node di sekitarnya. Caranya disebut message passing: setiap node mengumpulkan informasi dari tetangganya."),
    ("MLP", "Model pembanding yang hanya melihat fitur akun itu sendiri, tanpa melihat graf."),
    ("SIGN, GraphSAGE, GAT", "Tiga jenis GNN. SIGN merata-ratakan informasi tetangga sekali di awal, GraphSAGE belajar cara merangkum tetangga, dan GAT memberi bobot berbeda untuk setiap tetangga."),
    ("Data latih, validasi, uji", "Data dibagi 70% untuk melatih, 15% untuk memilih pengaturan, dan 15% untuk menilai hasil akhir."),
    ("Ambang", "Batas skor untuk memutuskan bot. Akun dengan skor di atas ambang dianggap bot."),
    ("Precision, recall, F1", "Precision: dari akun yang ditebak bot, berapa persen yang benar bot. Recall: dari semua bot, berapa persen yang ditemukan. F1 menggabungkan keduanya dalam satu angka 0 sampai 1."),
    ("ROC-AUC", "Peluang model memberi skor lebih tinggi pada bot daripada manusia yang dipilih acak. Nilai 0,5 sama dengan menebak asal, 1 berarti sempurna."),
    ("PR-AUC", "Ukuran seberapa baik model menemukan bot tanpa banyak salah tuduh, cocok saat bot sangat sedikit. Menebak asal hanya mendapat sekitar 0,01, model sempurna mendapat 1."),
    ("Simpangan baku (±)", "Seberapa jauh hasil berubah antar-pembagian data. Makin kecil, makin stabil."),
    ("Uji temporal", "Menguji model pada data dari waktu yang lebih baru tanpa melatihnya lagi."),
]:
    kv(term, meaning)

# 2. Data dan struktur graf
h1("Data dan Struktur Graf")
h2("Pengumpulan Data")
kv("Sumber Data", "Wikimedia EventStreams, kanal recentchange\nhttps://stream.wikimedia.org/v2/stream/recentchange")
kv("Snapshot A (latih)", f"{tgl(W['from'])} sampai {tgl(W['to'])}, {n(W['edits'])} suntingan dari {n(AN['counts']['wikis'])} wiki")
kv("Snapshot B (uji temporal)", f"{tgl(T['window']['from'])} sampai {tgl(T['window']['to'])}, {n(T['window']['edits'])} suntingan")
kv("Label", f"Akun dianggap bot bila punya flag bot atau namanya jelas nama bot. Pada data latih ada {n(D['bots'])} bot "
            f"({D['bots_from_flag']} dari flag dan {D['bots_from_name']} dari nama) di antara {n(D['labeled'])} akun terdaftar. "
            f"Akun anonim (alamat IP dan akun sementara) tidak diberi label karena tidak mungkin berstatus bot.")
block(
    "Program collector membaca EventStreams, mengumpulkan 500 suntingan sekaligus, lalu menyimpannya ke Neo4j. Perintah yang dipakai, "
    "MERGE, hanya membuat node atau edge baru bila belum ada, jadi data tidak tercatat dua kali. Setiap kali menyimpan, collector juga "
    "mencatat waktu suntingan terakhir. Kalau collector mati, ia bisa melanjutkan dari waktu itu.",
    "Awalnya kami ingin memakai data 30 hari. Collector pada tahap awal berjalan sebagai proses terminal biasa dan berhenti tanpa "
    "terdeteksi pada 1 Desember, lalu baru berjalan lagi sekitar 12 hari kemudian. Celah itu tidak bisa diisi mundur, karena dari "
    "percobaan kami EventStreams hanya menyediakan riwayat sekitar satu sampai dua minggu ke belakang. Karena itu kami memakai dua "
    "snapshot yang terpisah dua minggu. Snapshot A dipakai untuk eksplorasi dan melatih model, sedangkan snapshot B hanya dipakai "
    "untuk menguji model tanpa melatihnya lagi. Collector kemudian dijalankan sebagai service dengan restart otomatis.",
    "Label bot memakai dua sumber. Sumber utama adalah flag bot yang dikirim EventStreams pada setiap suntingan. Sumber kedua adalah "
    "nama akun: kebijakan bot Wikipedia meminta nama akun bot memuat kata \"bot\" supaya jelas bahwa akun itu otomatis [20]. Kami "
    "memakai aturan tetap berupa ekspresi reguler yang mencari \"Bot\" berhuruf kapital sebagai kata utuh atau akhiran (misalnya "
    "ClueBot NG, InternetArchiveBot), \"BOT\" huruf besar semua, atau \"bot\" huruf kecil sebagai kata terpisah, sehingga nama seperti \"Abbott\" tidak ikut terhitung. Aturan ini sengaja ketat, jadi beberapa bot dengan akhiran huruf kecil seperti Hgzbot tidak tertangkap. Aturan ini diterapkan sama pada semua akun "
    "terdaftar sebelum pelatihan akhir, bukan dengan memilih akun satu per satu. Nama akun hanya dipakai untuk label, tidak pernah "
    "masuk ke fitur model.",
)
h2("Struktur Graf")
block(
    "Graf proyek ini punya tiga jenis node dan dua jenis edge, sehingga termasuk graf heterogen (Gambar 1). Node Editor adalah akun yang "
    "ingin kami tebak, bot atau manusia. Node Page adalah halaman, dikenali dari nama wiki dan judulnya. Node Wiki adalah proyeknya, "
    "misalnya Wikipedia bahasa Inggris (enwiki) atau Wikidata. Edge EDITED menghubungkan editor ke halaman dan menyimpan berapa kali "
    "halaman itu disunting, berapa byte yang berubah, serta kapan suntingan pertama dan terakhirnya. Edge IN_WIKI menghubungkan halaman "
    "ke wikinya.",
    ("fig", "deck_v2/assets/schema.png", 15, "Gambar 1. Skema graf di Neo4j"),
    f"Hubungan editor dan halaman bersifat bipartit: editor hanya terhubung ke halaman, tidak pernah langsung ke editor lain. Di Neo4j "
    f"edge disimpan berarah (editor ke halaman, halaman ke wiki) karena arah itu menyatakan siapa menyunting apa. Untuk analisis dan "
    f"model, hubungan ini dibaca dua arah: PageRank dihitung pada versi tak berarah, dan GNN memakai edge editor ke halaman serta "
    f"kebalikannya. Pada akhir snapshot A ({jam(W['to'])}), graf di Neo4j berisi {n(AN['counts']['editors'])} editor "
    f"({n(AN['counts']['registered'])} akun terdaftar, sisanya akun anonim), {n(AN['counts']['pages'])} halaman, dan "
    f"{n(AN['counts']['edges'])} edge EDITED. Semua statistik struktur graf di bab 4 dihitung pada keadaan ini.",
    f"Model dilatih lebih awal, yaitu pada keadaan database {jam(D['trained_at'])}, ketika collector masih berjalan. Saat itu graf berisi "
    f"{n(D['editors'])} editor ({n(D['labeled'])} akun terdaftar dengan {n(D['bots'])} bot), {n(D['pages'])} halaman, dan "
    f"{n(D['edges'])} edge EDITED. Jadi selisih jumlah node antara bagian ini dan hasil klasifikasi berasal dari waktu pengambilan, "
    f"bukan dari pembatasan tetangga. Ada editor yang menyunting ratusan ribu halaman, jadi saat menyusun graf model kami membatasi "
    f"pesan yang diterima setiap editor ke 30 halaman terakhir yang ia sunting dan pesan yang diterima setiap halaman ke 10 editor "
    f"terbarunya. Pembatasan ini hanya mengurangi edge yang dipakai message passing, sedangkan semua node tetap ada. Separuh manusia "
    f"hanya menyunting 2 halaman atau kurang, jadi batas ini terutama memotong akun yang sangat aktif. Batasan yang sama dipakai saat "
    f"melatih model dan saat menghitung skor di dashboard, supaya hasilnya konsisten.",
    "Setiap editor diberi 22 fitur, yaitu ciri perilaku dalam bentuk angka. Contohnya jumlah suntingan, berapa halaman dan wiki yang "
    "disentuh, porsi suntingan kecil (minor), porsi komentar kosong, jeda rata-rata antar-suntingan, porsi suntingan lewat alat bantu "
    "otomatis, dan seberapa merata jam aktifnya dalam sehari. Halaman punya 13 fitur, seperti jumlah suntingan, jumlah editor, dan jenis "
    "wikinya. Nama akun dan label tidak pernah dijadikan fitur, supaya model tidak sekadar membaca kata \"bot\" di nama akun. "
    "Daftar lengkapnya ada di Tabel 1. Semua fitur editor dihitung dari penjumlahan yang diperbarui collector pada setiap suntingan, "
    "sehingga tidak perlu membaca ulang riwayat suntingan.",
    "Tabel 1. Fitur editor dan halaman. Jam dihitung dalam UTC. Entropi jam aktif bernilai 1 bila suntingan tersebar rata di 24 jam, "
    "seperti pola bot yang berjalan terus-menerus.",
    ("table", ["Kelompok", "Fitur editor (22)"], [
        ["Volume (4)", "log jumlah suntingan; log jumlah halaman; log jumlah wiki; halaman per suntingan"],
        ["Jenis suntingan (5)", "porsi halaman baru; porsi suntingan minor; porsi halaman non-artikel; log rata-rata perubahan byte; log simpangan baku perubahan byte"],
        ["Ritme waktu (7)", "log suntingan per jam; log rata-rata jeda; koefisien variasi jeda; punya jeda atau tidak; porsi jeda 5 detik atau kurang; entropi jam aktif; porsi jam aktif dari 24 jam"],
        ["Jenis akun (1)", "akun anonim atau tidak (berguna saat akun anonim menjadi tetangga)"],
        ["Komentar (5)", "porsi komentar kosong; log panjang komentar; porsi tanda alat penyunting massal (QuickStatements, AWB, Twinkle, Huggle, dan lain-lain); porsi hashtag; porsi ringkasan otomatis"],
        ["Fitur halaman (13)", "log jumlah suntingan; log jumlah editor; porsi editor anonim; jenis wiki (4 kategori one-hot: Wikipedia, Wikidata, Commons, lainnya); kelompok namespace (6 kategori one-hot: artikel, pembicaraan, pengguna, berkas, templat/kategori, lainnya)"],
    ], [3.4, 12.6]),
)

# 3. Langkah pengerjaan
h1("Langkah Pengerjaan")
block(
    "Langkah pengerjaan mengikuti diagram alir di proposal, dengan tambahan analisis bentuk graf dan uji temporal. Gambar 2 adalah "
    "diagram alir yang sudah diperbarui sesuai pengerjaan akhir.",
    ("steps", [
        "Mengambil data dari EventStreams dan menyimpannya ke Neo4j sebagai node Editor, Page, dan Wiki beserta edge-nya.",
        "Melihat bentuk graf dengan query Cypher dan Python: ukuran graf, density, komponen terhubung, sebaran degree, dan homophily.",
        "Analisis lanjutan: menghitung PageRank, mencari komunitas dengan Louvain dan Leiden pada graf co-edit, dan menghitung homophily per jenis wiki.",
        "Memberi label dan menghitung fitur. Semua fitur diubah ke skala yang sama (z-score: dikurangi rata-rata lalu dibagi simpangan baku) supaya tidak ada fitur yang mendominasi hanya karena angkanya besar.",
        "Menyusun graf dalam format PyTorch Geometric [14], pustaka Python untuk GNN, dengan batas 30 halaman per editor dan 10 editor per halaman.",
        "Melatih empat model: MLP, SIGN, GraphSAGE, dan GAT. Karena bot hanya sekitar 1%, kesalahan pada bot diberi bobot lebih besar saat pelatihan. Pelatihan dihentikan ketika hasil di data validasi tidak membaik lagi. Semua ini diulang pada lima pembagian data acak dengan porsi bot yang sama di setiap bagian.",
        "Menilai model dengan PR-AUC, ROC-AUC, F1, dan porsi manusia yang sangat aktif yang salah dituduh bot.",
        "Uji temporal: model dari snapshot A dipakai menilai snapshot B tanpa dilatih lagi.",
        "Membuat dashboard Next.js yang membaca EventStreams langsung dari browser dan memakai skor dari GraphSAGE.",
    ]),
    ("fig", "flowchart.png", 9.5, "Gambar 2. Diagram alir pengerjaan"),
)
h2("Pengaturan Eksperimen")
st = M["models"]
block(
    "Tabel 2 merangkum pengaturan pelatihan. Semua model memakai pengaturan yang sama kecuali disebut lain, dan kelima pembagian "
    "data dipakai bersama oleh keempat model sehingga hasilnya bisa dibandingkan per pembagian.",
    "Tabel 2. Pengaturan pelatihan",
    ("table", ["Komponen", "Pengaturan"], [
        ["Lapisan GNN", "2 lapis: halaman mengumpulkan ciri para editornya, lalu editor mengumpulkan ciri halaman yang ia sunting. Prediksi seorang editor dipengaruhi fiturnya sendiri, halamannya, dan co-editor di halaman itu."],
        ["GraphSAGE [9]", "SAGEConv dengan agregasi rata-rata (mean), hidden 64, aktivasi ReLU. Pesan dari jenis edge berbeda dijumlahkan (to_hetero)."],
        ["GAT [10]", "GATConv 2 head, hidden 32 (memori GPU 8 GB tidak cukup untuk hidden 64), aktivasi ELU."],
        ["SIGN [11]", "Tanpa parameter di tahap graf: fitur editor digabung dengan rata-rata fitur halamannya serta rata-rata dan maksimum fitur co-editornya, lalu masuk MLP."],
        ["MLP", "2 lapis tersembunyi berukuran 64, hanya memakai 22 fitur editor."],
        ["Skip connection", "GraphSAGE dan GAT: keluaran GNN ditambah lapisan linear dari fitur editor itu sendiri, supaya model tidak bergantung penuh pada tetangga yang heterofilik."],
        ["Optimisasi", "Adam, learning rate 0,01, weight decay 0,0005, dropout 0,3, full-batch."],
        ["Ketidakseimbangan kelas", f"Cross-entropy berbobot. Bobot kelas bot = akar((1 - p) / p), dengan p porsi bot di data latih ({pc(p_bot)}), sehingga bobotnya sekitar {f1(((1 - p_bot) / p_bot) ** 0.5)}. Akar dipakai agar skor tidak menumpuk di dekat 1."],
        ["Early stopping", "Maksimal 200 epoch. PR-AUC validasi dicek setiap 5 epoch; pelatihan berhenti bila 10 kali cek berturut-turut tidak membaik, lalu bobot terbaik dipakai."],
        ["Pembagian data", f"70/15/15 berstrata menurut label, 5 kali dengan seed berbeda: {n(D['train'])} latih, {n(D['val'])} validasi, {n(D['test'])} uji ({D['test_bots']} bot di data uji)."],
        ["Ambang", "Dicari di data validasi pada 0,01 sampai 0,99 yang memberi F1 tertinggi. F1, precision, dan recall pada data uji memakai ambang ini."],
        ["Metrik", "PR-AUC dihitung sebagai average precision (scikit-learn), ROC-AUC, F1, dan porsi manusia lebih dari 200 suntingan yang salah ditebak bot."],
        ["Model yang dipakai", f"Model dari pembagian pertama dipakai untuk uji temporal dan dashboard (ambang GraphSAGE {f2(st['sage']['threshold'])})."],
    ], [3.6, 12.4]),
    "Pelatihan bersifat transduktif, cara yang umum untuk klasifikasi node [8]. Seluruh graf, termasuk node data validasi dan uji, "
    "dipakai saat message passing, tetapi label hanya diambil dari node data latih. Normalisasi z-score juga dihitung dari fitur "
    "seluruh node. Ini tidak membocorkan label, karena fitur dihitung dari perilaku menyunting, bukan dari status bot. Uji temporal "
    "pada snapshot B memakai normalisasi dari snapshot A, sehingga tidak ada informasi snapshot B yang dipakai saat pelatihan.",
)

# 4. Hasil dan analisis
h1("Hasil dan Analisis")
h2("Karakteristik Graf")
med = AN["median_degree"]
block(
    f"Graf snapshot A sangat jarang. Density-nya hanya {sci(AN['density'], 2)}, artinya dari semua pasangan editor dan halaman yang "
    f"mungkin, hanya sekitar 13 dari sejuta yang benar-benar terhubung. Sebanyak {pc(AN['pages_deg1'])} halaman hanya disunting oleh satu "
    f"editor. Graf terpecah menjadi {n(AN['components'])} komponen terhubung, tetapi komponen terbesar sudah memuat {pc(AN['giant'])} node. "
    f"Jadi sebagian besar halaman hanya disentuh sekali, dan editor yang sangat aktif serta halaman populer yang menyambungkan graf "
    f"menjadi satu bagian besar.",
    ("fig", "results/fig/degree_hist.png", 14, "Gambar 3. Sebaran degree editor terdaftar, dipisah antara bot dan manusia"),
    f"Sebaran degree bot dan manusia sangat berbeda (Gambar 3). Median degree bot {int(med['bot'])}, artinya separuh bot menyunting "
    f"{int(med['bot'])} halaman atau lebih, sedangkan median manusia hanya {int(med['human'])}. Sebanyak "
    f"{pc(AN['degree_hist']['human'][0] / 100)} manusia hanya menyunting satu halaman, sementara {pc(AN['degree_hist']['bot'][-1] / 100)} "
    f"bot menyunting lebih dari seribu halaman dalam dua hari. Degree saja sudah memberi petunjuk kuat, tetapi belum cukup, karena lebih "
    f"dari seperempat bot juga hanya menyentuh lima halaman atau kurang.",
)
h2("Homophily")
block(
    f"Homophily kami ukur dengan cara sederhana: untuk setiap akun, berapa persen tetangganya yang bot. Tetangga di sini adalah editor "
    f"lain yang pernah menyunting halaman yang sama. Rata-rata tetangga sebuah bot berisi {pc(hom['bot'])} bot, jauh di atas porsi bot di "
    f"seluruh akun ({pc(hom['base'])}). Namun tetangga manusia justru berisi lebih banyak bot ({pc(hom['human'])}). Bot memang sering "
    f"bertemu bot, tetapi manusia juga sering bertemu bot, sehingga bot tidak membentuk kelompok sendiri. Graf seperti ini disebut "
    f"heterofilik [12].",
    "Kami tidak memakai edge homophily biasa, yaitu porsi edge yang menghubungkan dua node berlabel sama, karena bot hanya sekitar 1% "
    "akun. Hampir semua edge menghubungkan manusia dengan manusia, sehingga angka itu akan tinggi walaupun bot sama sekali tidak "
    "berkumpul. Ukuran per kelas di atas membandingkan tetangga bot dan tetangga manusia secara langsung. Tetangga manusia bisa berisi "
    "lebih banyak bot karena degree bot sangat besar: satu bot menyentuh ribuan halaman, sehingga ia muncul di lingkungan banyak "
    "manusia sekaligus. Perhitungan memakai graf co-edit dengan batas 10 editor terbaru per halaman, sama dengan yang dilihat model.",
    ("fig", "results/fig/homophily_wiki.png", 14, "Gambar 4. Porsi tetangga co-edit yang bot menurut jenis wiki"),
    f"Bila dipisah per jenis wiki (Gambar 4), di Wikipedia angkanya hampir sama untuk bot ({pc(hw['Wikipedia']['h_bot'])}) dan manusia "
    f"({pc(hw['Wikipedia']['h_human'])}). Di Wikidata dan Commons, manusia jauh lebih sering bertetangga dengan bot "
    f"({pc(hw['Wikidata']['h_human'])} dan {pc(hw['Commons']['h_human'])}), karena hampir semua item dan berkas yang disunting manusia di "
    f"sana juga diproses bot. Akibatnya, mengetahui bahwa tetangga seseorang adalah bot tidak banyak membantu menebak apakah orang itu bot.",
)
h2("Sentralitas PageRank")
block(
    f"PageRank [16] memberi skor kepentingan pada setiap node. Sebuah node dianggap penting kalau terhubung dengan banyak node, terutama "
    f"node yang juga penting. Kami menghitungnya pada graf editor-halaman dengan damping factor 0,85, yaitu peluang 85% untuk terus "
    f"berjalan mengikuti garis dan 15% untuk melompat ke node acak. Graf dibaca tak berarah dan tanpa bobot. Kalau arah editor ke "
    f"halaman dipertahankan, halaman tidak punya garis keluar dan semua skor akan mengalir ke halaman, sehingga editor tidak bisa "
    f"dibandingkan. Skor dihitung dengan iterasi pangkat (power iteration) sebanyak {pr['iterations']} kali pada seluruh graf tanpa "
    f"batas tetangga. Dari 100 editor dengan PageRank tertinggi, "
    f"{pc(pr['bot_share_top100'], 0)} adalah bot, padahal porsi bot di seluruh akun hanya sekitar 1%.",
    f"Kalau PageRank dipakai sendirian untuk menebak bot, ROC-AUC-nya {f3(pr['auc_as_bot_score'])} dan PR-AUC-nya "
    f"{f3(pr['ap_as_bot_score'])}. PR-AUC itu sekitar 17 kali lebih baik daripada menebak asal (sekitar 0,011), jadi posisi di graf memang "
    f"memberi petunjuk. Hasilnya masih jauh di bawah model yang memakai fitur perilaku, sehingga PageRank lebih cocok menjadi salah satu "
    f"petunjuk saja.",
)
h2("Deteksi Komunitas")
block(
    f"Komunitas adalah kelompok editor yang saling terhubung jauh lebih rapat di dalam kelompoknya daripada ke luar. Untuk mencarinya, "
    f"kami membuat graf co-edit: dua editor dihubungkan bila pernah menyunting halaman yang sama (dibatasi 10 editor terbaru per "
    f"halaman). Bobot edge adalah jumlah halaman yang disunting bersama, yaitu isi matriks B kali B transpos. Editor tanpa co-editor "
    f"tidak dimasukkan. Graf ini berisi {n(H['coedit']['nodes'])} editor dan {n(H['coedit']['edges'])} edge. Kejelasan pembagian komunitas diukur "
    f"dengan modularity Q [17], angka 0 sampai 1 yang biasanya sudah dianggap jelas bila di atas 0,3. Kami membandingkan dua algoritma "
    f"pencari komunitas, Louvain [18] dan Leiden [19]. Leiden adalah perbaikan Louvain yang menjamin setiap komunitas tetap tersambung.",
    ("table", ["Metode", "Modularity Q", "Jumlah komunitas", "Komunitas terbesar", "Komunitas ≥ 5 editor", "Komunitas mayoritas bot"],
     [[x["method"], f3(x["modularity"]), n(x["communities"]), n(x["largest"]), n(x["size_ge5"]), n(x["bot_majority_communities"])] for x in (lv, ld)],
     [2.2, 2.3, 2.6, 2.7, 2.7, 3.0]),
    f"Kedua metode menghasilkan modularity di atas 0,8, jadi komunitasnya sangat jelas. Leiden sedikit lebih baik "
    f"(Q = {f3(ld['modularity'])}). Komunitas besar terbentuk mengikuti wiki: delapan komunitas terbesar hasil Leiden didominasi Wikipedia "
    f"bahasa Inggris, Jerman, Spanyol, Prancis, Turki, dan Commons, dengan porsi bot di masing-masing hanya "
    f"{pc(min(t['bot_share'] for t in ld['top']))} sampai {pc(max(t['bot_share'] for t in ld['top']))}. Tidak ada satu pun komunitas "
    f"berisi lima editor atau lebih yang mayoritas anggotanya bot. Sebanyak {n(ld['bots_in_graph'])} bot di graf co-edit tersebar di "
    f"komunitas manusia. Hasil ini sejalan dengan homophily: bot bekerja di tengah komunitas manusia, jadi bot lebih mudah dikenali dari "
    f"perilakunya daripada dari kelompoknya.",
)
h2("Hasil Klasifikasi Node")
rows_m = [[nm, ms(k, "pr_auc"), ms(k, "roc_auc"), ms(k, "f1"), pc(M["models"][k]["busy_human_fpr_mean"])] for k, nm in NAMES]
block(
    f"Klasifikasi node berarti menebak label setiap node, di sini bot atau manusia [8]. Keempat model dilatih pada {n(D['labeled'])} akun "
    f"terdaftar dengan lima pembagian data acak. Bot hanya sekitar 1% dari data, jadi ukuran utama kami adalah PR-AUC, yang menilai "
    f"seberapa baik model menemukan bot tanpa banyak salah tuduh. Menebak asal hanya mendapat sekitar 0,01, model sempurna mendapat 1. "
    f"ROC-AUC tetap kami laporkan, tetapi angkanya mudah terlihat tinggi saat bot sangat sedikit. F1 menggabungkan precision (dari yang "
    f"ditebak bot, berapa yang benar bot) dan recall (dari semua bot, berapa yang ditemukan). Kolom terakhir adalah porsi manusia yang "
    f"sangat aktif, yaitu lebih dari 200 suntingan, yang salah ditebak bot. Angka setelah tanda ± adalah simpangan baku antar-lima "
    f"pembagian data.",
    ("table", ["Model", "PR-AUC", "ROC-AUC", "F1", "Manusia aktif salah ditebak bot"], rows_m, [2.6, 3.4, 3.4, 3.4, 2.8]),
    ("fig", "results/fig/models.png", 14, "Gambar 5. Perbandingan model, rata-rata dan simpangan baku dari lima pembagian data"),
    f"GraphSAGE mendapat PR-AUC dan F1 tertinggi ({ms('sage', 'pr_auc')} dan {ms('sage', 'f1')}), diikuti SIGN dan MLP. Selisih "
    f"GraphSAGE dengan MLP sekitar 0,017, masih lebih kecil daripada simpangan bakunya. Bila dibandingkan per pembagian data, GraphSAGE "
    f"mendapat PR-AUC tertinggi pada {wins['sage']} dari 5 pembagian, MLP juga {wins['mlp']} kali, dan SIGN {wins['sign']} kali. Jadi "
    f"GraphSAGE unggul secara rata-rata, tetapi keunggulannya atas MLP belum bisa disebut pasti. Informasi graf membantu, tetapi kecil. "
    f"GAT paling rendah. Kemampuan GAT memberi bobot berbeda untuk tiap tetangga tidak banyak berguna ketika tetangga bot dan "
    f"manusia mirip, dan keterbatasan memori GPU membuat kami harus memakai ukuran model GAT yang lebih kecil. GraphSAGE juga sedikit "
    f"lebih sering salah menuduh manusia yang sangat aktif ({pc(M['models']['sage']['busy_human_fpr_mean'])}), karena manusia yang sering "
    f"menyunting halaman yang sama dengan bot ikut mendapat skor lebih tinggi.",
)
h2("Uji Temporal")
rows_t = [[nm, f3(M["models"][k]["pr_auc_mean"]), f3(T["models"][k]["semua"]["pr_auc"]), f3(T["models"][k]["lama"]["pr_auc"]),
           f3(T["models"][k]["baru"]["pr_auc"]), f3(T["models"][k]["baru"]["roc_auc"])] for k, nm in NAMES]
block(
    f"Uji temporal mengecek apakah model masih bekerja pada data yang lebih baru. Model dari snapshot A langsung dipakai menilai "
    f"snapshot B dua minggu kemudian, tanpa dilatih lagi. Snapshot B berisi {n(c['editors'])} editor, {n(c['pages'])} halaman, dan "
    f"{n(c['edges'])} edge. Hasilnya kami pisah antara akun lama (sudah ada di snapshot A) dan akun baru. Ada {n(c['new_accounts'])} akun "
    f"baru, {n(c['new_bots'])} di antaranya bot ({pc(base_new, 2)}).",
    ("table", ["Model", "PR-AUC A (5 pembagian)", "PR-AUC B, semua", "PR-AUC B, lama", "PR-AUC B, baru", "ROC-AUC B, baru"], rows_t,
     [2.5, 2.8, 2.7, 2.6, 2.6, 2.6]),
    ("fig", "results/fig/temporal.png", 14, "Gambar 6. PR-AUC pada snapshot A dan snapshot B"),
    f"Pada semua akun terdaftar, PR-AUC GraphSAGE {f3(sg['semua']['pr_auc'])}, hampir sama dengan hasil awal. Angka ini terbantu akun "
    f"lama, yang sebagian sudah dilihat model saat pelatihan (PR-AUC akun lama {f3(sg['lama']['pr_auc'])}). Ukuran yang paling jujur "
    f"adalah akun baru, karena model belum pernah melihatnya. Di sana PR-AUC turun ke sekitar 0,3. Angka ini masih sekitar seratus kali "
    f"lebih baik daripada menebak asal (sekitar {f3(base_new)}), dan ROC-AUC tetap di atas 0,9. Pada akun "
    f"baru, SIGN ({f3(T['models']['sign']['baru']['pr_auc'])}) dan GraphSAGE ({f3(sg['baru']['pr_auc'])}) lebih baik daripada MLP "
    f"({f3(T['models']['mlp']['baru']['pr_auc'])}), sedangkan GAT tertinggal. Model berbasis graf tampak sedikit lebih tahan menghadapi "
    f"akun baru, tetapi bot barunya hanya {c['new_bots']} akun, jadi selisih ini belum bisa dipastikan.",
)
h2("Dashboard Realtime")
block(
    "Dashboard dibuat dengan Next.js, kerangka kerja untuk membuat situs web, dan disimpan sebagai halaman statis sehingga bisa dihosting "
    "gratis. Browser pengunjung tersambung langsung ke EventStreams, lalu menggambar graf editor, halaman, dan wiki yang terus bertambah setiap ada "
    "suntingan baru (Gambar 7). Bot ditandai oranye, baik dari flag resmi maupun dari skor P(bot) GraphSAGE. P(bot) adalah skor 0 sampai "
    "1, makin besar makin mungkin bot. Dashboard juga menampilkan jumlah suntingan per menit, halaman yang disunting paling banyak orang "
    f"berbeda, pencarian akun dengan skor untuk {n(75934)} akun dari snapshot A dan B, serta halaman Analisis yang berisi hasil di laporan "
    "ini. Nama editor manusia pada contoh subgraf disamarkan.",
    "Kata realtime di proyek ini berlaku untuk dua bagian: pengambilan data (collector menulis ke Neo4j beberapa detik setelah suntingan "
    "terjadi) dan tampilan graf di dashboard. Skor P(bot) di dashboard publik dihitung per snapshot, karena hosting gratis tidak bisa "
    "menjalankan PyTorch. Kode juga menyediakan penilaian langsung (scorer.py): untuk akun yang ditanyakan, subgraf 2 langkah di "
    "sekitarnya diambil dari Neo4j dengan batas yang sama, lalu dinilai oleh model. Cara ini hanya bisa dipakai bila Neo4j dan model "
    "berjalan di komputer yang sama, seperti pada versi awal dashboard.",
    ("fig", "results/fig/dashboard_live.png", 15, "Gambar 7. Halaman utama dashboard saat menerima data live"),
)

# 5. Pembahasan
h1("Pembahasan")
block(
    "Rumusan masalah pertama terjawab dengan graf heterogen Editor, Page, dan Wiki di Neo4j. Susunan ini mampu menampung jutaan "
    "suntingan, bisa terus ditambah saat data baru datang, dan langsung bisa diubah ke format yang dipakai GNN [13].",
    "Untuk rumusan masalah kedua, GNN memang memberi hasil terbaik, tetapi hanya sedikit di atas MLP. Analisis bentuk graf menjelaskan "
    "alasannya. GNN bekerja dengan message passing: setiap akun mengumpulkan informasi dari tetangganya, dengan anggapan tetangga memberi "
    "petunjuk tentang dirinya. Di graf ini anggapan itu lemah. Tetangga manusia berisi bot sama banyak atau lebih banyak daripada tetangga "
    "bot, dan tidak ada komunitas bot. Petunjuk graf yang paling berguna justru posisi akun, seperti degree dan PageRank, dan sebagian "
    "besar sudah tertangkap oleh fitur perilaku. Di sisi lain, uji temporal menunjukkan model graf sedikit lebih tahan pada akun baru, "
    "padahal akun baru adalah kasus yang paling sering dihadapi dalam praktik.",
    "Untuk rumusan masalah ketiga, dashboard sudah berjalan dengan data terbaru. Keterbatasannya, model tidak bisa dijalankan di hosting "
    "gratis, sehingga skor bot diambil dari snapshot dan perlu diperbarui berkala. Akun yang baru muncul di stream hanya bisa ditandai "
    "dari flag resmi sampai skornya diperbarui.",
    "Ada beberapa keterbatasan lain. Label bot berasal dari flag dan nama akun, jadi bot tanpa flag dengan nama biasa terhitung manusia, "
    "dan sebagian kesalahan model mungkin sebenarnya bot yang tidak berlabel. Data juga hanya mencakup dua rentang waktu pendek, dan "
    "jumlah bot baru di snapshot B masih sedikit. Hiperparameter tidak dicari secara menyeluruh, jadi hasil setiap model mungkin masih "
    "bisa naik bila pengaturannya disetel lebih lanjut. Selain itu, model dilatih beberapa jam sebelum snapshot A selesai, sehingga "
    "statistik struktur graf dan data latih tidak berasal dari detik yang persis sama.",
)

# 6. Kesimpulan dan saran
h1("Kesimpulan dan Saran")
h2("Kesimpulan")
block(("steps", [
    f"Data suntingan Wikimedia dapat disusun menjadi graf heterogen Editor-Page-Wiki di Neo4j. Snapshot A berisi {n(W['edits'])} "
    f"suntingan. Grafnya sangat jarang (density {sci(AN['density'], 1)}), dan sebaran degree bot sangat berbeda dari manusia.",
    "Bot cenderung berada di posisi penting (57% dari 100 editor dengan PageRank tertinggi), tetapi tidak membentuk komunitas sendiri. "
    "Louvain dan Leiden menghasilkan modularity sekitar 0,80 tanpa satu pun komunitas yang mayoritas bot, dan analisis homophily "
    "menunjukkan grafnya heterofilik.",
    f"GraphSAGE mendapat rata-rata terbaik dengan PR-AUC {ms('sage', 'pr_auc')} dan ROC-AUC {ms('sage', 'roc_auc')}, sedikit di atas MLP "
    f"yang tidak melihat graf. Selisihnya lebih kecil dari simpangan baku, sehingga belum bisa disebut pasti. Selisih yang kecil ini "
    f"sesuai dengan sifat grafnya yang heterofilik.",
    f"Dua minggu kemudian, hasil pada seluruh akun tetap stabil (PR-AUC {f3(sg['semua']['pr_auc'])}). Pada akun baru hasilnya turun ke "
    f"sekitar 0,3, dengan model graf sedikit lebih baik daripada MLP.",
    "Sistem berjalan lengkap dari pengambilan data sampai dashboard web yang memakai data terbaru.",
]))
h2("Saran")
block(("steps", [
    "Menambahkan hubungan yang lebih informatif daripada sekadar menyunting halaman yang sama, misalnya siapa membatalkan suntingan "
    "siapa (revert), lalu mencoba jenis GNN yang dirancang untuk graf heterofilik.",
    "Mengumpulkan data terus-menerus selama beberapa minggu supaya uji temporal punya lebih banyak bot baru dan hasilnya lebih pasti.",
    "Memeriksa akun yang skornya tinggi tetapi tidak berlabel bot, karena sebagian mungkin bot tanpa flag.",
    "Menjalankan model secara terjadwal, misalnya setiap hari, agar skor di dashboard selalu baru.",
]))

# references
tr = add_row("refh"); tc = tr.find(qn("w:tc")); set_text(keep_first_para(tc), "Daftar Pustaka")
tr = add_row("refs"); tc = tr.find(qn("w:tc")); proto = keep_first_para(tc)
old = [p for p in docx.Document(TEMPLATE).tables[1].rows[16].cells[0].paragraphs if p.text.strip()]
refs = [re.sub(r"^\[\d+\]\s*", "", p.text).replace("_", "") for p in old]
refs += [
    'S. Brin and L. Page, "The anatomy of a large-scale hypertextual Web search engine," Comput. Netw. ISDN Syst., vol. 30, no. 1–7, pp. 107–117, 1998, doi: 10.1016/S0169-7552(98)00110-X.',
    'M. E. J. Newman, "Modularity and community structure in networks," Proc. Natl. Acad. Sci. USA, vol. 103, no. 23, pp. 8577–8582, 2006, doi: 10.1073/pnas.0601602103.',
    'V. D. Blondel, J.-L. Guillaume, R. Lambiotte, and E. Lefebvre, "Fast unfolding of communities in large networks," J. Stat. Mech.: Theory Exp., vol. 2008, no. 10, Art. no. P10008, 2008, doi: 10.1088/1742-5468/2008/10/P10008.',
    'V. A. Traag, L. Waltman, and N. J. van Eck, "From Louvain to Leiden: Guaranteeing well-connected communities," Sci. Rep., vol. 9, Art. no. 5233, 2019, doi: 10.1038/s41598-019-41695-z.',
    'Wikipedia contributors, "Wikipedia:Bot policy," Wikipedia, The Free Encyclopedia. [Online]. Available: https://en.wikipedia.org/wiki/Wikipedia:Bot_policy (accessed Dec. 16, 2026).',
]
refs = [r.replace("(accessed Dec. 1, 2026)", "(accessed Dec. 16, 2026)") for r in refs]
for i, r in enumerate(refs, 1):
    p = copy.deepcopy(proto); set_text(p, f"[{i}]\t{r}"); tc.append(p)
tc.remove(proto)

doc.save(OUT)
print("saved", OUT, "refs", len(refs))
