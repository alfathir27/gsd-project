# WikiGraph Live

Deteksi akun bot pada jaringan editor–halaman Wikimedia secara realtime dengan Graph Neural Network dan Neo4j.

## Alur
```
Wikimedia EventStreams (SSE, ~20 edit/detik)
        │  collector.py
        ▼
Neo4j  (:Editor)-[:EDITED]->(:Page)-[:IN_WIKI]->(:Wiki)
        │  train.py  (PyTorch Geometric: MLP vs SIGN vs GraphSAGE vs GAT, 5 split acak)
        ▼
models/*.pt  ──►  app.py (Streamlit): live feed + prediksi bot, cek akun, trending, halaman serupa, evaluasi
```

**Label** = flag `bot` Wikimedia pada suntingan, ditambah akun terdaftar tanpa flag yang namanya jelas bot
(mis. ClueBot NG, yang sengaja mengedit tanpa flag). Nama akun hanya dipakai untuk membersihkan label,
**tidak** sebagai fitur. Akun anonim (IP) dan akun sementara (`~...`) tetap menjadi node graf tetapi tidak
ikut dilatih/dievaluasi (pasti manusia).

**Graf yang dilihat model** (sama persis saat training dan saat skoring di web): editor mengagregasi
30 halaman yang paling baru ia sunting; halaman mengagregasi 10 editor terbarunya (`features.CAP_*`).

## Menjalankan
```bash
docker compose up -d                       # Neo4j di http://localhost:7474 (neo4j / wikigraph123)
uv sync                                    # Python 3.12, torch CUDA 12.8 (jalan juga tanpa GPU)
setsid nohup uv run python collector.py --since 48h > logs/collector.log 2>&1 &   # backfill 48 jam lalu live
uv run python train.py                     # 4 model x 5 split -> models/metrics.json
uv run streamlit run app.py                # web di http://localhost:8501
```
Collector cukup dijalankan sekali dengan `--since`; bila dimatikan lalu dijalankan lagi tanpa `--since`,
data lama tetap ada dan ia lanjut dari stream live. Jangan jalankan ulang `--since` pada database yang sama
(suntingan terhitung dua kali). Mengulang dari nol: `docker compose down`, hapus `neo4j-data/`, `up -d`.

## Fitur
Editor (22): log jumlah edit/halaman/wiki, halaman per edit, proporsi halaman baru, edit minor, komentar
kosong, namespace non-artikel, rata-rata dan simpangan |Δbyte|, rata-rata panjang komentar, laju edit per
jam, rata-rata jeda dan koefisien variasi jeda antar-edit, proporsi jeda ≤5 detik, proporsi edit via alat
batch (QuickStatements, AWB, Twinkle, …), hashtag, ringkasan otomatis, entropi jam aktif, proporsi jam aktif,
indikator anonim.
Halaman (13): log jumlah edit dan editor, proporsi editor anonim, jenis wiki, kelompok namespace (one-hot).

## Hasil (data 48 jam: 74 rb editor, 2,4 jt halaman, 2,5 jt edge; 555 bot dari 48 rb akun terdaftar)
| Model | PR-AUC | ROC-AUC | F1 | FP manusia aktif |
|---|---|---|---|---|
| MLP (tanpa graf) | 0,635 ± 0,050 | 0,949 | 0,621 | 5,1% |
| SIGN | 0,637 ± 0,035 | 0,953 | 0,633 | 5,2% |
| **GraphSAGE** | **0,652 ± 0,029** | **0,957** | **0,645** | 6,4% |
| GAT (hidden 32) | 0,575 ± 0,038 | 0,949 | 0,567 | 4,1% |

Rata-rata ± simpangan baku atas 5 split acak terstratifikasi 70/15/15. Lihat `models/metrics.json`.
