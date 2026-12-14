// Builds a red stats card (dark + light SVG): all-time contributions, streaks and top languages.
// Usage: GITHUB_TOKEN=... LOGIN=aldiyusronazar node .github/scripts/stats.mjs
// STATS_TOKEN (optional, a personal token) lets private repos count toward languages.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const LOGIN = process.env.LOGIN || "aldiyusronazar";
const token = process.env.STATS_TOKEN || process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");
const EXCLUDE = new Set((process.env.EXCLUDE_LANGS ?? "HTML,CSS,SCSS,Batchfile,CMake,Makefile,Dockerfile,Procfile").split(",").map(s => s.trim().toLowerCase()));

async function gql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "stats-action" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors || json));
  return json.data;
}

// --- contributions, year by year since the account was made
const { user } = await gql(`query($login:String!){user(login:$login){createdAt}}`, { login: LOGIN });
const now = new Date();
const days = new Map();
for (let y = new Date(user.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
  const from = `${y}-01-01T00:00:00Z`, to = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
  const d = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){
    contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`, { login: LOGIN, from, to });
  for (const w of d.user.contributionsCollection.contributionCalendar.weeks)
    for (const c of w.contributionDays) if (c.date >= `${y}-01-01` && c.date <= `${y}-12-31` && c.date >= user.createdAt.slice(0, 10)) days.set(c.date, c.contributionCount);
}
const dates = [...days.keys()].sort();
const total = dates.reduce((a, d) => a + days.get(d), 0);
let longest = { n: 0 }, run = { n: 0 };
for (const d of dates) {
  if (days.get(d) > 0) { run = run.n ? { ...run, n: run.n + 1, end: d } : { n: 1, start: d, end: d }; if (run.n > longest.n) longest = run; }
  else run = { n: 0 };
}
// current streak: counts back from today, or from yesterday when today has nothing yet
let i = dates.length - 1;
if (i >= 0 && days.get(dates[i]) === 0) i--;
let current = { n: 0 };
for (; i >= 0 && days.get(dates[i]) > 0; i--) current = { n: current.n + 1, start: dates[i], end: current.end || dates[i] };

// --- languages across owned, non-fork repos
const sizes = new Map();
let cursor = null;
do {
  const d = await gql(`query($login:String!,$after:String){user(login:$login){repositories(first:100,after:$after,ownerAffiliations:OWNER,isFork:false){
    pageInfo{hasNextPage endCursor} nodes{languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`, { login: LOGIN, after: cursor });
  const r = d.user.repositories;
  for (const n of r.nodes) for (const e of n.languages.edges)
    if (!EXCLUDE.has(e.node.name.toLowerCase())) sizes.set(e.node.name, (sizes.get(e.node.name) || 0) + e.size);
  cursor = r.pageInfo.hasNextPage ? r.pageInfo.endCursor : null;
} while (cursor);
const langTotal = [...sizes.values()].reduce((a, b) => a + b, 0) || 1;
const langs = [...sizes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, s]) => ({ name, pct: (s / langTotal) * 100 }));

// --- render
const font = readFileSync(new URL("../../assets/fonts/elevaze-bold-subset.woff2", import.meta.url)).toString("base64");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = d => { const x = new Date(d + "T00:00:00Z"); return `${MON[x.getUTCMonth()]} ${x.getUTCDate()}, ${x.getUTCFullYear()}`; };
const range = s => (s.n ? (s.start === s.end ? fmt(s.start) : `${fmt(s.start)} – ${fmt(s.end)}`) : "No streak yet");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const THEMES = {
  dark: { bg: "#0d1117", line: "#21262d", text: "#8b949e", ink: "#e6edf3", red: "#ff0000", track: "#161b22", shades: ["#c9d1d9", "#8b949e", "#57606a", "#ff0000", "#b81c1c", "#6e1111"] },
  light: { bg: "#ffffff", line: "#d0d7de", text: "#57606a", ink: "#1f2328", red: "#ff0000", track: "#eaeef2", shades: ["#afb8c1", "#6e7781", "#424a53", "#e62e2e", "#a31414", "#5c0b0b"] },
};
const W = 782, H = 250, COL = W / 3;
function render(t) {
  const stat = (i, label, value, sub, hot) => `
  <g transform="translate(${i * COL},0)">
    <text x="${COL / 2}" y="30" class="lbl" text-anchor="middle">${label}</text>
    <text x="${COL / 2}" y="82" class="num" text-anchor="middle" fill="${hot ? t.red : t.ink}">${value}</text>
    <text x="${COL / 2}" y="106" class="sub" text-anchor="middle">${esc(sub)}</text>
  </g>`;
  let x = 0;
  const bar = langs.map((l, i) => { const w = (l.pct / 100) * (W - 48); const r = `<rect x="${24 + x}" y="160" width="${Math.max(w - 2, 1).toFixed(1)}" height="8" fill="${t.shades[i]}"/>`; x += w; return r; }).join("");
  const list = langs.map((l, i) => {
    const cx = 24 + (i % 3) * ((W - 48) / 3), cy = 194 + Math.floor(i / 3) * 24;
    return `<rect x="${cx}" y="${cy - 8}" width="9" height="9" fill="${t.shades[i]}"/><text x="${cx + 16}" y="${cy}" class="lang">${esc(l.name)} <tspan fill="${t.text}">${l.pct.toFixed(1)}%</tspan></text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${total} contributions, current streak ${current.n} days, longest streak ${longest.n} days">
<style>
@font-face{font-family:"Elevaze";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:700}
.lbl{font:600 10px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em;fill:${t.text}}
.num{font:700 34px "Elevaze",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.sub{font:11px -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;fill:${t.text}}
.lang{font:600 12px -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;fill:${t.ink}}
</style>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${t.bg}" stroke="${t.line}"/>
${stat(0, "TOTAL CONTRIBUTIONS", total.toLocaleString("en-US"), `${fmt(dates[0])} – Present`)}
${stat(1, "CURRENT STREAK", `${current.n} DAY${current.n === 1 ? "" : "S"}`, range(current), true)}
${stat(2, "LONGEST STREAK", `${longest.n} DAY${longest.n === 1 ? "" : "S"}`, range(longest))}
<line x1="${COL}" y1="18" x2="${COL}" y2="112" stroke="${t.line}"/><line x1="${COL * 2}" y1="18" x2="${COL * 2}" y2="112" stroke="${t.line}"/>
<line x1="0" y1="128" x2="${W}" y2="128" stroke="${t.line}"/>
<text x="24" y="150" class="lbl">TOP LANGUAGES</text>
<rect x="24" y="160" width="${W - 48}" height="8" fill="${t.track}"/>
${bar}
${list}
</svg>
`;
}
mkdirSync("assets", { recursive: true });
for (const [name, t] of Object.entries(THEMES)) writeFileSync(`assets/stats-${name}.svg`, render(t));
console.log(`stats: total ${total}, current ${current.n}, longest ${longest.n}, langs ${langs.map(l => `${l.name} ${l.pct.toFixed(1)}%`).join(", ")}`);
