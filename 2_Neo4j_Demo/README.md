# Neo4j demo WikiGraph (untuk laptop)

Data lengkap proyek ini sekitar 17 GB dan tersimpan di PC, jadi terlalu besar untuk dibawa. Folder ini berisi potongan kecilnya: semua suntingan pada 2 jam terakhir snapshot A (1 Desember 2026). Isinya 8.219 editor (6.285 manusia, 228 bot, 1.706 anonim), 95.156 halaman, 286 wiki, dan 97.068 garis EDITED. Bentuk grafnya sama persis dengan data lengkap, hanya ukurannya yang lebih kecil, jadi semua query di `demo_queries.cypher` tetap bisa ditunjukkan.

Isi folder:

| File | Gunanya |
|---|---|
| `jalankan_neo4j.bat` / `jalankan_neo4j.sh` | Hanya untuk cara Docker. Tidak dipakai di Neo4j Desktop |
| `docker-compose.yml` | Pengaturan Docker (Neo4j 5.26, port 7474 dan 7687) |
| `import/*.csv` + `import.cypher` | Data dalam bentuk CSV dan perintah untuk memuatnya |
| `wikigraph_demo.dump` | Database yang sudah jadi (format dump Neo4j 5.26) |
| `demo_queries.cypher` | 9 query yang siap ditunjukkan saat presentasi |

Login untuk semua cara di bawah: user `neo4j`, password `wikigraph123`.

## Mac dengan Neo4j Desktop (cara utama)

Panduan ini mengikuti Neo4j Desktop 2. Lakukan **di rumah sebelum presentasi**, karena memilih versi Neo4j butuh internet. Setelah berhasil sekali, datanya tetap tersimpan di laptop.

**Langkah 1. Siapkan file**

1. Ekstrak zip, lalu salin folder `2_Neo4j_Demo` ke laptop, misalnya ke Desktop.
2. Buka Neo4j Desktop.

**Langkah 2. Buat instance dari file dump (cara paling cepat)**

1. Klik **Create instance** (atau **Get started** kalau baru pertama kali membuka Neo4j Desktop).
2. Pilih pembuatan dari file backup atau dump, lalu pilih `wikigraph_demo.dump`.
3. Isi nama bebas, misalnya `WikiGraph Demo`. Untuk versi, versi bawaan yang paling baru tidak masalah. File dump ini sudah kami tes bisa dimuat di Neo4j 5.26 dan 2026.11.
4. Isi password `wikigraph123`, lalu klik **Create**.
5. Nyalakan instance dengan tombol **Start**. Isi dump masuk ke database `neo4j`.

Kalau pilihan "dari file" tidak muncul, buat instance kosong dulu. Matikan instance itu, buka menu **[...]**, pilih **Load database from file**, lalu pilih `wikigraph_demo.dump`. Hasilnya database baru bernama `wikigraph_demo`. Nanti di Query, ganti database ke `wikigraph_demo` lewat pilihan database di bagian atas.

**Langkah 2 cadangan. Memuat dari CSV (kalau dump gagal dimuat)**

Cara ini tidak bergantung pada versi Neo4j.

1. Buat instance kosong dengan password `wikigraph123`, lalu nyalakan.
2. Di menu **[...]** instance, pilih **Open** lalu **Instance folder**. Finder akan terbuka.
3. Masuk ke folder `import` di dalamnya, lalu salin `editors.csv`, `pages.csv`, dan `edited.csv` dari folder `import/` milik demo ini ke sana.
4. Buka Query (lihat langkah 3), tempel seluruh isi `import.cypher`, lalu jalankan. Kalau Query hanya menjalankan perintah pertama, jalankan perintahnya satu per satu (dipisah tanda titik koma).
5. Perintah terakhir menampilkan jumlah node. Hasilnya harus 8.219 Editor, 95.156 Page, dan 286 Wiki.

**Langkah 3. Membuka Query**

Di kartu instance, klik **Connect** lalu pilih **Query**. Login dengan `neo4j` / `wikigraph123` kalau diminta. Coba jalankan `MATCH (n) RETURN count(n);`. Kalau hasilnya 103.661, data sudah masuk.

## Cara lain: Docker Desktop

1. Buka Docker Desktop dan tunggu sampai statusnya "running".
2. Windows: klik dua kali `jalankan_neo4j.bat`. Mac atau Linux: buka Terminal di folder ini lalu jalankan `sh jalankan_neo4j.sh`.
3. Pertama kali, Docker mengunduh image Neo4j (sekitar 600 MB), lalu data dimuat sekitar 10 detik.
4. Buka http://localhost:7474 lalu login.

Untuk mematikan: `docker compose down` di folder ini. Datanya tetap tersimpan.

## Saat presentasi

1. Buka Neo4j Desktop, klik **Start** pada instance, lalu **Connect** dan pilih **Query**.
2. Buka `demo_queries.cypher` dengan TextEdit (klik kanan, **Open With**, **TextEdit**).
3. Salin satu query, tempel di kotak query, lalu tekan Cmd+Enter atau tombol jalankan.

Urutan yang enak ditunjukkan:

| No | Query | Yang bisa dijelaskan |
|---|---|---|
| 1 | Skema | Ada tiga jenis titik (Editor, Page, Wiki) dan dua jenis garis (EDITED, IN_WIKI) |
| 2 | Ukuran graf | Jumlah titik dan garis per jenis |
| 3 | Subgraf satu halaman | Editor manusia dan bot (TaxonBot, Xqbot) bertemu di halaman laporan vandalisme Wikipedia Jerman. Klik titik editor untuk melihat label dan skor `p_bot` dari model |
| 4 | Degree per jenis akun | Separuh bot menyunting 5 halaman atau lebih, separuh manusia hanya 1. Bot terbesar menyunting lebih dari 10 ribu halaman dalam 2 jam |
| 5 | Satu bot sebagai pusat | Bot terlihat seperti bintang dengan banyak garis |
| 6 | Halaman teramai | Halaman dengan editor berbeda terbanyak |
| 7 | Homophily | Porsi tetangga yang bot. Di potongan 2 jam ini tetangga bot berisi 16% bot dan tetangga manusia sekitar 10%, jadi arahnya berbeda dari data lengkap 2 hari (15,3% dan 19,9%) di laporan. Penyebabnya: potongan ini kecil, separuh manusia hanya menyunting 1 halaman sehingga tetangganya sedikit, dan query ini tidak memakai batas 10 editor per halaman seperti di laporan. Kesimpulan homophily di laporan memakai data lengkap |
| 8 | Jaccard | Halaman yang mirip karena disunting orang yang sama |
| 9 | Skor tinggi tanpa label bot | Akun yang skor modelnya tinggi padahal tidak berlabel bot, misalnya Hgzbot dan Alertlivebot |

Kalau ditanya kenapa datanya kecil: data lengkap 17 GB ada di PC kelompok, dan potongan ini diambil langsung dari database yang sama dengan skrip `wikigraph/export_demo_subset.py`.

## Kalau Neo4j tidak bisa jalan sama sekali

Buka dashboard (lihat `CARA_MENJALANKAN.md`), lalu masuk ke halaman **Analisis**. Di sana ada potongan graf asli dan semua angka hasil analisis. Skema graf, subgraf, dan query Cypher juga ada di slide 11, 12, dan 16 presentasi.
