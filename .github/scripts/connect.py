# Connect cards (LinkedIn / Instagram / Email), dark + light, for the profile README.
# Run: python3 .github/scripts/connect.py assets   (edit the cards dict, then commit the SVGs)
import base64, sys
OUT = sys.argv[1]
font = base64.b64encode(open(f"{OUT}/fonts/elevaze-bold-subset.woff2", "rb").read()).decode()
W, H = 256, 64
cards = {
    "linkedin": ("LINKEDIN", "CONNECT",
                 '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V16M8 7.5v.01M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6s2.1 1 2.1 2.6V16"/>'),
    "instagram": ("INSTAGRAM", "@ETHZE",
                  '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8v.01"/>'),
    "email": ("EMAIL", "SAY HELLO",
              '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/>'),
}
THEMES = {
    "dark": dict(bg="#0d1117", line="#30363d", ink="#e6edf3", mute="#8b949e", red="#ff3b3b", tile="#161b22"),
    "light": dict(bg="#ffffff", line="#d0d7de", ink="#1f2328", mute="#59636e", red="#d11a1a", tile="#f6f8fa"),
}
MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"
for key, (label, handle, icon) in cards.items():
    for th, t in THEMES.items():
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{label.title()}: {handle}">
<style>
@font-face{{font-family:"Elevaze";src:url(data:font/woff2;base64,{font}) format("woff2");font-weight:700}}
.l{{font:600 9.5px {MONO};letter-spacing:.16em;fill:{t["mute"]}}}
.h{{font:700 14px "Elevaze",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;fill:{t["ink"]}}}
</style>
<rect x=".5" y=".5" width="{W-1}" height="{H-1}" rx="6" fill="{t["bg"]}" stroke="{t["line"]}"/>
<rect x="12" y="12" width="40" height="40" rx="5" fill="{t["tile"]}" stroke="{t["line"]}"/>
<g transform="translate(20 20)" fill="none" stroke="{t["red"]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{icon}</g>
<text x="66" y="27" class="l">{label}</text>
<text x="66" y="46" class="h">{handle}</text>
<g transform="translate({W-30} 25)" fill="none" stroke="{t["mute"]}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12 12 2M4.5 2H12v7.5"/></g>
</svg>
'''
        open(f"{OUT}/connect-{key}-{th}.svg", "w").write(svg)
print("ok")
