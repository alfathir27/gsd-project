"""Turn the Neo4j graph into PyTorch Geometric tensors.

Shared by train.py (whole graph) and scorer.py (2-hop subgraph around the editors being scored),
so features AND neighbourhoods are built the same way in both places:
  - an editor aggregates its CAP_PAGES most recently edited pages
  - a page aggregates its CAP_COEDITORS most recent editors
With a 2-layer GNN an editor's prediction then depends only on its own features, those pages
and their co-editors' features, which is exactly what load_subgraph() fetches.
"""
import re

import numpy as np
import pandas as pd
import torch
from torch_geometric.data import HeteroData

# Some bots edit without the bot flag (e.g. anti-vandalism bots such as ClueBot NG, so their reverts
# stay visible). Registered accounts whose username clearly marks them as a bot are labelled bot too.
# The username is used ONLY to clean the label, never as a model feature.
BOT_NAME_RE = re.compile(r"Bot(?![a-z])|BOT|(?:^|[^A-Za-z])bot(?![a-z])")


def bot_label(df: pd.DataFrame) -> pd.Series:
    by_name = df["name"].str.contains(BOT_NAME_RE) & ~df["anon"].astype(bool)
    return df["bot"].astype(bool) | by_name


CAP_PAGES = 30
CAP_COEDITORS = 10

EDITOR_RETURN = """
RETURN e.name AS name, e.bot AS bot, e.anon AS anon, e.n_edits AS n_edits, e.n_new AS n_new,
       e.n_minor AS n_minor, e.sum_abs_delta AS sum_abs_delta, e.sum_comment_len AS sum_comment_len,
       e.n_empty_comment AS n_empty_comment, e.n_nonarticle AS n_nonarticle,
       e.first_seen AS first_seen, e.last_seen AS last_seen, e.sum_gap AS sum_gap,
       e.sum_gap_sq AS sum_gap_sq, e.n_gap AS n_gap, e.n_fast AS n_fast,
       e.n_batch_tool AS n_batch_tool, e.n_hashtag AS n_hashtag, e.n_autosummary AS n_autosummary,
       e.sum_delta_sq AS sum_delta_sq, e.hours AS hours,
       COUNT { (e)-[:EDITED]->() } AS n_pages,
       COUNT { MATCH (e)-[:EDITED]->(p:Page) RETURN DISTINCT p.wiki } AS n_wikis
"""

PAGE_RETURN = """
RETURN p.key AS key, p.wiki AS wiki, p.namespace AS namespace, p.n_edits AS n_edits,
       COUNT { (:Editor)-[:EDITED]->(p) } AS n_editors,
       COUNT { (:Editor {anon: true})-[:EDITED]->(p) } AS n_anon_editors
"""

EDITOR_FEATURES = [
    "log_edits", "log_pages", "log_wikis", "pages_per_edit", "frac_new", "frac_minor",
    "frac_empty_comment", "frac_nonarticle", "log_mean_abs_delta", "log_mean_comment_len",
    "log_rate", "log_mean_gap", "cv_gap", "has_gap", "anon",
    "frac_fast", "frac_batch_tool", "frac_hashtag", "frac_autosummary", "log_std_delta",
    "hour_entropy", "frac_active_hours",
]

SPECIAL_WIKIS = {"wikidatawiki": "wikidata", "commonswiki": "commons"}
WIKI_TYPES = ["wikipedia", "wikidata", "commons", "other"]
NS_GROUPS = ["article", "talk", "user", "file", "template_cat", "other"]


