# Explorer-style project tree for the profile README, dark + light.
# Run: python3 .github/scripts/projects.py assets   (edit the rows list, then commit the two SVGs)
import sys, html
OUT = sys.argv[1]
W, ROW, TOP, LEFT, IND = 782, 34, 58, 22, 22
DESC_X, CHIP_R = 290, W - 22
rows = [  # depth, kind, name, desc, chip, accent
    (0, "root", "~/aldiyusronazar", "", "", True),
    (1, "group", "work/", "What I'm building right now", "", True),
    (2, "item", "go-backend/", "Backend services and APIs", "Go", False),
    (2, "item", "flutter-app/", "Cross-platform mobile apps", "Flutter", False),
    (2, "item", "multi-provider-adapter/", "Microservice with one clean API across providers", "Microservices", False),
    (1, "group", "personal/", "Side projects and experiments", "", True),
    (2, "item", "hyzra/", "Node-based visual programming, live VJ and real-time AR", "Rust", True),
    (2, "item", "rezoframe/", "Generative motion and optical VFX studio", "JavaScript", False),
    (2, "item", "elevaze/", "Open-source extended display typeface", "Python", False),
]
H = TOP + len(rows) * ROW + 18
THEMES = {
    "dark": dict(bg="#0d1117", head="#161b22", line="#30363d", guide="#30363d", ink="#e6edf3", mute="#8b949e", red="#ff3b3b", folder="#8b949e", chip="#21262d"),
    "light": dict(bg="#ffffff", head="#f6f8fa", line="#d0d7de", guide="#d0d7de", ink="#1f2328", mute="#59636e", red="#d11a1a", folder="#6e7781", chip="#eff2f5"),
}
MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"
SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif'

def folder(x, y, c, open_):
    # 16x12 folder glyph, top-left at (x, y)
    if open_:
        return (f'<path d="M{x} {y+1.5}a1.5 1.5 0 0 1 1.5-1.5h4l1.6 2h7.4a1.5 1.5 0 0 1 1.5 1.5v1.5H{x+3.2}L{x} {y+11}z" fill="{c}" opacity=".55"/>'
                f'<path d="M{x+3} {y+5}h13.5l-2.6 7H{x}z" fill="{c}"/>')
    return (f'<path d="M{x} {y+1.5}a1.5 1.5 0 0 1 1.5-1.5h4l1.6 2h7.4a1.5 1.5 0 0 1 1.5 1.5V{y+10.5}a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 {x} {y+10.5}z" fill="none" stroke="{c}" stroke-width="1.4"/>')

def render(t):
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="Projects: work (Go backend, Flutter app, multi-provider adapter) and personal (Hyzra, Rezoframe, Elevaze)">',
         f'<style>.n{{font:600 13px {MONO};fill:{t["ink"]}}}.d{{font:12.5px {SANS};fill:{t["mute"]}}}.c{{font:600 10.5px {MONO};letter-spacing:.04em}}.h{{font:600 10px {MONO};letter-spacing:.14em;fill:{t["mute"]}}}</style>',
         f'<rect x=".5" y=".5" width="{W-1}" height="{H-1}" rx="6" fill="{t["bg"]}" stroke="{t["line"]}"/>',
         f'<path d="M.5 6.5a6 6 0 0 1 6-6h{W-13}a6 6 0 0 1 6 6V38H.5z" fill="{t["head"]}"/>',
         f'<line x1="0" y1="38" x2="{W}" y2="38" stroke="{t["line"]}"/>']
    for i, c in enumerate((t["red"], t["folder"], t["folder"])):
        o.append(f'<circle cx="{22 + i * 16}" cy="19" r="4.5" fill="{c}" opacity="{1 if i == 0 else .5}"/>')
    o.append(f'<text x="{W/2}" y="23" class="h" text-anchor="middle">EXPLORER · PROJECTS</text>')
    # tree guides: one vertical line under each parent down to its last child, an elbow into each child
    for i, (dep, *_r) in enumerate(rows):
        kids = []
        for k in range(i + 1, len(rows)):
            if rows[k][0] <= dep: break
            if rows[k][0] == dep + 1: kids.append(k)
        if not kids: continue
        px = LEFT + dep * IND + 8
        y0 = TOP + i * ROW + ROW / 2 + 8
        y1 = TOP + kids[-1] * ROW + ROW / 2
        o.append(f'<line x1="{px}" y1="{y0}" x2="{px}" y2="{y1}" stroke="{t["guide"]}"/>')
        for k in kids:
            cy = TOP + k * ROW + ROW / 2
            o.append(f'<line x1="{px}" y1="{cy}" x2="{px + 10}" y2="{cy}" stroke="{t["guide"]}"/>')
    for i, (dep, kind, name, desc, chip, acc) in enumerate(rows):
        y = TOP + i * ROW
        cy = y + ROW / 2
        x = LEFT + dep * IND
        col = t["red"] if acc else t["folder"]
        o.append(folder(x, cy - 6, col, kind != "item"))
        o.append(f'<text x="{x + 24}" y="{cy + 4.5}" class="n">{html.escape(name)}</text>')
        if desc:
            o.append(f'<text x="{DESC_X}" y="{cy + 4.5}" class="d">{html.escape(desc)}</text>')
        if chip:
            w = len(chip) * 6.9 + 16
            cc = t["red"] if acc else t["mute"]
            o.append(f'<rect x="{CHIP_R - w}" y="{cy - 10}" width="{w:.1f}" height="20" rx="10" fill="{t["chip"]}" stroke="{cc}" stroke-opacity=".6"/>')
            o.append(f'<text x="{CHIP_R - w/2:.1f}" y="{cy + 3.8}" class="c" fill="{cc}" text-anchor="middle">{html.escape(chip)}</text>')
    o.append('</svg>\n')
    return "\n".join(o)

for k, t in THEMES.items():
    open(f"{OUT}/projects-{k}.svg", "w").write(render(t))
print("ok", H)
