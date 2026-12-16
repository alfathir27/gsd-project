import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { forceX, forceY } from "d3-force";
import type { GLink, GNode } from "@/lib/stream";
import { wikiInfo } from "@/lib/wiki";
import { type Scores, verdict, VERDICT_COLOR } from "@/lib/scores";

// the canvas library touches `window`, so it must only load in the browser
const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

type Props = {
  graph: { nodes: GNode[]; links: GLink[] };
  scores: Scores | null;
  height: number;
  onSelect?: (user: string) => void;
  background?: string;
  labelAll?: boolean;
  colorOf?: (n: GNode) => string;
  showWeight?: boolean;
  showCounts?: boolean;
  selectedId?: string | null;
  onInspect?: (sel: { type: "node" | "link"; id: string }) => void;
};

const clock = (ts?: number) => (ts ? new Date(ts * 1000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "-");

function linkTooltip(l: GLink) {
  if (l.kind === "in_wiki") return "IN_WIKI: halaman ini milik wiki tersebut";
  const b = l.bytes ?? 0;
  return `EDITED | disunting ${l.count} kali | perubahan ${b > 0 ? "+" : ""}${b} byte | minor ${l.minor} | terakhir ${clock(l.last)}`;
}

function nodeColor(n: GNode, scores: Scores | null, dark: boolean) {
  if (n.kind === "wiki") return dark ? "#e2e8f0" : "#1e3a8a";
  if (n.kind === "page") return "#93c5fd";
  return VERDICT_COLOR[verdict(n.label, !!n.flagBot, !!n.anon, scores).v];
}

export default function LiveGraph({ graph, scores, height, onSelect, background = "rgba(0,0,0,0)", labelAll = false, colorOf, showWeight = false, showCounts = false, selectedId = null, onInspect }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fg = useRef<any>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const f = fg.current;
    if (!f) return;
    f.d3Force("charge")?.strength(-34).distanceMax(220);
    f.d3Force("link")
      ?.distance((l: GLink) => (l.kind === "in_wiki" ? 70 : 22))
      .strength((l: GLink) => {
        if (l.kind === "in_wiki") return 0.04;
        const s = l.source as GNode, t = l.target as GNode;
        return 1 / Math.max(1, Math.min(s.degree ?? 1, t.degree ?? 1));
      });
    // gentle gravity keeps the many small components near the centre instead of drifting away
    f.d3Force("x", forceX(0).strength(0.035));
    f.d3Force("y", forceY(0).strength(0.05));
  }, [graph]);

  // the live graph never fully settles (new edits every second), so re-fit the view on a timer
  const lastFit = useRef(0);
  useEffect(() => {
    const now = Date.now();
    if (now - lastFit.current < 3000 || graph.nodes.length === 0) return;
    lastFit.current = now;
    const t = setTimeout(() => fg.current?.zoomToFit(800, 40), 400);
    return () => clearTimeout(t);
  }, [graph]);

  const data = useMemo(() => graph, [graph]);
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const dark = background !== "#ffffff";

  return (
    <div ref={wrap} className="w-full" style={{ height }}>
      <ForceGraph2D
        ref={fg}
        width={width}
        height={height}
        graphData={data}
        backgroundColor={background}
        cooldownTicks={reduceMotion ? 0 : 120}
        onEngineStop={() => fg.current?.zoomToFit(600, 40)}
        d3VelocityDecay={0.35}
        linkColor={(l: object) => {
          const wikiLink = (l as GLink).kind === "in_wiki";
          if (dark) return wikiLink ? "rgba(226,232,240,0.12)" : "rgba(191,219,254,0.28)";
          return wikiLink ? "rgba(30,58,138,0.25)" : "rgba(71,85,105,0.3)";
        }}
        linkWidth={(l: object) => {
          const g = l as GLink;
          const w = showWeight && g.kind === "edited" ? 0.8 + Math.log2(g.count ?? 1) * 0.9 : 1;
          return g.key === selectedId ? w + 2 : Math.min(w, 4.5);
        }}
        linkLabel={(l: object) => linkTooltip(l as GLink)}
        onLinkClick={(l: object) => onInspect?.({ type: "link", id: (l as GLink).key })}
        linkCanvasObjectMode={() => (showCounts ? "after" : undefined)}
        linkCanvasObject={(l: object, ctx: CanvasRenderingContext2D, scale: number) => {
          const g = l as GLink;
          if (g.kind !== "edited" || !g.count) return;
          if (g.count < 2 && scale < 2.2) return;
          const s = g.source as GNode, t = g.target as GNode;
          if (typeof s !== "object" || typeof t !== "object") return;
          const x = ((s.x ?? 0) + (t.x ?? 0)) / 2, y = ((s.y ?? 0) + (t.y ?? 0)) / 2;
          const text = `${g.count}x`;
          ctx.font = `700 ${9 / scale}px "Plus Jakarta Sans", sans-serif`;
          const w = ctx.measureText(text).width + 4 / scale;
          ctx.fillStyle = dark ? "rgba(15,30,80,0.85)" : "rgba(255,255,255,0.9)";
          ctx.fillRect(x - w / 2, y - 6 / scale, w, 12 / scale);
          ctx.fillStyle = dark ? "#fde68a" : "#b45309";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, x, y);
          ctx.textBaseline = "alphabetic";
        }}
        linkLineDash={(l: object) => ((l as GLink).kind === "in_wiki" ? [3, 3] : null)}
        nodeLabel={(n: object) => {
          const g = n as GNode;
          if (g.kind === "wiki") return `Wiki: ${wikiInfo(g.wiki ?? g.label).full} | ${g.pages ?? g.degree} halaman di graf`;
          if (g.kind === "page") return g.wiki ? `Halaman: ${g.label} | ${wikiInfo(g.wiki).full} | ${g.editors ?? 0} editor` : `Halaman: ${g.label}`;
          return g.edits ? `Editor: ${g.label} | ${g.edits} suntingan di graf` : g.label;
        }}
        onNodeClick={(n: object) => {
          const g = n as GNode;
          onInspect?.({ type: "node", id: g.id });
          if (g.kind === "editor" && !g.anon) onSelect?.(g.label);
        }}
        nodeCanvasObject={(n: object, ctx: CanvasRenderingContext2D, scale: number) => {
          const g = n as GNode;
          const x = g.x ?? 0, y = g.y ?? 0;
          const age = Math.min(1, (Date.now() - g.born) / 900);
          const base = g.kind === "wiki" ? 5 + Math.min(7, Math.sqrt(g.degree) * 0.7)
            : g.kind === "page" ? 2.2 + Math.min(4, g.degree * 0.6) : 3.2 + Math.min(6, Math.sqrt(g.degree) * 1.4);
          const r = base * (reduceMotion ? 1 : 0.4 + 0.6 * age);
          const color = colorOf ? colorOf(g) : nodeColor(g, scores, dark);
          if (dark && g.kind === "editor") {
            ctx.beginPath();
            ctx.arc(x, y, r * 2.4, 0, 2 * Math.PI);
            ctx.fillStyle = color + "33";
            ctx.fill();
          }
          ctx.fillStyle = color;
          if (g.kind === "wiki") {
            ctx.beginPath();
            ctx.moveTo(x, y - r * 1.3);
            ctx.lineTo(x + r * 1.3, y);
            ctx.lineTo(x, y + r * 1.3);
            ctx.lineTo(x - r * 1.3, y);
            ctx.closePath();
            ctx.fill();
          } else if (g.kind === "page") {
            ctx.beginPath();
            ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.fill();
          }
          if (g.id === selectedId) {
            ctx.beginPath();
            ctx.arc(x, y, r * 1.9 + 2 / scale, 0, 2 * Math.PI);
            ctx.strokeStyle = "#fde68a";
            ctx.lineWidth = 2 / scale;
            ctx.stroke();
          }
          const showLabel = g.kind !== "wiki" && (labelAll ? g.kind === "editor" || g.degree > 3 : g.kind === "editor" && (g.degree >= 4 || g.flagBot) && scale > 1.4);
          if (showLabel) {
            ctx.font = `600 ${11 / scale}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = dark ? "rgba(230,238,255,0.85)" : "#0e1a3a";
            ctx.textAlign = "center";
            ctx.fillText(g.label.slice(0, 24), x, y - r - 3 / scale);
          }
        }}
        nodePointerAreaPaint={(n: object, color: string, ctx: CanvasRenderingContext2D) => {
          const g = n as GNode;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(g.x ?? 0, g.y ?? 0, 8, 0, 2 * Math.PI);
          ctx.fill();
        }}
      />
    </div>
  );
}
