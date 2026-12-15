# WikiGraph Live (dashboard)

Dashboard Next.js untuk proyek Graf Sains Data. Situsnya statis penuh, jadi bisa dihosting gratis di Cloudflare Pages.

- Halaman **Live** membaca Wikimedia EventStreams langsung dari browser (tanpa server) dan membangun graf editor-halaman secara bergulir.
- Skor P(bot) diambil dari `public/data/scores.json`, hasil model GraphSAGE yang dijalankan di laptop.
- Halaman **Analisis graf** memakai `public/data/analysis.json` (statistik graf dan metrik model).

## Menjalankan lokal

```bash
bun install
bun run dev
```

Halaman terbuka di http://localhost:3000.

## Memperbarui snapshot data

Butuh Neo4j dan proyek `../wikigraph` yang sedang berjalan.

```bash
bun run data
```

Perintah ini menulis ulang `public/data/scores.json` dan `analysis.json`.

## Deploy ke Cloudflare Pages

```bash
bunx wrangler@4 login
bun run deploy
```

Login cukup sekali (membuka browser). `deploy` membangun situs lalu mengunggah folder `out/` ke proyek Pages "wikigraph".

Setelah deploy pertama, pasang domain sendiri lewat dashboard Cloudflare:
Workers & Pages, proyek `wikigraph`, Custom domains, lalu tambahkan misalnya `wikigraph.domainkamu.com`.
Karena domain sudah ada di Cloudflare, DNS dan HTTPS diatur otomatis.
