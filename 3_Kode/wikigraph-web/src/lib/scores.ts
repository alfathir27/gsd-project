"use client";

import { useEffect, useState } from "react";

/** [P(bot), label (0 manusia, 1 flag Wikimedia, 2 nama akun bot), jumlah edit, degree, jumlah wiki] */
export type ScoreRow = [number, 0 | 1 | 2, number, number, number];
export type Scores = { generated_at: number; model: string; threshold: number; editors: Record<string, ScoreRow> };

let cache: Promise<Scores> | null = null;

export function useScores() {
  const [scores, setScores] = useState<Scores | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    cache ??= fetch("/data/scores.json").then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    });
    cache.then(setScores).catch(() => setError(true));
  }, []);
  return { scores, error };
}

export type Verdict = "bot-flag" | "bot-model" | "human" | "anon" | "unknown";

export function verdict(user: string, flagBot: boolean, anon: boolean, scores: Scores | null): { v: Verdict; p: number | null } {
  if (anon) return { v: "anon", p: null };
  const row = scores?.editors[user];
  if (flagBot) return { v: "bot-flag", p: row ? row[0] : null };
  if (!row) return { v: "unknown", p: null };
  return { v: row[0] >= scores!.threshold ? "bot-model" : "human", p: row[0] };
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  "bot-flag": "Bot (flag)",
  "bot-model": "Terdeteksi bot",
  human: "Manusia",
  anon: "Anonim",
  unknown: "Belum dinilai",
};

export const VERDICT_COLOR: Record<Verdict, string> = {
  "bot-flag": "#ff7a45",
  "bot-model": "#ffb088",
  human: "#4f8cff",
  anon: "#94a3b8",
  unknown: "#b4c6ff",
};
