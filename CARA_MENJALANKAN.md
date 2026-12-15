# WikiGraph Live: Cara Menjalankan

Kelompok 11, Kelas 2024C, Graf Sains Data.
M. Habiburrohman Al-Fathir (24031554145), Muhammad Habib Nur Aiman (24031554142),
Muhamad Fadly Syaifullah (24031554173), Anggoro Daru Prasetyo (24031554070).

## Isi folder

| Folder | Isi |
|---|---|
| `1_Dokumen/` | Laporan akhir `GSD_2024C_11.pdf` (dan .docx), slide presentasi final (.pptx dan .pdf) |
| `1_Dokumen/arsip_milestone/` | Proposal, pitch deck milestone 1, laporan progres milestone 2 |
| `2_Neo4j_Demo/` | Neo4j kecil untuk laptop (potongan 2 jam data), lihat bagian 2 |
| `2_Dashboard/` | Dashboard siap pakai, tinggal dijalankan (tidak perlu install apa pun selain Python) |
| `3_Kode/wikigraph/` | Kode Python: collector, fitur, model, analisis, evaluasi, script laporan |
| `3_Kode/wikigraph-web/` | Source code dashboard Next.js |

## 1. Menjalankan dashboard untuk demo (paling penting)

Syarat: laptop terhubung internet dan sudah ada Python 3.
Cek dengan `python --version` atau `py --version` di Command Prompt.

**Windows:** buka folder `2_Dashboard`, klik dua kali `jalankan_dashboard.bat`.

**Linux / macOS:** buka terminal di folder `2_Dashboard`, lalu jalankan `./jalankan_dashboard.sh`.

Browser akan terbuka di **http://localhost:3210**. Jendela terminal hitam harus tetap terbuka selama
presentasi; kalau ditutup, dashboard ikut berhenti. Kalau browser tidak terbuka sendiri, buka alamat
itu secara manual.

Cara manual kalau script tidak jalan: buka terminal di folder `2_Dashboard` lalu ketik

```
python -m http.server 3210 -d site
```

(di Windows bisa juga `py -m http.server 3210 -d site`).

Jangan membuka `site/index.html` dengan klik dua kali. Halaman harus dibuka lewat server lokal di atas,
karena browser memblokir pemuatan data dari file langsung.

### Yang ditampilkan dashboard

- **Live**: graf editor-halaman yang bertambah setiap ada suntingan baru di Wikimedia. Node oranye adalah
  bot, baik dari tanda resmi (flag bot) maupun dari skor model GraphSAGE. Di kanan ada daftar suntingan terbaru dengan skor
  P(bot), yaitu angka 0 sampai 1 yang makin besar makin mungkin bot. Di bawah ada grafik suntingan per menit, halaman
  yang disunting paling banyak orang, dan kolom **Cek akun**.
  Coba ketik `ClueBot NG`, `SchlurcherBot`, atau `InternetArchiveBot`.
- **Analisis**: definisi graf, statistik struktur, homophily, PageRank, komunitas Louvain/Leiden,
  perbandingan model, dan uji temporal. Isinya sama dengan laporan.
- **Tentang**: langkah pengerjaan, tim, dan keterbatasan.

### Tips saat presentasi

- Buka dashboard sekitar lima menit sebelum maju, supaya graf live sudah ramai.
- Tulisan **"Tersambung ke EventStreams"** di panel graf menandakan stream sudah masuk. Kalau setelah
  15 detik masih "Menyambungkan...", tekan F5. Wi-Fi kampus kadang memblokir koneksi stream; kalau begitu
  pakai hotspot HP.
- Tombol **Jeda graf** membekukan graf supaya mudah dijelaskan. Filter Wikipedia/Wikidata/Commons dan
  jumlah suntingan yang digambar (200/500/1000) ada di atas graf.
- Kalau internet benar-benar mati, halaman **Analisis** dan **Cek akun** tetap berfungsi karena datanya
  sudah tersimpan. Slide 24 juga berisi screenshot dashboard sebagai cadangan.

