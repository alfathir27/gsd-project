// WikiGraph Live: final presentation deck (Hasil Project), built on deck v2 style
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require("./theme.cjs");

const A = (f) => path.join(__dirname, "assets", f);
const OUT = process.argv[2];
const TOTAL = 30;

const THEME = {
  name: "WikiGraph Blue",
  headFontFace: "Century Gothic",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "0B1B3F", lt1: "FFFFFF", dk2: "475569", lt2: "EEF4FF",
    accent1: "2563EB", accent2: "FF7A45", accent3: "93C5FD", accent4: "1E3A8A", accent5: "CBD5E1", accent6: "0EA5E9",
    hlink: "2563EB", folHlink: "1E3A8A",
  },
};
const X = THEME.colors;
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "WikiGraph Live, Hasil Project Graf Sains Data";
pres.author = "Kelompok 11, 2024C";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5, M = 0.65;

// image size helper (PNG header)
const HANDS = JSON.parse(fs.readFileSync(A("hands.json"), "utf8"));
// place a handwritten accent so that its arrow tip lands exactly on (tipX, tipY)
const handTip = (s, f, tipX, tipY, h) => {
  const d = dims(f), w = h * d.w / d.h, t = HANDS[f];
  s.addImage({ path: A(f), x: tipX - t.tx * w, y: tipY - t.ty * h, w, h, objectName: on(f.replace(".png", "")) });
};
const dims = (f) => { const b = fs.readFileSync(A(f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

// layouts
pres.defineSlideMaster({
  title: "DARK", background: { path: A("bg_dark.png") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 1.7, w: 7.2, h: 2.2, fontSize: 60, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.05, w: 6.6, h: 1.2, fontSize: 20, color: C.background2, valign: "top", align: "left" }, text: "" } },
  ],
});
for (const v of ["A", "B", "C"]) {
  pres.defineSlideMaster({
    title: "LIGHT_" + v, background: { path: A(`bg_${v.toLowerCase()}.png`) },
    objects: [
      { line: { x: M, y: 0.55, w: 0.45, h: 0, line: { color: C.accent1, width: 2.5 } } },
      { placeholder: { options: { name: "title", type: "title", x: M, y: 0.68, w: 9.6, h: 0.75, fontSize: 32, bold: true, color: C.text1, fontFace: THEME.headFontFace, valign: "middle", align: "left" }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: M, y: 1.42, w: 9.0, h: 0.5, fontSize: 16, color: C.text2, valign: "top", align: "left" }, text: "" } },
    ],
  });
}

// helpers
let n = 0;
const on = (s) => `${s}_${++n}`;
const shadow = () => ({ type: "outer", blur: 12, offset: 3, angle: 90, color: "1E3A8A", opacity: 0.13 });
const txt = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, fontSize: 14, color: C.text1, valign: "top", objectName: on("text"), ...o });
const card = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.14, fill: { color: C.background1 }, line: { color: "E3ECFB", width: 0.75 }, shadow: shadow(), objectName: on("card"), ...o });
const icon = (s, key, x, y, size = 0.75, v = "blue") => s.addImage({ path: A(`ic_${key}_${v}.png`), x, y, w: size, h: size, objectName: on("icon_" + key) });
const img = (s, f, x, y, w, o = {}) => { const d = dims(f); s.addImage({ path: A(f), x, y, w, h: w * d.h / d.w, objectName: on(f.replace(".png", "")), ...o }); return w * d.h / d.w; };
const imgH = (s, f, x, y, h, o = {}) => { const d = dims(f); s.addImage({ path: A(f), x, y, w: h * d.w / d.h, h, objectName: on(f.replace(".png", "")), ...o }); return h * d.w / d.h; };
const num = (s, i, dark = false) => txt(s, `${String(i).padStart(2, "0")} / ${TOTAL}`, { x: W - 1.75, y: 0.38, w: 1.1, h: 0.3, fontSize: 11, align: "right", color: dark ? C.accent3 : C.text2, bold: true });
let idx = 0;
const slide = (layout, section, title, sub) => {
  idx += 1;
  const s = pres.addSlide({ masterName: layout, sectionTitle: section });
  if (title) s.addText(title, { placeholder: "title" });
  if (sub) s.addText(sub, { placeholder: "body" });
  num(s, idx, layout === "DARK");
  return s;
};
const two = (a, b, c = "") => [{ text: a }, { text: b, options: { color: C.accent1 } }, ...(c ? [{ text: c }] : [])];
// tile: icon on top, centred title + caption (reference style)
const tile = (s, x, y, w, h, ic, title, cap, v = "blue") => {
  card(s, x, y, w, h);
  icon(s, ic, x + (w - 0.85) / 2, y + 0.25, 0.85, v);
  txt(s, title, { x: x + 0.15, y: y + 1.18, w: w - 0.3, h: 0.45, fontSize: 15, bold: true, align: "center", fontFace: THEME.headFontFace });
  if (cap) txt(s, cap, { x: x + 0.2, y: y + 1.62, w: w - 0.4, h: h - 1.75, fontSize: 12.5, color: C.text2, align: "center" });
};
// list row: soft icon + bold title + caption
const row = (s, x, y, w, ic, title, cap, v = "soft") => {
  icon(s, ic, x, y, 0.62, v);
  txt(s, title, { x: x + 0.8, y: y + 0.02, w: w - 0.8, h: 0.32, fontSize: 15, bold: true });
  if (cap) txt(s, cap, { x: x + 0.8, y: y + 0.34, w: w - 0.8, h: 0.55, fontSize: 12.5, color: C.text2 });
};
// stat pill: icon + small label + big value
const pill = (s, x, y, w, ic, label, value, sub, v = "blue") => {
  card(s, x, y, w, 1.15);
  icon(s, ic, x + 0.2, y + 0.2, 0.75, v);
  txt(s, label, { x: x + 1.1, y: y + 0.14, w: w - 1.25, h: 0.28, fontSize: 11, color: C.text2 });
  txt(s, value, { x: x + 1.1, y: y + 0.4, w: w - 1.25, h: 0.42, fontSize: 22, bold: true, color: C.text1, fontFace: THEME.headFontFace });
  if (sub) txt(s, sub, { x: x + 1.1, y: y + 0.8, w: w - 1.25, h: 0.28, fontSize: 11, color: C.text2 });
};
const codeCard = (s, x, y, w, h, lines, title) => {
  card(s, x, y, w, h, { fill: { color: "0F1E45" }, line: { type: "none" } });
  let top = y + 0.2;
  if (title) { txt(s, title, { x: x + 0.3, y: top, w: w - 0.6, h: 0.3, fontSize: 12, bold: true, color: C.accent3 }); top += 0.38; }
  txt(s, lines.join("\n"), { x: x + 0.3, y: top, w: w - 0.6, h: y + h - top - 0.15, fontFace: "Consolas", fontSize: 12, color: C.background1, lineSpacingMultiple: 1.12 });
};
const texCard = (s, f, x, y, w, h, maxW, label) => {
  card(s, x, y, w, h);
  let top = y + 0.2;
  if (label) { txt(s, label, { x: x + 0.3, y: top, w: w - 0.6, h: 0.3, fontSize: 12, bold: true, color: C.accent1 }); top += 0.4; }
  const d = dims(f);
  let iw = Math.min(maxW, w - 0.6), ih = iw * d.h / d.w;
  const avail = y + h - top - 0.2;
  if (ih > avail) { ih = avail; iw = ih * d.w / d.h; }
  s.addImage({ path: A(f), x: x + (w - iw) / 2, y: top + (avail - ih) / 2, w: iw, h: ih, objectName: on("tex") });
};
const chartStyle = (o) => ({
  titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: X.dk1, dataLabelFontFace: "+mn-lt", dataLabelFontSize: 11, dataLabelColor: X.dk1,
  catAxisLabelColor: X.dk2, valAxisLabelColor: X.dk2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 10,
  valGridLine: { color: "E3ECFB", size: 0.75 }, catGridLine: { style: "none" }, catAxisLineShow: false, valAxisLineShow: false,
  legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: X.dk2, ...o,
});

