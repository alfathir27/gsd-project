import sys, json; sys.path.insert(0, ".")
import numpy as np, pandas as pd, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from neo4j import GraphDatabase
import config
from features import load_full_graph, bot_label, cap_edges
d = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
with d.session() as s:
    E, P, X = load_full_graph(s)
    wikis = s.run("MATCH (w:Wiki) RETURN count(w) AS n").single()["n"]
    inwiki = s.run("MATCH ()-[r:IN_WIKI]->() RETURN count(r) AS n").single()["n"]
E["y"] = bot_label(E).astype(int)
ei = pd.Series(range(len(E)), index=E.name); pi = pd.Series(range(len(P)), index=P.key)
X = X[X.name.isin(ei.index) & X.key.isin(pi.index)]
r, c = ei.loc[X.name].values, pi.loc[X.key].values
B = sp.csr_matrix((np.ones(len(r)), (r, c)), shape=(len(E), len(P)))
de, dp = np.asarray(B.sum(1)).ravel(), np.asarray(B.sum(0)).ravel()
out = {"editors": len(E), "pages": len(P), "wikis": wikis, "edited_edges": int(B.nnz), "in_wiki_edges": inwiki,
       "density": B.nnz / (len(E) * len(P)),
       "editor_deg": {"mean": de.mean(), "median": float(np.median(de)), "max": int(de.max())},
       "page_deg": {"mean": dp.mean(), "median": float(np.median(dp)), "max": int(dp.max()),
                    "frac_deg1": float((dp == 1).mean())}}
reg = ~E.anon.astype(bool).values; y = E.y.values
for nm, m in [("bot", reg & (y == 1)), ("human_reg", reg & (y == 0)), ("anon", ~reg)]:
    out[f"deg_{nm}"] = {"n": int(m.sum()), "median": float(np.median(de[m])), "mean": float(de[m].mean()), "max": int(de[m].max())}
bins = [1, 2, 6, 21, 101, 1001, 10**9]; labels = ["1", "2-5", "6-20", "21-100", "101-1000", ">1000"]
for nm, m in [("bot", reg & (y == 1)), ("human_reg", reg & (y == 0))]:
    h = np.histogram(de[m], bins=bins)[0]; out[f"hist_{nm}"] = dict(zip(labels, (h / h.sum() * 100).round(1).tolist()))
# connected components of the bipartite graph
A = sp.bmat([[None, B], [B.T, None]]).tocsr()
ncc, lab = connected_components(A, directed=False)
sizes = np.bincount(lab); out["components"] = int(ncc); out["giant_frac"] = float(sizes.max() / A.shape[0])
# label homophily through shared pages (editor projection), using the capped graph the GNN sees
e2p, _ = cap_edges(X)
r2, c2 = ei.loc[e2p.name].values, pi.loc[e2p.key].values
Bc = sp.csr_matrix((np.ones(len(r2)), (r2, c2)), shape=(len(E), len(P)))
C = (Bc @ Bc.T).tocsr(); C.setdiag(0); C.eliminate_zeros()
C = C[reg][:, reg]; yr = y[reg]
rows, cols = C.nonzero()
same = (yr[rows] == yr[cols]).mean()
nb_bot = np.asarray(C[yr == 1].multiply(sp.csr_matrix(yr)).sum(1)).ravel(); tot_b = np.asarray((C[yr == 1] > 0).sum(1)).ravel()
Cb = (C > 0).astype(float)
bot_nb_frac_for_bots = (Cb[yr == 1] @ yr) / np.maximum(np.asarray(Cb[yr == 1].sum(1)).ravel(), 1)
bot_nb_frac_for_hum = (Cb[yr == 0] @ yr) / np.maximum(np.asarray(Cb[yr == 0].sum(1)).ravel(), 1)
hasnb_b = np.asarray(Cb[yr == 1].sum(1)).ravel() > 0; hasnb_h = np.asarray(Cb[yr == 0].sum(1)).ravel() > 0
out["coedit_pairs"] = int(len(rows) // 2)
out["edge_homophily"] = float(same)
out["base_rate_bot"] = float(yr.mean())
out["bot_neighbors_of_bots"] = float(bot_nb_frac_for_bots[hasnb_b].mean())
out["bot_neighbors_of_humans"] = float(bot_nb_frac_for_hum[hasnb_h].mean())
out["isolated_bots_frac"] = float((~hasnb_b).mean()); out["isolated_humans_frac"] = float((~hasnb_h).mean())
# top pages by distinct editors (degree centrality)
top = np.argsort(-dp)[:8]
out["top_pages"] = [(P.key.iloc[i], int(dp[i])) for i in top]
topE = np.argsort(-de)[:8]
out["top_editors"] = [(E.name.iloc[i], int(de[i]), int(y[i])) for i in topE]
out["wiki_top"] = X.key.str.split("|").str[0].value_counts().head(6).to_dict()
print(json.dumps(out, indent=1, default=float, ensure_ascii=False))
json.dump(out, open(sys.argv[1], "w"), indent=1, default=float, ensure_ascii=False)
