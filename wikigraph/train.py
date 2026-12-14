"""Train bot-vs-human editor classifiers on the graph stored in Neo4j.

Compares an MLP baseline (editor features only) with heterogeneous GraphSAGE and GAT.
Label: Wikimedia bot flag, plus unflagged registered accounts with a bot username (features.bot_label).
Anonymous / temporary accounts are kept as graph nodes for message passing but excluded from
train/val/test, since they can never be bots (the label would be trivial).

Usage:  python train.py [--epochs 200]
Writes: models/<kind>.pt, models/scaler.npz, models/metrics.json
"""
import argparse
import json
import os
import time

import numpy as np
import torch
import torch.nn.functional as F
from neo4j import GraphDatabase
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

import config
from features import bot_label, build_hetero, cap_edges, load_full_graph
from models import make_model


def evaluate(y, p, thr):
    pred = (p >= thr).astype(int)
    return {
        "roc_auc": float(roc_auc_score(y, p)),
        "pr_auc": float(average_precision_score(y, p)),
        "f1": float(f1_score(y, pred)),
        "precision": float(precision_score(y, pred, zero_division=0)),
        "recall": float(recall_score(y, pred)),
        "threshold": float(thr),
    }


def best_threshold(y, p):
    grid = np.linspace(0.01, 0.99, 99)
    return float(grid[np.argmax([f1_score(y, (p >= t).astype(int)) for t in grid])])


DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


