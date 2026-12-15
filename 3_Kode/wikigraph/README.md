# WikiGraph Live

Deteksi akun bot pada jaringan editor-halaman Wikimedia dengan Graph Neural Network dan Neo4j.
Kelompok 11, Kelas 2024C, Graf Sains Data.

## Alur

```mermaid
flowchart TD
    A["Wikimedia EventStreams<br/>(SSE, sekitar 20 edit/detik)"] -->|collector.py| B["Neo4j<br/>(:Editor)-[:EDITED]->(:Page)-[:IN_WIKI]->(:Wiki)"]
    B -->|train.py| C["models/<br/>MLP, SIGN, GraphSAGE, GAT, 5 split acak"]
    B -->|analysis_m2.py| D["results/m2_analysis.json<br/>PageRank, Louvain, Leiden, homophily per wiki"]
    C -->|temporal_eval.py| E["results/m2_temporal.json<br/>model snapshot A menilai snapshot B"]
    C -->|export_web.py| F["../wikigraph-web/public/data/<br/>skor P(bot) dan statistik graf"]
    F --> G["Dashboard Next.js<br/>membaca EventStreams langsung dari browser"]
```

`collector.py --resume` melanjutkan dari event terakhir yang tersimpan, jadi aman dijalankan ulang setelah mati.

Label = flag `bot` Wikimedia, ditambah akun terdaftar tanpa flag yang namanya memuat "Bot" sebagai kata utuh
atau akhiran (mis. ClueBot NG), "BOT", atau "bot" sebagai kata terpisah (regex `BOT_NAME_RE` di `features.py`), sesuai kebijakan bot Wikipedia yang meminta nama akun bot memuat kata bot.
Nama akun hanya dipakai untuk label, tidak sebagai fitur. Akun anonim (alamat IP atau akun sementara) tetap
menjadi node graf, tetapi tidak diberi label dan tidak dipakai untuk melatih atau menilai model.

Graf model memakai batas tetangga yang sama saat training dan saat skoring: 30 halaman terbaru per editor,
10 editor terbaru per halaman (`features.CAP_*`). Batas ini hanya mengurangi edge untuk message passing,
semua node tetap ada.

## Dua snapshot

| | Neo4j | Port | Periode | Dipakai untuk |
|---|---|---|---|---|
| A | `neo4j` (`./neo4j-data`) | 7474 / 7687 | 29 Nov - 1 Des 2026 | eksplorasi, training |
| B | `neo4j-b` (`./neo4j-data-b`) | 7475 / 7688 | 12 - 14 Des 2026 | uji temporal |

Model dilatih pada keadaan snapshot A tanggal 1 Des 2026 pukul 09.02 WIB (74.530 editor, 48.544 akun
terdaftar, 555 bot). Statistik struktur graf di laporan dihitung di akhir snapshot A, 1 Des 2026 pukul
17.33 WIB (80.468 editor). Selisihnya berasal dari waktu pengambilan, karena collector masih berjalan.

Dari percobaan kami, EventStreams hanya menyediakan riwayat sekitar 1-2 minggu, jadi data panjang harus
dikumpulkan live.

## Menjalankan ulang pipeline

```bash
# Neo4j A dan B (login neo4j / wikigraph123)
docker compose up -d

# Python 3.12, torch CUDA 12.8 (jalan juga tanpa GPU)
uv sync

# kumpulkan data, contoh ke snapshot B
NEO4J_URI=bolt://localhost:7688 uv run python collector.py --since 2026-12-12T00:00:00Z --resume

# training (snapshot A) -> models/*.pt dan models/metrics.json
uv run python train.py

uv run --with igraph --with leidenalg python analysis_m2.py results/m2_analysis.json

# uji temporal, butuh Neo4j A dan B menyala
uv run python temporal_eval.py results/m2_temporal.json

# data dashboard
uv run python export_web.py ../wikigraph-web/public/data

# gambar dan laporan
uv run --with matplotlib python results/make_figs.py
uv run --with python-docx python results/make_report_final.py ../../1_Dokumen/GSD_2024C_11.docx
```

Jangan menjalankan `--since` dua kali pada database yang sama tanpa `--resume`, karena suntingan akan
terhitung dua kali.

## Pengaturan training

| Komponen | Nilai |
|---|---|
| Lapisan GNN | 2, hidden 64 (GAT: 32 dengan 2 head) |
| Optimizer | Adam, lr 0,01, weight decay 0,0005, dropout 0,3, full-batch |
| Early stopping | cek PR-AUC validasi tiap 5 epoch, berhenti setelah 10 cek tanpa perbaikan, maks. 200 epoch |
| Bobot kelas bot | akar((1 - p) / p), sekitar 9,3 |
| Split | 70/15/15 berstrata, seed 42 sampai 46 |
| Ambang | F1 tertinggi di data validasi, dicari dari 0,01 sampai 0,99 |
| Model yang dipakai | model split 0 (uji temporal dan dashboard) |

## Hasil

Snapshot A, rata-rata dan simpangan baku (sd) dari 5 pembagian data acak.

PR-AUC menilai seberapa baik model menemukan bot tanpa banyak salah tuduh (menebak asal sekitar 0,01, sempurna 1).
ROC-AUC adalah peluang bot diberi skor lebih tinggi daripada manusia (0,5 sama dengan menebak asal). "Manusia aktif"
artinya akun manusia dengan lebih dari 200 suntingan.

| Model | PR-AUC (sd) | ROC-AUC | F1 | Manusia aktif salah ditebak bot | Menang per split |
|---|---|---|---|---|---|
| MLP (tanpa graf) | 0,635 (0,050) | 0,949 | 0,621 | 5,1% | 2/5 |
| SIGN | 0,637 (0,035) | 0,953 | 0,633 | 5,2% | 1/5 |
| **GraphSAGE** | **0,652 (0,029)** | **0,957** | **0,645** | 6,4% | 2/5 |
| GAT (hidden 32) | 0,575 (0,038) | 0,949 | 0,567 | 4,1% | 0/5 |

Selisih GraphSAGE dan MLP lebih kecil dari simpangan baku, jadi keunggulan GraphSAGE belum bisa disebut pasti.

Uji temporal, yaitu model dari snapshot A dipakai menilai snapshot B tanpa dilatih lagi: PR-AUC GraphSAGE 0,650 pada
semua akun dan 0,323 pada 23.780 akun baru (75 bot). Pencarian komunitas dengan Louvain mendapat modularity 0,804 dan
Leiden 0,808, tetapi tidak ada komunitas yang mayoritas bot.

`app.py` (Streamlit) adalah dashboard versi awal dan tidak dipakai lagi. `scorer.py` masih bisa dipakai untuk menilai
satu akun langsung dari Neo4j (subgraf 2 langkah dengan batas tetangga yang sama).
