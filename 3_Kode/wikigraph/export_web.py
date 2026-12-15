"""Export a static data snapshot for the Next.js dashboard (wikigraph-web/public/data).

  scores.json    GraphSAGE P(bot) for every registered editor in the graph
  analysis.json  graph statistics, model metrics and a small real subgraph

Usage:  uv run python export_web.py ../wikigraph-web/public/data
"""
import json
import re
import os
import sys
import time

import numpy as np
import scipy.sparse as sp
import torch
import torch.nn.functional as F
from neo4j import GraphDatabase
from scipy.sparse.csgraph import connected_components

import config
from features import BOT_NAME_RE, bot_label, build_hetero, cap_edges, load_full_graph
from scorer import Scorer

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
t0 = time.time()

scorer = Scorer("sage")
driver = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
with driver.session() as s:
    E, P, X = load_full_graph(s)
    wikis = s.run("MATCH (w:Wiki) RETURN count(w) AS n").single()["n"]
    minutes = s.run("MATCH (m:Minute) RETURN min(m.t) AS t0, max(m.t) AS t1, sum(m.n) AS n").single()
print(f"loaded {len(E)} editors, {len(P)} pages, {len(X)} edges in {time.time() - t0:.0f}s")

# scores (same capped graph as training)
e2p, p2e = cap_edges(X)
data, _ = build_hetero(E, P, e2p, p2e, scaler=scorer.scaler)
scorer._ensure_loaded(data)
with torch.no_grad():
    prob = F.softmax(scorer.model(data.x_dict, data.edge_index_dict), -1)[:, 1].numpy()
flag = E["bot"].astype(bool).to_numpy()
name_bot = (E["name"].str.contains(BOT_NAME_RE) & ~E["anon"].astype(bool)).to_numpy()
deg = X.groupby("name").size()
wk = X.assign(w=X["key"].str.split("|").str[0]).groupby("name")["w"].nunique()
editors = {}
for i, r in enumerate(E.itertuples()):
    if r.anon:
        continue
    # label code: 0 = human, 1 = Wikimedia flag, 2 = bot by username
    label = 1 if flag[i] else (2 if name_bot[i] else 0)
    editors[r.name] = [round(float(prob[i]), 3), label, int(r.n_edits), int(deg.get(r.name, 0)), int(wk.get(r.name, 0))]
scores = {"generated_at": int(time.time()), "model": "GraphSAGE", "threshold": scorer.threshold, "editors": editors}
with open(os.path.join(OUT, "scores.json"), "w") as f:
    json.dump(scores, f, separators=(",", ":"), ensure_ascii=False)
print(f"scores.json: {len(editors)} editors")

# graph statistics
E["y"] = bot_label(E).astype(int)
ei = {n: i for i, n in enumerate(E["name"])}
pi = {k: i for i, k in enumerate(P["key"])}
r = X["name"].map(ei).to_numpy(); c = X["key"].map(pi).to_numpy()
B = sp.csr_matrix((np.ones(len(r)), (r, c)), shape=(len(E), len(P)))
de, dp = np.asarray(B.sum(1)).ravel(), np.asarray(B.sum(0)).ravel()
reg = ~E["anon"].astype(bool).to_numpy(); y = E["y"].to_numpy()
A = sp.bmat([[None, B], [B.T, None]]).tocsr()
ncc, lab = connected_components(A, directed=False)
bins = [1, 2, 6, 21, 101, 1001, 10 ** 9]; labels = ["1", "2-5", "6-20", "21-100", "101-1k", ">1k"]
hist = lambda m: (np.histogram(de[m], bins=bins)[0] / max(m.sum(), 1) * 100).round(1).tolist()

