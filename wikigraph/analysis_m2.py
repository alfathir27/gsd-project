"""Milestone 2 graph analysis on snapshot A: PageRank, community detection, homophily per wiki.

Usage: uv run --with igraph --with leidenalg python analysis_m2.py results/m2_analysis.json
"""
import json
import os
import sys
import time

import igraph as ig
import leidenalg
import numpy as np
import scipy.sparse as sp
from neo4j import GraphDatabase
from sklearn.metrics import average_precision_score, roc_auc_score

import config
from features import bot_label, cap_edges, load_full_graph

OUT = sys.argv[1]
os.makedirs(os.path.dirname(OUT), exist_ok=True)
t0 = time.time()
drv = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
with drv.session() as s:
    E, P, X = load_full_graph(s)
drv.close()
E["y"] = bot_label(E).astype(int)
reg = ~E["anon"].astype(bool).to_numpy()
y = E["y"].to_numpy()
ei = {n: i for i, n in enumerate(E["name"])}
pi = {k: i for i, k in enumerate(P["key"])}
nE, nP = len(E), len(P)
print(f"loaded {nE} editors, {nP} pages, {len(X)} edges ({time.time() - t0:.0f}s)")

# ---------------------------------------------------------------- PageRank on the undirected bipartite graph
r = X["name"].map(ei).to_numpy(); c = X["key"].map(pi).to_numpy()
w = X["count"].to_numpy(float) if "count" in X else np.ones(len(r))
B = sp.csr_matrix((np.ones(len(r)), (r, c)), shape=(nE, nP))
A = sp.bmat([[None, B], [B.T, None]]).tocsr()
deg = np.asarray(A.sum(1)).ravel()
Dinv = sp.diags(np.where(deg > 0, 1.0 / np.maximum(deg, 1), 0.0))
M = (A @ Dinv).tocsr()  # column-stochastic
N = A.shape[0]
pr = np.full(N, 1.0 / N)
alpha = 0.85
dangling = deg == 0
for it in range(100):
    new = alpha * (M @ pr) + alpha * pr[dangling].sum() / N + (1 - alpha) / N
    if np.abs(new - pr).sum() < 1e-10:
        pr = new
        break
    pr = new
pr_e, pr_p = pr[:nE], pr[nE:]
top_e = np.argsort(-pr_e)[:10]
top_p = np.argsort(-pr_p)[:10]
pagerank = {
    "iterations": it + 1,
    "auc_as_bot_score": float(roc_auc_score(y[reg], pr_e[reg])),
    "ap_as_bot_score": float(average_precision_score(y[reg], pr_e[reg])),
    "top_editors": [{"name": E["name"].iloc[i], "pr": float(pr_e[i] * 1e4), "bot": int(y[i])} for i in top_e],
    "top_pages": [{"key": P["key"].iloc[i], "pr": float(pr_p[i] * 1e4)} for i in top_p],
    "bot_share_top100": float(y[np.argsort(-pr_e)[:100]].mean()),
}
print("PageRank", {k: v for k, v in pagerank.items() if not k.startswith("top")})

# ---------------------------------------------------------------- co-edit projection (same capped graph the GNN sees)
e2p, _ = cap_edges(X)
r2 = e2p["name"].map(ei).to_numpy(); c2 = e2p["key"].map(pi).to_numpy()
Bc = sp.csr_matrix((np.ones(len(r2)), (r2, c2)), shape=(nE, nP))
C = (Bc @ Bc.T).tocsr(); C.setdiag(0); C.eliminate_zeros()
C = sp.triu(C, 1).tocoo()
keep = np.unique(np.concatenate([C.row, C.col]))  # editors with at least one co-editor
remap = -np.ones(nE, int); remap[keep] = np.arange(len(keep))
g = ig.Graph(n=len(keep), edges=list(zip(remap[C.row], remap[C.col])), edge_attrs={"weight": C.data.astype(float)})
print(f"co-edit graph: {g.vcount()} editors, {g.ecount()} edges")


def summarize(membership, name):
    mem = np.asarray(membership)
    sizes = np.bincount(mem)
    yk = y[keep]
    regk = reg[keep]
    big = np.where(sizes >= 5)[0]
    bot_share = np.array([yk[(mem == k) & regk].mean() if ((mem == k) & regk).any() else 0 for k in big])
    q = g.modularity(mem, weights="weight")
    # how concentrated are bots? share of all bots that live in bot-majority communities
    botmaj = big[bot_share > 0.5]
    bots_in_botmaj = int(yk[np.isin(mem, botmaj) & regk].sum())
    order = np.argsort(-sizes)[:8]
    return {
        "method": name, "communities": int(len(sizes)), "modularity": float(q),
        "largest": int(sizes.max()), "size_ge5": int(len(big)),
        "bot_majority_communities": int(len(botmaj)),
        "bots_in_bot_majority": bots_in_botmaj, "bots_in_graph": int(yk[regk].sum()),
        "top": [{"size": int(sizes[k]), "bot_share": float(yk[(mem == k) & regk].mean()) if ((mem == k) & regk).any() else 0.0,
                 "top_wiki": None} for k in order],
        "_mem": mem,
    }


louv = summarize(g.community_multilevel(weights="weight").membership, "Louvain")
leid = summarize(leidenalg.find_partition(g, leidenalg.ModularityVertexPartition, weights="weight", seed=7).membership, "Leiden")
# dominant wiki of each large community
wiki_of = X.assign(w=X["key"].str.split("|").str[0]).groupby("name")["w"].agg(lambda s: s.value_counts().index[0])
for res in (louv, leid):
    mem = res.pop("_mem")
    sizes = np.bincount(mem)
    for entry, k in zip(res["top"], np.argsort(-sizes)[:8]):
        names = E["name"].to_numpy()[keep][mem == k]
        entry["top_wiki"] = wiki_of.reindex(names).value_counts().index[0] if len(names) else None
    print(res["method"], {k: v for k, v in res.items() if k != "top"})

# ---------------------------------------------------------------- homophily per wiki type
Cs = (Bc @ Bc.T).tocsr(); Cs.setdiag(0); Cs.eliminate_zeros(); Cs = (Cs > 0).astype(float)
nb = np.asarray(Cs.sum(1)).ravel()
frac = (Cs @ y) / np.maximum(nb, 1)
wtype = wiki_of.reindex(E["name"]).fillna("").map(
    lambda w: "Wikidata" if w == "wikidatawiki" else "Commons" if w == "commonswiki" else "Wikipedia" if w.endswith("wiki") else "Lainnya").to_numpy()
per_wiki = []
for t in ["Wikipedia", "Wikidata", "Commons", "Lainnya"]:
    m = reg & (wtype == t) & (nb > 0)
    mb, mh = m & (y == 1), m & (y == 0)
    per_wiki.append({"wiki": t, "editors": int(m.sum()), "bots": int(mb.sum()),
                     "h_bot": float(frac[mb].mean()) if mb.any() else None,
                     "h_human": float(frac[mh].mean()) if mh.any() else None})
print("homophily per wiki", per_wiki)

json.dump({"generated_at": int(time.time()), "pagerank": pagerank, "communities": [louv, leid],
           "coedit": {"nodes": g.vcount(), "edges": g.ecount()}, "homophily_per_wiki": per_wiki},
          open(OUT, "w"), indent=1, ensure_ascii=False, default=float)
print(f"written {OUT} in {time.time() - t0:.0f}s")
