"""Score editors live: pull each editor's 2-hop subgraph from Neo4j and run the trained model."""
import json
import os

import numpy as np
import pandas as pd
import torch
import torch.nn.functional as F

import config
from features import build_hetero, load_subgraph
from models import make_model


class Scorer:
    def __init__(self, kind=None):
        with open(os.path.join(config.MODEL_DIR, "metrics.json")) as f:
            self.metrics = json.load(f)
        self.kind = kind or self.metrics["best"]
        self.threshold = self.metrics["models"][self.kind]["threshold"]
        sc = np.load(os.path.join(config.MODEL_DIR, "scaler.npz"))
        self.scaler = {k: sc[k] for k in sc.files}
        self.model = make_model(self.kind)
        self._loaded = False

    def _ensure_loaded(self, data):
        if not self._loaded:
            with torch.no_grad():
                self.model(data.x_dict, data.edge_index_dict)  # materialise lazy layers
            state = torch.load(os.path.join(config.MODEL_DIR, f"{self.kind}.pt"), weights_only=True, map_location="cpu")
            self.model.load_state_dict(state)
            self.model.eval()
            self._loaded = True

    def score(self, session, names):
        """Return DataFrame[name, prob, predicted_bot, bot, anon, n_edits] for the given editors."""
        names = [n for n in dict.fromkeys(names) if n]
        if not names:
            return pd.DataFrame(columns=["name", "prob", "predicted_bot", "bot", "anon", "n_edits"])
        editors, pages, e2p, p2e = load_subgraph(session, names)
        if editors.empty:
            return pd.DataFrame(columns=["name", "prob", "predicted_bot", "bot", "anon", "n_edits"])
        data, _ = build_hetero(editors, pages, e2p, p2e, scaler=self.scaler)
        self._ensure_loaded(data)
        with torch.no_grad():
            prob = F.softmax(self.model(data.x_dict, data.edge_index_dict), -1)[:, 1].numpy()
        out = editors[["name", "bot", "anon", "n_edits"]].copy()
        out["prob"] = prob
        out = out[out["name"].isin(names)]
        out.loc[out["anon"].astype(bool), "prob"] = 0.0  # IPs / temp accounts cannot be bots
        out["predicted_bot"] = out["prob"] >= self.threshold
        return out.set_index("name").reindex(names).reset_index()