def editor_features(df: pd.DataFrame) -> pd.DataFrame:
    n = df["n_edits"].clip(lower=1)
    out = pd.DataFrame(index=df.index)
    out["log_edits"] = np.log1p(df["n_edits"])
    out["log_pages"] = np.log1p(df["n_pages"])
    out["log_wikis"] = np.log1p(df["n_wikis"])
    out["pages_per_edit"] = df["n_pages"] / n
    out["frac_new"] = df["n_new"] / n
    out["frac_minor"] = df["n_minor"] / n
    out["frac_empty_comment"] = df["n_empty_comment"] / n
    out["frac_nonarticle"] = df["n_nonarticle"] / n
    out["log_mean_abs_delta"] = np.log1p(df["sum_abs_delta"] / n)
    out["log_mean_comment_len"] = np.log1p(df["sum_comment_len"] / n)
    span = (df["last_seen"] - df["first_seen"]).clip(lower=60)
    out["log_rate"] = np.log1p(df["n_edits"] / span * 3600)  # edits per hour
    ng = df["n_gap"].clip(lower=1)
    mean_gap = df["sum_gap"] / ng
    var_gap = (df["sum_gap_sq"] / ng - mean_gap ** 2).clip(lower=0)
    out["log_mean_gap"] = np.where(df["n_gap"] > 0, np.log1p(mean_gap), 0.0)
    out["cv_gap"] = np.where(mean_gap > 0, np.sqrt(var_gap) / mean_gap.where(mean_gap > 0, 1), 0.0)
    out["has_gap"] = (df["n_gap"] > 0).astype(float)
    out["anon"] = df["anon"].astype(float)
    out["frac_fast"] = df["n_fast"] / ng                 # share of gaps <= 5 s
    out["frac_batch_tool"] = df["n_batch_tool"] / n      # QuickStatements, AWB, Twinkle, ...
    out["frac_hashtag"] = df["n_hashtag"] / n
    out["frac_autosummary"] = df["n_autosummary"] / n
    mean_d = df["sum_abs_delta"] / n
    out["log_std_delta"] = np.log1p(np.sqrt((df["sum_delta_sq"] / n - mean_d ** 2).clip(lower=0)))
    hours = np.array([h if isinstance(h, list) and len(h) == 24 else [0] * 24 for h in df["hours"]], dtype=float)
    tot = hours.sum(1, keepdims=True)
    p = np.divide(hours, tot, out=np.zeros_like(hours), where=tot > 0)
    with np.errstate(divide="ignore", invalid="ignore"):
        ent = -(np.where(p > 0, p * np.log(p), 0.0)).sum(1) / np.log(24)
    out["hour_entropy"] = ent                            # bots run around the clock -> high
    out["frac_active_hours"] = (hours > 0).sum(1) / 24
    return out[EDITOR_FEATURES].astype("float32")


def _ns_group(ns: int) -> str:
    if ns == 0:
        return "article"
    if ns % 2 == 1:
        return "talk"
    return {2: "user", 6: "file", 10: "template_cat", 14: "template_cat"}.get(ns, "other")


