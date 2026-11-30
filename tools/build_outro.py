#!/usr/bin/env python3
"""Generate the static Outro (Figma Desktop - 7, 53:2) markup in index.html.

Input : tools/figma-layout-outro.json (use_figma read of Desktop - 7)
        docs/asset-manifest.tsv       (node id -> local asset file, rows "outro")
Output: index.html between <!-- STATIC:OUTRO:START --> / <!-- STATIC:OUTRO:END -->

Separate from tools/build_static.py on purpose: the Hero / Timeline generator
and its output stay byte-identical. Same conventions: every coordinate is in
Figma design px, CSS turns it into calc(N * var(--u)); node element = position
/ animation box, .fx = drop-shadow layer, CROP with imageTransform = .bgcrop.
"""
import csv, html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = json.load(open(os.path.join(ROOT, "tools/figma-layout-outro.json"), encoding="utf-8"))

files, large = {}, {}
for row in csv.DictReader(open(os.path.join(ROOT, "docs/asset-manifest.tsv"), encoding="utf-8"), delimiter="\t"):
    if row["section"] == "outro":
        files[row["node"]] = row["file"]
    elif row["section"] == "outro-large":   # bigger copy for the enlarged view only
        large[row["node"]] = row["file"]

# style detail view (js/outro.js ④): one description per thumbnail, lines joined by "|"
DESC = json.load(open(os.path.join(ROOT, "tools/outro-descriptions.json"), encoding="utf-8"))
STYLE = {"Grunge": "grunge", "Y2K": "y2k", "Vaporwave": "vaporwave", "Frutiger": "frutiger", "Webcore": "webcore"}

def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s

def box(x, y, w, h, extra=""):
    return f"--x:{f(x)};--y:{f(y)};--w:{f(w)};--h:{f(h)}" + (f";{extra}" if extra else "")

def u(v):
    return f"calc({f(v)}*var(--u))"

def bgcrop(path, a, tx, d, ty):
    # background-size 1/a x 1/d of the box, position p = t / (1 - scale-1 overflow)
    px = tx / (1 - a) * 100 if a != 1 else 0
    py = ty / (1 - d) * 100 if d != 1 else 0
    return (f'<span class="bgcrop" aria-hidden="true" style="background-image:url({path});'
            f'background-size:{100 / a:.4f}% {100 / d:.4f}%;background-position:{px:.4f}% {py:.4f}%"></span>')

out = []

# --- Sky: same image + same mapping as the hero sky (CROP d = 1158/4526 -> 0.256)
sky = L["sky"]
out.append(f'<div class="n r outro-sky" data-node="{sky["i"]}" data-name="Sky" style="{box(0, 0, 1920, 4526, "opacity:" + f(sky["op"]))}">'
           f'<img class="fill" src="{files[sky["i"]]}" alt="" decoding="async" loading="lazy"></div>')

# --- Search button -> opens the Desktop - 6 search view (js/search.js)
s = L["search"]
x, y, w, h = s["b"]
# Figma stroke INSIDE 0.81 = inset ring; inner shadow 10.2 and drop shadow 0 2 3.7
# (box-shadow blur == Figma radius). Listed first = painted on top: Figma paints
# the inner shadow over the stroke (its border reads blue-grey, measured 117/255
# vs 59 with the ring on top), so the blue inset comes first.
shadow = (f"box-shadow:inset 0 0 {u(10.2)} rgba(140,181,223,1),inset 0 0 0 {u(s['stroke'][1])} {s['stroke'][0]},"
          f"0 {u(2)} {u(3.7)} rgba(0,0,0,0.3)")
