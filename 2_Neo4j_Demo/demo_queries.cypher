// Query demo WikiGraph untuk Neo4j Browser.
// Salin satu query (dari baris komentar sampai titik koma), tempel ke kotak query, lalu tekan Ctrl+Enter.
// Data: suntingan 2 jam terakhir snapshot A (1 Desember 2026), 8.219 editor, 95.156 halaman, 286 wiki.

// 1. Bentuk grafnya: tiga jenis node (Editor, Page, Wiki) dan dua jenis edge (EDITED, IN_WIKI)
CALL db.schema.visualization();

// 2. Ukuran graf: jumlah node per jenis dan jumlah edge per jenis
MATCH (n) RETURN labels(n)[0] AS jenis_node, count(*) AS jumlah
UNION ALL
MATCH ()-[r]->() RETURN type(r) AS jenis_node, count(*) AS jumlah;

// 3. Contoh subgraf: semua editor yang menyunting satu halaman, plus wikinya.
//    Klik node editor untuk melihat label (bot / manusia / anonim) dan skor p_bot dari model.
MATCH (e:Editor)-[r:EDITED]->(p:Page {key: 'dewiki|Wikipedia:Vandalismusmeldung'})-[w:IN_WIKI]->(wiki)
RETURN e, r, p, w, wiki;

// 4. Degree editor = berapa halaman berbeda yang ia sunting.
//    Bot menyunting jauh lebih banyak halaman daripada manusia.
MATCH (e:Editor)-[:EDITED]->(p:Page)
WITH e, count(p) AS degree
RETURN e.label AS jenis_akun, count(*) AS jumlah_akun,
       percentileDisc(degree, 0.5) AS median_degree, max(degree) AS degree_terbesar
ORDER BY median_degree DESC;

// 5. Satu bot dan sebagian halaman yang ia sunting (bot terlihat sebagai pusat bintang)
MATCH (e:Editor {label: 'bot'})-[r:EDITED]->(p:Page)
WITH e, count(p) AS degree ORDER BY degree DESC LIMIT 1
MATCH (e)-[r:EDITED]->(p:Page)
RETURN e, r, p LIMIT 60;

// 6. Halaman paling ramai (degree centrality halaman = jumlah editor berbeda)
MATCH (e:Editor)-[:EDITED]->(p:Page)
RETURN p.wiki AS wiki, p.title AS halaman, count(e) AS jumlah_editor,
       sum(CASE WHEN e.label = 'bot' THEN 1 ELSE 0 END) AS jumlah_bot
ORDER BY jumlah_editor DESC LIMIT 10;

// 7. Homophily: rata-rata porsi tetangga yang bot. Tetangga = editor lain yang menyunting halaman yang sama.
//    Di potongan 2 jam ini: bot 16%, manusia sekitar 10%, sementara porsi bot di semua akun hanya sekitar 3%.
//    Pada data penuh 2 hari (laporan, batas 10 editor per halaman) angkanya 15,3% (bot) dan 19,9% (manusia).
//    Potongan kecil ini belum cukup untuk menyimpulkan homophily, kesimpulan di laporan memakai data penuh.
MATCH (a:Editor)-[:EDITED]->(:Page)<-[:EDITED]-(b:Editor)
WHERE a <> b AND a.label <> 'anonim'
WITH a, collect(DISTINCT b) AS tetangga
WITH a, size(tetangga) AS n, size([x IN tetangga WHERE x.label = 'bot']) AS n_bot
RETURN a.label AS jenis_akun, count(*) AS akun_punya_tetangga,
       round(100.0 * avg(1.0 * n_bot / n), 1) AS persen_tetangga_bot;

// 8. Halaman serupa (Jaccard): dua halaman mirip bila banyak editornya sama.
//    Jaccard = editor yang sama di kedua halaman / editor gabungan kedua halaman.
MATCH (p:Page {key: 'dewiki|Wikipedia:Vandalismusmeldung'})<-[:EDITED]-(e:Editor)-[:EDITED]->(o:Page)
WITH p, o, count(DISTINCT e) AS sama
WITH o, sama, COUNT { (:Editor)-[:EDITED]->(p) } AS a, COUNT { (:Editor)-[:EDITED]->(o) } AS b
RETURN o.title AS halaman_serupa, sama AS editor_sama, round(1.0 * sama / (a + b - sama), 3) AS jaccard
ORDER BY jaccard DESC, sama DESC LIMIT 10;

// 9. Akun yang dinilai bot oleh model padahal tidak punya flag maupun nama bot.
//    Ambang keputusan model 0,58. Ada yang jelas bot tapi lolos dari aturan label, misalnya Hgzbot dan Alertlivebot.
//    Sisanya manusia yang sangat aktif, yaitu kasus salah deteksi yang dibahas di laporan.
MATCH (e:Editor {label: 'manusia'}) WHERE e.p_bot >= 0.58
RETURN e.name AS akun, e.p_bot AS skor_bot, e.n_edits AS suntingan_2_hari
ORDER BY skor_bot DESC LIMIT 10;