## 2. Membuka Neo4j di laptop

Data lengkap (17 GB) ada di PC, jadi yang dibawa adalah potongan 2 jam terakhir snapshot A di folder `2_Neo4j_Demo`.
Bentuknya sama, hanya lebih kecil. Panduan lengkap ada di `2_Neo4j_Demo/README.md`. Ringkasnya untuk Mac dengan
**Neo4j Desktop** (lakukan di rumah dulu, butuh internet):

1. Di Neo4j Desktop, buat instance dari file `2_Neo4j_Demo/wikigraph_demo.dump`, dengan password `wikigraph123`.
2. Klik **Start**, lalu **Connect** dan pilih **Query**.
3. Salin query dari `demo_queries.cypher`, tempel, lalu tekan Cmd+Enter.

Kalau dump gagal, ada cara cadangan lewat CSV di README tersebut. Pengguna Docker bisa memakai `jalankan_neo4j.sh` / `.bat`.

## 3. Menjalankan dashboard dari source code (opsional)

Butuh Node.js 20+ atau Bun.

```
cd 3_Kode/wikigraph-web
bun install
bun run dev
bun run build
```

`bun install` bisa diganti `npm install`. `bun run dev` membuka mode pengembangan di http://localhost:3000,
sedangkan `bun run build` membuat ulang folder `out/` (isinya sama dengan `2_Dashboard/site`).

Data dashboard ada di `public/data/` (`scores.json`, `analysis.json`, `m2.json`), hasil dari pipeline Python.

## 4. Menjalankan ulang pipeline Python (opsional, untuk menunjukkan kode)

Butuh Docker, [uv](https://docs.astral.sh/uv/), dan Python 3.12. GPU NVIDIA mempercepat pelatihan model,
tetapi tidak wajib. Database Neo4j tidak ikut di zip karena ukurannya belasan GB, jadi data perlu dikumpulkan ulang.

```
cd 3_Kode/wikigraph
docker compose up -d neo4j
uv sync
uv run python collector.py --since 48h --resume
uv run python train.py
uv run --with igraph --with leidenalg python analysis_m2.py results/m2_analysis.json
uv run python export_web.py ../wikigraph-web/public/data
```

Urutannya: menyalakan Neo4j (Neo4j Browser di http://localhost:7474, login neo4j / wikigraph123), memasang
paket Python, mengambil 48 jam terakhir lalu lanjut live (Ctrl+C untuk berhenti), melatih 4 model pada 5
pembagian data (hasilnya di `models/metrics.json`), menjalankan analisis graf, lalu menulis data dashboard.

Model hasil training (`models/*.pt`), metrik, dan semua angka di laporan sudah tersedia di
`3_Kode/wikigraph/models/` dan `3_Kode/wikigraph/results/`, jadi langkah ini tidak perlu dijalankan untuk
presentasi. Penjelasan lengkap setiap script ada di `3_Kode/wikigraph/README.md`.

### Peta kode

| File | Fungsi |
|---|---|
| `collector.py` | Membaca EventStreams dan menyimpan titik dan garis ke Neo4j, 500 suntingan sekaligus, bisa melanjutkan kalau terputus |
| `features.py` | Mengambil graf dari Neo4j, menghitung 22 ciri editor dan 13 ciri halaman, menyiapkan data untuk model |
| `models.py` | MLP, SIGN, GraphSAGE, dan GAT heterogen (PyTorch Geometric) |
| `train.py` | Melatih model pada 5 pembagian data, berhenti saat hasil tidak membaik, memilih batas skor bot |
| `analysis_m2.py` | PageRank, graf co-edit, Louvain, Leiden, homophily per wiki |
| `temporal_eval.py` | Model dari snapshot A menilai snapshot B tanpa dilatih lagi |
| `export_web.py` | Skor P(bot) dan statistik graf untuk dashboard |
| `results/make_figs.py`, `results/make_report_final.py` | Gambar dan laporan akhir dari file hasil |
| `deck_v2/deck_final.cjs` | Sumber slide presentasi final |
