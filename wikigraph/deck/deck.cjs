// WikiGraph Live — pitching deck (Graf Sains Data)
const pptxgen = require("pptxgenjs");
const path = require("path");
const { applyTheme } = require("../deck_v2/theme.cjs");

const D = __dirname;
const OUT = process.argv[2] || path.join(D, "WikiGraph_Pitch.pptx");
const IMG = (f) => path.join(D, f);

const THEME = {
  name: "WikiGraph",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1F2A", lt1: "FFFFFF", dk2: "3B4658", lt2: "F3F5F8",
    accent1: "2E86AB", // editor (manusia)
    accent2: "E4572E", // bot
    accent3: "F2B134", // halaman
    accent4: "3BB273", // wiki
    accent5: "9AA5B1", // anonim
    accent6: "7B61FF", // GNN / sorotan
    hlink: "2E86AB", folHlink: "7B61FF",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "WikiGraph Live — Pitching Project Graf Sains Data";
pres.author = "Kelompok 11 — 2024C";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5, M = 0.6;

// ---------------------------------------------------------------- layouts
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: HEX.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.1, w: 7.4, h: 1.3, fontSize: 48, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.5, w: 7.2, h: 1.4, fontSize: 20, color: C.background2, valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  slideNumber: { x: W - 1.1, y: H - 0.45, w: 0.6, h: 0.3, fontSize: 10, color: C.text2, align: "right" },
  objects: [
    { text: { text: "WikiGraph Live · Graf Sains Data · Kelompok 11", options: { x: M, y: H - 0.45, w: 6, h: 0.3, fontSize: 10, color: C.text2 } } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.35, w: W - 2 * M, h: 0.85, fontSize: 30, bold: true, color: C.text1, fontFace: THEME.headFontFace, valign: "middle", align: "left" }, text: "" } },
  ],
});

// ---------------------------------------------------------------- helpers
let n = 0;
const oname = (s) => `${s}_${++n}`;
const txt = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, fontSize: 15, color: C.text1, valign: "top", objectName: oname("text"), ...o });
const box = (slide, o) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { rectRadius: 0.08, line: { type: "none" }, fill: { color: C.background2 }, objectName: oname("card"), ...o });
// node "chips": the visual motif (shape = node type)
const CHIP = {
  editor: { shape: "OVAL", color: C.accent1 }, bot: { shape: "OVAL", color: C.accent2 },
  page: { shape: "ROUNDED_RECTANGLE", color: C.accent3 }, wiki: { shape: "DIAMOND", color: C.accent4 },
  anon: { shape: "OVAL", color: C.accent5 }, gnn: { shape: "OVAL", color: C.accent6 },
};
const chip = (slide, kind, x, y, s = 0.32) => {
  const c = CHIP[kind];
  const o = { x, y, w: s, h: s, fill: { color: c.color }, line: { type: "none" }, objectName: oname("chip_" + kind) };
  if (c.shape === "ROUNDED_RECTANGLE") o.rectRadius = 0.05;
  slide.addShape(pres.shapes[c.shape], o);
};
const content = (title, section) => {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
};
const code = (slide, lines, o) => {
  box(slide, { fill: { color: C.text1 }, ...o });
  txt(slide, lines.join("\n"), { x: o.x + 0.25, y: o.y + 0.2, w: o.w - 0.5, h: o.h - 0.4, fontFace: "Courier New", fontSize: 12, color: C.background1, lineSpacingMultiple: 1.1 });
};
const stat = (slide, big, label, x, y, w, color) => {
  txt(slide, big, { x, y, w, h: 0.8, fontSize: 40, bold: true, color, fontFace: THEME.headFontFace });
  txt(slide, label, { x, y: y + 0.82, w, h: 0.75, fontSize: 13, color: C.text2 });
};
const legend = (slide, x, y, items, gap = 0.42) => {
  items.forEach(([kind, label], i) => {
    chip(slide, kind, x, y + i * gap + 0.04, 0.26);
    txt(slide, label, { x: x + 0.4, y: y + i * gap, w: 3.4, h: 0.34, fontSize: 13, valign: "middle" });
  });
};

// =================================================================== 1. TITLE
pres.addSection({ title: "Pembuka" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Pembuka" });
s.addText("WikiGraph Live", { placeholder: "title" });
s.addText("Deteksi akun bot secara realtime pada jaringan editor–halaman Wikimedia dengan Graph Neural Network dan Neo4j", { placeholder: "body" });
txt(s, "Kelompok 11 · Kelas 2024C · Graf Sains Data 2026/2027\nM. Habiburrohman Al-Fathir · Muhammad Habib Nur Aiman · Anggoro Daru Prasetyo",
  { x: M, y: 5.5, w: 8.1, h: 0.9, fontSize: 14, color: C.accent5 });
// decorative bipartite mini-graph (motif): editors left, pages right
{
  const E = [[9.0, 1.6, "editor"], [9.0, 3.0, "bot"], [9.0, 4.4, "editor"], [9.0, 5.8, "anon"]];
  const P = [[11.6, 1.2], [11.6, 2.4], [11.6, 3.6], [11.6, 4.8], [11.6, 6.0]];
  const links = [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 3], [2, 2], [3, 4]];
  links.forEach(([a, b]) => {
    const x1 = E[a][0] + 0.25, y1 = E[a][1] + 0.25, x2 = P[b][0] + 0.21, y2 = P[b][1] + 0.26;
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.01, h: Math.abs(y2 - y1) || 0.01,
      flipV: y2 < y1, line: { color: C.text2, width: 1.5 }, objectName: oname("edge") });
  });
  s.addShape(pres.shapes.LINE, { x: 12.03, y: 3.81, w: 0.45, h: 0.01, line: { color: C.text2, width: 1.5 }, objectName: oname("edge") });
  E.forEach(([x, y, k]) => chip(s, k, x, y, 0.5));
  P.forEach(([x, y]) => chip(s, "page", x, y + 0.05, 0.42));
  chip(s, "wiki", 12.45, 3.55, 0.5);
}
s.addNotes("Selamat pagi. Kami Kelompok 11 kelas 2024C. Proyek kami bernama WikiGraph Live: sistem yang membaca aliran suntingan Wikimedia secara realtime, menyimpannya sebagai graf di Neo4j, lalu memakai Graph Neural Network untuk mendeteksi akun bot.");

