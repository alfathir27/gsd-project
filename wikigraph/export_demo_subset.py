"""Ekspor potongan kecil graf (2 jam terakhir snapshot A) supaya Neo4j bisa dibuka di laptop lain.

Hasilnya CSV yang dibaca import.cypher (LOAD CSV). Setiap editor diberi label yang sama dengan
label pelatihan (bot / manusia / anonim) dan skor P(bot) GraphSAGE dari scores.json bila ada.

    uv run python export_demo_subset.py ../neo4j_demo/import
"""
import csv
import json
import os
import sys

from neo4j import GraphDatabase

import config
from features import BOT_NAME_RE

OUT = sys.argv[1]
WINDOW = 2 * 3600
os.makedirs(OUT, exist_ok=True)
scores = json.load(open("../wikigraph-web/public/data/scores.json"))["editors"]

drv = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
with drv.session() as s:
    t_end = s.run("MATCH ()-[x:EDITED]->() RETURN max(x.last) AS t").single()["t"]
    rows = s.run("""
        MATCH (e:Editor)-[x:EDITED]->(p:Page) WHERE x.last >= $t
        RETURN e.name AS editor, p.key AS page, x.count AS count, x.bytes AS bytes, x.minor AS minor,
               x.first AS first, x.last AS last""", t=t_end - WINDOW).data()
    names = sorted({r["editor"] for r in rows})
    keys = sorted({r["page"] for r in rows})
    editors = s.run("""
        UNWIND $names AS n MATCH (e:Editor {name: n})
        RETURN e.name AS name, coalesce(e.bot, false) AS bot, coalesce(e.anon, false) AS anon,
               e.n_edits AS n_edits, e.first_seen AS first_seen, e.last_seen AS last_seen""", names=names).data()
    pages = s.run("""
        UNWIND $keys AS k MATCH (p:Page {key: k})
        RETURN p.key AS key, p.title AS title, p.wiki AS wiki, p.namespace AS namespace,
               p.n_edits AS n_edits, p.url AS url""", keys=keys).data()
drv.close()


def write(name, data, cols):
    with open(os.path.join(OUT, name), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(data)


for e in editors:
    is_bot = e["bot"] or (not e["anon"] and bool(BOT_NAME_RE.search(e["name"])))
    e["label"] = "bot" if is_bot else ("anonim" if e["anon"] else "manusia")
    sc = scores.get(e["name"])
    e["p_bot"] = sc[0] if sc else ""

write("editors.csv", editors, ["name", "label", "bot", "anon", "p_bot", "n_edits", "first_seen", "last_seen"])
write("pages.csv", pages, ["key", "title", "wiki", "namespace", "n_edits", "url"])
write("edited.csv", rows, ["editor", "page", "count", "bytes", "minor", "first", "last"])
labels = {}
for e in editors:
    labels[e["label"]] = labels.get(e["label"], 0) + 1
print(f"{len(editors)} editor {labels}, {len(pages)} halaman, {len(rows)} edge EDITED, "
      f"{len({p['wiki'] for p in pages})} wiki, jendela {WINDOW // 3600} jam sampai {t_end}")
