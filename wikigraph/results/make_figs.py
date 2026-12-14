import json, sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
m = json.load(open("results/m2_temporal.json")); a = json.load(open("models/metrics.json")); h = json.load(open("results/m2_analysis.json"))
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
names = ["MLP", "SIGN", "GraphSAGE", "GAT"]; keys = ["mlp", "sign", "sage", "gat"]
import numpy as np
x = np.arange(4); w = 0.26
A = [a["models"][k]["pr_auc_mean"] for k in keys]; B = [m["models"][k]["semua"]["pr_auc"] for k in keys]; N = [m["models"][k]["baru"]["pr_auc"] for k in keys]
fig, ax = plt.subplots(figsize=(7, 3.4), dpi=200)
for off, vals, col, lab in [(-w, A, "#93c5fd", "Snapshot A (5 split acak)"), (0, B, "#2563eb", "Snapshot B, semua akun"), (w, N, "#ff7a45", "Snapshot B, akun baru")]:
    bars = ax.bar(x + off, vals, w, color=col, label=lab)
    ax.bar_label(bars, fmt="%.2f", fontsize=8, padding=2)
ax.set_xticks(x, names); ax.set_ylabel("PR-AUC"); ax.set_ylim(0, 0.85); ax.legend(frameon=False, fontsize=8, ncol=3, loc="upper center", bbox_to_anchor=(0.5, 1.15))
fig.tight_layout(); fig.savefig("results/fig/temporal.png")
rows = h["homophily_per_wiki"]
fig, ax = plt.subplots(figsize=(7, 3.2), dpi=200)
x = np.arange(len(rows)); w = 0.36
for off, key, col, lab in [(-w/2, "h_bot", "#ff7a45", "Akun bot"), (w/2, "h_human", "#2563eb", "Akun manusia")]:
    bars = ax.bar(x + off, [r[key] * 100 for r in rows], w, color=col, label=lab)
    ax.bar_label(bars, fmt="%.1f%%", fontsize=8, padding=2)
ax.set_xticks(x, [r["wiki"] for r in rows]); ax.set_ylabel("Porsi tetangga yang bot (%)"); ax.set_ylim(0, 60); ax.legend(frameon=False, fontsize=8)
fig.tight_layout(); fig.savefig("results/fig/homophily_wiki.png")
print("figs ok")
