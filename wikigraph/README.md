# WikiGraph Live

Deteksi akun bot pada jaringan editor-halaman Wikimedia secara realtime dengan Graph Neural Network dan Neo4j.
Kelompok 11, Kelas 2024C, Graf Sains Data.

## Alur
```
Wikimedia EventStreams (SSE, ~20 edit/detik)
        │  collector.py  (--resume melanjutkan dari event terakhir)
        ▼
Neo4j  (:Editor)-[:EDITED]->(:Page)-[:IN_WIKI]->(:Wiki)
        │  train.py        MLP vs SIGN vs GraphSAGE vs GAT, 5 split acak  -> models/
        │  analysis_m2.py  PageRank, Louvain, Leiden, homophily per wiki  -> results/m2_analysis.json
        │  temporal_eval.py  model snapshot A menilai snapshot B           -> results/m2_temporal.json
        │  export_web.py   skor + statistik untuk dashboard               -> ../wikigraph-web/public/data/
        ▼
Dashboard Next.js (../wikigraph-web), membaca EventStreams langsung dari browser
```

Label = flag `bot` Wikimedia, ditambah akun tanpa flag yang namanya jelas bot (mis. ClueBot NG). Nama akun
hanya dipakai untuk label, tidak sebagai fitur. Akun anonim (alamat IP atau akun sementara) tetap menjadi node graf, tetapi tidak dipakai untuk melatih model.
Graf model memakai batas tetangga yang sama saat training dan saat skoring: 30 halaman terbaru per editor,
10 editor terbaru per halaman (`features.CAP_*`).

## Dua snapshot
| | Neo4j | Port | Periode | Dipakai untuk |
|---|---|---|---|---|
| A | `neo4j` (`./neo4j-data`) | 7474 / 7687 | 29 Nov - 1 Des 2026 | eksplorasi, training |
| B | `neo4j-b` (`./neo4j-data-b`) | 7475 / 7688 | 12 - 14 Des 2026 | uji temporal |

EventStreams hanya menyimpan riwayat sekitar 1-2 minggu, jadi data panjang harus dikumpulkan live.

## Menjalankan ulang pipeline
```bash
docker compose up -d                                   # Neo4j A dan B (neo4j / wikigraph123)
uv sync                                                # Python 3.12, torch CUDA 12.8 (jalan juga tanpa GPU)

# kumpulkan data (contoh ke snapshot B); --resume melanjutkan dari cursor yang tersimpan
NEO4J_URI=bolt://localhost:7688 uv run python collector.py --since 2026-12-12T00:00:00Z --resume

uv run python train.py                                 # snapshot A -> models/*.pt, models/metrics.json
uv run --with igraph --with leidenalg python analysis_m2.py results/m2_analysis.json
uv run python temporal_eval.py results/m2_temporal.json    # butuh Neo4j A dan B menyala
uv run python export_web.py                            # data dashboard
uv run --with matplotlib python results/make_figs.py   # gambar laporan
uv run --with python-docx python results/make_report_final.py ../GSD_2024C_11.docx
```
Jangan menjalankan `--since` dua kali pada database yang sama tanpa `--resume`, karena suntingan akan
terhitung dua kali.

## Hasil (snapshot A, rata-rata ± simpangan baku dari 5 pembagian data acak)

PR-AUC menilai seberapa baik model menemukan bot tanpa banyak salah tuduh (menebak asal sekitar 0,01, sempurna 1).
ROC-AUC adalah peluang bot diberi skor lebih tinggi daripada manusia (0,5 sama dengan menebak asal). "Manusia aktif"
artinya akun manusia dengan lebih dari 200 suntingan.

| Model | PR-AUC | ROC-AUC | F1 | Manusia aktif salah ditebak bot |
|---|---|---|---|---|
| MLP (tanpa graf) | 0,635 ± 0,050 | 0,949 | 0,621 | 5,1% |
| SIGN | 0,637 ± 0,035 | 0,953 | 0,633 | 5,2% |
| **GraphSAGE** | **0,652 ± 0,029** | **0,957** | **0,645** | 6,4% |
| GAT (hidden 32) | 0,575 ± 0,038 | 0,949 | 0,567 | 4,1% |

Uji temporal, yaitu model dari snapshot A dipakai menilai snapshot B tanpa dilatih lagi: PR-AUC GraphSAGE 0,650 pada semua akun dan 0,323 pada
23.780 akun baru (75 bot). Pencarian komunitas (kelompok editor yang saling terhubung rapat) dengan Louvain mendapat modularity 0,804 dan Leiden 0,808, tetapi tidak ada komunitas yang mayoritas bot.

`app.py` (Streamlit) adalah dashboard versi awal dan tidak dipakai lagi.
