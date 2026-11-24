#!/usr/bin/env python3
"""Generate the static layer of index.html from Figma layout data.

Input : tools/figma-layout.json  (use_figma read of Desktop-1 / Desktop-4)
        docs/asset-manifest.tsv  (node id -> local asset file)
Output: partials/static-hero.html, partials/static-timeline.html
        -> spliced into index.html between <!-- STATIC:... --> markers.

Every coordinate stays in Figma design px; CSS turns them into
calc(N * var(--u)) so the whole page scales by one factor.
"""
import csv, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
layout = json.load(open(os.path.join(ROOT, "tools/figma-layout.json"), encoding="utf-8"))

files = {}
for row in csv.DictReader(open(os.path.join(ROOT, "docs/asset-manifest.tsv"), encoding="utf-8"), delimiter="\t"):
    for nid in row["node"].split("/"):
        files[nid] = row["file"]

# Figma CROP imageTransform for the 3 non-identity fills (use_figma, 2026-11-22).
# [a, tx, d, ty]  ->  img width = 1/a, left = -tx/a, height = 1/d, top = -ty/d
CROP = {
    "39:240": [0.0521, 0.474, 1, 0],           # timeline strip (was 11:3457; 76 wide since 2026-11-24)
    "11:3626": [0.8294, 0.0841, 0.8427, 0.0776],  # Y2K chrome frame
    "11:3938": [0.9611, 0.0116, 0.9375, 0.0186],  # img9
}
FILL_MODE = {"11:4134"}   # Figma FILL (= cover); every other image is CROP identity (= stretch to box)

# Optical nudges (design px, screen axes): browser glyph placement vs Figma render,
# measured against integer-origin Figma exports + absoluteRenderBounds (2026-11-22).
#   Anton title: rendered 0.7-1px high -> +1 down | Anton years (rotated, 115px since
#   2026-11-24): ~1.5px right ->
#   (-1.5, 0) | Pretendard, NeoDunggeunmo: no offset.
INK_NUDGE = {"anton": (0, 1), "anton-rot": (-1.5, 0)}

# Grunge Web title: Cracked Bold licence unconfirmed -> outlined SVG export (glyph bounds)
GRUNGE_TITLE = {"file": "assets/svg/grunge_11-3469-title.svg", "box": [941.268, 397.901, 511, 93]}

ERA_OF = [
    (r"^(Grunge|G-Vector|img[12](-1)?$|1995)", "1995"),
    (r"^(Y2K|Y-Vector|img[34](-1)?$|2000)", "2000"),
    (r"^(Frutiger|F-Vector|img[56](-1)?$|2005)", "2005"),
    (r"^(Vaporwave|V-Vector|img7(-1)?$|2010)", "2010"),
    (r"^(Webcore|W-Vector|img[89](-1)?$|2020)", "2020"),
]
FONT = {
    ("Pretendard Variable", "SemiBold"): ("pretendard", 600),
    ("Pretendard Variable", "Bold"): ("pretendard", 700),
    ("Anton", "Regular"): ("anton", 400),
    ("NeoDunggeunmo Pro", "Regular"): ("neodgm", 400),
}

def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s

def svg_size(path):
    head = open(os.path.join(ROOT, path), encoding="utf-8").read(600)
    w = float(re.search(r'width="([\d.]+)"', head).group(1))
    h = float(re.search(r'height="([\d.]+)"', head).group(1))
    return w, h

def box_style(x, y, w, h, extra=""):
    return f'--x:{f(x)};--y:{f(y)};--w:{f(w)};--h:{f(h)}' + (f";{extra}" if extra else "")

def shadow_filter(fx):
    parts = []
    for kind, ox, oy, r, spread, color in fx or []:
        if kind == "DS":
            # CSS filter drop-shadow(): the blur length IS the Gaussian std deviation
            # (box-/text-shadow use blur = 2σ). Figma radius r = 2σ (its SVG export
            # writes stdDeviation r/2) -> r/2 here. Measured 2026-11-24.
            parts.append(f"drop-shadow(calc({f(ox)}*var(--u)) calc({f(oy)}*var(--u)) calc({f(r / 2)}*var(--u)) {color})")
    return " ".join(parts)

def era_attr(name):
    for pat, era in ERA_OF:
        if re.match(pat, name):
            return f' data-era="{era}"'
    return ""

out_warnings = []