// 1 TITLE
pres.addSection({ title: "Pembuka" });
let s = slide("DARK", "Pembuka");
s.addText([{ text: "Wiki" }, { text: "Graph", options: { color: C.accent3 } }, { text: "\nLive" }], { placeholder: "title" });
s.addText("Deteksi akun bot secara realtime pada jaringan editor-halaman Wikimedia dengan Graph Neural Network & Neo4j", { placeholder: "body" });
icon(s, "network", M, 0.55, 0.62, "white");
txt(s, "WikiGraph", { x: M + 0.75, y: 0.58, w: 3, h: 0.3, fontSize: 15, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, "Graf untuk deteksi bot", { x: M + 0.75, y: 0.88, w: 3, h: 0.25, fontSize: 10.5, color: C.accent3 });
imgH(s, "hero_network.png", 6.9, 0.7, 6.3);
icon(s, "users", M, 5.95, 0.55, "white");
txt(s, "Dipresentasikan oleh\nKelompok 11 | Kelas 2024C", { x: M + 0.7, y: 5.95, w: 3.3, h: 0.6, fontSize: 12, color: C.background1 });
icon(s, "graduate", M + 4.2, 5.95, 0.55, "white");
txt(s, "Graf Sains Data\nGasal 2026/2027", { x: M + 4.9, y: 5.95, w: 2.4, h: 0.6, fontSize: 12, color: C.background1 });
s.addNotes("Selamat pagi. Kami Kelompok 11 dari kelas 2024C. Proyek kami bernama WikiGraph Live. Sistem ini membaca suntingan Wikimedia saat itu juga, menyimpannya sebagai graf di Neo4j, lalu memakai model GNN untuk menebak akun mana yang bot.");


// TIM
s = slide("LIGHT_C", "Pembuka", two("Tim ", "Kami"), "Kelompok 11 | Kelas 2024C | S1 Sains Data Unesa");
[["MH", "M. Habiburrohman\nAl-Fathir", "24031554145"], ["MA", "Muhammad Habib Nur Aiman", "24031554142"],
 ["MF", "Muhamad Fadly Syaifullah", "24031554173"], ["AD", "Anggoro Daru Prasetyo", "24031554070"]].forEach(([ini, nm, nim], i) => {
  const x = M + i * 3.05;
  card(s, x, 2.2, 2.85, 3.6);
  s.addShape(pres.shapes.OVAL, { x: x + 0.82, y: 2.5, w: 1.2, h: 1.2, fill: { color: i % 2 ? X.accent4 : X.accent1 }, line: { color: "DBEAFE", width: 4 }, shadow: shadow(), objectName: on("avatar") });
  txt(s, ini, { x: x + 0.82, y: 2.5, w: 1.2, h: 1.2, fontSize: 26, bold: true, color: C.background1, align: "center", valign: "middle", fontFace: THEME.headFontFace });
  txt(s, nm, { x: x + 0.2, y: 4.0, w: 2.45, h: 0.75, fontSize: 15, bold: true, align: "center", valign: "middle", fontFace: THEME.headFontFace });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.45, y: 4.95, w: 1.95, h: 0.45, rectRadius: 0.22, fill: { color: X.lt2 }, line: { type: "none" }, objectName: on("nim_pill") });
  txt(s, nim, { x: x + 0.45, y: 4.95, w: 1.95, h: 0.45, fontSize: 13, bold: true, color: C.accent1, align: "center", valign: "middle" });
});
card(s, M, 6.05, 12.05, 0.6, { fill: { color: X.lt2 }, line: { type: "none" }, shadow: undefined });
icon(s, "graduate", M + 0.15, 6.08, 0.52, "blue");
txt(s, "Mata kuliah Graf Sains Data, Semester Gasal 2026/2027", { x: M + 0.85, y: 6.05, w: 10.9, h: 0.6, fontSize: 14, valign: "middle", color: C.text2 });
s.addNotes("Kami berempat: Habiburrohman, Habib, Fadly, dan Anggoro.");

// 2 PENGANTAR
s = slide("LIGHT_A", "Pembuka", two("Apa itu ", "WikiGraph?"), "Sistem graf realtime untuk mengenali akun bot di Wikimedia");
txt(s, [
  { text: "Kami membangun ", options: {} }, { text: "graf editor dan halaman", options: { bold: true } },
  { text: " dari setiap suntingan Wikipedia, Wikidata, dan Commons yang terjadi ", options: {} }, { text: "detik ini juga", options: { bold: true } },
  { text: ". Graf adalah jaringan titik dan garis. Dari graf itu kami melatih GNN, model yang belajar dari hubungan antar-akun, untuk menebak apakah sebuah akun bot atau manusia.", options: {} },
], { x: M, y: 2.15, w: 7.4, h: 1.2, fontSize: 16, color: C.text2 });
[["stream", "Stream\nRealtime", "~20 edit/detik"], ["db", "Graph\nDatabase", "Neo4j + Cypher"], ["gnn", "Graph Neural\nNetwork", "PyTorch Geometric"], ["dash", "Dashboard\nLive", "Next.js"]].forEach(([ic, t, c], i) => {
  const x = M + i * 1.95;
  card(s, x, 3.75, 1.75, 2.45);
  icon(s, ic, x + 0.45, 3.98, 0.85);
  txt(s, t, { x: x + 0.1, y: 4.95, w: 1.55, h: 0.65, fontSize: 14, bold: true, align: "center", fontFace: THEME.headFontFace });
  txt(s, c, { x: x + 0.1, y: 5.62, w: 1.55, h: 0.4, fontSize: 11.5, align: "center", color: C.text2 });
});
card(s, 8.55, 2.1, 4.15, 4.1);
const toyH = img(s, "toy.png", 9.05, 2.3, 3.15);
handTip(s, "hand_graph.png", 10.25, 2.3 + toyH + 0.08, 1.4);
s.addNotes("Setiap kali ada orang menyunting Wikipedia, Wikidata, atau Commons, suntingan itu kami catat sebagai garis yang menghubungkan editor dengan halaman. Kumpulan titik dan garis ini disebut graf. Dari graf itu, GNN, yaitu model yang belajar dari hubungan antar-akun, kami latih untuk membedakan bot dan manusia. Sistemnya punya empat bagian: aliran data, basis data graf, model, dan dashboard.");

// 3 MASALAH
pres.addSection({ title: "Masalah" });
s = slide("LIGHT_B", "Masalah", two("Apa ", "Masalahnya?"), "Bot mengerjakan banyak suntingan Wikipedia, tetapi tandanya tidak lengkap");
[["flag", "Flag bot tidak lengkap", "Bot anti-vandalisme seperti ClueBot NG sengaja menyunting tanpa flag."],
 ["user", "Manusia yang mirip bot", "Pengguna alat penyunting massal (QuickStatements, AWB) bisa menyunting ribuan kali dalam beberapa menit."],
 ["eye", "Mengaburkan analisis", "Statistik kontributor dan sistem moderasi otomatis (ORES) jadi kurang akurat [3]."],
 ["mask", "Fitur akun mudah disamarkan", "Deteksi yang hanya melihat ciri satu akun mudah dikelabui [4]."]].forEach(([ic, t, c], i) => row(s, M, 2.2 + i * 1.02, 6.6, ic, t, c));
pill(s, 7.75, 2.2, 5.0, "robot", "Aktivitas Wikipedia bahasa Inggris", "~10%", "dilakukan oleh bot [1]", "orange");
pill(s, 7.75, 3.5, 5.0, "fire", "Di bagian tertentu (Wikidata)", "hingga 88%", "aktivitas dilakukan bot [1]", "orange");
handTip(s, "hand_problem.png", 10.25, 5.66, 0.95);
card(s, 7.75, 5.7, 5.0, 0.9, { fill: { color: X.accent1 }, line: { type: "none" } });
txt(s, "Flag saja tidak cukup untuk memisahkan bot dari manusia.", { x: 8.0, y: 5.7, w: 4.6, h: 0.9, fontSize: 15, bold: true, color: C.background1, valign: "middle" });
s.addNotes("Bot di sini artinya akun yang menyunting otomatis lewat program. Sekitar sepuluh persen aktivitas Wikipedia bahasa Inggris dikerjakan bot, dan di beberapa bagian angkanya sampai 88 persen. Wikimedia punya tanda resmi untuk bot yang disebut flag bot, tetapi tanda ini tidak selalu dipakai. Ada bot yang sengaja berjalan tanpa flag, dan ada manusia yang memakai alat penyunting massal sampai terlihat seperti bot.");

// 4 SOLUSI
s = slide("LIGHT_A", "Masalah", two("Solusi ", "Kami"), "Graf, model GNN, dan data terbaru dalam satu sistem");
[["network", "Graf heterogen di Neo4j", "Editor, halaman, dan wiki disimpan sebagai titik, suntingan sebagai garis."],
 ["gnn", "Menebak bot dengan GNN", "Tiga model graf dibandingkan dengan MLP yang tidak melihat graf."],
 ["dash", "Dashboard realtime", "Skor bot, halaman ramai, dan graf yang terus bertambah."]].forEach(([ic, t, c], i) => {
  card(s, M, 2.2 + i * 1.38, 5.6, 1.18);
  icon(s, ic, M + 0.22, 2.4 + i * 1.38, 0.78);
  txt(s, t, { x: M + 1.2, y: 2.37 + i * 1.38, w: 4.2, h: 0.35, fontSize: 15.5, bold: true });
  txt(s, c, { x: M + 1.2, y: 2.73 + i * 1.38, w: 4.2, h: 0.5, fontSize: 12.5, color: C.text2 });
});
// laptop mockup showing the real subgraph
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.85, y: 2.05, w: 5.9, h: 3.75, rectRadius: 0.12, fill: { color: "1E293B" }, line: { type: "none" }, shadow: shadow(), objectName: "laptop_bezel" });
s.addShape(pres.shapes.RECTANGLE, { x: 7.0, y: 2.2, w: 5.6, h: 3.45, fill: { color: C.background1 }, line: { type: "none" }, objectName: "laptop_screen" });
txt(s, "WikiGraph Live | Cek Akun", { x: 7.15, y: 2.27, w: 3.5, h: 0.25, fontSize: 10, bold: true, color: C.accent4 });
img(s, "ego.png", 7.55, 2.5, 4.5);
s.addShape(pres.shapes.TRAPEZOID, { x: 6.3, y: 5.8, w: 7.0, h: 0.28, fill: { color: "CBD5E1" }, line: { type: "none" }, objectName: "laptop_base" });
s.addNotes("Solusi kami: data suntingan disimpan sebagai graf di Neo4j, GNN menebak setiap akun bot atau manusia, dan hasilnya tampil di dashboard yang terus diperbarui. Gambar di laptop itu potongan graf asli dari database kami.");

