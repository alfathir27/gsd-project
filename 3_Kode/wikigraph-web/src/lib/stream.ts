"use client";

import { useEffect, useRef, useState } from "react";
import { wikiInfo } from "@/lib/wiki";

const STREAM_URL = "https://stream.wikimedia.org/v2/stream/recentchange";

export type WikiScope = "all" | "wikipedia" | "wikidata" | "commons";

export type Edit = {
  id: number;
  user: string;
  bot: boolean;
  anon: boolean;
  wiki: string;
  title: string;
  url: string;
  ts: number;
  delta: number;
  isNew: boolean;
  minor: boolean;
  ns: number;
};

export type GNode = {
  id: string;
  kind: "editor" | "page" | "wiki";
  label: string;
  wiki?: string;
  flagBot?: boolean;
  anon?: boolean;
  degree: number;
  born: number;
  edits?: number;
  editors?: number;
  pages?: number;
  ns?: number;
  url?: string;
  x?: number;
  y?: number;
};
export type GLink = {
  source: string | GNode;
  target: string | GNode;
  key: string;
  kind?: "edited" | "in_wiki";
  count?: number;
  bytes?: number;
  minor?: number;
  created?: number;
  first?: number;
  last?: number;
};

export const nodeId = (x: string | GNode) => (typeof x === "string" ? x : x.id);

export type MinuteBucket = { t: number; human: number; bot: number };

export type Snapshot = {
  connected: boolean;
  perSecond: number;
  total: number;
  feed: Edit[];
  graph: { nodes: GNode[]; links: GLink[] };
  minutes: MinuteBucket[];
  trending: { key: string; title: string; wiki: string; editors: number; url: string }[];
  windowStats: { editors: number; pages: number; wikis: number; flagBots: number; edits: number };
  editsByUser: Map<string, Edit[]>;
};

const IP_RE = /^(\d{1,3}(\.\d{1,3}){3}|[0-9A-Fa-f:]+:[0-9A-Fa-f:]+)$/;

export function wikiScope(wiki: string): Exclude<WikiScope, "all"> | "other" {
  if (wiki === "wikidatawiki") return "wikidata";
  if (wiki === "commonswiki") return "commons";
  if (wiki.endsWith("wiki")) return "wikipedia";
  return "other";
}

