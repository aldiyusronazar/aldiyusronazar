// Builds a red contribution heatmap (dark + light SVG) from the GitHub GraphQL API.
// Usage: GITHUB_TOKEN=... LOGIN=aldiyusronazar node .github/scripts/heatmap.mjs
import { writeFileSync, mkdirSync } from "node:fs";

const LOGIN = process.env.LOGIN || "aldiyusronazar";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");

const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}`;
const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "heatmap-action" },
  body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors || json));
const cal = json.data.user.contributionsCollection.contributionCalendar;

const THEMES = {
  dark: { text: "#8b949e", strong: "#e6edf3", levels: ["#161b22", "#4a0d0d", "#8f1414", "#d11a1a", "#ff0000"] },
  light: { text: "#57606a", strong: "#1f2328", levels: ["#ebedf0", "#ffc9c9", "#ff8a8a", "#e62e2e", "#a30d0d"] },
};
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CELL = 11, GAP = 3, STEP = CELL + GAP, LEFT = 32, TOP = 34;
const FONT = `-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif`;

function render(t) {
  const weeks = cal.weeks;
  const width = LEFT + weeks.length * STEP + 8;
  const height = TOP + 7 * STEP + 30;
  const out = [];
  let lastMonth = -1, lastX = -99;
  weeks.forEach((w, i) => {
    const first = w.contributionDays[0];
    const m = new Date(first.date + "T00:00:00Z").getUTCMonth();
    const x = LEFT + i * STEP;
    if (m !== lastMonth && x - lastX > 3 * STEP) { out.push(`<text x="${x}" y="${TOP - 8}" class="t">${MONTHS[m]}</text>`); lastX = x; }
    lastMonth = m;
    for (const d of w.contributionDays) {
      const y = TOP + d.weekday * STEP;
      const n = d.contributionCount;
      out.push(`<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${t.levels[LEVEL[d.contributionLevel]]}"><title>${n} contribution${n === 1 ? "" : "s"} on ${d.date}</title></rect>`);
    }
  });
  [["Mon", 1], ["Wed", 3], ["Fri", 5]].forEach(([l, d]) => out.push(`<text x="0" y="${TOP + d * STEP + 9}" class="t">${l}</text>`));
  const ly = TOP + 7 * STEP + 12, lx = width - 8 - 5 * STEP - 64;
  out.push(`<text x="${LEFT}" y="${ly + 9}" class="t"><tspan class="s">${cal.totalContributions.toLocaleString("en-US")}</tspan> contributions in the last year</text>`);
  out.push(`<text x="${lx}" y="${ly + 9}" class="t">Less</text>`);
  t.levels.forEach((c, i) => out.push(`<rect x="${lx + 30 + i * STEP}" y="${ly}" width="${CELL}" height="${CELL}" rx="2" fill="${c}"/>`));
  out.push(`<text x="${lx + 34 + 5 * STEP}" y="${ly + 9}" class="t">More</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${cal.totalContributions} contributions in the last year">
<style>.t{font:10px ${FONT};fill:${t.text}}.s{font-weight:600;fill:${t.strong}}</style>
${out.join("\n")}
</svg>
`;
}

mkdirSync("assets", { recursive: true });
for (const [name, t] of Object.entries(THEMES)) writeFileSync(`assets/heatmap-${name}.svg`, render(t));
console.log(`heatmap: ${cal.totalContributions} contributions, ${cal.weeks.length} weeks`);