def train_one(kind, data, idx, epochs, lr=0.01, seed=0, device=None):
    device = device or DEVICE
    torch.manual_seed(seed)
    model = make_model(kind).to(device)
    y = data["editor"].y
    with torch.no_grad():
        model(data.x_dict, data.edge_index_dict)  # initialise lazy layers
    opt = torch.optim.Adam(model.parameters(), lr=lr, weight_decay=5e-4)
    pos = y[idx["train"]].float().mean().item()
    # counter class imbalance; sqrt keeps probabilities from piling up near 1
    weight = torch.tensor([1.0, ((1 - pos) / max(pos, 1e-6)) ** 0.5], device=device)

    best_val, best_state, patience = -1, None, 0
    for ep in range(1, epochs + 1):
        model.train()
        opt.zero_grad()
        out = model(data.x_dict, data.edge_index_dict)
        loss = F.cross_entropy(out[idx["train"]], y[idx["train"]], weight=weight)
        loss.backward()
        opt.step()
        if ep % 5 == 0:
            model.eval()
            with torch.no_grad():
                p = F.softmax(model(data.x_dict, data.edge_index_dict), -1)[:, 1].cpu().numpy()
            va_np = idx["val"].cpu().numpy()
            val = average_precision_score(y[idx["val"]].cpu().numpy(), p[va_np])
            if val > best_val:
                best_val, best_state, patience = val, {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}, 0
            else:
                patience += 1
                if patience >= 10:
                    break
            print(f"  [{kind}] epoch {ep:3d} loss {loss.item():.4f} val PR-AUC {val:.4f}", flush=True)
    model.load_state_dict(best_state)
    model.eval()
    with torch.no_grad():
        p = F.softmax(model(data.x_dict, data.edge_index_dict), -1)[:, 1].cpu().numpy()
    return model.cpu(), p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--epochs", type=int, default=200)
    ap.add_argument("--models", default="mlp,sign,sage,gat")
    ap.add_argument("--splits", type=int, default=5, help="repeated stratified train/val/test splits")
    args = ap.parse_args()

    t0 = time.time()
    driver = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
    with driver.session() as s:
        editors, pages, edges = load_full_graph(s)
    driver.close()
    print(f"loaded {len(editors)} editors, {len(pages)} pages, {len(edges)} edges "
          f"in {time.time() - t0:.0f}s")

    flag_bots = int(editors["bot"].astype(bool).sum())
    editors["bot"] = bot_label(editors)
    name_bots = int(editors["bot"].sum()) - flag_bots
    print(f"bot labels: {flag_bots} from Wikimedia flag + {name_bots} unflagged accounts with a bot username")
    e2p, p2e = cap_edges(edges)
    data, scaler = build_hetero(editors, pages, e2p, p2e)
    y = data["editor"].y.numpy()
    labeled = np.where(~editors["anon"].to_numpy().astype(bool))[0]
    print(f"labeled (registered) editors: {len(labeled)}, bots: {y[labeled].sum()} "
          f"({y[labeled].mean():.2%})")

    data = data.to(DEVICE)
    print(f"training on {DEVICE}")
    os.makedirs(config.MODEL_DIR, exist_ok=True)
    np.savez(os.path.join(config.MODEL_DIR, "scaler.npz"), **scaler)
    n_edits = editors["n_edits"].to_numpy()
    kinds = args.models.split(",")

    # Repeated stratified splits: with ~500 bots the test set holds only ~75 of them, so a single
    # split is noisy. Every model sees the same splits, which also allows paired comparison.
    runs = {k: [] for k in kinds}
    sizes = None
    data_cpu = None
    for split in range(args.splits):
        tr, rest = train_test_split(labeled, test_size=0.3, stratify=y[labeled], random_state=42 + split)
        va, te = train_test_split(rest, test_size=0.5, stratify=y[rest], random_state=42 + split)
        sizes = sizes or {"train": int(len(tr)), "val": int(len(va)), "test": int(len(te)),
                          "test_bots": int(y[te].sum())}
        idx = {k: torch.tensor(v, device=DEVICE) for k, v in {"train": tr, "val": va, "test": te}.items()}
        busy_humans = te[(y[te] == 0) & (n_edits[te] > 200)]
        for kind in kinds:
            t1 = time.time()
            try:
                model, p = train_one(kind, data, idx, args.epochs, seed=split)
            except torch.OutOfMemoryError:
                # GAT's per-edge attention may not fit in a small GPU: fall back to CPU for it
                print(f"  [{kind}] CUDA out of memory, retrying on CPU", flush=True)
                torch.cuda.empty_cache()
                if data_cpu is None:
                    data_cpu = data.clone().cpu()  # clone: .cpu() on HeteroData works in place
                idx_cpu = {k: v.cpu() for k, v in idx.items()}
                model, p = train_one(kind, data_cpu, idx_cpu, args.epochs, seed=split, device=torch.device("cpu"))
            thr = best_threshold(y[va], p[va])
            m = evaluate(y[te], p[te], thr)
            m["busy_human_fpr"] = float((p[busy_humans] >= thr).mean()) if len(busy_humans) else 0.0
            m["train_seconds"] = round(time.time() - t1, 1)
            runs[kind].append(m)
            if split == 0:  # the split-0 model (and its validation threshold) is the one served
                torch.save(model.state_dict(), os.path.join(config.MODEL_DIR, f"{kind}.pt"))
            del model
            if DEVICE.type == "cuda":
                torch.cuda.empty_cache()
            print(f"{kind} split {split}: " + ", ".join(f"{k}={v:.3f}" for k, v in m.items()), flush=True)

    results = {"dataset": {
        "editors": int(len(editors)), "pages": int(len(pages)), "edges": int(len(edges)),
        "labeled": int(len(labeled)), "bots": int(y[labeled].sum()), "splits": args.splits,
        "bots_from_flag": flag_bots, "bots_from_name": name_bots,
        **sizes, "trained_at": int(time.time()),
    }, "models": {}}
    for kind in kinds:
        summary = dict(runs[kind][0])  # threshold etc. of the served (split-0) model
        for k in ["roc_auc", "pr_auc", "f1", "precision", "recall", "busy_human_fpr"]:
            vals = [r[k] for r in runs[kind]]
            summary[k + "_mean"], summary[k + "_std"] = float(np.mean(vals)), float(np.std(vals))
        summary["pr_auc_wins"] = int(sum(
            runs[kind][i]["pr_auc"] == max(runs[o][i]["pr_auc"] for o in kinds) for i in range(args.splits)))
        results["models"][kind] = summary
        print(f"{kind}: PR-AUC {summary['pr_auc_mean']:.3f}±{summary['pr_auc_std']:.3f}  "
              f"ROC-AUC {summary['roc_auc_mean']:.3f}±{summary['roc_auc_std']:.3f}  "
              f"F1 {summary['f1_mean']:.3f}±{summary['f1_std']:.3f}  "
              f"busyFPR {summary['busy_human_fpr_mean']:.3f}  wins {summary['pr_auc_wins']}/{args.splits}")

    best = max(results["models"], key=lambda k: results["models"][k]["pr_auc_mean"])
    results["best"] = best
    with open(os.path.join(config.MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(results, f, indent=2)
    print(f"best model by mean test PR-AUC: {best}")


if __name__ == "__main__":
    main()