/** Reads Wikimedia EventStreams directly in the browser and keeps a rolling editor-page graph. */
export function useWikiStream({ windowSize, scope, paused }: { windowSize: number; scope: WikiScope; paused: boolean }) {
  const edits = useRef<Edit[]>([]);
  const feed = useRef<Edit[]>([]);
  const minutes = useRef<Map<number, MinuteBucket>>(new Map());
  const arrivals = useRef<number[]>([]);
  const total = useRef(0);
  const nodes = useRef<Map<string, GNode>>(new Map());
  const byUser = useRef<Map<string, Edit[]>>(new Map());
  const pageHist = useRef<Map<string, { title: string; wiki: string; url: string; users: Map<string, number> }>>(new Map());
  const [snap, setSnap] = useState<Snapshot>({
    connected: false, perSecond: 0, total: 0, feed: [], graph: { nodes: [], links: [] }, minutes: [], trending: [],
    windowStats: { editors: 0, pages: 0, wikis: 0, flagBots: 0, edits: 0 }, editsByUser: new Map(),
  });
  const cfg = useRef({ windowSize, scope, paused });
  useEffect(() => { cfg.current = { windowSize, scope, paused }; }, [windowSize, scope, paused]);
  const [connected, setConnected] = useState(false);
  const lastMsg = useRef(0);
  const startMinute = useRef(0);

  useEffect(() => {
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let seq = 0;
    startMinute.current = Math.floor(Date.now() / 60000) * 60;
    const open = () => {
      es = new EventSource(STREAM_URL);
      es.onopen = () => setConnected(true);
      es.onerror = () => {
        setConnected(false);
        es?.close();
        retry = setTimeout(open, 3000);
      };
      es.onmessage = (msg) => {
        lastMsg.current = Date.now();
        let e: Record<string, unknown>;
        try { e = JSON.parse(msg.data); } catch { return; }
        if (e.type !== "edit" && e.type !== "new") return;
        const user = String(e.user ?? "");
        if (!user || !e.title) return;
        const len = (e.length ?? {}) as { old?: number; new?: number };
        const ed: Edit = {
          id: seq++, user, bot: Boolean(e.bot), anon: IP_RE.test(user) || user.startsWith("~"),
          wiki: String(e.wiki), title: String(e.title), url: String(e.title_url ?? ""),
          ts: Number(e.timestamp) || Date.now() / 1000, delta: (len.new ?? 0) - (len.old ?? 0), isNew: e.type === "new",
          minor: Boolean(e.minor), ns: Number(e.namespace ?? 0),
        };
        total.current += 1;
        arrivals.current.push(Date.now());
        const m = Math.floor(ed.ts / 60) * 60;
        const b = minutes.current.get(m) ?? { t: m, human: 0, bot: 0 };
        if (ed.bot) b.bot += 1; else b.human += 1;
        minutes.current.set(m, b);
        const { scope: sc, windowSize: ws } = cfg.current;
        if (sc !== "all" && wikiScope(ed.wiki) !== sc) return;
        const pk = ed.wiki + "|" + ed.title;
        const ph = pageHist.current.get(pk) ?? { title: ed.title, wiki: ed.wiki, url: ed.url, users: new Map() };
        ph.users.set(ed.user, ed.ts);
        pageHist.current.set(pk, ph);
        edits.current.push(ed);
        if (edits.current.length > ws) edits.current.splice(0, edits.current.length - ws);
        feed.current.unshift(ed);
        if (feed.current.length > 60) feed.current.length = 60;
        const list = byUser.current.get(user) ?? [];
        list.unshift(ed);
        if (list.length > 20) list.length = 20;
        byUser.current.set(user, list);
      };
    };
    open();
    return () => { es?.close(); if (retry) clearTimeout(retry); };
  }, []);
  useEffect(() => { edits.current = []; feed.current = []; nodes.current = new Map(); pageHist.current = new Map(); }, [scope]);
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const live = connected || now - lastMsg.current < 5000;
      arrivals.current = arrivals.current.filter((t) => now - t < 10_000);
      const cutoff = Math.floor(now / 1000 / 60) * 60 - 14 * 60;
      for (const k of minutes.current.keys()) if (k < cutoff) minutes.current.delete(k);
      if (cfg.current.paused) {
        setSnap((s) => ({ ...s, connected: live, perSecond: arrivals.current.length / 10, total: total.current }));
        return;
      }
      // rebuild graph from the window, reusing node objects so the layout stays stable
      const win = edits.current;
      const keep = new Map<string, GNode>();
      const links = new Map<string, GLink>();
      const touch = (id: string, make: () => GNode) => {
        let n = keep.get(id);
        if (!n) {
          n = nodes.current.get(id) ?? make();
          n.edits = 0;
          keep.set(id, n);
        }
        n.edits = (n.edits ?? 0) + 1;
        return n;
      };
      for (const ed of win) {
        const eid = "u:" + ed.user, pid = "p:" + ed.wiki + "|" + ed.title, wid = "w:" + ed.wiki;
        const en = touch(eid, () => ({ id: eid, kind: "editor", label: ed.user, degree: 0, born: now }));
        en.flagBot = (en.flagBot ?? false) || ed.bot; en.anon = ed.anon;
        const pn = touch(pid, () => ({ id: pid, kind: "page", label: ed.title, wiki: ed.wiki, degree: 0, born: now }));
        pn.ns = ed.ns; pn.url = ed.url;
        touch(wid, () => ({ id: wid, kind: "wiki", label: wikiInfo(ed.wiki).short, wiki: ed.wiki, degree: 0, born: now }));
        const lk = eid + ">" + pid;
        const l = links.get(lk) ?? { source: eid, target: pid, key: lk, kind: "edited", count: 0, bytes: 0, minor: 0, created: 0, first: ed.ts, last: ed.ts };
        l.count! += 1;
        l.bytes! += ed.delta;
        l.minor! += ed.minor ? 1 : 0;
        l.created! += ed.isNew ? 1 : 0;
        l.first = Math.min(l.first!, ed.ts);
        l.last = Math.max(l.last!, ed.ts);
        links.set(lk, l);
        const wk = pid + ">" + wid;
        if (!links.has(wk)) links.set(wk, { source: pid, target: wid, key: wk, kind: "in_wiki" });
      }
      for (const n of keep.values()) { n.degree = 0; n.editors = 0; n.pages = 0; }
      for (const l of links.values()) {
        const s = keep.get(l.source as string)!, t = keep.get(l.target as string)!;
        s.degree += 1;
        t.degree += 1;
        if (l.kind === "edited") { s.pages! += 1; t.editors! += 1; } else { t.pages! += 1; }
      }
      nodes.current = keep;
      const horizon = now / 1000 - 600;
      const trending: Snapshot["trending"] = [];
      for (const [pk, ph] of pageHist.current) {
        for (const [u, t] of ph.users) if (t < horizon) ph.users.delete(u);
        if (ph.users.size === 0) { pageHist.current.delete(pk); continue; }
        if (ph.users.size >= 2) trending.push({ key: pk, title: ph.title, wiki: ph.wiki, editors: ph.users.size, url: ph.url });
      }
      trending.sort((a, b) => b.editors - a.editors);
      trending.length = Math.min(trending.length, 8);
      const editorsArr = [...keep.values()].filter((n) => n.kind === "editor");
      const wikiCount = [...keep.values()].filter((n) => n.kind === "wiki").length;
      setSnap({
        connected: live,
        perSecond: arrivals.current.length / 10,
        total: total.current,
        feed: feed.current.slice(0, 40),
        graph: { nodes: [...keep.values()], links: [...links.values()] },
        // only complete minutes: skip the one still running and the partial one when the page opened
        minutes: [...minutes.current.values()].filter((m) => m.t > startMinute.current && m.t < Math.floor(now / 60000) * 60).sort((a, b) => a.t - b.t),
        trending,
        windowStats: { editors: editorsArr.length, pages: keep.size - editorsArr.length - wikiCount, wikis: wikiCount, flagBots: editorsArr.filter((n) => n.flagBot).length, edits: win.length },
        editsByUser: byUser.current,
      });
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [connected]);

  return snap;
}
