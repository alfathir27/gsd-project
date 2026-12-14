"""WikiGraph Live — Streamlit dashboard.

Run:  streamlit run app.py
Needs: Neo4j running (docker compose up -d), collector.py running, and a trained model (train.py).
"""
import os
import time

import pandas as pd
import streamlit as st
import streamlit.components.v1 as components
from neo4j import GraphDatabase
from pyvis.network import Network

import config
from features import BOT_NAME_RE

st.set_page_config(page_title="WikiGraph Live", page_icon="🕸️", layout="wide")


@st.cache_resource
def get_driver():
    return GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))


@st.cache_resource
def get_scorer():
    if not os.path.exists(os.path.join(config.MODEL_DIR, "metrics.json")):
        return None
    from scorer import Scorer
    return Scorer()


def q(cypher, **params):
    with get_driver().session() as s:
        return pd.DataFrame(s.run(cypher, **params).data())


def score(names):
    scorer = get_scorer()
    if scorer is None or not names:
        return None
    with get_driver().session() as s:
        return scorer.score(s, names)


def label_text(name, flag_bot, anon):
    if flag_bot:
        return "🤖 bot"
    if not anon and BOT_NAME_RE.search(name or ""):
        return "🤖 bot (nama)"
    return "🧑 manusia"


def ago(ts):
    d = int(time.time() - ts)
    return f"{d}s" if d < 60 else f"{d // 60}m" if d < 3600 else f"{d // 3600}j"


st.title("🕸️ WikiGraph Live")
st.caption("Graf editor–halaman Wikimedia dari stream suntingan realtime · deteksi akun bot dengan Graph Neural Network")

scorer = get_scorer()
if scorer is None:
    st.warning("Model belum dilatih. Jalankan `python train.py` dulu; prediksi bot akan muncul setelah itu.")

tab_live, tab_akun, tab_trend, tab_mirip, tab_eval = st.tabs(
    ["📡 Live", "🔍 Cek Akun", "🔥 Trending", "🧭 Halaman Serupa", "📊 Evaluasi Model"])

# ---------------------------------------------------------------- Live
with tab_live:
    @st.fragment(run_every=5)
    def live():
        now = int(time.time())
        c = q("""
            CALL () { MATCH (e:Editor) RETURN count(e) AS editors, sum(toInteger(e.bot)) AS bots }
            CALL () { MATCH (p:Page) RETURN count(p) AS pages }
            CALL () { MATCH (m:Minute) WHERE m.t >= $t RETURN sum(m.n) AS last_min }
            RETURN editors, bots, pages, last_min""", t=now - 120).iloc[0]
        k = st.columns(4)
        k[0].metric("Editor", f"{c.editors:,}")
        k[1].metric("Akun bot (label Wikimedia)", f"{c.bots:,}")
        k[2].metric("Halaman", f"{c.pages:,}")
        k[3].metric("Edit (2 menit terakhir)", f"{(c.last_min or 0):,}")

        m = q("MATCH (m:Minute) WHERE m.t >= $t RETURN m.t AS t, m.n - m.n_bot AS manusia, m.n_bot AS bot "
              "ORDER BY t", t=now - 3600)
        if not m.empty:
            m["waktu"] = pd.to_datetime(m["t"], unit="s", utc=True).dt.tz_convert("Asia/Jakarta")
            st.subheader("Edit per menit (60 menit terakhir, WIB)")
            st.area_chart(m.set_index("waktu")[["manusia", "bot"]], height=220)

        feed = q("""
            MATCH (e:Editor)-[x:EDITED]->(p:Page) WHERE x.last >= $t
            RETURN x.last AS ts, e.name AS editor, p.wiki AS wiki, p.title AS halaman, p.url AS url,
                   x.bytes AS bytes, e.bot AS flag_bot, e.anon AS anon
            ORDER BY x.last DESC LIMIT 20""", t=now - 600)
        st.subheader("Suntingan terbaru")
        if feed.empty:
            st.info("Belum ada suntingan 10 menit terakhir. Pastikan collector.py berjalan dan sudah mengejar waktu sekarang.")
            return
        s = score(feed["editor"].tolist())
        if s is not None:
            feed = feed.merge(s[["name", "prob"]], left_on="editor", right_on="name", how="left").drop(columns="name")
            feed["prediksi"] = feed["prob"].map(lambda p: "🤖 bot" if p >= scorer.threshold else "🧑 manusia")
        feed["waktu"] = feed["ts"].map(ago)
        feed["label"] = [label_text(n, f, a) for n, f, a in zip(feed["editor"], feed["flag_bot"], feed["anon"])]
        cols = ["waktu", "editor", "wiki", "halaman", "bytes", "label"] + (["prob", "prediksi"] if s is not None else [])
        st.dataframe(feed[cols], hide_index=True, width="stretch",
                     column_config={"prob": st.column_config.ProgressColumn("P(bot)", min_value=0, max_value=1, format="%.2f")})
    live()

