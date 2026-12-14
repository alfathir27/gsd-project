"""Stream Wikimedia recent changes into Neo4j.

Graph schema
  (:Editor {name, bot, anon, n_edits, n_new, n_minor, sum_abs_delta, sum_comment_len,
            n_empty_comment, n_nonarticle, first_seen, last_seen, sum_gap, sum_gap_sq, n_gap,
            n_fast, n_batch_tool, n_hashtag, n_autosummary, sum_delta_sq, hours[24]})
  (:Page {key, wiki, title, namespace, n_edits, first_seen, last_edit})
  (:Wiki {name})
  (:Editor)-[:EDITED {count, bytes, minor, first, last}]->(:Page)-[:IN_WIKI]->(:Wiki)

The `bot` property is the label (flag set by Wikimedia on bot-account edits).
It is never used as a model feature.

Usage:
  python collector.py                      # live stream, runs forever
  python collector.py --since 6h --max-events 200000   # replay history (backfill)
"""
import argparse
import json
import re
import time
from datetime import datetime, timedelta, timezone

import requests
from neo4j import GraphDatabase

import config

# Human-operated batch/semi-automated tools leave a signature in the edit summary.
BATCH_TOOL_RE = re.compile(r"quickstatements|qs-dev|openrefine|toollabs:|toolforge:|petscan|cat-a-lot|"
                           r"visualfilechange|\bAWB\b|\(TW\)|twinkle|huggle|\[\[WP:HG|wikidata game|mix'n'match", re.I)
HASHTAG_RE = re.compile(r"(^|\s)#[A-Za-z]\w+")
IP_RE = re.compile(r"^(\d{1,3}(\.\d{1,3}){3}|[0-9A-Fa-f:]+:[0-9A-Fa-f:]+)$")

SCHEMA = [
    "CREATE CONSTRAINT editor_name IF NOT EXISTS FOR (e:Editor) REQUIRE e.name IS UNIQUE",
    "CREATE CONSTRAINT page_key IF NOT EXISTS FOR (p:Page) REQUIRE p.key IS UNIQUE",
    "CREATE CONSTRAINT wiki_name IF NOT EXISTS FOR (w:Wiki) REQUIRE w.name IS UNIQUE",
    "CREATE INDEX page_last_edit IF NOT EXISTS FOR (p:Page) ON (p.last_edit)",
    "CREATE INDEX edited_last IF NOT EXISTS FOR ()-[x:EDITED]-() ON (x.last)",
    "CREATE CONSTRAINT minute_t IF NOT EXISTS FOR (m:Minute) REQUIRE m.t IS UNIQUE",
]

# Per-minute counters for the live activity chart (not part of the model graph).
WRITE_MINUTES = """
UNWIND $rows AS r
MERGE (m:Minute {t: r.t})
  ON CREATE SET m.n = 0, m.n_bot = 0
SET m.n = m.n + r.n, m.n_bot = m.n_bot + r.n_bot
"""

WRITE = """
UNWIND $rows AS r
MERGE (e:Editor {name: r.user})
  ON CREATE SET e.first_seen = r.ts, e.n_edits = 0, e.n_new = 0, e.n_minor = 0,
                e.sum_abs_delta = 0, e.sum_comment_len = 0, e.n_empty_comment = 0,
                e.n_nonarticle = 0, e.sum_gap = 0.0, e.sum_gap_sq = 0.0, e.n_gap = 0,
                e.n_fast = 0, e.n_batch_tool = 0, e.n_hashtag = 0, e.n_autosummary = 0,
                e.sum_delta_sq = 0.0, e.hours = [h IN range(0, 23) | 0],
                e.bot = false, e.anon = r.anon
WITH e, r, CASE WHEN e.last_seen IS NULL OR r.ts < e.last_seen THEN null
               ELSE toFloat(r.ts - e.last_seen) END AS gap
SET e.n_edits = e.n_edits + 1,
    e.n_new = e.n_new + r.is_new,
    e.n_minor = e.n_minor + r.minor,
    e.sum_abs_delta = e.sum_abs_delta + abs(r.delta),
    e.sum_comment_len = e.sum_comment_len + r.comment_len,
    e.n_empty_comment = e.n_empty_comment + CASE WHEN r.comment_len = 0 THEN 1 ELSE 0 END,
    e.n_nonarticle = e.n_nonarticle + CASE WHEN r.ns = 0 THEN 0 ELSE 1 END,
    e.bot = e.bot OR r.bot,
    e.last_seen = CASE WHEN e.last_seen IS NULL OR r.ts > e.last_seen THEN r.ts ELSE e.last_seen END,
    e.sum_gap = e.sum_gap + coalesce(gap, 0.0),
    e.sum_gap_sq = e.sum_gap_sq + coalesce(gap * gap, 0.0),
    e.n_gap = e.n_gap + CASE WHEN gap IS NULL THEN 0 ELSE 1 END,
    e.n_fast = e.n_fast + CASE WHEN gap IS NOT NULL AND gap <= 5 THEN 1 ELSE 0 END,
    e.n_batch_tool = e.n_batch_tool + r.batch_tool,
    e.n_hashtag = e.n_hashtag + r.hashtag,
    e.n_autosummary = e.n_autosummary + r.autosummary,
    e.sum_delta_sq = e.sum_delta_sq + toFloat(r.delta) * r.delta,
    e.hours = [h IN range(0, 23) | e.hours[h] + CASE WHEN h = r.hour THEN 1 ELSE 0 END]
MERGE (w:Wiki {name: r.wiki})
MERGE (p:Page {key: r.wiki + '|' + r.title})
  ON CREATE SET p.wiki = r.wiki, p.title = r.title, p.namespace = r.ns,
                p.url = r.url, p.n_edits = 0, p.first_seen = r.ts
SET p.n_edits = p.n_edits + 1, p.last_edit = r.ts
MERGE (p)-[:IN_WIKI]->(w)
MERGE (e)-[x:EDITED]->(p)
  ON CREATE SET x.count = 0, x.bytes = 0, x.minor = 0, x.first = r.ts
SET x.count = x.count + 1, x.bytes = x.bytes + r.delta, x.minor = x.minor + r.minor, x.last = r.ts
"""