t = s["text"]
tx_, ty_, tw, th = t["b"]
ty_ += 1  # Anton ink nudge: renders 1 px high vs Figma (same as INK_NUDGE in build_static.py)
# text: stroke 0.57 OUTSIDE (= 1.13 centred, painted under the fill), drop shadow
# as text-shadow, inner shadow #8CB5DF 3.7 via a stroke-less ::after copy filtered
# by #ishadow-s (same technique as the hero title, blur set by js/outro.js)
text = (f'<span class="n t ff-anton outro-stroke ishadow-s" data-node="{t["i"]}" data-text="{t["txt"]}" '
        f'style="{box(tx_, ty_, tw, th, ";".join(["--fs:" + f(t["fs"]), "--lh:" + f(t["lh"]), "font-weight:400", "text-align:center", "text-shadow:0 " + u(2) + " " + u(3.7) + " rgba(0,0,0,0.3)", "color:" + t["color"]]))}">'
        f'{html.escape(t["txt"])}</span>')
ic = s["icon"]
ix, iy, iw, ih = ic["b"]
icon = (f'<span class="n r" data-node="{ic["i"]}" style="{box(ix, iy, iw, ih)}">'
        f'{bgcrop(files[ic["i"]], *ic["crop"])}</span>')
out.append(f'<button type="button" class="n outro-btn outro-search" data-node="{s["i"]}" data-name="Search" '
           f'aria-label="Search — 이미지로 미학 스타일 찾기" aria-haspopup="dialog" style="{box(x, y, w, h, shadow)}">{text}{icon}</button>')

# --- Image strip (anchored to the section bottom, see css/outro.css)
st = L["strip"]
_, sox, soy, sr, _ = st["shadow"]
items = []
for nid, name, ix, iw, mode, alpha in st["items"]:
    filt = f"filter:drop-shadow({u(sox)} {u(soy)} {u(sr / 2)} rgba(0,0,0,{alpha}))"  # CSS drop-shadow blur = σ = r/2
    if isinstance(mode, list):
        inner = bgcrop(files[nid], *mode)
    else:
        inner = f'<img class="{"cover" if mode == "FILL" else "fill"}" src="{files[nid]}" alt="" decoding="async" loading="lazy">'
    # thumbnail = keyboard / pointer target of the enlarged view (js/outro.js):
    # data-full = image shown in the centre, data-shadow = its drop-shadow alpha
    label = html.escape(name.replace("_img", " 이미지 ") + " 크게 보기")
    desc = html.escape("|".join(DESC[nid]))
    items.append(f'<div class="n r outro-thumb" data-node="{nid}" data-name="{html.escape(name)}" role="button" tabindex="0" '
                 f'aria-label="{label}" data-full="{large.get(nid, files[nid])}" data-shadow="{alpha}" '
                 f'data-style="{STYLE[name.split("_")[0]]}" data-desc="{desc}" '
                 f'style="{box(ix, 0, iw, st["h"])}"><div class="fx" style="{filt}">{inner}</div></div>')
out.append(f'<div class="n g outro-strip" data-name="strip" style="{box(0, st["y"], 1920, st["h"])}">' + "".join(items) + "</div>")

# --- Top button (one SVG export incl. box, stroke, shadows and the arrow)
tp = L["top"]
x, y, w, h = tp["b"]
bx, by, bw, bh = tp["svg_bleed"]
out.append(f'<button type="button" class="n outro-btn outro-top" data-node="{tp["i"]}" data-name="top" aria-label="맨 위로 이동" '
           f'style="{box(x, y, w, h)}"><img class="n s" src="assets/svg/outro_53-7.svg" alt="" decoding="async" loading="lazy" '
           f'style="{box(-bx, -by, bw, bh)}"></button>')

body = "\n".join(out)
idx = os.path.join(ROOT, "index.html")
src = open(idx, encoding="utf-8").read()
src, n = re.subn(r"(<!-- STATIC:OUTRO:START -->).*?(<!-- STATIC:OUTRO:END -->)",
                 lambda m: f"{m.group(1)}\n{body}\n{m.group(2)}", src, flags=re.S)
assert n == 1, "OUTRO markers not found in index.html"
open(idx, "w", encoding="utf-8").write(src)
print("outro nodes:", len(st["items"]) + 5, "| asset files:", len(set(re.findall(r"assets/(?:img|svg)/outro_[^\"\)\s]+|assets/img/(?!outro)[^\"\)\s]+", body))))