// =================================================================== 2. MASALAH
pres.addSection({ title: "Masalah" });
s = content("Bot mengerjakan sebagian besar Wikipedia", "Masalah");
[["±10%", "aktivitas Wikipedia bahasa Inggris dilakukan bot [1]", C.accent2],
 ["88%", "porsi aktivitas bot pada sebagian subbagian Wikipedia [1]", C.accent2],
 ["1 flag", "penanda resmi bot di setiap suntingan — dan tidak selalu lengkap", C.accent1]].forEach(([b, l, c], i) => {
  const x = M + i * 4.1;
  box(s, { x, y: 1.55, w: 3.8, h: 2.2 });
  stat(s, b, l, x + 0.3, 1.8, 3.2, c);
});
box(s, { x: M, y: 4.1, w: W - 2 * M, h: 2.55, fill: { color: C.background1 }, line: { color: C.accent5, width: 1 } });
chip(s, "bot", M + 0.35, 4.45); txt(s, "Bot tanpa flag", { x: M + 0.85, y: 4.4, w: 5, h: 0.4, bold: true, fontSize: 17 });
txt(s, "Contoh: ClueBot NG (anti-vandalisme) sengaja menyunting tanpa flag agar tetap terlihat patroli.", { x: M + 0.85, y: 4.85, w: 5.2, h: 1.2, fontSize: 15, color: C.text2 });
chip(s, "editor", M + 6.35, 4.45); txt(s, "Manusia yang tampak seperti bot", { x: M + 6.85, y: 4.4, w: 5.3, h: 0.4, bold: true, fontSize: 17 });
txt(s, "Pengguna alat batch (QuickStatements, AWB) menyunting ribuan kali dalam hitungan menit.", { x: M + 6.85, y: 4.85, w: 5.2, h: 1.2, fontSize: 15, color: C.text2 });
txt(s, "Akibatnya: flag saja tidak cukup untuk memisahkan bot dari manusia.", { x: M + 0.35, y: 6.05, w: 11, h: 0.4, fontSize: 15, italic: true, color: C.accent2 });
s.addNotes("Bot menyumbang sekitar 10 persen aktivitas Wikipedia, bahkan sampai 88 persen di sebagian area. Penanda resminya hanya satu flag, dan flag ini bolong: ada bot yang sengaja tidak memakai flag, dan ada manusia dengan alat batch yang perilakunya mirip bot.");

