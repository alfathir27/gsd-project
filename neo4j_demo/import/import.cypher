// Memuat graf demo WikiGraph (2 jam terakhir snapshot A) dari file CSV di folder import Neo4j.
// Jalankan semuanya sekaligus: cypher-shell -u neo4j -p <password> -f import.cypher
// atau tempel ke Neo4j Browser (aktifkan "Enable multi statement query editor" di pengaturan).

CREATE CONSTRAINT editor_name IF NOT EXISTS FOR (e:Editor) REQUIRE e.name IS UNIQUE;
CREATE CONSTRAINT page_key IF NOT EXISTS FOR (p:Page) REQUIRE p.key IS UNIQUE;
CREATE CONSTRAINT wiki_name IF NOT EXISTS FOR (w:Wiki) REQUIRE w.name IS UNIQUE;

// 1. Editor: akun yang menyunting. label = bot / manusia / anonim, p_bot = skor bot dari model GraphSAGE
LOAD CSV WITH HEADERS FROM 'file:///editors.csv' AS r
CREATE (:Editor {name: r.name, label: r.label, bot: r.bot = 'True', anon: r.anon = 'True',
                 p_bot: toFloat(r.p_bot), n_edits: toInteger(r.n_edits),
                 first_seen: toInteger(r.first_seen), last_seen: toInteger(r.last_seen)});

// 2. Halaman, sekaligus wiki tempat halaman itu berada
LOAD CSV WITH HEADERS FROM 'file:///pages.csv' AS r
CREATE (p:Page {key: r.key, title: r.title, wiki: r.wiki, namespace: toInteger(r.namespace),
                n_edits: toInteger(r.n_edits), url: r.url})
MERGE (w:Wiki {name: r.wiki})
CREATE (p)-[:IN_WIKI]->(w);

// 3. Edge EDITED: siapa menyunting halaman apa, berapa kali, dan kapan
LOAD CSV WITH HEADERS FROM 'file:///edited.csv' AS r
MATCH (e:Editor {name: r.editor}), (p:Page {key: r.page})
CREATE (e)-[:EDITED {count: toInteger(r.count), bytes: toInteger(r.bytes), minor: toInteger(r.minor),
                     first: toInteger(r.first), last: toInteger(r.last)}]->(p);

MATCH (n) RETURN labels(n)[0] AS jenis_node, count(*) AS jumlah ORDER BY jumlah DESC;
