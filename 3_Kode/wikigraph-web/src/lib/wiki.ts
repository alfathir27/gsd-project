/** Mengubah nama database wiki dari EventStreams (mis. "idwiki", "enwiktionary") menjadi nama yang mudah dibaca. */

const SPECIAL: Record<string, { project: string; short: string }> = {
  wikidatawiki: { project: "Wikidata", short: "Wikidata" },
  commonswiki: { project: "Wikimedia Commons", short: "Commons" },
  metawiki: { project: "Meta-Wiki", short: "Meta" },
  specieswiki: { project: "Wikispecies", short: "Species" },
  mediawikiwiki: { project: "MediaWiki.org", short: "MediaWiki" },
  sourceswiki: { project: "Wikisource multibahasa", short: "Wikisource" },
  foundationwiki: { project: "Wikimedia Foundation", short: "Foundation" },
  incubatorwiki: { project: "Wikimedia Incubator", short: "Incubator" },
};

// urutan penting: akhiran yang lebih panjang dicek dulu
const PROJECTS: [string, string][] = [
  ["wiktionary", "Wiktionary"],
  ["wikisource", "Wikisource"],
  ["wikiquote", "Wikiquote"],
  ["wikibooks", "Wikibooks"],
  ["wikinews", "Wikinews"],
  ["wikivoyage", "Wikivoyage"],
  ["wikiversity", "Wikiversity"],
  ["wiki", "Wikipedia"],
];

export type WikiInfo = {
  /** nama database asli, sama dengan properti Wiki.name di Neo4j */
  db: string;
  /** kode bahasa, mis. "id"; kosong untuk wiki multibahasa seperti Wikidata */
  lang: string;
  /** nama bahasa dalam bahasa Indonesia, mis. "Indonesia" */
  langName: string;
  project: string;
  /** label pendek untuk graf, mis. "Wikipedia (id)" */
  short: string;
  /** label lengkap, mis. "Wikipedia bahasa Indonesia (idwiki)" */
  full: string;
};

let names: Intl.DisplayNames | null = null;
function languageName(code: string): string {
  try {
    names ??= new Intl.DisplayNames(["id"], { type: "language" });
    const n = names.of(code);
    return n && n !== code ? n.replace(/^bahasa /i, "") : code;
  } catch {
    return code;
  }
}

const cache = new Map<string, WikiInfo>();

export function wikiInfo(db: string): WikiInfo {
  const hit = cache.get(db);
  if (hit) return hit;
  let info: WikiInfo;
  const special = SPECIAL[db];
  if (special) {
    info = { db, lang: "", langName: "multibahasa", project: special.project, short: special.short, full: `${special.project} (${db})` };
  } else {
    const match = PROJECTS.find(([suffix]) => db.endsWith(suffix));
    const project = match ? match[1] : db;
    const lang = match ? db.slice(0, -match[0].length).replace(/_/g, "-") : "";
    const langName = lang ? languageName(lang) : "";
    info = {
      db, lang, langName, project,
      short: lang ? `${project} (${lang})` : project,
      full: lang ? `${project} bahasa ${langName} (${db})` : `${project} (${db})`,
    };
  }
  cache.set(db, info);
  return info;
}