r2 = e2p["name"].map(ei).to_numpy(); c2 = e2p["key"].map(pi).to_numpy()
Bc = sp.csr_matrix((np.ones(len(r2)), (r2, c2)), shape=(len(E), len(P)))
Cm = (Bc @ Bc.T).tocsr(); Cm.setdiag(0); Cm.eliminate_zeros(); Cm = (Cm[reg][:, reg] > 0).astype(float)
yr = y[reg]; nb = np.asarray(Cm.sum(1)).ravel()
frac = (Cm @ yr) / np.maximum(nb, 1)
metrics = json.load(open(os.path.join(config.MODEL_DIR, "metrics.json")))
top = np.argsort(-dp)[:10]
analysis = {
    "generated_at": int(time.time()),
    "window": {"from": int(minutes["t0"]), "to": int(minutes["t1"]), "edits": int(minutes["n"])},
    "counts": {"editors": int(len(E)), "pages": int(len(P)), "wikis": int(wikis), "edges": int(B.nnz),
               "registered": int(reg.sum()), "bots": int(y[reg].sum())},
    "density": float(B.nnz / (len(E) * len(P))),
    "pages_deg1": float((dp == 1).mean()),
    "components": int(ncc), "giant": float(np.bincount(lab).max() / A.shape[0]),
    "median_degree": {"bot": float(np.median(de[reg & (y == 1)])), "human": float(np.median(de[reg & (y == 0)]))},
    "degree_hist": {"labels": labels, "bot": hist(reg & (y == 1)), "human": hist(reg & (y == 0))},
    "homophily": {"bot": float(frac[(yr == 1) & (nb > 0)].mean()), "human": float(frac[(yr == 0) & (nb > 0)].mean()),
                  "base": float(yr.mean())},
    "top_pages": [{"key": P["key"].iloc[i], "degree": int(dp[i])} for i in top],
    "models": {k: {m: v[m] for m in v if m.endswith("_mean") or m.endswith("_std")} for k, v in metrics["models"].items()},
    "model_data": metrics["dataset"],
}

# a small real subgraph (human names anonymised)
CENTER = "enwiki|Macy's Thanksgiving Day Parade"
with driver.session() as s:
    rows = s.run("""
      MATCH (p:Page {key:$k})<-[x:EDITED]-(e:Editor)
      OPTIONAL MATCH (e)-[y:EDITED]->(o:Page) WHERE o <> p
      WITH p, e, o, y ORDER BY y.last DESC
      WITH p, e, collect(o)[..3] AS others
      RETURN e.name AS name, e.bot AS bot, e.anon AS anon, [o IN others | o.key] AS others""", k=CENTER).data()
driver.close()
nodes = {CENTER: {"id": CENTER, "kind": "page", "label": "Macy's Thanksgiving Day Parade", "center": True},
         "wiki:enwiki": {"id": "wiki:enwiki", "kind": "wiki", "label": "enwiki"}}
links = [{"source": CENTER, "target": "wiki:enwiki", "kind": "in_wiki"}]
letters = iter("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
# User pages carry a username in their title, which would undo the editor anonymisation.
USER_NS = re.compile(r"^(User|User talk|Pengguna|Pembicaraan Pengguna|Benutzer(in)?|Benutzer(in)? Diskussion|Utilisat(eur|rice)|Discussion utilisat(eur|rice)|Usuari[oa]|Usuari[oa] (discusión|Discussão)|Utente|Discussioni utente|Gebruiker|Overleg gebruiker|Użytkownik|Dyskusja użytkownika|Kullanıcı|Kullanıcı mesaj|Usuário|Utilizador|Участник|Участница|Обсуждение участника|Обсуждение участницы|利用者|利用者‐会話|用户|用户讨论|使用者|使用者討論)(/|:)", re.I)
masked = iter(range(10 ** 6))


def page_node(key):
    title = key.split("|", 1)[1]
    if USER_NS.match(title):
        return {"id": f"u{next(masked)}", "kind": "page", "label": "Halaman pengguna"}
    return {"id": key, "kind": "page", "label": title}


for i, row in enumerate(rows):
    is_bot = bool(row["bot"]) or (not row["anon"] and bool(BOT_NAME_RE.search(row["name"])))
    kind = "bot" if is_bot else ("anon" if row["anon"] else "human")
    nid = f"e{i}"
    label = row["name"] if kind == "bot" else ("Anonim" if kind == "anon" else "Editor " + next(letters))
    nodes[nid] = {"id": nid, "kind": kind, "label": label}
    links.append({"source": nid, "target": CENTER, "kind": "edited"})
    for o in row["others"]:
        node = nodes.get(o) or page_node(o)
        nodes.setdefault(o, node)
        links.append({"source": nid, "target": node["id"], "kind": "edited"})
for key in [k for k, v in nodes.items() if v["kind"] == "page" and "|" in v["id"]]:
    wid = "wiki:" + key.split("|", 1)[0]
    nodes.setdefault(wid, {"id": wid, "kind": "wiki", "label": key.split("|", 1)[0]})
    if key != CENTER:
        links.append({"source": key, "target": wid, "kind": "in_wiki"})
analysis["subgraph"] = {"nodes": list(nodes.values()), "links": links}

with open(os.path.join(OUT, "analysis.json"), "w") as f:
    json.dump(analysis, f, indent=1, ensure_ascii=False)
print(f"analysis.json written, total {time.time() - t0:.0f}s")