// =================================================================== 3. RUMUSAN
s = content("Rumusan masalah dan tujuan", "Masalah");
[["1", "Bagaimana memodelkan aliran suntingan Wikimedia menjadi graf heterogen editor–halaman di basis data graf?"],
 ["2", "Seberapa baik GNN mengklasifikasikan akun bot dibanding model yang tidak memakai informasi graf?"],
 ["3", "Bagaimana menerapkan model itu pada dashboard web yang memprediksi akun secara realtime?"]].forEach(([k, t], i) => {
  const y = 1.5 + i * 1.5;
  s.addShape(pres.shapes.OVAL, { x: M, y, w: 0.7, h: 0.7, fill: { color: C.accent6 }, line: { type: "none" }, objectName: oname("num") });
  txt(s, k, { x: M, y, w: 0.7, h: 0.7, align: "center", valign: "middle", fontSize: 22, bold: true, color: C.background1 });
  txt(s, t, { x: M + 1.0, y: y - 0.05, w: 6.2, h: 1.2, fontSize: 17, valign: "middle" });
});
box(s, { x: 8.3, y: 1.5, w: 4.4, h: 4.9, fill: { color: C.text1 } });
txt(s, "Tujuan", { x: 8.65, y: 1.8, w: 3.8, h: 0.5, fontSize: 20, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, [
  { text: "Membangun graf editor–halaman Wikimedia di Neo4j dari data realtime", options: { bullet: true, breakLine: true } },
  { text: "Membandingkan MLP, SIGN, GraphSAGE, dan GAT untuk node classification", options: { bullet: true, breakLine: true } },
  { text: "Menyajikan prediksi bot, trending, dan halaman serupa pada dashboard live", options: { bullet: true } },
], { x: 8.65, y: 2.45, w: 3.8, h: 3.6, fontSize: 15, color: C.background2, paraSpaceAfter: 10 });
s.addNotes("Tiga pertanyaan kami: bagaimana memodelkan datanya sebagai graf, apakah GNN lebih baik daripada model tanpa graf, dan bagaimana menerapkannya secara realtime.");

// =================================================================== 4. KENAPA GRAF
pres.addSection({ title: "Graf" });
s = content("Kenapa graf? Aktivitas suntingan sudah berbentuk graf", "Graf");
[["editor", "Relasi alami", "Editor menyunting halaman; halaman berada di sebuah wiki. Datanya adalah relasi, bukan tabel datar."],
 ["bot", "Penyamaran terbongkar lewat tetangga", "Fitur akun mudah dimanipulasi; pola ketetanggaan jauh lebih sulit dipalsukan [4]–[7]."],
 ["gnn", "Belajar dari struktur", "GNN menggabungkan fitur editor dengan informasi halaman dan co-editor di sekitarnya [8]."]].forEach(([k, h, t], i) => {
  const y = 1.55 + i * 1.6;
  chip(s, k, M, y + 0.05, 0.42);
  txt(s, h, { x: M + 0.7, y, w: 5.6, h: 0.45, fontSize: 18, bold: true });
  txt(s, t, { x: M + 0.7, y: y + 0.48, w: 5.6, h: 0.95, fontSize: 15, color: C.text2 });
});
s.addImage({ path: IMG("toy.png"), x: 7.3, y: 1.45, w: 5.4, h: 3.62, objectName: "toy_graph" });
txt(s, "Contoh: editor e1 (bot) dan e2 sama-sama menyunting p2, sehingga keduanya terhubung lewat dua lompatan.", { x: 7.3, y: 5.3, w: 5.4, h: 0.8, fontSize: 13, color: C.text2 });
s.addNotes("Kenapa graf? Karena datanya memang relasi: siapa menyunting apa. Fitur satu akun bisa disamarkan, tapi pola relasinya sulit dipalsukan. GNN bisa belajar dari dua-duanya.");

// =================================================================== 5. SUMBER DATA
s = content("Sumber data: aliran suntingan Wikimedia secara realtime", "Graf");
const steps = [["EventStreams", "SSE · JSON\nrecentchange"], ["collector.py", "parse & filter\nedit/new"], ["Neo4j", "graf properti\nMERGE"], ["PyTorch Geometric", "HeteroData\n+ GNN"], ["Streamlit", "dashboard\nlive"]];
steps.forEach(([h, t], i) => {
  const x = M + i * 2.48;
  box(s, { x, y: 1.6, w: 2.15, h: 1.6, fill: { color: i === 2 ? C.accent4 : C.background2 } });
  txt(s, h, { x: x + 0.15, y: 1.75, w: 1.85, h: 0.45, fontSize: 15, bold: true, align: "center", color: i === 2 ? C.background1 : C.text1 });
  txt(s, t, { x: x + 0.15, y: 2.25, w: 1.85, h: 0.8, fontSize: 13, align: "center", color: i === 2 ? C.background1 : C.text2 });
  if (i < steps.length - 1) s.addShape(pres.shapes.RIGHT_TRIANGLE, { x: x + 2.2, y: 2.25, w: 0.22, h: 0.3, rotate: 90, fill: { color: C.text2 }, line: { type: "none" }, objectName: oname("arrow") });
});
[["±20", "suntingan per detik dari seluruh proyek Wikimedia"], ["3,3 jt+", "suntingan terkumpul (backfill 48 jam + live)"], ["632", "wiki teramati: Wikipedia, Wikidata, Commons, …"], ["0", "API key — data terbuka, bisa diputar ulang (since)"]].forEach(([b, l], i) => {
  stat(s, b, l, M + i * 3.1, 3.8, 2.8, i === 0 ? C.accent2 : C.accent1);
});
txt(s, "Setiap event: user, judul halaman, wiki, namespace, waktu, ukuran sebelum/sesudah, komentar, minor, flag bot.", { x: M, y: 5.75, w: 12, h: 0.5, fontSize: 14, color: C.text2, italic: true });
s.addNotes("Datanya dari Wikimedia EventStreams: aliran Server-Sent Events, sekitar 20 suntingan per detik, gratis tanpa API key, dan bisa diputar ulang. Kami mengumpulkan 48 jam ke belakang lalu lanjut live: lebih dari 3,3 juta suntingan dari 632 wiki.");

// =================================================================== 6. DEFINISI GRAF
s = content("Definisi graf: heterogen, berarah, berbobot", "Graf");
code(s, [
  "G = (V, E, τ, φ)",
  "",
  "V = V_editor ∪ V_page ∪ V_wiki",
  "E ⊆ (V_editor × V_page) ∪ (V_page × V_wiki)",
  "",
  "τ : V → {Editor, Page, Wiki}      tipe node",
  "φ : E → {EDITED, IN_WIKI}        tipe edge",
  "w(e,p) = jumlah suntingan e pada p",
], { x: M, y: 1.5, w: 6.6, h: 3.9 });
[["Heterogen", "3 tipe node, 2 tipe edge", "wiki"], ["Berarah", "Editor → Page → Wiki", "editor"], ["Berbobot", "count, Δbyte, waktu pada edge", "page"],
 ["Bipartit", "Editor–Page: tidak ada edge editor–editor", "bot"], ["Sangat sparse", "densitas 1,3 × 10⁻⁵", "anon"]].forEach(([h, t, k], i) => {
  const y = 1.5 + i * 0.8;
  chip(s, k, 7.65, y + 0.08, 0.3);
  txt(s, h, { x: 8.15, y, w: 4.5, h: 0.36, fontSize: 16, bold: true });
  txt(s, t, { x: 8.15, y: y + 0.36, w: 4.5, h: 0.36, fontSize: 13, color: C.text2 });
});
txt(s, "Konsep RPS minggu 1: directed vs undirected, homogeneous vs heterogeneous, bipartite graph.", { x: M, y: 5.75, w: 12, h: 0.45, fontSize: 14, italic: true, color: C.accent6 });
s.addNotes("Secara formal grafnya G sama dengan V, E, tau, phi. Ada tiga tipe node dan dua tipe edge, jadi graf heterogen. Edge berarah dan berbobot. Bagian Editor–Page adalah graf bipartit: editor tidak pernah terhubung langsung dengan editor lain.");

// =================================================================== 7. VERTEX
s = content("Vertex (node): tiga tipe", "Graf");
[["editor", "Editor", "78.530", "akun pengguna (node yang diklasifikasi)", "name", "22 fitur perilaku + label bot/manusia", "InternetArchiveBot, akun manusia, IP/anonim"],
 ["page", "Page", "2,64 jt", "halaman yang disunting", "key = wiki|judul", "13 fitur: jumlah edit & editor, jenis wiki, namespace", "enwiki|Hammer, Q12345 di Wikidata"],
 ["wiki", "Wiki", "632", "proyek tempat halaman berada", "name", "dipakai untuk konteks & fitur halaman", "enwiki, wikidatawiki, commonswiki"]].forEach(([k, h, cnt, role, id, attr, ex], i) => {
  const x = M + i * 4.1;
  box(s, { x, y: 1.5, w: 3.8, h: 4.1 });
  chip(s, k, x + 0.3, 1.8, 0.55);
  txt(s, h, { x: x + 1.05, y: 1.78, w: 2.5, h: 0.6, fontSize: 22, bold: true, valign: "middle" });
  txt(s, cnt, { x: x + 0.3, y: 2.55, w: 3.2, h: 0.65, fontSize: 32, bold: true, color: CHIP[k].color, fontFace: THEME.headFontFace });
  txt(s, role, { x: x + 0.3, y: 3.2, w: 3.2, h: 0.5, fontSize: 13, color: C.text2 });
  txt(s, [
    { text: "ID: ", options: { bold: true } }, { text: id, options: { breakLine: true } },
    { text: "Atribut: ", options: { bold: true } }, { text: attr, options: { breakLine: true } },
    { text: "Contoh: ", options: { bold: true } }, { text: ex },
  ], { x: x + 0.3, y: 3.8, w: 3.2, h: 2.4, fontSize: 14, paraSpaceAfter: 6 });
});
txt(s, "Total |V| ≈ 2,72 juta node · snapshot 1 Desember 2026", { x: M, y: 5.85, w: 12, h: 0.45, fontSize: 15, bold: true, color: C.accent6 });
s.addNotes("Vertex ada tiga tipe. Editor adalah akun pengguna, ini node yang kami klasifikasi. Page adalah halaman, diidentifikasi dengan gabungan nama wiki dan judul. Wiki adalah proyeknya. Angka ini snapshot 1 Desember 2026.");

// =================================================================== 8. EDGE
s = content("Edge: siapa menyunting apa", "Graf");
box(s, { x: M, y: 1.5, w: 7.3, h: 4.85 });
chip(s, "editor", M + 0.3, 1.8, 0.4); txt(s, "→", { x: M + 0.8, y: 1.75, w: 0.4, h: 0.5, fontSize: 22, bold: true });
chip(s, "page", M + 1.25, 1.8, 0.4);
txt(s, "EDITED", { x: M + 1.85, y: 1.75, w: 3, h: 0.5, fontSize: 22, bold: true, valign: "middle" });
txt(s, "2,79 jt edge", { x: M + 4.6, y: 1.75, w: 2.4, h: 0.5, fontSize: 18, bold: true, color: C.accent1, align: "right", valign: "middle" });
s.addTable([
  [{ text: "Properti", options: { bold: true, color: C.background1, fill: { color: C.text1 } } }, { text: "Arti", options: { bold: true, color: C.background1, fill: { color: C.text1 } } }],
  ["count", "jumlah suntingan editor pada halaman (bobot edge)"],
  ["bytes", "total perubahan ukuran halaman (Δbyte)"],
  ["minor", "jumlah suntingan bertanda minor"],
  ["first / last", "waktu suntingan pertama & terakhir (untuk 30 terbaru)"],
], { x: M + 0.3, y: 2.55, w: 6.7, colW: [1.6, 5.1], fontSize: 13, color: C.text1, border: { type: "solid", pt: 0.5, color: "D5DAE1" }, fill: { color: C.background1 }, rowH: 0.42, objectName: "edited_props" });
txt(s, "Untuk GNN, edge dibuat dua arah: editor→page (agregasi di halaman) dan page→editor (rev_edited, agregasi di editor).", { x: M + 0.3, y: 4.85, w: 6.7, h: 1.2, fontSize: 14, color: C.text2 });
box(s, { x: 8.2, y: 1.5, w: 4.5, h: 2.2 });
chip(s, "page", 8.5, 1.8, 0.4); txt(s, "→", { x: 9.0, y: 1.75, w: 0.4, h: 0.5, fontSize: 22, bold: true }); chip(s, "wiki", 9.45, 1.8, 0.4);
txt(s, "IN_WIKI", { x: 10.05, y: 1.75, w: 2.5, h: 0.5, fontSize: 22, bold: true, valign: "middle" });
txt(s, "Setiap halaman tepat satu wiki (2,64 jt edge). Menyatakan konteks proyek.", { x: 8.5, y: 2.45, w: 3.9, h: 1.0, fontSize: 14, color: C.text2 });
box(s, { x: 8.2, y: 3.95, w: 4.5, h: 2.4, fill: { color: C.text1 } });
txt(s, "Tidak ada edge editor–editor", { x: 8.5, y: 4.2, w: 3.9, h: 0.45, fontSize: 16, bold: true, color: C.background1 });
txt(s, "Hubungan antar-editor muncul lewat proyeksi: dua editor bertetangga bila menyunting halaman yang sama (lihat slide matriks).", { x: 8.5, y: 4.7, w: 3.9, h: 1.5, fontSize: 14, color: C.background2 });
s.addNotes("Edge utama adalah EDITED dari editor ke halaman, dengan bobot jumlah suntingan dan atribut waktu. IN_WIKI menghubungkan halaman ke wikinya. Tidak ada edge langsung antar-editor; hubungan itu kita dapat lewat proyeksi graf bipartit.");

// =================================================================== 9. SKEMA NEO4J
s = content("Skema property graph di Neo4j", "Graf");
s.addImage({ path: IMG("schema.png"), x: M + 0.4, y: 1.35, w: 11.3, h: 2.15, objectName: "schema" });
code(s, [
  "MERGE (e:Editor {name: $user})",
  "MERGE (p:Page {key: $wiki + '|' + $title})",
  "MERGE (w:Wiki {name: $wiki})",
  "MERGE (p)-[:IN_WIKI]->(w)",
  "MERGE (e)-[x:EDITED]->(p)",
  "  ON CREATE SET x.count = 0, x.first = $ts",
  "SET x.count = x.count + 1, x.bytes = x.bytes + $delta, x.last = $ts",
], { x: M, y: 3.8, w: 7.6, h: 2.6 });
txt(s, [
  { text: "Batch UNWIND 500 event per transaksi", options: { bullet: true, breakLine: true } },
  { text: "Statistik editor diperbarui inkremental (jeda antar-edit, jam aktif)", options: { bullet: true, breakLine: true } },
  { text: "Constraint unik di Editor.name, Page.key, Wiki.name", options: { bullet: true, breakLine: true } },
  { text: "Index pada EDITED.last untuk feed live", options: { bullet: true } },
], { x: 8.55, y: 3.85, w: 4.2, h: 2.5, fontSize: 14, paraSpaceAfter: 8 });
s.addNotes("Ini skema property graph di Neo4j dan potongan Cypher yang menulis setiap suntingan. MERGE menjamin node dan edge tidak dobel; bobot edge bertambah setiap ada suntingan baru.");

// =================================================================== 10. SUBGRAF NYATA
s = content("Seperti apa grafnya? Subgraf nyata dari data", "Graf");
s.addImage({ path: IMG("ego.png"), x: M - 0.1, y: 1.25, w: 7.6, h: 5.47, objectName: "ego_graph" });
legend(s, 8.0, 1.55, [["bot", "Bot (Citation bot, ClueBot NG)"], ["editor", "Editor manusia (disamarkan)"], ["anon", "Editor anonim / IP"], ["page", "Halaman"], ["wiki", "Wiki"]]);
box(s, { x: 8.0, y: 3.85, w: 4.7, h: 2.55 });
txt(s, [
  { text: "Pusat: halaman enwiki, 12 editor", options: { bullet: true, breakLine: true } },
  { text: "Tiap editor membawa 3 halaman lain yang terakhir ia sunting → graf 2-hop", options: { bullet: true, breakLine: true } },
  { text: "Bot dan manusia bertemu di halaman yang sama → itulah tetangga yang dilihat GNN", options: { bullet: true } },
], { x: 8.25, y: 4.05, w: 4.25, h: 2.2, fontSize: 14, paraSpaceAfter: 6 });
s.addNotes("Ini subgraf asli dari database kami: satu halaman di Wikipedia bahasa Inggris dengan 12 editornya, termasuk dua bot. Tiap editor kami tampilkan dengan tiga halaman lain yang ia sunting. Nama manusia kami samarkan.");

// =================================================================== 11. MATRIKS
s = content("Representasi matriks", "Graf");
s.addImage({ path: IMG("toy.png"), x: M, y: 1.4, w: 3.9, h: 2.62, objectName: "toy_graph_2" });
const hd = (t) => ({ text: t, options: { bold: true, fill: { color: C.background2 }, align: "center" } });
const one = { text: "1", options: { bold: true, color: C.background1, fill: { color: C.accent1 }, align: "center" } };
const zero = { text: "0", options: { color: C.text2, align: "center" } };
txt(s, "Matriks insidensi B (editor × halaman)", { x: 4.9, y: 1.4, w: 4.3, h: 0.4, fontSize: 14, bold: true });
s.addTable([
  [hd(""), hd("p1"), hd("p2"), hd("p3"), hd("p4")],
  [hd("e1"), one, one, one, zero],
  [hd("e2"), zero, one, zero, one],
  [hd("e3"), zero, zero, zero, one],
], { x: 4.9, y: 1.9, w: 3.6, colW: 0.72, rowH: 0.45, fontSize: 14, border: { type: "solid", pt: 0.5, color: "D5DAE1" }, objectName: "matrix_B" });
code(s, [
  "A = | 0   B |     adjacency",
  "    | Bᵀ  0 |     graf penuh",
  "",
  "deg(e) = Σ_p B[e,p]     deg(e1)=3",
  "",
  "B·Bᵀ  → editor × editor",
  "        co-edit (e1,e2)=1",
  "Bᵀ·B  → halaman × halaman",
], { x: 8.9, y: 1.4, w: 3.85, h: 3.6 });
box(s, { x: M, y: 4.35, w: 8.0, h: 2.05 });
txt(s, "Jaccard similarity antar-halaman (fitur Halaman Serupa)", { x: M + 0.3, y: 4.55, w: 7.4, h: 0.4, fontSize: 16, bold: true });
txt(s, "J(p2,p4) = |{e1,e2}∩{e2,e3}| / |{e1,e2}∪{e2,e3}| = 1/3", { x: M + 0.3, y: 5.05, w: 7.4, h: 0.45, fontSize: 14, fontFace: "Courier New", color: C.accent6 });
txt(s, "Pada data asli B berukuran 78.530 × 2,64 jt dengan densitas 1,3 × 10⁻⁵ → wajib sparse.", { x: M + 0.3, y: 5.6, w: 7.4, h: 0.6, fontSize: 14, color: C.text2 });
txt(s, "Konsep RPS: matriks ketetanggaan, degree, Laplacian (minggu 1) dan similarity distance (minggu 9–10).", { x: 8.9, y: 5.25, w: 3.85, h: 1.15, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes("Graf bipartit paling mudah dinyatakan sebagai matriks insidensi B. Matriks ketetanggaan penuhnya adalah A dengan blok B dan B transpos. Proyeksi B kali B transpos memberi graf co-edit antar-editor, dan B transpos kali B memberi kemiripan halaman; dari sana kami hitung Jaccard.");

// =================================================================== 12. STRUKTUR
pres.addSection({ title: "Analisis graf" });
s = content("Struktur graf: sangat sparse, bot adalah hub", "Analisis graf");
[["1,3×10⁻⁵", "densitas graf bipartit editor–halaman", C.accent1], ["96%", "halaman hanya disunting oleh 1 editor", C.accent3],
 ["87,6%", "node berada di satu komponen raksasa (dari 37.791 komponen)", C.accent4], ["34 vs 2", "median degree bot vs manusia terdaftar", C.accent2]].forEach(([b, l, c], i) => {
  const x = M + (i % 2) * 2.95, y = 1.5 + Math.floor(i / 2) * 2.45;
  box(s, { x, y, w: 2.75, h: 2.2 });
  txt(s, b, { x: x + 0.2, y: y + 0.25, w: 2.4, h: 0.75, fontSize: 30, bold: true, color: c, fontFace: THEME.headFontFace });
  txt(s, l, { x: x + 0.2, y: y + 1.05, w: 2.4, h: 1.0, fontSize: 13, color: C.text2 });
});
s.addChart(pres.charts.BAR, [
  { name: "Bot", labels: ["1", "2–5", "6–20", "21–100", "101–1000", ">1000"], values: [11.1, 17.0, 16.0, 19.9, 20.4, 15.6] },
  { name: "Manusia terdaftar", labels: ["1", "2–5", "6–20", "21–100", "101–1000", ">1000"], values: [42.4, 31.1, 15.9, 8.1, 2.3, 0.2] },
], {
  x: 6.75, y: 1.4, w: 6.0, h: 5.0, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent2, HEX.accent1],
  showTitle: true, title: "Distribusi degree editor (% akun)", titleFontSize: 14, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10, dataLabelColor: HEX.dk2, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0",
  catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.dk2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
  valGridLine: { color: "E2E6EC", size: 0.5 }, catGridLine: { style: "none" }, showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk2,
  showCatAxisTitle: true, catAxisTitle: "degree (jumlah halaman disunting)", catAxisTitleFontSize: 11, catAxisTitleColor: HEX.dk2, objectName: "degree_chart",
});
s.addNotes("Grafnya sangat sparse: densitas 1,3 kali 10 pangkat minus 5, dan 96 persen halaman cuma disunting satu orang. Meski begitu 87,6 persen node tersambung dalam satu komponen raksasa. Bot jelas adalah hub: median degree-nya 34, manusia hanya 2. Grafik kanan memperlihatkan distribusi degree yang sangat berbeda.");

// =================================================================== 13. HOMOPHILY
s = content("Homophily: bot tidak bergerombol dengan bot", "Analisis graf");
s.addChart(pres.charts.BAR, [{ name: "Porsi tetangga yang bot", labels: ["Tetangga milik bot", "Tetangga milik manusia", "Base rate bot"], values: [15.5, 19.9, 1.1] }], {
  x: M, y: 1.4, w: 6.4, h: 4.6, barDir: "bar", chartColors: [HEX.accent2, HEX.accent1, HEX.accent5],
  showTitle: true, title: "Porsi co-editor yang bot (%)", titleFontSize: 14, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 12, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
  catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.dk2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 10,
  valGridLine: { color: "E2E6EC", size: 0.5 }, catGridLine: { style: "none" }, showLegend: false, objectName: "homophily_chart",
});
txt(s, "Tetangga = editor lain yang menyunting halaman sama (proyeksi B·Bᵀ, 10 editor terbaru per halaman, 80.295 pasangan).", { x: M, y: 6.05, w: 6.4, h: 0.6, fontSize: 12, color: C.text2 });
box(s, { x: 7.4, y: 1.5, w: 5.3, h: 4.9, fill: { color: C.text1 } });
txt(s, "Graf heterofilik terhadap label", { x: 7.7, y: 1.75, w: 4.7, h: 0.5, fontSize: 19, bold: true, color: C.background1 });
txt(s, [
  { text: "Bot dan manusia punya porsi tetangga-bot yang mirip (15,5% vs 19,9%): label tidak menular lewat tetangga.", options: { bullet: true, breakLine: true } },
  { text: "Sinyal graf justru datang dari struktur: degree, halaman tempat beroperasi, perilaku co-editor.", options: { bullet: true, breakLine: true } },
  { text: "Karena itu model memakai skip connection fitur ego + agregasi tetangga, sesuai rekomendasi desain GNN untuk heterofili [12].", options: { bullet: true } },
], { x: 7.7, y: 2.4, w: 4.7, h: 3.8, fontSize: 15, color: C.background2, paraSpaceAfter: 10 });
s.addNotes("Kami ukur homophily: berapa persen tetangga yang bot. Untuk bot 15,5 persen, untuk manusia malah 19,9 persen. Jadi label tidak homofilik, grafnya heterofilik. Ini menjelaskan kenapa GNN biasa tidak bisa sekadar 'meniru tetangga'; kami menambahkan skip connection fitur ego. Ini menyambung ke materi homophily dan heterophily di RPS.");

// =================================================================== 14. CYPHER
s = content("Analisis graf langsung di Neo4j dengan Cypher", "Analisis graf");
txt(s, "Trending: degree centrality per jendela waktu", { x: M, y: 1.4, w: 6, h: 0.4, fontSize: 15, bold: true });
code(s, [
  "MATCH (e:Editor)-[x:EDITED]->(p:Page)",
  "WHERE x.last >= $t AND NOT e.bot",
  "RETURN p.title, count(DISTINCT e) AS deg",
  "ORDER BY deg DESC LIMIT 20",
], { x: M, y: 1.85, w: 6.0, h: 1.75 });
txt(s, "Halaman serupa (Jaccard atas himpunan editor)", { x: M, y: 3.85, w: 6, h: 0.4, fontSize: 15, bold: true });
code(s, [
  "MATCH (p:Page {key:$k})<-[:EDITED]-(e)-[:EDITED]->(o)",
  "WITH p, o, count(DISTINCT e) AS inter",
  "WITH o, inter, COUNT{()-[:EDITED]->(p)} AS a,",
  "     COUNT{()-[:EDITED]->(o)} AS b",
  "RETURN o.title, inter*1.0/(a+b-inter) AS jaccard",
], { x: M, y: 4.3, w: 6.0, h: 2.1 });
txt(s, "Degree tertinggi pada data (editor berbeda)", { x: 7.2, y: 1.4, w: 5.5, h: 0.4, fontSize: 15, bold: true });
s.addTable([
  [{ text: "Halaman", options: { bold: true, color: C.background1, fill: { color: C.text1 } } }, { text: "deg", options: { bold: true, color: C.background1, fill: { color: C.text1 }, align: "right" } }],
  ["enwiki · Hammer", { text: "117", options: { align: "right" } }],
  ["enwiki · Administrator intervention against vandalism", { text: "107", options: { align: "right" } }],
  ["enwiki · Administrators' noticeboard/Incidents", { text: "98", options: { align: "right" } }],
  ["enwiki · AfD: 2011 Jupiter incident", { text: "96", options: { align: "right" } }],
  ["enwiki · Requests for page protection", { text: "93", options: { align: "right" } }],
  ["enwiki · Teahouse", { text: "88", options: { align: "right" } }],
], { x: 7.2, y: 1.85, w: 5.5, colW: [4.7, 0.8], rowH: 0.45, fontSize: 13, color: C.text1, border: { type: "solid", pt: 0.5, color: "D5DAE1" }, fill: { color: C.background1 }, objectName: "top_pages" });
txt(s, "Hub halaman didominasi papan koordinasi anti-vandalisme, tempat bot dan patroli manusia bertemu.", { x: 7.2, y: 5.25, w: 5.5, h: 0.9, fontSize: 14, color: C.text2 });
s.addNotes("Analisis graf bisa langsung di Neo4j. Query pertama menghitung degree centrality halaman dalam jendela waktu untuk fitur trending. Query kedua menghitung Jaccard similarity untuk halaman serupa. Tabel kanan adalah halaman dengan degree tertinggi; didominasi papan anti-vandalisme.");

// =================================================================== 15. MESSAGE PASSING
pres.addSection({ title: "Model" });
s = content("Dari graf ke GNN: message passing 2-hop", "Model");
s.addImage({ path: IMG("mp.png"), x: M, y: 1.45, w: 6.5, h: 3.88, objectName: "message_passing" });
code(s, [
  "Lapis 1 (halaman mendengar editornya):",
  "h_p⁽¹⁾ = σ(W₁x_p + AGG{x_o : o→p})",
  "",
  "Lapis 2 (editor mendengar halamannya):",
  "h_e⁽²⁾ = σ(W₂h_e⁽¹⁾ + AGG{h_p⁽¹⁾ : p∈N(e)})",
  "",
  "ŷ_e = softmax(W h_e⁽²⁾ + W_skip x_e)",
], { x: 7.4, y: 1.45, w: 5.35, h: 3.3 });
box(s, { x: 7.4, y: 5.0, w: 5.35, h: 1.4 });
txt(s, "Batas tetangga 30 halaman / 10 co-editor terbaru: hub bot (475 rb halaman) tidak meledakkan komputasi, dan graf saat training = graf saat prediksi realtime.", { x: 7.6, y: 5.12, w: 4.95, h: 1.2, fontSize: 13 });
txt(s, "Konsep RPS minggu 11–14: permutation invariance, message passing, node classification di Torch Geometric.", { x: M, y: 5.6, w: 6.5, h: 0.8, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes("GNN bekerja dengan message passing. Di lapis pertama halaman mengumpulkan fitur editornya, di lapis kedua editor target mengumpulkan representasi halaman-halamannya. Jadi prediksi satu editor dipengaruhi co-editor dua lompatan. Kami batasi 30 halaman dan 10 co-editor terbaru agar hub tidak meledak dan agar graf saat training sama persis dengan saat prediksi live.");

// =================================================================== 16. MODEL
s = content("Empat model yang dibandingkan", "Model");
[["MLP", "baseline", "Hanya fitur editor x_e. Tidak melihat graf sama sekali.", "ŷ = MLP(x_e)", "anon"],
 ["SIGN", "propagasi tetap [11]", "Rata-rata fitur tetangga 1-hop & 2-hop dihitung dulu, lalu MLP. Cepat untuk graf jutaan node.", "MLP([x, Āx, Ā²x])", "page"],
 ["GraphSAGE", "agregasi mean [9]", "Agregasi tetangga yang dipelajari; induktif → bisa memprediksi akun yang baru muncul.", "W·[h_v ‖ mean(h_u)]", "editor"],
 ["GAT", "atensi [10]", "Setiap tetangga diberi bobot atensi berbeda sebelum diagregasi.", "Σ α_vu W h_u", "gnn"]].forEach(([h, tag, t, f, k], i) => {
  const x = M + i * 3.07;
  box(s, { x, y: 1.5, w: 2.85, h: 4.9 });
  chip(s, k, x + 0.25, 1.78, 0.42);
  txt(s, h, { x: x + 0.8, y: 1.72, w: 1.95, h: 0.5, fontSize: 20, bold: true, valign: "middle" });
  txt(s, tag, { x: x + 0.25, y: 2.35, w: 2.4, h: 0.35, fontSize: 13, color: C.accent6, italic: true });
  txt(s, t, { x: x + 0.25, y: 2.85, w: 2.4, h: 2.2, fontSize: 14 });
  box(s, { x: x + 0.2, y: 5.3, w: 2.45, h: 0.8, fill: { color: C.text1 } });
  txt(s, f, { x: x + 0.3, y: 5.3, w: 2.25, h: 0.8, fontSize: 12, fontFace: "Courier New", color: C.background1, align: "center", valign: "middle" });
});
s.addNotes("Kami membandingkan empat model. MLP sebagai baseline tanpa graf. SIGN mempropagasi fitur tetangga secara tetap lalu memakai MLP. GraphSAGE mengagregasi tetangga secara induktif sehingga bisa memprediksi akun baru. GAT memberi bobot atensi berbeda pada tiap tetangga.");

// =================================================================== 17. FITUR
s = content("Fitur node: perilaku editor dan konteks halaman", "Model");
box(s, { x: M, y: 1.5, w: 7.6, h: 4.9 });
chip(s, "editor", M + 0.3, 1.8, 0.42); txt(s, "Editor · 22 fitur", { x: M + 0.9, y: 1.75, w: 5, h: 0.5, fontSize: 20, bold: true, valign: "middle" });
[["Volume", "jumlah edit, halaman, wiki (log); halaman per edit"],
 ["Ritme waktu", "laju edit/jam, jeda rata-rata, koefisien variasi jeda, jeda ≤5 dtk, entropi jam aktif"],
 ["Jenis suntingan", "halaman baru, minor, namespace non-artikel, rata-rata & simpangan Δbyte"],
 ["Komentar", "komentar kosong, panjang, alat batch (QuickStatements/AWB), hashtag, ringkasan otomatis"]].forEach(([h, t], i) => {
  const y = 2.5 + i * 0.95;
  txt(s, h, { x: M + 0.3, y, w: 1.9, h: 0.8, fontSize: 15, bold: true });
  txt(s, t, { x: M + 2.25, y, w: 5.1, h: 0.85, fontSize: 14, color: C.text2 });
});
box(s, { x: 8.5, y: 1.5, w: 4.25, h: 2.75 });
chip(s, "page", 8.8, 1.8, 0.42); txt(s, "Page · 13 fitur", { x: 9.4, y: 1.75, w: 3.2, h: 0.5, fontSize: 20, bold: true, valign: "middle" });
txt(s, "Jumlah edit & editor (log), proporsi editor anonim, jenis wiki (one-hot), kelompok namespace (one-hot).", { x: 8.8, y: 2.45, w: 3.7, h: 1.6, fontSize: 14, color: C.text2 });
box(s, { x: 8.5, y: 4.45, w: 4.25, h: 1.95, fill: { color: C.text1 } });
txt(s, "Label", { x: 8.8, y: 4.6, w: 3.7, h: 0.4, fontSize: 16, bold: true, color: C.background1 });
txt(s, "Flag bot Wikimedia + bot tanpa flag yang namanya jelas bot. Label & nama akun tidak pernah jadi fitur.", { x: 8.8, y: 5.05, w: 3.7, h: 1.25, fontSize: 13, color: C.background2 });
s.addNotes("Fitur node editor ada 22, dikelompokkan menjadi volume, ritme waktu, jenis suntingan, dan isi komentar. Halaman punya 13 fitur. Label tidak pernah dipakai sebagai fitur agar tidak bocor.");

// =================================================================== 18. HASIL
pres.addSection({ title: "Hasil" });
s = content("Hasil awal: GraphSAGE paling unggul dan stabil", "Hasil");
s.addChart(pres.charts.BAR, [
  { name: "PR-AUC", labels: ["MLP", "SIGN", "GraphSAGE", "GAT"], values: [0.635, 0.637, 0.652, 0.575] },
  { name: "F1", labels: ["MLP", "SIGN", "GraphSAGE", "GAT"], values: [0.621, 0.633, 0.645, 0.567] },
], {
  x: M, y: 1.4, w: 7.2, h: 5.0, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent6, HEX.accent3],
  showTitle: true, title: "Rata-rata 5 split acak (74.530 editor, 555 bot)", titleFontSize: 14, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.dk2, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.000",
  valAxisMinVal: 0.4, valAxisMaxVal: 0.7, catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.dk2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 13, valAxisLabelFontSize: 10,
  valGridLine: { color: "E2E6EC", size: 0.5 }, catGridLine: { style: "none" }, showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk2, objectName: "result_chart",
});
[["0,652 ± 0,029", "PR-AUC GraphSAGE — tertinggi & paling stabil antar-split", C.accent6], ["0,957", "ROC-AUC GraphSAGE", C.accent1], ["17% → 6%", "manusia aktif yang salah dikira bot, sebelum vs sesudah perbaikan fitur", C.accent2]].forEach(([b, l, c], i) => {
  txt(s, b, { x: 8.2, y: 1.5 + i * 1.65, w: 4.5, h: 0.65, fontSize: 30, bold: true, color: c, fontFace: THEME.headFontFace });
  txt(s, l, { x: 8.2, y: 2.15 + i * 1.65, w: 4.5, h: 0.75, fontSize: 13, color: C.text2 });
});
txt(s, "Catatan jujur: selisih GraphSAGE vs MLP masih dalam simpangan baku — dianalisis lebih dalam di tahap Hasil.", { x: 8.2, y: 6.0, w: 4.5, h: 0.6, fontSize: 12, italic: true, color: C.text2 });
s.addNotes("Hasil awal dari prototipe: GraphSAGE mendapat PR-AUC 0,652 plus minus 0,029 dan F1 0,645, tertinggi dan paling stabil. Kami pakai PR-AUC karena bot hanya sekitar 1 persen akun. Selisih dengan MLP masih dalam simpangan baku, jadi ini yang akan kami analisis lebih dalam di tahap hasil. Perbaikan fitur menurunkan salah deteksi pada manusia aktif dari 17 menjadi sekitar 6 persen.");

// =================================================================== 19. TEMUAN
s = content("Temuan: model menemukan bot yang tidak tercatat", "Hasil");
box(s, { x: M, y: 1.5, w: 5.95, h: 3.75 });
chip(s, "bot", M + 0.3, 1.8, 0.45); txt(s, "60 bot tanpa flag", { x: M + 0.95, y: 1.75, w: 4.7, h: 0.55, fontSize: 22, bold: true, valign: "middle" });
txt(s, [
  { text: "Model memberi skor bot tinggi pada akun yang tidak punya flag: ClueBot NG, InteGraalityBot, KrinkleBot, …", options: { bullet: true, breakLine: true } },
  { text: "Awalnya dihitung sebagai false positive; ternyata label yang bolong.", options: { bullet: true, breakLine: true } },
  { text: "Label dibersihkan: 495 bot dari flag + 60 bot dari nama akun.", options: { bullet: true } },
], { x: M + 0.3, y: 2.55, w: 5.35, h: 3.6, fontSize: 15, paraSpaceAfter: 10 });
box(s, { x: 6.8, y: 1.5, w: 5.95, h: 3.75 });
chip(s, "editor", 7.1, 1.8, 0.45); txt(s, "Manusia semi-otomatis", { x: 7.75, y: 1.75, w: 4.7, h: 0.55, fontSize: 22, bold: true, valign: "middle" });
txt(s, [
  { text: "Pengguna QuickStatements menjalankan batch ribuan edit di Wikidata dan sempat diprediksi bot.", options: { bullet: true, breakLine: true } },
  { text: "Fitur komentar (alat batch) + ritme waktu memisahkan mereka dari bot sungguhan.", options: { bullet: true, breakLine: true } },
  { text: "Kasus tersulit ini kami ukur khusus: FP pada manusia dengan >200 edit.", options: { bullet: true } },
], { x: 7.1, y: 2.55, w: 5.35, h: 3.6, fontSize: 15, paraSpaceAfter: 10 });
box(s, { x: M, y: 5.5, w: W - 2 * M, h: 0.9, fill: { color: C.text1 } });
txt(s, "Pelajaran graf: struktur ketetanggaan + fitur perilaku mengungkap pola yang tidak tertangkap oleh label resmi.", { x: M + 0.3, y: 5.5, w: W - 2 * M - 0.6, h: 0.9, fontSize: 16, bold: true, color: C.background1, valign: "middle" });
s.addNotes("Dua temuan menarik. Pertama, model menemukan 60 akun bot yang tidak punya flag, termasuk ClueBot NG. Awalnya terlihat sebagai kesalahan model, padahal labelnya yang bolong. Kedua, manusia pengguna alat batch adalah kasus tersulit, dan kami tangani dengan fitur komentar dan ritme waktu.");

// =================================================================== 20. DASHBOARD
s = content("Dashboard realtime: graf yang bisa dipakai", "Hasil");
[["Live", "Feed suntingan terbaru + P(bot) per akun, diperbarui tiap 5 detik", "gnn", "inferensi GNN pada subgraf 2-hop"],
 ["Cek Akun", "Prediksi satu akun beserta ego-graph-nya", "editor", "ego network, visualisasi graf"],
 ["Trending", "Halaman dengan editor manusia terbanyak dalam jendela waktu", "page", "degree centrality"],
 ["Halaman Serupa", "Rekomendasi halaman yang disunting orang yang sama", "wiki", "Jaccard similarity (Cypher)"],
 ["Evaluasi", "Perbandingan 4 model atas 5 split", "anon", "PR-AUC, ROC-AUC, F1"]].forEach(([h, t, k, g], i) => {
  const col = i % 3, row = Math.floor(i / 3);
  const x = M + col * 4.1, y = 1.5 + row * 2.5;
  box(s, { x, y, w: 3.8, h: 2.25 });
  chip(s, k, x + 0.3, y + 0.3, 0.38);
  txt(s, h, { x: x + 0.85, y: y + 0.25, w: 2.8, h: 0.5, fontSize: 18, bold: true, valign: "middle" });
  txt(s, t, { x: x + 0.3, y: y + 0.85, w: 3.2, h: 0.8, fontSize: 14 });
  txt(s, g, { x: x + 0.3, y: y + 1.68, w: 3.2, h: 0.4, fontSize: 12, italic: true, color: C.accent6 });
});
box(s, { x: M + 2 * 4.1, y: 4.0, w: 3.8, h: 2.25, fill: { color: C.text1 } });
txt(s, "Demo live", { x: M + 8.5, y: 4.25, w: 3.2, h: 0.5, fontSize: 18, bold: true, color: C.background1 });
txt(s, "streamlit run app.py\n→ localhost:8501", { x: M + 8.5, y: 4.85, w: 3.2, h: 1.1, fontSize: 14, fontFace: "Courier New", color: C.background2 });
s.addNotes("Hasilnya kami sajikan di dashboard Streamlit dengan lima tab. Setiap tab memakai konsep graf berbeda: inferensi GNN, ego network, degree centrality, dan Jaccard similarity. Kami bisa demokan langsung.");

// =================================================================== 21. RPS
pres.addSection({ title: "Penutup" });
s = content("Kesesuaian dengan RPS Graf Sains Data", "Penutup");
const th = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text1 } } });
s.addTable([
  [th("CPMK / Minggu"), th("Materi RPS"), th("Wujud di proyek")],
  ["CPMK-1 · M1", "Matriks graf, directed, heterogen, bipartit, homophily", "Graf Editor–Page–Wiki, matriks B, analisis heterofili"],
  ["CPMK-1 · M2–3", "Centrality, random walk, community", "Degree centrality halaman trending, komponen terhubung"],
  ["CPMK-2 · M6–8", "Basis data graf, Cypher, Neo4j–PyG", "Neo4j realtime, query Cypher, ekspor ke HeteroData"],
  ["CPMK-3", "Formulasi data sebagai graf", "Event JSON → node, edge, bobot, fitur"],
  ["CPMK-4 · M9–10", "Similarity distance, content-based", "Jaccard halaman serupa"],
  ["CPMK-5 · M11–16", "Message passing, GNN, node classification", "GraphSAGE, GAT, SIGN vs MLP"],
], { x: M, y: 1.45, w: W - 2 * M, colW: [2.3, 4.7, 5.133], rowH: 0.62, fontSize: 14, color: C.text1, border: { type: "solid", pt: 0.5, color: "D5DAE1" }, fill: { color: C.background1 }, valign: "middle", objectName: "rps_table" });
s.addNotes("Proyek ini menutup kelima CPMK: dari representasi matriks dan heterofili, basis data graf Neo4j dan Cypher, similarity, sampai GNN untuk node classification.");