# ---------------------------------------------------------------- Cek akun
with tab_akun:
    name = st.text_input("Username Wikimedia", placeholder="contoh: InternetArchiveBot")
    if name:
        info = q("""MATCH (e:Editor {name: $n})
                    RETURN e.n_edits AS edit, COUNT { (e)-[:EDITED]->() } AS halaman,
                           COUNT { MATCH (e)-[:EDITED]->(p) RETURN DISTINCT p.wiki } AS wiki,
                           e.bot AS flag_bot, e.anon AS anon, e.first_seen AS first, e.last_seen AS last,
                           toFloat(e.n_batch_tool) / e.n_edits AS batch_tool""", n=name)
        if info.empty:
            st.error("Akun ini belum muncul di stream yang terkumpul.")
        else:
            r = info.iloc[0]
            is_bot = bool(r.flag_bot) or (not r.anon and bool(BOT_NAME_RE.search(name)))
            c = st.columns(5)
            c[0].metric("Edit", r.edit)
            c[1].metric("Halaman", r.halaman)
            c[2].metric("Wiki", r.wiki)
            c[3].metric("Label", label_text(name, r.flag_bot, r.anon))
            c[4].metric("Edit via alat batch", f"{(r.batch_tool or 0):.0%}",
                        help="QuickStatements, AWB, Twinkle, dst. Manusia pengguna alat batch adalah kasus tersulit.")
            s = score([name])
            if s is not None:
                p = float(s.iloc[0]["prob"])
                verdict = "🤖 **bot**" if p >= scorer.threshold else "🧑 **manusia**"
                st.markdown(f"### Prediksi model ({scorer.kind.upper()}): {verdict} — P(bot) = {p:.2f}")
                st.progress(p)
                if r.anon:
                    st.caption("Akun anonim/sementara selalu manusia, jadi tidak dinilai model.")

            ego = q("""MATCH (e:Editor {name: $n})-[x:EDITED]->(p:Page)
                       WITH e, p, x ORDER BY x.last DESC LIMIT 25
                       OPTIONAL MATCH (o:Editor)-[:EDITED]->(p) WHERE o <> e
                       WITH e, p, x, collect(o)[..6] AS os
                       RETURN p.key AS page, p.title AS title, x.count AS cnt,
                              [o IN os | {name: o.name, bot: o.bot}] AS others""", n=name)
            st.subheader("Ego-graph (25 halaman terakhir + co-editor)")
            net = Network(height="520px", width="100%", bgcolor="#ffffff", font_color="#222")
            net.add_node(name, label=name, color="#d62728" if is_bot else "#1f77b4", size=28)
            for _, row in ego.iterrows():
                net.add_node(row.page, label=row.title[:30], color="#bbbbbb", shape="square", size=10)
                net.add_edge(name, row.page, value=int(row.cnt))
                for o in row.others:
                    net.add_node(o["name"], label=o["name"][:20], color="#d62728" if o["bot"] else "#1f77b4", size=12)
                    net.add_edge(o["name"], row.page)
            net.barnes_hut()
            components.html(net.generate_html(), height=540)
            st.caption("🔴 bot · 🔵 manusia · ⬜ halaman")