// 5 RUMUSAN
s = slide("LIGHT_C", "Masalah", two("Rumusan ", "Masalah"), "Tiga pertanyaan yang dijawab proyek ini");
[["sitemap", "1. Pemodelan", "Bagaimana menyusun data suntingan Wikimedia menjadi graf editor dan halaman di basis data graf?"],
 ["gnn", "2. Pembelajaran", "Seberapa baik GNN menebak akun bot dibanding model yang tidak melihat graf?"],
 ["rocket", "3. Penerapan", "Bagaimana menampilkan hasil model di dashboard yang memakai data terbaru?"]].forEach(([ic, t, c], i) => {
  const x = M + i * 4.05;
  card(s, x, 2.2, 3.8, 3.3);
  icon(s, ic, x + 0.3, 2.45, 0.85);
  txt(s, t, { x: x + 0.3, y: 3.5, w: 3.2, h: 0.4, fontSize: 16, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  txt(s, c, { x: x + 0.3, y: 3.95, w: 3.2, h: 1.4, fontSize: 14, color: C.text2 });
});
card(s, M, 5.75, 8.0, 0.85, { fill: { color: X.lt2 }, line: { type: "none" }, shadow: undefined });
txt(s, [{ text: "Tujuan: ", options: { bold: true, color: C.accent1 } }, { text: "membangun dan menguji sistem deteksi bot dengan GNN, Neo4j, dan data yang terus mengalir." }], { x: M + 0.3, y: 5.75, w: 7.5, h: 0.85, fontSize: 14, valign: "middle" });
s.addNotes("Ada tiga pertanyaan yang ingin kami jawab. Pertama, bagaimana menyusun data suntingan menjadi graf. Kedua, apakah GNN lebih baik daripada model yang tidak melihat graf. Ketiga, bagaimana menampilkan hasilnya di dashboard dengan data terbaru.");

// ISTILAH
s = slide("LIGHT_A", "Masalah", two("Istilah ", "Penting"), "Istilah yang sering muncul di presentasi ini, dalam bahasa sederhana");
[["Graf", "Kumpulan titik (node) yang dihubungkan garis (edge)."],
 ["Bot", "Akun yang menyunting otomatis lewat program. Flag bot = tanda resminya."],
 ["Neo4j & Cypher", "Basis data khusus graf dan bahasa query-nya, mirip SQL."],
 ["Degree", "Berapa garis yang menempel pada satu titik, misalnya berapa halaman yang disunting."],
 ["Tetangga", "Editor lain yang pernah menyunting halaman yang sama."],
 ["Homophily", "Kecenderungan titik terhubung dengan yang mirip. Kebalikannya: heterofili."],
 ["PageRank", "Skor kepentingan titik: penting kalau terhubung ke banyak titik penting."],
 ["Komunitas", "Kelompok titik yang saling terhubung rapat. Dicari dengan Louvain/Leiden."],
 ["GNN", "Model yang menebak label sebuah titik sambil melihat tetangganya."],
 ["MLP", "Model pembanding yang hanya melihat ciri akun, tanpa graf."],
 ["PR-AUC", "Nilai 0 sampai 1: seberapa baik model menemukan bot tanpa salah tuduh. Tebak asal ~0,01."],
 ["Uji temporal", "Menguji model pada data yang lebih baru tanpa melatihnya lagi."]].forEach(([t, c], i) => {
  const col = i % 3, r = Math.floor(i / 3), x = M + col * 4.05, y = 2.05 + r * 1.17;
  card(s, x, y, 3.85, 1.02);
  txt(s, t, { x: x + 0.22, y: y + 0.12, w: 3.4, h: 0.3, fontSize: 14.5, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  txt(s, c, { x: x + 0.22, y: y + 0.44, w: 3.45, h: 0.52, fontSize: 11.5, color: C.text2 });
});
s.addNotes("Sebelum masuk ke isi, ini beberapa istilah yang akan sering kami sebut. Graf adalah titik dan garis. Degree adalah berapa garis yang menempel pada satu titik. Homophily adalah kecenderungan titik terhubung dengan yang mirip. PageRank adalah skor kepentingan. GNN adalah model yang melihat tetangga, sedangkan MLP hanya melihat ciri akun itu sendiri. PR-AUC adalah nilai 0 sampai 1 untuk menilai seberapa baik model menemukan bot, dan kalau menebak asal nilainya hanya sekitar 0,01.");

// 6 DATA
pres.addSection({ title: "Graf" });
s = slide("LIGHT_A", "Graf", two("Sumber ", "Data"), "Wikimedia EventStreams: setiap suntingan, detik itu juga");
const pipe = [["stream", "EventStreams", "aliran suntingan"], ["filter", "collector.py", "baca & saring"], ["db", "Neo4j", "basis data graf"], ["gnn", "PyTorch Geometric", "melatih GNN"], ["dash", "Next.js", "dashboard live"]];
pipe.forEach(([ic, t, c], i) => {
  const x = M + i * 2.42;
  card(s, x, 2.15, 2.1, 2.2);
  icon(s, ic, x + 0.62, 2.35, 0.85);
  txt(s, t, { x: x + 0.1, y: 3.3, w: 1.9, h: 0.4, fontSize: 14, bold: true, align: "center", fontFace: THEME.headFontFace });
  txt(s, c, { x: x + 0.1, y: 3.72, w: 1.9, h: 0.35, fontSize: 12, align: "center", color: C.text2 });
  if (i < pipe.length - 1) s.addShape(pres.shapes.CHEVRON, { x: x + 2.17, y: 3.1, w: 0.2, h: 0.3, fill: { color: C.accent3 }, line: { type: "none" }, objectName: on("chev") });
});
pill(s, M, 4.85, 2.85, "bolt", "Kecepatan stream", "~20 /detik", "dari semua wiki");
pill(s, M + 3.05, 4.85, 2.85, "layer", "Terkumpul", "7,2 jt edit", "2 snapshot, jeda 2 minggu");
pill(s, M + 6.1, 4.85, 2.85, "globe", "Cakupan", "635 wiki", "Wikipedia, Wikidata...");
pill(s, M + 9.15, 4.85, 2.85, "link", "Akses", "Gratis", "tanpa API key");
txt(s, "Setiap event: user, judul halaman, wiki, namespace, waktu, ukuran sebelum/sesudah, komentar, minor, flag bot.", { x: M, y: 6.2, w: 12, h: 0.35, fontSize: 12.5, italic: true, color: C.text2 });
s.addNotes("Datanya dari Wikimedia EventStreams, layanan resmi yang mengirim setiap suntingan saat itu juga. Kira-kira ada 20 suntingan per detik, gratis, dan tidak perlu kunci API. Kami mengambil dua snapshot, yaitu potongan data pada rentang waktu tertentu, yang terpisah dua minggu. Snapshot A, 29 November sampai 1 Desember, berisi 3,58 juta suntingan dari 635 wiki dan dipakai untuk melatih model. Snapshot B, 12 sampai 14 Desember, berisi 3,6 juta suntingan dan hanya dipakai untuk menguji. Riwayat EventStreams hanya disimpan satu sampai dua minggu, jadi data 30 hari tidak bisa diambil mundur.");

// 7 DEFINISI GRAF
s = slide("LIGHT_B", "Graf", two("Definisi ", "Graf"), "Sifat graf yang kami bangun");
texCard(s, "tex_graph.png", M, 2.15, 7.1, 4.4, 6.2, "DEFINISI FORMAL");
[["diagram", "Heterogen", "3 jenis titik, 2 jenis garis"], ["signal", "Berarah", "Editor -> Page -> Wiki"], ["calc", "Berbobot", "garis menyimpan jumlah suntingan"],
 ["sitemap", "Bipartit", "editor tidak terhubung langsung ke editor"], ["filter", "Sangat jarang", "~13 per sejuta pasangan"]].forEach(([ic, t, c], i) => row(s, 8.2, 2.2 + i * 0.86, 4.5, ic, t, c));
s.addNotes("Secara formal grafnya kami tulis sebagai G sama dengan V, E, tau, dan phi. V adalah titik, E adalah garis, tau memberi jenis pada titik, dan phi memberi jenis pada garis. Karena ada tiga jenis titik dan dua jenis garis, grafnya disebut heterogen. Garisnya punya arah dan bobot. Editor hanya terhubung ke halaman, tidak pernah langsung ke editor lain, dan graf seperti ini disebut bipartit. Arah garis di Neo4j menyatakan siapa menyunting apa. Untuk PageRank dan GNN, garisnya dibaca dua arah, karena kalau hanya satu arah, halaman tidak punya garis keluar dan informasi tidak bisa kembali ke editor.");

// 8 VERTEX
s = slide("LIGHT_C", "Graf", two("Vertex ", "(Node)"), "Tiga tipe vertex | akhir snapshot A, 1 Desember 2026 pukul 17.33 WIB | total 2,81 juta node");
[["user", "Editor", "80.468", "akun pengguna, node yang diklasifikasi", "name", "22 fitur perilaku + label bot/manusia", "InternetArchiveBot, akun manusia, IP", "blue"],
 ["file", "Page", "2,73 jt", "halaman yang disunting", "key = wiki|judul", "13 fitur: edit, editor, jenis wiki, namespace", "enwiki|Hammer, item Wikidata", "blue"],
 ["globe", "Wiki", "635", "proyek tempat halaman berada", "name", "konteks proyek untuk fitur halaman", "enwiki, wikidatawiki, commonswiki", "blue"]].forEach(([ic, t, cnt, role, id, attr, ex, v], i) => {
  const x = M + i * 4.05;
  card(s, x, 2.15, 3.8, 4.4);
  icon(s, ic, x + 0.3, 2.4, 0.8, v);
  txt(s, t, { x: x + 1.25, y: 2.45, w: 2.3, h: 0.35, fontSize: 18, bold: true, fontFace: THEME.headFontFace });
  txt(s, role, { x: x + 1.25, y: 2.82, w: 2.4, h: 0.45, fontSize: 11.5, color: C.text2 });
  txt(s, cnt, { x: x + 0.3, y: 3.45, w: 3.2, h: 0.65, fontSize: 32, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  txt(s, [{ text: "ID  ", options: { bold: true, color: C.accent1 } }, { text: id, options: { breakLine: true } },
          { text: "Atribut  ", options: { bold: true, color: C.accent1 } }, { text: attr, options: { breakLine: true } },
          { text: "Contoh  ", options: { bold: true, color: C.accent1 } }, { text: ex }], { x: x + 0.3, y: 4.25, w: 3.2, h: 2.1, fontSize: 13, paraSpaceAfter: 7 });
});
s.addNotes("Titiknya ada tiga jenis. Editor adalah akun yang ingin kami tebak. Page adalah halaman, dikenali dari nama wiki dan judulnya. Wiki adalah proyeknya, misalnya Wikipedia bahasa Inggris atau Wikidata. Dari 80.468 editor, 51.740 akun terdaftar. Sisanya alamat IP dan akun sementara, yang tetap menjadi titik di graf tetapi tidak diberi label, karena akun anonim tidak mungkin berstatus bot.");

// 9 EDGE + SKEMA
s = slide("LIGHT_A", "Graf", two("Edge & ", "Skema"), "Siapa menyunting apa, disimpan di Neo4j sebagai garis yang punya atribut");
card(s, M, 2.1, 12.05, 1.75);
img(s, "schema.png", M + 1.2, 2.2, 9.6);
card(s, M, 4.1, 5.9, 2.5);
icon(s, "link", M + 0.25, 4.3, 0.65);
txt(s, "EDITED | 2,88 jt edge", { x: M + 1.05, y: 4.38, w: 4.6, h: 0.4, fontSize: 15.5, bold: true });
txt(s, [
  { text: "count", options: { bold: true, color: C.accent1 } }, { text: " jumlah suntingan (bobot edge)", options: { breakLine: true } },
  { text: "bytes", options: { bold: true, color: C.accent1 } }, { text: " total perubahan ukuran (delta byte)", options: { breakLine: true } },
  { text: "minor", options: { bold: true, color: C.accent1 } }, { text: " jumlah suntingan minor", options: { breakLine: true } },
  { text: "first / last", options: { bold: true, color: C.accent1 } }, { text: " waktu suntingan pertama & terakhir" },
], { x: M + 1.05, y: 4.85, w: 4.65, h: 1.65, fontSize: 13, paraSpaceAfter: 4 });
codeCard(s, 6.8, 4.1, 5.9, 2.5, [
  "MERGE (e:Editor {name: $user})",
  "MERGE (w:Wiki {name: $wiki})",
  "MERGE (p:Page {key: $wiki+'|'+$title})",
  "MERGE (p)-[:IN_WIKI]->(w)",
  "MERGE (e)-[x:EDITED]->(p)",
  "  ON CREATE SET x.count = 0, x.first = $ts",
  "SET x.count = x.count + 1, x.last = $ts",
], "CYPHER | tulis setiap suntingan");
s.addNotes("Garis utamanya EDITED, dari editor ke halaman. Garis ini menyimpan berapa kali halaman itu disunting, berapa byte yang berubah, dan kapan suntingan pertama serta terakhirnya. IN_WIKI menghubungkan halaman dengan wikinya. Kode di kanan adalah query Cypher, bahasa query Neo4j, yang menulis setiap suntingan. Perintah MERGE hanya membuat titik atau garis baru kalau belum ada, jadi data tidak tercatat dua kali.");

// 10 SUBGRAF NYATA
s = slide("LIGHT_B", "Graf", two("Seperti Apa ", "Grafnya?"), "Potongan graf asli: satu halaman enwiki dan para editornya");
card(s, M, 2.1, 7.6, 4.5);
img(s, "ego.png", M + 0.6, 2.15, 6.4);
[["robot", "Bot", "Citation bot, ClueBot NG", "orange"], ["user", "Editor manusia", "nama disamarkan", "blue"], ["users", "Editor anonim / IP", "akun sementara", "soft"], ["file", "Halaman", "3 halaman terakhir per editor", "soft"]].forEach(([ic, t, c, v], i) => row(s, 8.6, 2.15 + i * 0.82, 4.1, ic, t, c, v));
handTip(s, "hand_real.png", 8.12, 6.08, 0.95);
s.addNotes("Ini potongan graf yang asli. Di tengah ada satu halaman Wikipedia bahasa Inggris dengan 12 editor, dua di antaranya bot. Setiap editor kami tampilkan bersama tiga halaman lain yang terakhir ia sunting. Bot dan manusia bertemu di halaman yang sama, dan hubungan seperti ini yang dibaca GNN.");

// 11 MATRIKS
s = slide("LIGHT_C", "Graf", two("Representasi ", "Matriks"), "Graf ditulis sebagai tabel angka: baris = editor, kolom = halaman");
card(s, M, 2.1, 3.6, 2.6);
{ const tw = 2.35 * dims("toy.png").w / dims("toy.png").h; imgH(s, "toy.png", M + (3.6 - tw) / 2, 2.22, 2.35); }
texCard(s, "tex_B.png", M + 3.85, 2.1, 3.6, 2.6, 3.0, "MATRIKS INSIDENSI");
texCard(s, "tex_proj.png", M + 7.7, 2.1, 4.35, 2.6, 2.6, "PROYEKSI EDITOR | co-edit");
texCard(s, "tex_A.png", M, 4.95, 6.0, 1.65, 5.3, "MATRIKS KETETANGGAAN & DEGREE");
texCard(s, "tex_jacc.png", M + 6.25, 4.95, 5.8, 1.65, 5.4, "JACCARD (Halaman Serupa)");
s.addNotes("Graf juga bisa ditulis sebagai tabel angka yang disebut matriks. Di matriks B, baris adalah editor, kolom adalah halaman, dan isinya 1 kalau editor itu menyunting halaman tersebut. Degree seorang editor tinggal dijumlah per baris. Kalau B dikalikan dengan transposnya, kita dapat graf co-edit, yaitu editor yang terhubung karena menyunting halaman yang sama. Jaccard kami pakai untuk mengukur seberapa mirip dua halaman dari editor yang sama-sama menyuntingnya.");

// 12 STRUKTUR
pres.addSection({ title: "Analisis graf" });
s = slide("LIGHT_A", "Analisis graf", two("Struktur ", "Graf"), "Sangat jarang, satu bagian besar yang tersambung, dan bot jadi pusat");
texCard(s, "tex_density.png", M, 2.1, 6.3, 1.45, 5.6, "DENSITY (KERAPATAN GRAF)");
pill(s, M, 3.8, 3.05, "file", "Degree halaman = 1", "96%", "halaman, 1 editor saja");
pill(s, M + 3.25, 3.8, 3.05, "diagram", "Komponen terbesar", "87,7%", "node tersambung jadi satu");
pill(s, M, 5.15, 3.05, "robot", "Median degree bot", "35", "halaman per akun", "orange");
pill(s, M + 3.25, 5.15, 3.05, "user", "Median deg. manusia", "2", "halaman per akun");
card(s, 7.2, 2.1, 5.5, 4.5);
s.addChart(pres.charts.BAR, [
  { name: "Bot", labels: ["1", "2-5", "6-20", "21-100", "101-1k", ">1k"], values: [10.5, 17.2, 16.2, 19.7, 20.6, 15.9] },
  { name: "Manusia", labels: ["1", "2-5", "6-20", "21-100", "101-1k", ">1k"], values: [42.6, 30.9, 15.8, 8.1, 2.4, 0.2] },
], chartStyle({ x: 7.35, y: 2.2, w: 5.2, h: 4.3, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60, chartColors: [X.accent2, X.accent1],
  showTitle: true, title: "Distribusi degree editor (% akun)", showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0", dataLabelFontSize: 10,
  showLegend: true, legendPos: "b", objectName: "degree_chart" }));
s.addNotes("Grafnya sangat jarang. Density, yaitu perbandingan garis yang ada dengan garis yang mungkin ada, hanya sekitar 1,3 kali 10 pangkat minus 5. Artinya dari sejuta pasangan editor dan halaman, cuma sekitar 13 yang terhubung. 96 persen halaman hanya disunting satu orang. Walau begitu, 87,7 persen titik tetap tersambung dalam satu bagian besar. Separuh bot menyunting 35 halaman atau lebih, sedangkan separuh manusia hanya 2 halaman atau kurang.");

// 13 HOMOPHILY
s = slide("LIGHT_B", "Analisis graf", two("Homophily atau ", "Heterofili?"), "Apakah bot lebih sering bertetangga dengan sesama bot?");
texCard(s, "tex_homo.png", M, 2.1, 6.0, 1.55, 4.8, "PORSI TETANGGA BOT RATA-RATA");
card(s, M, 3.85, 6.0, 2.75);
s.addChart(pres.charts.BAR, [{ name: "Porsi tetangga bot", labels: ["Tetangga bot", "Tetangga manusia", "Porsi bot (semua akun)"], values: [15.3, 19.9, 1.1] }],
  chartStyle({ x: M + 0.15, y: 3.95, w: 5.7, h: 2.55, barDir: "bar", chartColors: [X.accent2, X.accent1, X.accent5], barGapWidthPct: 45,
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0\"%\"", showLegend: false, valAxisHidden: true, valGridLine: { style: "none" }, objectName: "homophily_chart" }));
card(s, 6.95, 2.1, 5.75, 4.5, { fill: { color: X.accent4 }, line: { type: "none" } });
icon(s, "shield", 7.25, 2.35, 0.75, "white");
txt(s, "Bot tidak berkumpul dengan bot", { x: 8.2, y: 2.45, w: 4.3, h: 0.55, fontSize: 17, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, [
  { text: "Tetangga bot berisi 15,3% bot, tetangga manusia malah 19,9%. Mengetahui tetangganya bot tidak banyak membantu.", options: { bullet: true, breakLine: true } },
  { text: "Petunjuk dari graf lebih banyak datang dari posisi akun: berapa banyak dan halaman apa yang ia sunting.", options: { bullet: true, breakLine: true } },
  { text: "Karena itu model tetap memakai ciri akun itu sendiri, selain informasi tetangga (skip connection) [12].", options: { bullet: true } },
], { x: 7.25, y: 3.3, w: 5.15, h: 2.6, fontSize: 14, color: C.background1, paraSpaceAfter: 10 });
s.addNotes("Homophily artinya kecenderungan titik terhubung dengan titik yang mirip. Kami cek apakah bot lebih sering bertetangga dengan bot. Tetangga di sini editor lain yang menyunting halaman yang sama. Tetangga bot rata-rata berisi 15,3 persen bot, tetapi tetangga manusia malah 19,9 persen. Keduanya jauh di atas porsi bot di semua akun yang hanya 1,1 persen. Jadi bot tidak berkumpul dengan sesama bot, dan graf seperti ini disebut heterofilik. Karena itu GNN tidak bisa sekadar meniru tetangganya, dan kami tetap memasukkan ciri akun itu sendiri ke model. Kenapa tetangga manusia malah lebih banyak bot? Karena satu bot menyunting ribuan halaman, jadi ia muncul di lingkungan banyak manusia sekaligus. Kami sengaja tidak memakai edge homophily biasa, karena dengan bot hanya satu persen, hampir semua garis menghubungkan manusia dengan manusia dan angkanya akan tinggi walaupun bot tidak berkumpul.");

// 14 CYPHER
s = slide("LIGHT_C", "Analisis graf", two("Analisis di ", "Neo4j"), "Analisis graf langsung dengan query Cypher");
codeCard(s, M, 2.1, 5.9, 2.0, ["MATCH (e:Editor)-[x:EDITED]->(p:Page)", "WHERE x.last >= $t AND NOT e.bot", "RETURN p.title, count(DISTINCT e) AS deg", "ORDER BY deg DESC LIMIT 20"], "DEGREE | halaman dengan editor terbanyak");
codeCard(s, M, 4.3, 5.9, 2.3, ["MATCH (p:Page {key:$k})<-[:EDITED]-(e)-[:EDITED]->(o)", "WITH p, o, count(DISTINCT e) AS inter", "WITH o, inter, COUNT{()-[:EDITED]->(p)} AS a,", "             COUNT{()-[:EDITED]->(o)} AS b", "RETURN o.title, inter*1.0/(a+b-inter) AS jaccard"], "JACCARD | halaman serupa");
const th = (t, al = "left") => ({ text: t, options: { bold: true, color: C.background1, fill: { color: X.accent1 }, align: al } });
const tr = (a, b) => [a, { text: b, options: { align: "right", bold: true, color: C.accent1 } }];
card(s, 6.8, 2.1, 5.9, 4.5);
txt(s, "Degree tertinggi (editor berbeda)", { x: 7.05, y: 2.28, w: 5.4, h: 0.35, fontSize: 14, bold: true });
s.addTable([[th("Halaman"), th("deg", "right")], tr("enwiki | Hammer", "117"), tr("enwiki | Administrator intervention against vandalism", "107"),
  tr("enwiki | Administrators' noticeboard/Incidents", "98"), tr("enwiki | AfD: 2011 Jupiter incident", "96"), tr("enwiki | Requests for page protection", "93"), tr("enwiki | Teahouse", "88")],
  { x: 7.05, y: 2.75, w: 5.4, colW: [4.6, 0.8], rowH: 0.42, fontSize: 12.5, color: C.text1, border: { type: "solid", pt: 0.5, color: "E3ECFB" }, fill: { color: C.background1 }, valign: "middle", objectName: "top_pages" });
txt(s, "Halaman teramai kebanyakan papan laporan vandalisme, tempat bot dan patroli manusia bertemu.", { x: 7.05, y: 5.85, w: 5.4, h: 0.6, fontSize: 12.5, color: C.text2 });
s.addNotes("Beberapa analisis bisa langsung dijalankan di Neo4j. Query pertama menghitung degree halaman, yaitu berapa editor berbeda yang menyuntingnya, untuk mencari halaman yang sedang ramai. Query kedua menghitung Jaccard untuk mencari halaman yang mirip. Halaman dengan degree tertinggi kebanyakan papan laporan vandalisme.");

// 15 MESSAGE PASSING
pres.addSection({ title: "Model" });
s = slide("LIGHT_A", "Model", two("Message ", "Passing"), "Cara GNN membaca graf: setiap akun mengumpulkan informasi dari tetangganya");
card(s, M, 2.1, 6.3, 3.5);
img(s, "mp.png", M + 0.3, 2.35, 5.7);
texCard(s, "tex_mp.png", 7.2, 2.1, 5.5, 3.5, 5.0, "DUA LAPIS GNN");
card(s, M, 5.85, 12.05, 0.8, { fill: { color: X.lt2 }, line: { type: "none" }, shadow: undefined });
icon(s, "filter", M + 0.2, 5.92, 0.62, "blue");
txt(s, "Tetangga dibatasi 30 halaman dan 10 editor terbaru, supaya bot yang menyunting 475 ribu halaman tidak membuat hitungan terlalu berat. Batas yang sama dipakai saat melatih dan di dashboard.", { x: M + 1.0, y: 5.85, w: 10.9, h: 0.8, fontSize: 13.5, valign: "middle" });
s.addNotes("Ini cara GNN bekerja, yang disebut message passing. Di langkah pertama, setiap halaman mengumpulkan informasi dari para editornya. Di langkah kedua, editor yang ingin kami tebak mengumpulkan informasi dari halaman yang ia sunting. Ciri editor itu sendiri juga ikut dimasukkan lagi. Jumlah tetangga kami batasi 30 halaman dan 10 editor terbaru supaya hitungannya tetap ringan.");

// 16 MODEL
const MODEL_K = Math.min(...["tex_mlp.png", "tex_sign.png", "tex_sage.png", "tex_gat.png"].map((f) => Math.min(2.4 / dims(f).w, 0.85 / dims(f).h)));
s = slide("LIGHT_B", "Model", two("Empat ", "Model"), "Satu pembanding tanpa graf, tiga model graf (GNN)");
[["layer", "MLP", "pembanding", "Hanya melihat ciri akun itu sendiri, tanpa graf.", "tex_mlp.png", "soft"],
 ["clone", "SIGN", "rata-rata di awal [11]", "Ciri tetangga dirata-rata sekali di awal, lalu masuk MLP. Cepat.", "tex_sign.png", "blue"],
 ["network", "GraphSAGE", "merangkum tetangga [9]", "Belajar cara merangkum tetangga, bisa menilai akun baru.", "tex_sage.png", "blue"],
 ["eye", "GAT", "bobot tetangga [10]", "Setiap tetangga diberi bobot penting yang berbeda.", "tex_gat.png", "blue"]].forEach(([ic, t, tag, c, f, v], i) => {
  const x = M + i * 3.05;
  card(s, x, 2.1, 2.85, 3.55);
  icon(s, ic, x + 0.25, 2.3, 0.72, v);
  txt(s, t, { x: x + 1.1, y: 2.35, w: 1.65, h: 0.36, fontSize: 16, bold: true, fontFace: THEME.headFontFace });
  txt(s, tag, { x: x + 1.1, y: 2.72, w: 1.7, h: 0.3, fontSize: 11, italic: true, color: C.accent1 });
  txt(s, c, { x: x + 0.25, y: 3.25, w: 2.35, h: 1.1, fontSize: 12.5, color: C.text2 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.18, y: 4.5, w: 2.49, h: 0.95, rectRadius: 0.1, fill: { color: X.lt2 }, line: { type: "none" }, objectName: on("texbg") });
  const d = dims(f); const k = MODEL_K; let iw = d.w * k, ih = d.h * k;
  s.addImage({ path: A(f), x: x + 0.18 + (2.49 - iw) / 2, y: 4.5 + (0.95 - ih) / 2, w: iw, h: ih, objectName: on("tex_model") });
});
texCard(s, "tex_loss.png", M, 5.8, 12.05, 0.95, 7.5);
s.addNotes("Kami membandingkan empat model. MLP adalah pembanding yang sama sekali tidak melihat graf. SIGN merata-ratakan ciri tetangga sekali di awal. GraphSAGE belajar cara merangkum tetangga dan bisa dipakai untuk akun baru. GAT memberi bobot berbeda untuk setiap tetangga. Karena bot hanya sekitar satu persen, kesalahan pada bot kami beri bobot lebih besar saat melatih.");

// 17 FITUR
s = slide("LIGHT_C", "Model", two("Fitur ", "Node"), "Fitur = ciri akun dalam bentuk angka | 22 untuk editor, 13 untuk halaman");
[["chart", "Volume", "Jumlah edit, halaman, wiki (log); halaman per edit"], ["clock", "Ritme waktu", "Suntingan per jam, jeda rata-rata, keragaman jeda, porsi jeda 5 detik atau kurang, sebaran jam aktif"],
 ["wrench", "Jenis suntingan", "Halaman baru, suntingan kecil, halaman non-artikel, besar perubahan byte"], ["comment", "Komentar", "Kosong, panjang, tanda alat penyunting massal, hashtag, ringkasan otomatis"]].forEach(([ic, t, c], i) => {
  const x = M + (i % 2) * 4.1, y = 2.1 + Math.floor(i / 2) * 2.3;
  card(s, x, y, 3.9, 2.1);
  icon(s, ic, x + 0.25, y + 0.25, 0.7);
  txt(s, t, { x: x + 1.1, y: y + 0.38, w: 2.6, h: 0.4, fontSize: 16, bold: true, fontFace: THEME.headFontFace });
  txt(s, c, { x: x + 0.3, y: y + 1.05, w: 3.35, h: 0.95, fontSize: 13, color: C.text2 });
});
card(s, 8.95, 2.1, 3.75, 2.1);
icon(s, "file", 9.2, 2.35, 0.7, "soft");
txt(s, "Page | 13 fitur", { x: 10.05, y: 2.48, w: 2.5, h: 0.4, fontSize: 16, bold: true, fontFace: THEME.headFontFace });
txt(s, "Jumlah suntingan dan editor, porsi editor anonim, jenis wiki, jenis halaman.", { x: 9.2, y: 3.15, w: 3.3, h: 0.95, fontSize: 13, color: C.text2 });
card(s, 8.95, 4.4, 3.75, 2.1, { fill: { color: X.accent1 }, line: { type: "none" } });
icon(s, "check", 9.2, 4.65, 0.7, "white");
txt(s, "Label", { x: 10.05, y: 4.78, w: 2.5, h: 0.4, fontSize: 16, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, "Jawaban benar untuk melatih: flag bot + akun yang namanya jelas bot (495 + 60).", { x: 9.2, y: 5.45, w: 3.3, h: 0.95, fontSize: 13, color: C.background1 });
s.addNotes("Fitur adalah ciri akun dalam bentuk angka. Ciri editor kami kelompokkan menjadi jumlah suntingan, pola waktu, jenis suntingan, dan isi komentar. Halaman punya 13 ciri sendiri. Label adalah jawaban yang benar untuk melatih model. Label kami ambil dari flag bot ditambah 60 akun yang namanya jelas bot, dan label ini tidak pernah dijadikan fitur.");

// 18 HASIL
pres.addSection({ title: "Hasil" });
s = slide("LIGHT_A", "Hasil", two("Hasil ", "Klasifikasi"), "Rata-rata 5 pembagian data acak | 48.544 akun terdaftar | 555 bot | data per 1 Des 09.02 WIB");
card(s, M, 2.1, 7.3, 4.5);
s.addChart(pres.charts.BAR, [
  { name: "PR-AUC", labels: ["MLP", "SIGN", "GraphSAGE", "GAT"], values: [0.635, 0.637, 0.652, 0.575] },
  { name: "F1", labels: ["MLP", "SIGN", "GraphSAGE", "GAT"], values: [0.621, 0.633, 0.645, 0.567] },
], chartStyle({ x: M + 0.15, y: 2.2, w: 7.0, h: 4.3, barDir: "col", barGrouping: "clustered", barGapWidthPct: 55, chartColors: [X.accent1, X.accent3],
  showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.000", dataLabelFontSize: 10.5, valAxisMinVal: 0.4, valAxisMaxVal: 0.7, valAxisHidden: true,
  showLegend: true, legendPos: "t", objectName: "result_chart" }));
pill(s, 8.25, 2.1, 4.45, "chart", "PR-AUC GraphSAGE | tertinggi", "0,652 ± 0,029", "tebak asal ~0,01 | sempurna = 1");
pill(s, 8.25, 3.45, 4.45, "target", "ROC-AUC GraphSAGE", "0,957", "tebak asal = 0,5 | sempurna = 1");
pill(s, 8.25, 4.8, 4.45, "user", "Manusia aktif salah dikira bot", "6,4%", "GraphSAGE; MLP 5,1% (manusia >200 suntingan)", "orange");
txt(s, "Selisih dengan MLP 0,017, lebih kecil dari simpangan baku. GraphSAGE terbaik di 2 dari 5 pembagian, MLP juga 2. Graf membantu, tetapi sedikit.", { x: 8.25, y: 6.1, w: 4.45, h: 0.5, fontSize: 11.5, italic: true, color: C.text2 });
s.addNotes("Hasilnya, GraphSAGE mendapat PR-AUC 0,652. Angka setelah tanda plus minus, 0,029, menunjukkan seberapa jauh hasilnya berubah di lima pembagian data. Kami memakai PR-AUC karena bot sangat sedikit. Kalau menebak asal, PR-AUC hanya sekitar 0,01. ROC-AUC 0,957 artinya kalau diambil satu bot dan satu manusia secara acak, 95,7 persen kemungkinan bot diberi skor lebih tinggi. Selisih GraphSAGE dengan MLP sekitar 0,017, lebih kecil dari simpangan bakunya, dan kalau dilihat per pembagian, GraphSAGE menang dua kali, MLP juga dua kali. Jadi kami tidak mengklaim GraphSAGE pasti lebih baik. Graf membantu, tetapi sedikit, sesuai temuan homophily tadi. Model ini dilatih pada keadaan database 1 Desember pukul 09.02 WIB, saat collector masih berjalan, jadi jumlah akunnya sedikit lebih kecil daripada angka di slide struktur graf. Pengaturan lengkapnya ada di slide lampiran.");

// 19 TEMUAN
s = slide("LIGHT_B", "Hasil", two("Temuan ", "Menarik"), "Pola yang tidak tertangkap label resmi");
[["robot", "60 bot tanpa flag", "orange", ["Model memberi skor tinggi pada akun tanpa flag, misalnya ClueBot NG, InteGraalityBot, KrinkleBot.", "Awalnya terhitung salah tuduh, padahal labelnya yang kurang.", "Label dibersihkan dengan satu aturan nama untuk semua akun (kebijakan bot Wikipedia): 495 flag + 60 nama."]],
 ["user", "Manusia semi-otomatis", "blue", ["Pengguna alat penyunting massal membuat ribuan suntingan sekaligus dan sempat ditebak bot.", "Ciri komentar (tanda alat massal) dan pola waktu ditambahkan untuk memisahkan mereka dari bot.", "Diukur khusus: manusia >200 suntingan yang salah ditebak bot."]]].forEach(([ic, t, v, items], i) => {
  const x = M + i * 6.15;
  card(s, x, 2.1, 5.9, 3.6);
  icon(s, ic, x + 0.3, 2.35, 0.8, v);
  txt(s, t, { x: x + 1.3, y: 2.5, w: 4.3, h: 0.5, fontSize: 19, bold: true, fontFace: THEME.headFontFace });
  txt(s, items.map((it, k) => ({ text: it, options: { bullet: true, breakLine: k < items.length - 1 } })), { x: x + 0.35, y: 3.35, w: 5.25, h: 2.2, fontSize: 14, color: C.text2, paraSpaceAfter: 8 });
});
card(s, M, 5.95, 12.05, 0.7, { fill: { color: X.accent1 }, line: { type: "none" } });
txt(s, "Hubungan antar-akun dan perilaku akun bisa menemukan bot yang tidak tercatat.", { x: M + 0.3, y: 5.95, w: 11.5, h: 0.7, fontSize: 15, bold: true, color: C.background1, valign: "middle" });
handTip(s, "hand_found.png", 6.05, 2.2, 1.25);
s.addNotes("Model memberi skor tinggi pada 60 akun bot yang tidak punya flag, salah satunya ClueBot NG. Awalnya ini terhitung salah tuduh, padahal labelnya yang kurang. Perbaikannya tidak dengan memilih akun satu per satu, tetapi dengan satu aturan tetap: kebijakan bot Wikipedia meminta nama akun bot memuat kata bot, jadi akun terdaftar yang namanya memuat Bot sebagai kata utuh atau akhiran kami beri label bot. Aturan ini diterapkan ke semua akun sebelum pelatihan akhir, dan nama akun tidak pernah menjadi fitur. Kasus paling sulit adalah manusia yang memakai alat penyunting massal, dan ciri komentar serta pola waktu membantu memisahkan mereka dari bot.");


// 20 SENTRALITAS & KOMUNITAS (milestone 2)
s = slide("LIGHT_A", "Hasil", two("Sentralitas & ", "Komunitas"), "PageRank = skor kepentingan | Louvain dan Leiden = pencari kelompok editor");
pill(s, M, 2.1, 4.2, "chart", "Bot di 100 editor PageRank tertinggi", "57%", "padahal porsi bot ~1%", "orange");
pill(s, M, 3.45, 4.2, "target", "PageRank sebagai skor bot", "ROC 0,814", "PR-AUC 0,185 (sekitar 17 kali tebak asal)");
pill(s, M, 4.8, 4.2, "diagram", "Graf co-edit (antar-editor)", "45.781 editor", "124.335 garis");
card(s, 5.1, 2.1, 7.6, 2.75);
s.addTable([[th("Metode"), th("Modularity Q", "right"), th("Komunitas", "right"), th("Terbesar", "right"), th("Mayoritas bot", "right")],
  ["Louvain", ...["0,804", "2.198", "6.473", "0"].map((v) => ({ text: v, options: { align: "right" } }))],
  ["Leiden", ...["0,808", "2.217", "7.478", "0"].map((v) => ({ text: v, options: { align: "right", bold: true, color: C.accent1 } }))]],
  { x: 5.35, y: 2.35, w: 7.1, colW: [1.5, 1.55, 1.35, 1.25, 1.45], rowH: 0.5, fontSize: 13, color: C.text1, border: { type: "solid", pt: 0.5, color: "E3ECFB" }, fill: { color: C.background1 }, valign: "middle", objectName: "community_table" });
txt(s, "Modularity 0 sampai 1, di atas 0,3 sudah jelas. Delapan komunitas terbesar mengikuti wiki (enwiki, dewiki, eswiki, frwiki, trwiki, Commons), porsi botnya 0,4% sampai 4%.", { x: 5.35, y: 4.0, w: 7.1, h: 0.7, fontSize: 12.5, color: C.text2 });
card(s, 5.1, 5.05, 7.6, 1.55, { fill: { color: X.accent4 }, line: { type: "none" } });
icon(s, "users", 5.35, 5.3, 0.75, "white");
txt(s, "Bot tidak punya komunitas sendiri", { x: 6.3, y: 5.25, w: 6.2, h: 0.4, fontSize: 16, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, "Tidak ada komunitas minimal 5 editor yang mayoritas bot. 412 bot tersebar di komunitas manusia, sejalan dengan hasil homophily.", { x: 6.3, y: 5.68, w: 6.2, h: 0.8, fontSize: 12.5, color: C.background1 });
s.addNotes("Kami juga melihat posisi bot di graf. PageRank memberi skor kepentingan: sebuah titik dianggap penting kalau terhubung ke banyak titik yang juga penting. Dari seratus editor dengan PageRank tertinggi, 57 adalah bot, padahal bot cuma sekitar satu persen. Lalu kami mencari komunitas, yaitu kelompok editor yang saling terhubung rapat, memakai algoritma Louvain dan Leiden. Modularity menilai seberapa jelas kelompoknya, dari 0 sampai 1, dan keduanya dapat sekitar 0,8. Tetapi tidak ada satu pun komunitas yang mayoritas bot. Komunitasnya mengikuti wiki dan bot tersebar di dalamnya. Bot lebih mudah dikenali dari posisinya daripada dari kelompoknya. Catatan teknis: PageRank dihitung pada graf editor-halaman tak berarah tanpa bobot, sedangkan Louvain dan Leiden dijalankan pada graf co-edit berbobot, dengan bobot berupa jumlah halaman yang disunting bersama.");

// 21 UJI TEMPORAL (milestone 2)
s = slide("LIGHT_B", "Hasil", two("Uji ", "Temporal"), "Model dari snapshot A langsung menilai data dua minggu kemudian");
card(s, M, 2.1, 7.3, 4.5);
img(s, "res_temporal.png", M + 0.2, 2.45, 6.9);
pill(s, 8.25, 2.1, 4.45, "chart", "GraphSAGE, semua akun di B", "0,650", "PR-AUC, sama dengan evaluasi awal");
pill(s, 8.25, 3.45, 4.45, "user", "Akun baru (23.780, 75 bot)", "~0,32", "PR-AUC, ~100 kali tebak asal", "orange");
pill(s, 8.25, 4.8, 4.45, "target", "ROC-AUC akun baru", "0,90 sampai 0,94", "SIGN dan GraphSAGE di atas MLP");
txt(s, "Bot baru hanya 75 akun, jadi selisih antarmodel di akun baru belum bisa dianggap pasti.", { x: 8.25, y: 6.1, w: 4.45, h: 0.5, fontSize: 11.5, italic: true, color: C.text2 });
s.addNotes("Uji temporal artinya menguji model pada data yang lebih baru tanpa melatihnya lagi. Model dari data akhir November kami pakai langsung untuk data dua minggu kemudian. Pada semua akun, PR-AUC GraphSAGE 0,650, sama dengan hasil awal. Tetapi angka itu terbantu akun lama yang sudah pernah dilihat model. Yang paling jujur adalah akun baru: PR-AUC turun ke sekitar 0,32, masih sekitar seratus kali lebih baik daripada menebak asal. Di akun baru, SIGN dan GraphSAGE sedikit di atas MLP. Bot barunya hanya 75 akun, jadi selisih ini belum pasti.");

// 22 DASHBOARD
s = slide("LIGHT_C", "Hasil", two("Dashboard ", "Realtime"), "Situs Next.js | browser membaca EventStreams langsung | skor bot dari GraphSAGE");
card(s, M, 2.1, 7.6, 4.5);
img(s, "res_dashboard.png", M + 0.2, 2.3, 7.2);
[["play", "Graf live", "edge baru tiap suntingan, bot oranye"], ["search", "Cek akun", "skor bot (0 sampai 1) untuk 75.934 akun"], ["fire", "Halaman ramai", "halaman dengan editor terbanyak"], ["chart", "Analisis", "semua hasil di laporan"]].forEach(([ic, t, c], i) => row(s, 8.55, 2.15 + i * 0.95, 4.2, ic, t, c));
card(s, 8.55, 5.95, 4.15, 0.65, { fill: { color: X.accent1 }, line: { type: "none" } });
txt(s, "Demo: localhost:3210", { x: 8.75, y: 5.95, w: 3.8, h: 0.65, fontSize: 15, bold: true, color: C.background1, valign: "middle" });
s.addNotes("Ini dashboard-nya. Situsnya statis sehingga bisa dihosting gratis, dan browser pengunjung langsung tersambung ke EventStreams. Setiap suntingan menambah garis baru di graf, dan akun bot ditandai oranye, baik dari flag resmi maupun dari skor GraphSAGE. Skor bot bernilai 0 sampai 1, makin besar makin mungkin bot. Ada pencarian akun, daftar halaman teramai, dan halaman analisis berisi semua hasil tadi. Perlu kami jelaskan, yang realtime adalah aliran data dan grafnya. Skor bot dihitung per snapshot karena hosting gratis tidak bisa menjalankan model. Kalau Neo4j dan model berjalan di komputer yang sama, kode scorer.py bisa menilai satu akun langsung dari subgraf dua langkah di sekitarnya. Kalau waktunya cukup, kami demo langsung.");

// 21 RPS
pres.addSection({ title: "Penutup" });
s = slide("LIGHT_A", "Penutup", two("Kesesuaian ", "RPS"), "Proyek menutup kelima CPMK Graf Sains Data");
const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: X.accent1 } } });
const cp = (t) => ({ text: t, options: { bold: true, color: C.accent1 } });
card(s, M, 2.1, 12.05, 4.5);
s.addTable([
  [hdr("CPMK | Minggu"), hdr("Materi RPS"), hdr("Wujud di proyek")],
  [cp("CPMK-1 | M1"), "Matriks graf, directed, heterogen, bipartit, homophily", "Graf Editor-Page-Wiki, matriks B, analisis heterofili"],
  [cp("CPMK-1 | M2-3"), "Centrality, random walk, community", "Degree centrality, PageRank, Louvain & Leiden"],
  [cp("CPMK-2 | M6-8"), "Basis data graf, Cypher, Neo4j-PyG", "Neo4j realtime, query Cypher, ekspor ke HeteroData"],
  [cp("CPMK-3"), "Formulasi data sebagai graf", "Data suntingan -> node, edge, bobot, fitur"],
  [cp("CPMK-4 | M9-10"), "Similarity distance, content-based", "Jaccard halaman serupa"],
  [cp("CPMK-5 | M11-16"), "Message passing, GNN, node classification", "GraphSAGE, GAT, SIGN vs MLP"],
], { x: M + 0.25, y: 2.3, w: 11.55, colW: [2.2, 4.6, 4.75], rowH: 0.58, fontSize: 13.5, color: C.text1, border: { type: "solid", pt: 0.5, color: "E3ECFB" }, fill: { color: C.background1 }, valign: "middle", objectName: "rps_table" });
s.addNotes("Kalau dicocokkan dengan RPS, proyek ini menyentuh kelima CPMK, mulai dari matriks graf sampai GNN untuk menebak label titik.");

// 22 ROADMAP
s = slide("LIGHT_B", "Penutup", two("Kesimpulan & ", "Saran"), "Jawaban atas tiga rumusan masalah");
card(s, M, 2.1, 7.0, 4.5);
icon(s, "check", M + 0.3, 2.3, 0.7);
txt(s, "Kesimpulan", { x: M + 1.15, y: 2.42, w: 4, h: 0.45, fontSize: 18, bold: true, fontFace: THEME.headFontFace });
const kes = [
  "Suntingan Wikimedia bisa disusun menjadi graf Editor-Page-Wiki di Neo4j. Grafnya sangat jarang dan bot menjadi pusat.",
  "Bot berada di posisi penting (57% dari 100 PageRank teratas), tetapi tidak membentuk kelompok sendiri.",
  "GraphSAGE rata-rata terbaik (PR-AUC 0,652 ± 0,029), sedikit di atas MLP; selisihnya belum pasti.",
  "Dua minggu kemudian hasilnya tetap (0,650). Pada akun baru turun ke ~0,32, model graf sedikit lebih tahan.",
  "Sistem berjalan lengkap dari pengambilan data sampai dashboard.",
];
txt(s, kes.map((t, k) => ({ text: `${k + 1}.  ${t}`, options: { breakLine: k < kes.length - 1 } })), { x: M + 0.35, y: 3.05, w: 6.4, h: 3.4, fontSize: 13.5, color: C.text2, paraSpaceAfter: 7 });
card(s, 7.85, 2.1, 4.85, 4.5, { fill: { color: X.accent4 }, line: { type: "none" } });
icon(s, "rocket", 8.1, 2.3, 0.7, "white");
txt(s, "Saran", { x: 8.95, y: 2.42, w: 3.5, h: 0.45, fontSize: 18, bold: true, color: C.background1, fontFace: THEME.headFontFace });
const sar = [
  "Tambah hubungan siapa membatalkan suntingan siapa (revert), dan coba GNN khusus graf heterofilik.",
  "Kumpulkan data terus-menerus beberapa minggu untuk uji temporal yang lebih kuat.",
  "Periksa akun berskor tinggi tanpa label: bisa jadi bot tanpa flag.",
  "Perbarui skor dashboard otomatis setiap hari.",
];
txt(s, sar.map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < sar.length - 1 } })), { x: 8.1, y: 3.05, w: 4.35, h: 3.4, fontSize: 13.5, color: C.background1, paraSpaceAfter: 7 });
s.addNotes("Kesimpulannya, suntingan Wikimedia bisa disusun menjadi graf di Neo4j. Bot berada di posisi penting tetapi tidak membentuk kelompok sendiri. Karena itu GraphSAGE memang terbaik, tetapi hanya sedikit di atas MLP. Dua minggu kemudian hasilnya tetap, dan pada akun baru model graf sedikit lebih tahan. Saran kami: menambah hubungan seperti revert, mengumpulkan data lebih lama, memeriksa label, dan memperbarui skor secara otomatis.");

// 23 REFERENSI
s = slide("LIGHT_C", "Penutup", two("Referensi ", "Utama"), "Daftar lengkap 20 pustaka (IEEE) ada di laporan Hasil Project");
const refs = [
  "[1] L. Zheng et al., \"The roles bots play in Wikipedia,\" Proc. ACM HCI (CSCW), 2019.",
  "[3] A. Halfaker & R. S. Geiger, \"ORES,\" Proc. ACM HCI (CSCW2), 2020.",
  "[4] S. Cresci, \"A decade of social bot detection,\" Commun. ACM, 63(10), 2020.",
  "[5] S. Feng et al., \"BotRGCN,\" ASONAM, 2021.",
  "[6] S. Feng et al., \"TwiBot-22,\" NeurIPS Datasets & Benchmarks, 2022.",
  "[7] Y. Dou et al., \"CARE-GNN,\" CIKM, 2020.",
  "[8] Z. Wu et al., \"A comprehensive survey on GNNs,\" IEEE TNNLS, 2021.",
  "[9] W. Hamilton et al., \"GraphSAGE,\" NeurIPS, 2017.",
  "[10] P. Veličković et al., \"Graph attention networks,\" ICLR, 2018.",
  "[11] F. Frasca et al., \"SIGN,\" arXiv:2004.11198, 2020.",
  "[12] J. Zhu et al., \"Beyond homophily in GNNs,\" NeurIPS, 2020.",
  "[16] S. Brin & L. Page, \"The anatomy of a large-scale hypertextual Web search engine,\" 1998.",
  "[18] V. Blondel et al., \"Fast unfolding of communities in large networks,\" J. Stat. Mech., 2008.",
];
card(s, M, 2.1, 12.05, 4.5);
icon(s, "book", M + 0.3, 2.35, 0.75);
[refs.slice(0, 7), refs.slice(7)].forEach((col, j) => txt(s, col.map((t, k) => ({ text: t, options: { breakLine: k < col.length - 1 } })), { x: M + 1.3 + j * 5.45, y: 2.4, w: 5.2, h: 4.0, fontSize: 12.5, color: C.text2, paraSpaceAfter: 6 }));
s.addNotes("Ini referensi utama yang kami pakai. Daftar lengkapnya ada di laporan.");

// 24 CLOSING
s = slide("DARK", "Penutup");
s.addText([{ text: "Terima " }, { text: "Kasih", options: { color: C.accent3 } }], { placeholder: "title" });
s.addText("Graf editor-halaman Wikimedia + GNN + Neo4j untuk deteksi bot secara realtime. Silakan bertanya.", { placeholder: "body" });
icon(s, "network", M, 0.55, 0.62, "white");
txt(s, "WikiGraph", { x: M + 0.75, y: 0.58, w: 3, h: 0.3, fontSize: 15, bold: true, color: C.background1, fontFace: THEME.headFontFace });
txt(s, "Graf untuk deteksi bot", { x: M + 0.75, y: 0.88, w: 3, h: 0.25, fontSize: 10.5, color: C.accent3 });
imgH(s, "hero_network.png", 7.3, 0.55, 4.9);
[["users", "Kelompok 11 | Kelas 2024C"], ["graduate", "S1 Sains Data | Universitas Negeri Surabaya"], ["globe", "Data: stream.wikimedia.org"]].forEach(([ic, t], i) => {
  icon(s, ic, M, 5.45 + i * 0.6, 0.48, "white");
  txt(s, t, { x: M + 0.65, y: 5.47 + i * 0.6, w: 5.5, h: 0.45, fontSize: 13, color: C.background1, valign: "middle" });
});
handTip(s, "hand_thanks.png", 9.9, 5.25, 1.3);
s.addNotes("Terima kasih. Silakan kalau ada pertanyaan, atau kami bisa lanjut ke demo.");


// LAMPIRAN A: PENGATURAN EKSPERIMEN
pres.addSection({ title: "Lampiran" });
s = slide("LIGHT_A", "Lampiran", two("Lampiran: ", "Pengaturan Eksperimen"), "Cadangan untuk tanya jawab | semua angka dari models/metrics.json");
card(s, M, 2.1, 12.05, 4.6);
s.addTable([
  [hdr("Komponen"), hdr("Pengaturan")],
  [cp("Arsitektur"), "2 lapis message passing, hidden 64 (GAT 32, 2 head), skip connection dari fitur editor; SIGN: rata-rata halaman + rata-rata dan maksimum co-editor, lalu MLP"],
  [cp("Optimisasi"), "Adam, learning rate 0,01, weight decay 0,0005, dropout 0,3, full-batch, maksimal 200 epoch"],
  [cp("Early stopping"), "PR-AUC validasi dicek tiap 5 epoch, berhenti setelah 10 cek tanpa perbaikan, bobot terbaik dipakai"],
  [cp("Kelas tidak seimbang"), "Cross-entropy berbobot, bobot bot = akar((1 - p) / p), sekitar 9,3 untuk p = 1,1%"],
  [cp("Pembagian data"), "70/15/15 berstrata, 5 seed: 33.980 latih, 7.282 validasi, 7.282 uji (83 bot di data uji)"],
  [cp("Ambang"), "Dipilih di data validasi (0,01 sampai 0,99) yang memberi F1 tertinggi; GraphSAGE 0,58"],
  [cp("Model dipakai"), "Model pembagian pertama dipakai untuk uji temporal dan dashboard"],
], { x: M + 0.25, y: 2.3, w: 11.55, colW: [2.6, 8.95], rowH: 0.52, fontSize: 12.5, color: C.text1, border: { type: "solid", pt: 0.5, color: "E3ECFB" }, fill: { color: C.background1 }, valign: "middle", objectName: "setup_table" });
s.addNotes("Slide ini cadangan kalau ditanya pengaturan pelatihan. Semua model memakai lima pembagian data yang sama. Bobot kelas memakai akar supaya bot tetap diperhatikan tanpa membuat skor menumpuk di dekat satu. Ambang dipilih di data validasi, bukan di data uji. Hiperparameter tidak kami cari secara menyeluruh, jadi ini termasuk keterbatasan.");

// LAMPIRAN B: CATATAN METODOLOGI
s = slide("LIGHT_B", "Lampiran", two("Lampiran: ", "Catatan Metodologi"), "Hal yang sering ditanyakan dan jawabannya");
[["check", "Label", ["Flag bot dari EventStreams + nama akun: Bot sebagai kata atau akhiran, BOT, atau bot sebagai kata terpisah.", "Satu aturan untuk semua akun terdaftar; nama tidak pernah jadi fitur.", "Akun IP dan akun sementara tidak diberi label."]],
 ["diagram", "Transduktif", ["Seluruh graf dipakai saat message passing, label hanya dari data latih.", "Z-score dari fitur semua node, bukan dari label.", "Uji temporal memakai normalisasi snapshot A."]],
 ["calc", "Homophily", ["Ukuran per kelas: porsi tetangga yang bot, untuk bot dan untuk manusia.", "Edge homophily biasa menyesatkan karena 99% akun manusia.", "Bot ber-degree besar muncul di lingkungan banyak manusia."]],
 ["clock", "Waktu data", ["Statistik graf: akhir snapshot A (1 Des 17.33 WIB, 80.468 editor).", "Model: database 1 Des 09.02 WIB (74.530 editor).", "Pembatasan tetangga hanya mengurangi edge, bukan node."]]].forEach(([ic, t, items], i) => {
  const x = M + (i % 2) * 6.1, y = 2.05 + Math.floor(i / 2) * 2.3;
  card(s, x, y, 5.95, 2.15);
  icon(s, ic, x + 0.25, y + 0.2, 0.6);
  txt(s, t, { x: x + 1.0, y: y + 0.27, w: 4.7, h: 0.4, fontSize: 16, bold: true, fontFace: THEME.headFontFace });
  txt(s, items.map((it, k) => ({ text: it, options: { bullet: true, breakLine: k < items.length - 1 } })), { x: x + 0.3, y: y + 0.8, w: 5.45, h: 1.3, fontSize: 12, color: C.text2, paraSpaceAfter: 3 });
});
s.addNotes("Slide ini juga cadangan. Label: flag resmi ditambah satu aturan nama yang berlaku untuk semua akun, mengikuti kebijakan bot Wikipedia. Transduktif artinya node data uji ikut dalam graf, tetapi labelnya tidak dipakai saat melatih. Homophily: kami memakai ukuran per kelas karena bot hanya satu persen. Waktu data: model dilatih saat collector masih berjalan, sehingga jumlah editornya lebih kecil daripada statistik struktur graf.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT, "slides:", idx);
})();
