import sys; sys.path.insert(0, ".")
import networkx as nx, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from neo4j import GraphDatabase
import config
from features import BOT_NAME_RE
OUT = sys.argv[1]
CENTER = "enwiki|Macy's Thanksgiving Day Parade"
d = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
with d.session() as s:
    rows = s.run("""
      MATCH (p:Page {key:$k})<-[x:EDITED]-(e:Editor)
      OPTIONAL MATCH (e)-[y:EDITED]->(o:Page) WHERE o <> p
      WITH p, e, x, o, y ORDER BY y.last DESC
      WITH p, e, x, collect(o)[..3] AS others
      RETURN e.name AS name, e.bot AS bot, e.anon AS anon, x.count AS cnt,
             [o IN others | o.key] AS others""", k=CENTER).data()
G = nx.Graph()
G.add_node(CENTER, kind="page_center")
G.add_node("enwiki", kind="wiki"); G.add_edge(CENTER, "enwiki", kind="in_wiki")
for r in rows:
    isbot = bool(r["bot"]) or (not r["anon"] and bool(BOT_NAME_RE.search(r["name"])))
    kind = "bot" if isbot else ("anon" if r["anon"] else "human")
    G.add_node(r["name"], kind=kind)
    G.add_edge(r["name"], CENTER, kind="edited", w=r["cnt"])
    for o in r["others"]:
        G.add_node(o, kind="page") if o not in G else None
        G.add_edge(r["name"], o, kind="edited", w=1)
col = {"bot": "#E4572E", "human": "#2E86AB", "anon": "#9AA5B1", "page": "#F2B134", "page_center": "#F2B134", "wiki": "#3BB273"}
size = {"bot": 520, "human": 520, "anon": 380, "page": 170, "page_center": 1300, "wiki": 900}
shape = {"bot": "o", "human": "o", "anon": "o", "page": "s", "page_center": "s", "wiki": "D"}
pos = nx.spring_layout(G, seed=7, k=0.55, iterations=300)
cx, cy = pos[CENTER]
pos["enwiki"] = (cx + 0.13, cy + 0.27)
fig, ax = plt.subplots(figsize=(10, 7.2), dpi=200)
nx.draw_networkx_edges(G, pos, ax=ax, edge_color="#B8C0CC", width=[1.0 + 0.4 * min(G[u][v].get("w", 1), 6) for u, v in G.edges()])
for k in col:
    nodes = [n for n, a in G.nodes(data=True) if a["kind"] == k]
    nx.draw_networkx_nodes(G, pos, nodelist=nodes, node_color=col[k], node_size=size[k], node_shape=shape[k], ax=ax,
                           edgecolors="white", linewidths=1.2)
labels, letter = {}, iter("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
for n, a in G.nodes(data=True):
    if a["kind"] == "bot":
        labels[n] = n
    elif a["kind"] == "human":
        labels[n] = "Editor " + next(letter)   # human usernames anonymised
for n, t in labels.items():
    x, y = pos[n]
    ax.text(x, y + 0.075, t, ha="center", va="bottom", fontsize=9, color="#1B1F2A")
ax.text(cx, cy - 0.12, "Halaman: Macy's Thanksgiving Day Parade", ha="center", va="top", fontsize=10.5, fontweight="bold", color="#1B1F2A", bbox=dict(facecolor="white", edgecolor="none", pad=2))
ex, ey = pos["enwiki"]
ax.text(ex, ey + 0.09, "Wiki: enwiki", ha="center", va="bottom", fontsize=10, fontweight="bold", color="#1B1F2A", bbox=dict(facecolor="white", edgecolor="none", pad=2))
ax.axis("off"); plt.tight_layout(); plt.savefig(OUT, transparent=True); print("nodes", G.number_of_nodes(), "edges", G.number_of_edges())
