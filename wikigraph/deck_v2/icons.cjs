const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const OUT = process.argv[2];
const ICONS = {
  stream: "FaTowerBroadcast", db: "FaDatabase", gnn: "FaBrain", dash: "FaChartLine", robot: "FaRobot", user: "FaUserPen",
  question: "FaCircleQuestion", flag: "FaFlag", network: "FaCircleNodes", search: "FaMagnifyingGlass", bolt: "FaBolt", code: "FaCode",
  layer: "FaLayerGroup", table: "FaTableCells", clock: "FaClock", comment: "FaCommentDots", file: "FaFileLines", globe: "FaGlobe",
  fire: "FaFire", clone: "FaClone", eye: "FaEye", check: "FaCircleCheck", rocket: "FaRocket", book: "FaBookOpen", filter: "FaFilter",
  diagram: "FaDiagramProject", target: "FaBullseye", users: "FaUsers", gears: "FaGears", sitemap: "FaSitemap", chart: "FaChartColumn",
  wand: "FaWandMagicSparkles", link: "FaLink", signal: "FaSignal", mask: "FaMask", calc: "FaCalculator", shield: "FaShieldHalved",
  wrench: "FaScrewdriverWrench", graduate: "FaGraduationCap", play: "FaCirclePlay", list: "FaListCheck", hash: "FaHashtag",
};
const VARIANTS = {
  blue: { g1: "#3B82F6", g2: "#1D4ED8", fg: "#FFFFFF", shadow: true },
  orange: { g1: "#FF9A62", g2: "#F2622E", fg: "#FFFFFF", shadow: true },
  soft: { g1: "#E8F0FF", g2: "#D6E4FF", fg: "#2563EB", shadow: false },
  white: { g1: "#FFFFFF", g2: "#EAF1FF", fg: "#1D4ED8", shadow: true },
};
(async () => {
  for (const [key, comp] of Object.entries(ICONS)) {
    const Icon = fa[comp];
    if (!Icon) { console.error("missing", comp); continue; }
    const glyph = renderToStaticMarkup(React.createElement(Icon, { size: 110 }));
    const inner = glyph.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    const vb = (glyph.match(/viewBox="([^"]+)"/) || [])[1] || "0 0 512 512";
    for (const [vname, v] of Object.entries(VARIANTS)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v.g1}"/><stop offset="1" stop-color="${v.g2}"/></linearGradient>
        <filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#1E3A8A" flood-opacity="0.28"/></filter></defs>
        <circle cx="160" cy="152" r="118" fill="url(#g)" ${v.shadow ? 'filter="url(#s)"' : ""}/>
        <svg x="100" y="92" width="120" height="120" viewBox="${vb}" fill="${v.fg}">${inner}</svg></svg>`;
      await sharp(Buffer.from(svg)).png().toFile(`${OUT}/ic_${key}_${vname}.png`);
    }
  }
  console.log("icons ok");
})();