// =================================================================== 22. RENCANA
s = content("Rencana menuju tahap Hasil Project", "Penutup");
[["1", "Data lebih panjang", "Kumpulkan 1–2 minggu agar jumlah bot di data test cukup besar"],
 ["2", "Analisis graf lebih dalam", "PageRank, community detection, homophily per wiki"],
 ["3", "Model", "Split temporal, tuning, R-GCN / H2GCN untuk heterofili"],
 ["4", "Dashboard & laporan", "Penjelasan prediksi (fitur & tetangga paling berpengaruh), laporan akhir"]].forEach(([k, h, t], i) => {
  const x = M + i * 3.07;
  s.addShape(pres.shapes.OVAL, { x: x + 1.05, y: 1.7, w: 0.75, h: 0.75, fill: { color: C.accent6 }, line: { type: "none" }, objectName: oname("step") });
  txt(s, k, { x: x + 1.05, y: 1.7, w: 0.75, h: 0.75, align: "center", valign: "middle", fontSize: 22, bold: true, color: C.background1 });
  if (i < 3) s.addShape(pres.shapes.LINE, { x: x + 1.9, y: 2.075, w: 2.9, h: 0, line: { color: C.accent5, width: 2 }, objectName: oname("timeline") });
  box(s, { x, y: 2.85, w: 2.85, h: 2.6 });
  txt(s, h, { x: x + 0.25, y: 3.05, w: 2.35, h: 0.8, fontSize: 17, bold: true });
  txt(s, t, { x: x + 0.25, y: 3.9, w: 2.35, h: 1.8, fontSize: 14, color: C.text2 });
});
s.addNotes("Untuk tahap hasil kami akan mengumpulkan data lebih lama, memperdalam analisis graf, menguji split temporal dan model yang dirancang untuk heterofili, lalu melengkapi dashboard dengan penjelasan prediksi.");