# ---------------------------------------------------------------- Trending
with tab_trend:
    win = st.select_slider("Jendela waktu", options=[5, 15, 30, 60, 180], value=30, format_func=lambda m: f"{m} menit")
    tr = q("""
        MATCH (e:Editor)-[x:EDITED]->(p:Page) WHERE x.last >= $t AND NOT e.bot
        WITH p, count(DISTINCT e) AS editor_aktif, sum(x.count) AS edit_total
        WHERE editor_aktif >= 2
        RETURN p.wiki AS wiki, p.title AS halaman, editor_aktif, p.url AS url, p.key AS key
        ORDER BY editor_aktif DESC LIMIT 20""", t=int(time.time()) - win * 60)
    st.caption("Halaman dengan editor manusia berbeda terbanyak (degree centrality dalam jendela waktu).")
    if tr.empty:
        st.info("Belum ada halaman dengan ≥2 editor manusia dalam jendela ini.")
    else:
        st.dataframe(tr.drop(columns="key"), hide_index=True, width="stretch",
                     column_config={"url": st.column_config.LinkColumn("tautan")})
        st.session_state["trending_keys"] = tr["key"].tolist()

# ---------------------------------------------------------------- Halaman serupa
with tab_mirip:
    st.caption("Content-based: dua halaman mirip bila diedit oleh orang yang sama (Jaccard similarity atas himpunan editor). "
               "Bot dan editor super-aktif (>1000 halaman) diabaikan agar tidak mendominasi.")
    keys = st.session_state.get("trending_keys", [])
    typed = st.text_input("Kunci halaman (wiki|judul)", placeholder="enwiki|Python (programming language)")
    pick = typed or (st.selectbox("…atau pilih dari Trending", keys) if keys else None)
    if pick:
        sim = q("""
            MATCH (p:Page {key: $k})<-[:EDITED]-(e:Editor)-[:EDITED]->(o:Page)
            WHERE o <> p AND NOT e.bot AND COUNT { (e)-[:EDITED]->() } <= 1000
            WITH p, o, count(DISTINCT e) AS irisan
            WITH p, o, irisan, COUNT { (:Editor)-[:EDITED]->(p) } AS a, COUNT { (:Editor)-[:EDITED]->(o) } AS b
            RETURN o.wiki AS wiki, o.title AS halaman, irisan, round(toFloat(irisan) / (a + b - irisan), 3) AS jaccard, o.url AS url
            ORDER BY jaccard DESC, irisan DESC LIMIT 10""", k=pick)
        if sim.empty:
            st.info("Tidak ada halaman lain yang berbagi editor dengan halaman ini.")
        else:
            st.dataframe(sim, hide_index=True, width="stretch",
                         column_config={"url": st.column_config.LinkColumn("tautan")})

# ---------------------------------------------------------------- Evaluasi
with tab_eval:
    if scorer is None:
        st.info("Belum ada model.")
    else:
        mt = scorer.metrics
        d = mt["dataset"]
        st.markdown(f"Dilatih pada **{d['editors']:,} editor**, **{d['pages']:,} halaman**, **{d['edges']:,} edge**. "
                    f"Akun terdaftar berlabel: {d['labeled']:,} (bot: {d['bots']:,} = {d.get('bots_from_flag', '?')} flag Wikimedia "
                    f"+ {d.get('bots_from_name', '?')} bot tanpa flag yang namanya jelas bot). "
                    f"Evaluasi: {d.get('splits', 1)} split acak terstratifikasi 70/15/15 (test ≈ {d['test']:,} akun, "
                    f"{d.get('test_bots', '?')} bot). Model aktif: **{mt['best'].upper()}**.")
        rows = {}
        for k, m in mt["models"].items():
            rows[k.upper()] = {"Menang (PR-AUC)": f"{m.get('pr_auc_wins', '-')}/{d.get('splits', 1)}", **{
                col: (f"{m[key + '_mean']:.3f} ± {m[key + '_std']:.3f}" if key + "_mean" in m else f"{m[key]:.3f}")
                for col, key in [("ROC-AUC", "roc_auc"), ("PR-AUC", "pr_auc"), ("F1", "f1"),
                                 ("Precision", "precision"), ("Recall", "recall"),
                                 ("FP manusia aktif", "busy_human_fpr")]
            }}
        st.dataframe(pd.DataFrame(rows).T, width="stretch")
        st.caption("Rata-rata ± simpangan baku dari beberapa split acak. PR-AUC dan F1 lebih jujur daripada akurasi karena bot "
                   "hanya sebagian kecil akun. *FP manusia aktif* = proporsi manusia dengan >200 edit (di data test) "
                   "yang keliru diprediksi bot — kasus tersulit (pengguna QuickStatements/AWB).")
