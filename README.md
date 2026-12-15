# WikiGraph Live

Deteksi akun bot pada jaringan editor-halaman Wikimedia dengan Graph Neural Network heterogen dan Neo4j.
Proyek mata kuliah Graf Sains Data, Kelompok 11, Kelas 2024C, S1 Sains Data Universitas Negeri Surabaya.

- M. Habiburrohman Al-Fathir (24031554145)
- Muhammad Habib Nur Aiman (24031554142)
- Muhamad Fadly Syaifullah (24031554173)
- Anggoro Daru Prasetyo (24031554070)

## Ringkasan

Suntingan dari Wikimedia EventStreams disimpan di Neo4j sebagai graf heterogen:

```mermaid
flowchart LR
    E[Editor] -- EDITED --> P[Page]
    P -- IN_WIKI --> W[Wiki]
```

Empat model (MLP, SIGN, GraphSAGE, GAT) dilatih untuk menebak apakah sebuah akun terdaftar adalah bot.
GraphSAGE mendapat PR-AUC rata-rata tertinggi (0,652 +/- 0,029 dari lima pembagian data), sedikit di atas
MLP yang tidak melihat graf (0,635 +/- 0,050). Analisis homophily, PageRank, dan komunitas (Louvain, Leiden)
menunjukkan grafnya heterofilik: bot tidak berkumpul dengan sesama bot. Hasil lengkap ada di laporan.

## Isi repo

| Folder | Isi |
|---|---|
| `1_Dokumen/` | Laporan akhir dan slide presentasi final (docx/pptx dan pdf), arsip milestone 1 dan 2 |
| `2_Dashboard/` | Dashboard yang sudah di-build, bisa langsung dijalankan dengan Python |
| `2_Neo4j_Demo/` | Panduan dan query untuk Neo4j demo (potongan 2 jam data) |
| `3_Kode/wikigraph/` | Kode Python: collector, fitur, model, analisis, uji temporal, pembuat laporan dan slide |
| `3_Kode/wikigraph-web/` | Source code dashboard Next.js |

Cara menjalankan semuanya ada di [CARA_MENJALANKAN.md](CARA_MENJALANKAN.md). Dashboard bisa dicoba cepat:

```
cd 2_Dashboard
python -m http.server 3210 -d site
```

lalu buka http://localhost:3210.

File data demo Neo4j (`2_Neo4j_Demo/wikigraph_demo.dump` dan `2_Neo4j_Demo/import/*.csv`, sekitar 50 MB)
tidak disimpan di repo ini. File itu dibuat dari database lengkap dengan `3_Kode/wikigraph/export_demo_subset.py`
dan disertakan di berkas zip pengumpulan.
