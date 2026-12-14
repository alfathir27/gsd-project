"""Temporal test: models trained on snapshot A (29 Nov - 1 Dec) score snapshot B (12 - 14 Dec).

No retraining. Results are split into accounts that also appear in A ("lama") and accounts that
appear only in B ("baru"), because the second group is the honest test of generalisation.

Usage: uv run python temporal_eval.py results/m2_temporal.json
"""
import json
import os
import sys
import time

import numpy as np
import torch
import torch.nn.functional as F
from neo4j import GraphDatabase
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score, roc_auc_score

import config
from features import bot_label, build_hetero, cap_edges, load_full_graph
from models import make_model

OUT = sys.argv[1]
URI_A = "bolt://localhost:7687"
URI_B = "bolt://localhost:7688"
auth = (config.NEO4J_USER, config.NEO4J_PASSWORD)
t0 = time.time()

with GraphDatabase.driver(URI_A, auth=auth) as d, d.session() as s:
    names_a = {r["n"] for r in s.run("MATCH (e:Editor) WHERE NOT e.anon RETURN e.name AS n")}
with GraphDatabase.driver(URI_B, auth=auth) as d, d.session() as s:
    E, P, X = load_full_graph(s)
    win = s.run("MATCH (m:Minute) RETURN min(m.t) AS t0, max(m.t) AS t1, sum(m.n) AS n").single()
print(f"snapshot B: {len(E)} editors, {len(P)} pages, {len(X)} edges ({time.time() - t0:.0f}s)")

E["bot"] = bot_label(E)
sc = np.load(os.path.join(config.MODEL_DIR, "scaler.npz"))
scaler = {k: sc[k] for k in sc.files}
e2p, p2e = cap_edges(X)
data, _ = build_hetero(E, P, e2p, p2e, scaler=scaler)
metrics = json.load(open(os.path.join(config.MODEL_DIR, "metrics.json")))

y = data["editor"].y.numpy()
reg = ~E["anon"].astype(bool).to_numpy()
seen = E["name"].isin(names_a).to_numpy()
groups = {"semua": reg, "lama": reg & seen, "baru": reg & ~seen}


def evaluate(yt, p, thr):
    pred = (p >= thr).astype(int)
    out = {"n": int(len(yt)), "bots": int(yt.sum())}
    if yt.sum() == 0 or yt.sum() == len(yt):
        return out
    out.update(roc_auc=float(roc_auc_score(yt, p)), pr_auc=float(average_precision_score(yt, p)),
               f1=float(f1_score(yt, pred)), precision=float(precision_score(yt, pred, zero_division=0)),
               recall=float(recall_score(yt, pred)))
    return out


results = {"window": {"from": int(win["t0"]), "to": int(win["t1"]), "edits": int(win["n"])},
           "counts": {"editors": int(len(E)), "pages": int(len(P)), "edges": int(len(X)),
                      "registered": int(reg.sum()), "new_accounts": int((reg & ~seen).sum()), "bots": int(y[reg].sum()),
                      "new_bots": int(y[reg & ~seen].sum())},
           "models": {}}
for kind in ["mlp", "sign", "sage", "gat"]:
    model = make_model(kind)
    with torch.no_grad():
        model(data.x_dict, data.edge_index_dict)
    model.load_state_dict(torch.load(os.path.join(config.MODEL_DIR, f"{kind}.pt"), weights_only=True, map_location="cpu"))
    model.eval()
    t1 = time.time()
    with torch.no_grad():
        p = F.softmax(model(data.x_dict, data.edge_index_dict), -1)[:, 1].numpy()
    thr = metrics["models"][kind]["threshold"]
    results["models"][kind] = {g: evaluate(y[m], p[m], thr) for g, m in groups.items()}
    results["models"][kind]["threshold"] = thr
    results["models"][kind]["seconds"] = round(time.time() - t1, 1)
    print(kind, {g: {k: round(v, 3) for k, v in r.items()} for g, r in results["models"][kind].items() if isinstance(r, dict)})
    if kind == "sage":
        # keep the snapshot-B scores for the dashboard
        np.save(os.path.join(os.path.dirname(OUT), "sage_scores_b.npy"), p)

json.dump(results, open(OUT, "w"), indent=1)
print(f"written {OUT} in {time.time() - t0:.0f}s")
