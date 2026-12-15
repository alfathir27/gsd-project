"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const axis = { fontSize: 12, fill: "#475569" };
const tip = { borderRadius: 10, border: "1px solid #e3ecfb", fontSize: 13 };

export function DegreeChart({ labels, bot, human }: { labels: string[]; bot: number[]; human: number[] }) {
  const data = labels.map((l, i) => ({ degree: l, Bot: bot[i], Manusia: human[i] }));
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ left: -14, right: 8, top: 20 }} barGap={3}>
        <CartesianGrid vertical={false} stroke="#e3ecfb" />
        <XAxis dataKey="degree" tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} unit="%" />
        <Tooltip contentStyle={tip} formatter={(v) => `${v}%`} />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        <Bar dataKey="Bot" fill="#ff7a45" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Manusia" fill="#2563eb" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HomophilyChart({ bot, human, base }: { bot: number; human: number; base: number }) {
  const data = [
    { k: "Tetangga akun bot", v: +(bot * 100).toFixed(1), c: "#ff7a45" },
    { k: "Tetangga akun manusia", v: +(human * 100).toFixed(1), c: "#2563eb" },
    { k: "Porsi bot di semua akun", v: +(base * 100).toFixed(1), c: "#94a3b8" },
  ];
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} layout="vertical" margin={{ left: 40, right: 48 }}>
        <XAxis type="number" hide domain={[0, 25]} />
        <YAxis type="category" dataKey="k" tick={axis} tickLine={false} axisLine={false} width={150} />
        <Bar dataKey="v" radius={[0, 6, 6, 0]} barSize={26} isAnimationActive={false}
          shape={(p: { x?: number; y?: number; width?: number; height?: number; payload?: { c: string } }) => (
            <rect x={p.x} y={p.y} width={p.width} height={p.height} rx={6} fill={p.payload?.c} />
          )}>
          <LabelList dataKey="v" position="right" formatter={(v) => `${v}%`} style={{ fontSize: 13, fill: "#0b1b3f", fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ModelChart({ rows }: { rows: { name: string; pr: number; prStd: number; f1: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={rows} margin={{ left: -14, right: 8, top: 24 }}>
        <CartesianGrid vertical={false} stroke="#e3ecfb" />
        <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0.4, 0.7]} />
        <Tooltip contentStyle={tip} formatter={(v) => Number(v).toFixed(3)} />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        <Bar dataKey="pr" name="PR-AUC" fill="#2563eb" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="pr" position="top" formatter={(v) => Number(v).toFixed(3)} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
        <Bar dataKey="f1" name="F1" fill="#93c5fd" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="f1" position="top" formatter={(v) => Number(v).toFixed(3)} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HomophilyWikiChart({ rows }: { rows: { wiki: string; h_bot: number | null; h_human: number | null }[] }) {
  const data = rows.map((r) => ({ wiki: r.wiki, Bot: r.h_bot === null ? 0 : +(r.h_bot * 100).toFixed(1), Manusia: r.h_human === null ? 0 : +(r.h_human * 100).toFixed(1) }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ left: -14, right: 8, top: 22 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="#e3ecfb" />
        <XAxis dataKey="wiki" tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} unit="%" />
        <Tooltip contentStyle={tip} formatter={(v) => `${v}%`} />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        <Bar dataKey="Bot" fill="#ff7a45" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="Bot" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
        <Bar dataKey="Manusia" fill="#2563eb" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="Manusia" position="top" formatter={(v) => `${v}%`} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TemporalChart({ rows }: { rows: { name: string; a: number; bAll: number; bNew: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={rows} margin={{ left: -14, right: 8, top: 24 }} barGap={3}>
        <CartesianGrid vertical={false} stroke="#e3ecfb" />
        <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, 1]} />
        <Tooltip contentStyle={tip} formatter={(v) => Number(v).toFixed(3)} />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        <Bar dataKey="a" name="Snapshot A (pembagian acak)" fill="#93c5fd" radius={[4, 4, 0, 0]} />
        <Bar dataKey="bAll" name="Snapshot B, semua akun" fill="#2563eb" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="bAll" position="top" formatter={(v) => Number(v).toFixed(2)} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
        <Bar dataKey="bNew" name="Snapshot B, akun baru" fill="#ff7a45" radius={[4, 4, 0, 0]}>
          <LabelList dataKey="bNew" position="top" formatter={(v) => Number(v).toFixed(2)} style={{ fontSize: 11, fill: "#0b1b3f" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