// =================================================================== 23. REFERENSI
s = content("Referensi utama", "Penutup");
txt(s, [
  "[1] L. Zheng et al., \"The roles bots play in Wikipedia,\" Proc. ACM HCI (CSCW), 2019.",
  "[4] S. Cresci, \"A decade of social bot detection,\" Commun. ACM, 63(10), 2020.",
  "[5] S. Feng et al., \"BotRGCN,\" ASONAM, 2021.   [6] S. Feng et al., \"TwiBot-22,\" NeurIPS D&B, 2022.",
  "[7] Y. Dou et al., \"CARE-GNN: camouflaged fraudsters,\" CIKM, 2020.",
  "[8] Z. Wu et al., \"A comprehensive survey on graph neural networks,\" IEEE TNNLS, 2021.",
  "[9] W. Hamilton et al., \"GraphSAGE,\" NeurIPS, 2017.   [10] P. Veličković et al., \"GAT,\" ICLR, 2018.",
  "[11] F. Frasca et al., \"SIGN,\" arXiv:2004.11198, 2020.",
  "[12] J. Zhu et al., \"Beyond homophily in graph neural networks,\" NeurIPS, 2020.",
  "[13] A. Negro & J. Webber, Graph-Powered Machine Learning, Manning, 2021.",
  "[14] M. Fey & J. E. Lenssen, \"PyTorch Geometric,\" ICLR Workshop RLGM, 2019.",
].map((t, i, a) => ({ text: t, options: { breakLine: i < a.length - 1 } })), { x: M, y: 1.45, w: 9.0, h: 5.0, fontSize: 14, paraSpaceAfter: 7, color: C.text1 });
legend(s, 10.2, 1.6, [["editor", "Editor"], ["bot", "Bot"], ["page", "Halaman"], ["wiki", "Wiki"], ["gnn", "GNN"]]);
txt(s, "Daftar lengkap (15 pustaka, IEEE) ada di dokumen Ide Project.", { x: 10.2, y: 4.0, w: 2.55, h: 1.2, fontSize: 12, italic: true, color: C.text2 });
s.addNotes("Ini referensi utama yang kami pakai. Daftar lengkap ada di dokumen proposal.");

// =================================================================== 24. CLOSING
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Penutup" });
s.addText("Terima kasih", { placeholder: "title" });
s.addText("Graf editor–halaman Wikimedia + GNN + Neo4j → deteksi bot yang bisa dipakai secara realtime.\nSiap untuk demo dan tanya jawab.", { placeholder: "body" });
{
  const pts = [[9.3, 2.0, "editor"], [10.9, 1.4, "page"], [12.2, 2.4, "bot"], [10.2, 3.4, "page"], [11.8, 4.1, "editor"], [9.6, 5.0, "wiki"], [11.2, 5.6, "page"]];
  [[0, 1], [1, 2], [0, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]].forEach(([a, b]) => {
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2) + 0.25, y: Math.min(y1, y2) + 0.25, w: Math.abs(x2 - x1) || 0.01, h: Math.abs(y2 - y1) || 0.01, flipV: (x2 - x1) * (y2 - y1) < 0, line: { color: C.text2, width: 1.5 }, objectName: oname("edge") });
  });
  pts.forEach(([x, y, k]) => chip(s, k, x, y, 0.5));
}
s.addNotes("Terima kasih. Kami siap untuk demo dan pertanyaan.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