def page_features(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame(index=df.index)
    out["log_edits"] = np.log1p(df["n_edits"])
    out["log_editors"] = np.log1p(df["n_editors"])
    out["frac_anon_editors"] = df["n_anon_editors"] / df["n_editors"].clip(lower=1)
    wtype = df["wiki"].map(lambda w: SPECIAL_WIKIS.get(w, "wikipedia" if w.endswith("wiki") else "other"))
    for t in WIKI_TYPES:
        out[f"wiki_{t}"] = (wtype == t).astype(float)
    grp = df["namespace"].fillna(0).astype(int).map(_ns_group)
    for g in NS_GROUPS:
        out[f"ns_{g}"] = (grp == g).astype(float)
    return out.astype("float32")


def cap_edges(edges: pd.DataFrame):
    """edges: columns name, key, last. Returns (e2p, p2e):
    e2p = editor->page messages (each page keeps its CAP_COEDITORS most recent editors)
    p2e = page->editor messages (each editor keeps its CAP_PAGES most recent pages)"""
    e = edges.sort_values("last", ascending=False)
    e2p = e[e.groupby("key").cumcount() < CAP_COEDITORS][["name", "key"]]
    p2e = e[e.groupby("name").cumcount() < CAP_PAGES][["name", "key"]]
    return e2p, p2e


def build_hetero(editors: pd.DataFrame, pages: pd.DataFrame, e2p: pd.DataFrame, p2e: pd.DataFrame,
                 scaler=None):
    """editors/pages: rows from EDITOR_RETURN / PAGE_RETURN; e2p/p2e: columns name, key
    (see cap_edges).

    scaler: dict with mean/std for editor and page features (from training). If None it is
    computed here and returned, so train.py can save it.
    """
    ex = editor_features(editors).to_numpy()
    px = page_features(pages).to_numpy()
    if scaler is None:
        scaler = {
            "editor_mean": ex.mean(0), "editor_std": ex.std(0) + 1e-6,
            "page_mean": px.mean(0), "page_std": px.std(0) + 1e-6,
        }
    ex = (ex - scaler["editor_mean"]) / scaler["editor_std"]
    px = (px - scaler["page_mean"]) / scaler["page_std"]

    e_idx = pd.Series(np.arange(len(editors)), index=editors["name"].to_numpy())
    p_idx = pd.Series(np.arange(len(pages)), index=pages["key"].to_numpy())

    def to_index(edges):
        edges = edges[edges["name"].isin(e_idx.index) & edges["key"].isin(p_idx.index)]
        return (torch.tensor(e_idx.loc[edges["name"]].to_numpy(), dtype=torch.long),
                torch.tensor(p_idx.loc[edges["key"]].to_numpy(), dtype=torch.long))

    data = HeteroData()
    data["editor"].x = torch.tensor(ex, dtype=torch.float32)
    data["page"].x = torch.tensor(px, dtype=torch.float32)
    src, dst = to_index(e2p)
    data["editor", "edited", "page"].edge_index = torch.stack([src, dst])
    src, dst = to_index(p2e)
    data["page", "rev_edited", "editor"].edge_index = torch.stack([dst, src])
    data["editor"].y = torch.tensor(editors["bot"].astype(int).to_numpy(), dtype=torch.long)
    return data, scaler


# ---------- Neo4j loaders ----------

def load_full_graph(session):
    editors = pd.DataFrame(session.run("MATCH (e:Editor) " + EDITOR_RETURN).data())
    pages = pd.DataFrame(session.run("MATCH (p:Page) " + PAGE_RETURN).data())
    edges = pd.DataFrame(session.run(
        "MATCH (e:Editor)-[x:EDITED]->(p:Page) RETURN e.name AS name, p.key AS key, x.last AS last").data())
    return editors, pages, edges


def load_subgraph(session, names):
    """2-hop neighbourhood of the given editors with the same caps as training:
    their CAP_PAGES most recent pages, and for each page its CAP_COEDITORS most recent editors.
    Returns editors, pages, e2p, p2e ready for build_hetero."""
    rows = session.run(
        """
        UNWIND $names AS n
        MATCH (e:Editor {name: n})-[x:EDITED]->(p:Page)
        WITH e, p ORDER BY x.last DESC
        WITH e, collect(p)[..$cap_pages] AS ps
        UNWIND ps AS p
        CALL (p) {
          MATCH (o:Editor)-[y:EDITED]->(p)
          WITH o, y ORDER BY y.last DESC LIMIT $cap_co
          RETURN collect(o.name) AS cos
        }
        RETURN e.name AS name, p.key AS key, cos
        """,
        names=list(names), cap_pages=CAP_PAGES, cap_co=CAP_COEDITORS,
    ).data()
    e2p, p2e = set(), set()
    editor_names, page_keys = set(names), set()
    for r in rows:
        page_keys.add(r["key"])
        p2e.add((r["name"], r["key"]))
        for o in r["cos"]:
            editor_names.add(o)
            e2p.add((o, r["key"]))
    editors = pd.DataFrame(session.run(
        "UNWIND $names AS n MATCH (e:Editor {name: n}) " + EDITOR_RETURN, names=list(editor_names)).data())
    cols = ["key", "wiki", "namespace", "n_edits", "n_editors", "n_anon_editors"]
    pages = pd.DataFrame(session.run(
        "UNWIND $keys AS k MATCH (p:Page {key: k}) " + PAGE_RETURN, keys=list(page_keys)).data()) \
        if page_keys else pd.DataFrame(columns=cols)
    return (editors, pages, pd.DataFrame(list(e2p), columns=["name", "key"]),
            pd.DataFrame(list(p2e), columns=["name", "key"]))