def text_html(n, px, py, attrs):
    x, y, w, h = n["b"]
    segs = n["seg"]
    fam, style = segs[0][2], segs[0][3]
    key, weight = FONT[(fam, style)]
    size = segs[0][4]
    lh = segs[0][5]
    lines = n["txt"].count("\n") + 1
    lh_px = float(lh) if lh != "A" else h / lines
    cls = ["n", "t", f"ff-{key}"]
    extra = [f"--fs:{f(size)}", f"--lh:{f(lh_px)}", f"font-weight:{weight}"]
    if n.get("al") == "C":
        extra.append("text-align:center")
    if n.get("st"):
        cls.append("stroke")
    ls = segs[0][6]
    if ls not in ("0%", "0"):
        extra.append(f"letter-spacing:{f(float(ls[:-1]) / 100)}em" if ls.endswith("%") else f"letter-spacing:calc({ls}*var(--u))")
    inner = ""
    if any(e[0] == "IS" for e in n.get("fx", [])):
        # Figma INNER_SHADOW on a stroked text: applies to the fill only -> painted
        # by a stroke-less overlay copy (::after, content = data-text) through the
        # SVG filter #ishadow (inline in index.html, blur scaled by js/scale.js)
        cls.append("ishadow")
        inner = f' data-text="{html.escape(n["txt"])}"'
        assert [e for e in n["fx"] if e[0] == "IS"] == [["IS", 0, 0, 10.2, 0, "rgba(140,181,223,1)"]], n["i"]
    for kind, ox, oy, r, spread, color in n.get("fx", []):
        if kind == "DS":
            extra.append(f"text-shadow:calc({f(ox)}*var(--u)) calc({f(oy)}*var(--u)) calc({f(r)}*var(--u)) {color}")
    nx, ny = INK_NUDGE.get(key + ("-rot" if n.get("rot") else ""), (0, 0))
    if n.get("rot"):
        # Figma rotation is counter-clockwise; CSS rotate() is clockwise.
        uw, uh = n["wh"]
        cx, cy = x + w / 2 - px + nx, y + h / 2 - py + ny
        style_box = box_style(cx - uw / 2, cy - uh / 2, uw, uh, ";".join(extra + [f"--rot:{f(-n['rot'])}deg"]))
        cls.append("rot")
    else:
        style_box = box_style(x - px + nx, y - py + ny, w, h, ";".join(extra))
    body = []
    text = n["txt"]
    for start, end, *_rest, color in [(s[0], s[1], s[7]) for s in segs]:
        chunk = html.escape(text[start:end])
        body.append(f'<span style="color:{color}">{chunk}</span>' if len(segs) > 1 else chunk)
    color0 = segs[0][7]
    style_box += f";color:{color0}"
    return f'<div class="{" ".join(cls)}" data-node="{n["i"]}"{attrs}{inner} style="{style_box}">{"".join(body)}</div>'

def fx_layer(filt, inner):
    """Shadows live on an inner .fx layer, never on the node element itself:
    the node element is what GSAP animates (transform/opacity) and, for crops,
    what would clip. Keeping the filter one level down stops WebKit/Safari from
    clipping the shadow (overflow on the same element) or dropping it while the
    animated element is promoted to a compositing layer."""
    return f'<div class="fx" style="filter:{filt}">{inner}</div>' if filt else inner

def raster_html(n, px, py, attrs):
    x, y, w, h = n["b"]
    path = files[n["i"]]
    filt = shadow_filter(n.get("fx"))
    if n["i"] in CROP:
        # Crop = background image (size 1/a x 1/d of the box, offset -tx/a, -ty/d).
        # No overflow clipping is needed: WebKit ignores a child's overflow:hidden
        # inside a filtered (.fx) layer and showed the whole filter area of the
        # image (Safari: timeline strip ~3x wider). background-position % maps
        # offset = (box - image) * p  ->  p = tx / (1 - a).
        a, tx, d, ty = CROP[n["i"]]
        px_ = tx / (1 - a) * 100 if a != 1 else 0
        py_ = ty / (1 - d) * 100 if d != 1 else 0
        alt = attrs_alt(n)
        role = f' role="img" aria-label="{alt}"' if alt else ' aria-hidden="true"'
        bg = (f'<div class="bgcrop"{role} style="background-image:url({path});'
              f'background-size:{100/a:.4f}% {100/d:.4f}%;background-position:{px_:.4f}% {py_:.4f}%"></div>')
        op = f"opacity:{n['op']}" if "op" in n else ""
        return (f'<div class="n r" data-node="{n["i"]}"{attrs} style="{box_style(x-px, y-py, w, h, op)}">'
                f'{fx_layer(filt, bg)}</div>')
    elif n["i"] in FILL_MODE:
        img_style, img_cls = "", "cover"
    else:
        img_style, img_cls = "", "fill"
    alt = attrs_alt(n)
    lazy = ' loading="eager" fetchpriority="high"' if n["i"] in ("11:3454", "39:240") else ' loading="lazy"'
    img = f'<img class="{img_cls}" src="{path}" alt="{alt}" decoding="async"{lazy}{img_style}>'
    op = f"opacity:{n['op']}" if "op" in n else ""
    return (f'<div class="n r" data-node="{n["i"]}"{attrs} style="{box_style(x-px, y-py, w, h, op)}">'
            f'{fx_layer(filt, img)}</div>')