def to_row(e):
    """Turn one recentchange event into a flat row, or None if it is not an edit."""
    if e.get("type") not in ("edit", "new"):
        return None
    user = e.get("user")
    if not user or not e.get("title"):
        return None
    length = e.get("length") or {}
    delta = (length.get("new") or 0) - (length.get("old") or 0)
    return {
        "user": user,
        "anon": bool(IP_RE.match(user)) or user.startswith("~"),  # IPs and temporary accounts
        "bot": bool(e.get("bot")),
        "wiki": e["wiki"],
        "title": e["title"],
        "url": e.get("title_url") or e.get("meta", {}).get("uri", ""),
        "ns": int(e.get("namespace", 0)),
        "ts": int(e.get("timestamp") or time.time()),
        "delta": int(delta),
        "minor": 1 if e.get("minor") else 0,
        "is_new": 1 if e["type"] == "new" else 0,
        "comment_len": len(e.get("comment") or ""),
        "hour": int(e.get("timestamp") or time.time()) % 86400 // 3600,
        "batch_tool": 1 if BATCH_TOOL_RE.search(e.get("comment") or "") else 0,
        "hashtag": 1 if HASHTAG_RE.search(e.get("comment") or "") else 0,
        "autosummary": 1 if (e.get("comment") or "").startswith("/*") else 0,
    }


def parse_since(s):
    if not s:
        return None
    m = re.fullmatch(r"(\d+)([hm])", s)
    if m:
        n, unit = int(m[1]), m[2]
        dt = datetime.now(timezone.utc) - (timedelta(hours=n) if unit == "h" else timedelta(minutes=n))
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    return s  # assume ISO timestamp


def stream_events(since=None):
    """Yield parsed events forever, reconnecting on errors and resuming from the last event id."""
    last_id = None
    params = {"since": since} if since else {}
    while True:
        headers = {"User-Agent": config.USER_AGENT, "Accept": "text/event-stream"}
        if last_id:
            headers["Last-Event-ID"] = last_id
            params = {}
        try:
            with requests.get(config.STREAM_URL, params=params, headers=headers,
                              stream=True, timeout=(10, 60)) as r:
                r.raise_for_status()
                for line in r.iter_lines(decode_unicode=True):
                    if not line:
                        continue
                    if line.startswith("id: "):
                        last_id = line[4:]
                    elif line.startswith("data: "):
                        try:
                            yield json.loads(line[6:])
                        except json.JSONDecodeError:
                            continue
        except (requests.RequestException, ConnectionError) as ex:
            print(f"[collector] stream error: {ex}; reconnecting in 3s", flush=True)
            time.sleep(3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--since", help="replay from e.g. 6h, 30m or an ISO timestamp")
    ap.add_argument("--max-events", type=int, default=0, help="stop after N edits (0 = forever)")
    ap.add_argument("--batch", type=int, default=500)
    ap.add_argument("--resume", action="store_true",
                    help="continue from the newest event already stored (safe to use on every restart)")
    args = ap.parse_args()

    driver = GraphDatabase.driver(config.NEO4J_URI, auth=(config.NEO4J_USER, config.NEO4J_PASSWORD))
    with driver.session() as s:
        for q in SCHEMA:
            s.run(q)

    since = parse_since(args.since)
    if args.resume:
        with driver.session() as s:
            rec = s.run("MATCH (m:Meta {k: 'cursor'}) RETURN m.ts AS ts").single()
        if rec and rec["ts"]:
            since = datetime.fromtimestamp(rec["ts"] + 1, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            print(f"[collector] resuming from {since}", flush=True)

    buf, total, t0, last_flush = [], 0, time.time(), time.time()

    def flush():
        nonlocal buf, last_flush
        if buf:
            minutes = {}
            for r in buf:
                m = minutes.setdefault(r["ts"] // 60 * 60, {"t": r["ts"] // 60 * 60, "n": 0, "n_bot": 0})
                m["n"] += 1
                m["n_bot"] += int(r["bot"])
            with driver.session() as s:
                s.execute_write(lambda tx: tx.run(WRITE, rows=buf).consume())
                s.execute_write(lambda tx: tx.run(WRITE_MINUTES, rows=list(minutes.values())).consume())
                s.execute_write(lambda tx: tx.run(
                    "MERGE (m:Meta {k: 'cursor'}) SET m.ts = CASE WHEN m.ts IS NULL OR m.ts < $ts THEN $ts ELSE m.ts END",
                    ts=max(r["ts"] for r in buf)).consume())
        buf, last_flush = [], time.time()

    try:
        for ev in stream_events(since):
            row = to_row(ev)
            if row is None:
                continue
            buf.append(row)
            total += 1
            if len(buf) >= args.batch or time.time() - last_flush > 2:
                flush()
                if total % 5000 < args.batch:
                    lag = time.time() - row["ts"]
                    print(f"[collector] {total} edits, {total / (time.time() - t0):.0f}/s, "
                          f"stream lag {lag / 60:.1f} min", flush=True)
            if args.max_events and total >= args.max_events:
                break
    except KeyboardInterrupt:
        pass
    finally:
        flush()
        driver.close()
        print(f"[collector] done, {total} edits written")


if __name__ == "__main__":
    main()
