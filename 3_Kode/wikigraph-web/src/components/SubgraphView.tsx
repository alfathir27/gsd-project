"use client";

import { useMemo } from "react";
import LiveGraph from "@/components/LiveGraph";
import type { GNode } from "@/lib/stream";

type Raw = { nodes: { id: string; kind: string; label: string; center?: boolean }[]; links: { source: string; target: string }[] };
const COLOR: Record<string, string> = { bot: "#ff7a45", human: "#2563eb", anon: "#94a3b8", page: "#93c5fd", wiki: "#1e3a8a" };

export default function SubgraphView({ data }: { data: Raw }) {
  const graph = useMemo(() => {
    const kinds = new Map(data.nodes.map((n) => [n.id, n.kind]));
    const deg = new Map<string, number>();
    data.links.forEach((l) => { deg.set(l.source, (deg.get(l.source) ?? 0) + 1); deg.set(l.target, (deg.get(l.target) ?? 0) + 1); });
    const nodes: GNode[] = data.nodes.map((n) => ({
      id: n.id, kind: n.kind === "wiki" ? "wiki" : n.kind === "page" ? "page" : "editor", label: n.kind === "page" && !n.center ? "" : n.label,
      degree: deg.get(n.id) ?? 1, born: 0, anon: n.kind === "anon",
    }));
    const links = data.links.map((l) => ({ ...l, key: l.source + ">" + l.target, kind: kinds.get(l.target) === "wiki" ? "in_wiki" as const : "edited" as const }));
    return { nodes, links, kinds };
  }, [data]);
  return (
    <LiveGraph graph={{ nodes: graph.nodes, links: graph.links }} scores={null} height={460} background="#ffffff" labelAll
      colorOf={(n) => COLOR[graph.kinds.get(n.id) ?? "page"]} />
  );
}