ALT = {}
def attrs_alt(n):
    return html.escape(ALT.get(n["i"], ""))

def svg_html(n, px, py, attrs):
    path = files[n["i"]]
    sw, sh = svg_size(path)
    x, y, w, h = n["b"]
    rb = n.get("rb")
    if rb and abs(rb[2] - sw) < 1 and abs(rb[3] - sh) < 1:
        bx, by = rb[0], rb[1]
    else:  # export bleed not described by render bounds (masked grid): centre on node box
        bx, by = x - (sw - w) / 2, y - (sh - h) / 2
        out_warnings.append(f"{n['i']} svg {sw}x{sh} vs rb {rb} -> centred on node box")
    return (f'<img class="n s" data-node="{n["i"]}"{attrs} src="{path}" alt="" decoding="async" loading="lazy" '
            f'style="{box_style(bx-px, by-py, sw, sh)}">')

def node_html(n, px, py, top=False):
    attrs = f' data-name="{html.escape(n["n"])}"' + (era_attr(n["n"]) if top else "")
    if n["i"] == "11:3469":
        x, y, w, h = GRUNGE_TITLE["box"]
        return (f'<img class="n s" data-node="11:3469"{attrs} src="{GRUNGE_TITLE["file"]}" alt="Grunge Web" '
                f'style="{box_style(x-px, y-py, w, h)}">')
    if n["t"] == "TE":
        return text_html(n, px, py, attrs)
    if n.get("gloss"):
        x, y, w, h = n["b"]
        return f'<div class="n gloss" data-node="{n["i"]}" style="{box_style(x-px, y-py, w, h)}"></div>'
    if n.get("mask"):
        return ""  # rendered as CSS mask on the parent clip group
    if n.get("a"):
        return raster_html(n, px, py, attrs) if files[n["i"]].startswith("assets/img/") else svg_html(n, px, py, attrs)
    # group / frame
    x, y, w, h = n["b"]
    extra = []
    filt = shadow_filter(n.get("fx"))
    if "op" in n:
        extra.append(f"opacity:{n['op']}")
    cls = "n g"
    masks = [c for c in n.get("c", []) if c.get("mask")]
    if masks:
        m = files[masks[0]["i"]]
        extra.append(f"-webkit-mask:url({m}) 0 0/100% 100% no-repeat;mask:url({m}) 0 0/100% 100% no-repeat")
        cls += " masked"
    inner = fx_layer(filt, "".join(node_html(c, x, y) for c in n.get("c", [])))
    return f'<div class="{cls}" data-node="{n["i"]}"{attrs} style="{box_style(x-px, y-py, w, h, ";".join(extra))}">{inner}</div>'

# alt text for history photos = their caption title
CAPTION = {}
for n in layout["11:3456"]:
    if re.match(r"^img\d-1$", n["n"]):
        title = [t for g in n["c"] if g["t"] == "GR" for t in g["c"] if t["t"] == "TE"][0]["txt"]
        CAPTION[n["n"][:-2]] = title
for n in layout["11:3456"]:
    if re.match(r"^img\d$", n["n"]):
        ALT[n["i"]] = CAPTION.get(n["n"], "")

def render(frame_id):
    return "\n".join(node_html(n, 0, 0, top=True) for n in layout[frame_id])

hero = render("11:3453")
timeline = render("11:3456")

idx_path = os.path.join(ROOT, "index.html")
src = open(idx_path, encoding="utf-8").read()
for tag, body in (("HERO", hero), ("TIMELINE", timeline)):
    src = re.sub(rf"(<!-- STATIC:{tag}:START -->).*?(<!-- STATIC:{tag}:END -->)",
                 lambda m: f"{m.group(1)}\n{body}\n{m.group(2)}", src, flags=re.S)
open(idx_path, "w", encoding="utf-8").write(src)

used = set(re.findall(r'(assets/(?:img|svg)/[^"\)\s]+)', src))
print("asset files referenced:", len(used))
for w in out_warnings:
    print("note:", w)
