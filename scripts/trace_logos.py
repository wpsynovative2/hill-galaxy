"""Trace logo PNGs into per-glyph SVG paths (outer contour + its holes, evenodd)."""
import json, sys
import numpy as np
import potrace
from PIL import Image

def load(path, y0=0, y1=None):
    im = np.array(Image.open(path).convert("RGBA")).astype(float)
    ink = (im[..., 3] > 128) & (im[..., :3].mean(-1) < 128)
    if y1 is None: y1 = ink.shape[0]
    ink[:y0] = False; ink[y1:] = False
    return ink

def fmt(v): return f"{v:.1f}".rstrip("0").rstrip(".")

def trace(ink):
    bm = potrace.Bitmap(~ink)  # Bitmap inverts: False = ink
    plist = bm.trace(turdsize=4, alphamax=1.0, opticurve=True, opttolerance=0.2)
    curves = []
    for c in plist:
        d = [f"M{fmt(c.start_point.x)} {fmt(c.start_point.y)}"]
        pts = [(c.start_point.x, c.start_point.y)]
        for s in c.segments:
            if s.is_corner:
                d.append(f"L{fmt(s.c.x)} {fmt(s.c.y)}L{fmt(s.end_point.x)} {fmt(s.end_point.y)}")
                pts += [(s.c.x, s.c.y), (s.end_point.x, s.end_point.y)]
            else:
                d.append(f"C{fmt(s.c1.x)} {fmt(s.c1.y)} {fmt(s.c2.x)} {fmt(s.c2.y)} {fmt(s.end_point.x)} {fmt(s.end_point.y)}")
                pts += [(s.end_point.x, s.end_point.y)]
        d.append("Z")
        p = np.array(pts)
        area = 0.5 * np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1])
        curves.append({"d": "".join(d), "area": area, "box": (p[:, 0].min(), p[:, 1].min(), p[:, 0].max(), p[:, 1].max())})
    # The largest |area| contours with the dominant sign are outers; nest holes into the smallest outer containing them.
    sign = np.sign(max(curves, key=lambda c: abs(c["area"]))["area"])
    outers = [c for c in curves if np.sign(c["area"]) == sign]
    holes = [c for c in curves if np.sign(c["area"]) != sign]
    for o in outers: o["holes"] = []
    for h in holes:
        hx0, hy0, hx1, hy1 = h["box"]
        cands = [o for o in outers if o["box"][0] <= hx0 and o["box"][1] <= hy0 and o["box"][2] >= hx1 and o["box"][3] >= hy1]
        if cands: min(cands, key=lambda o: abs(o["area"]))["holes"].append(h)
    glyphs = [{"d": o["d"] + "".join(h["d"] for h in o["holes"]), "box": o["box"]} for o in outers]
    glyphs.sort(key=lambda g: (round(g["box"][1] / 40), g["box"][0]))
    return glyphs

src = r"f:/Projects/HIll-Galaxy-synovative/Inputes/DETAILS/"
out = {}
hg = trace(load(src + "Main projec logo.png"))
def box(gs, pad=4):
    x0 = min(g["box"][0] for g in gs) - pad; y0 = min(g["box"][1] for g in gs) - pad
    x1 = max(g["box"][2] for g in gs) + pad; y1 = max(g["box"][3] for g in gs) + pad
    return [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)]
out["hillGalaxy"] = {
    "viewBox": box(hg),
    "hill": [g["d"] for g in hg if g["box"][3] < 340],
    "galaxy": [g["d"] for g in hg if 340 <= g["box"][3] < 560],
    "phase": [g["d"] for g in hg if g["box"][3] >= 560],
}
rr = trace(load(src + "project by.png", y0=125))
out["rrBuilders"] = {
    "viewBox": box(rr),
    "mark": [g["d"] for g in rr if g["box"][2] < 420],
    "word": [g["d"] for g in rr if g["box"][2] >= 420],
}
for k, v in out.items():
    print(k, v["viewBox"], {kk: len(vv) for kk, vv in v.items() if kk != "viewBox"})
with open(sys.argv[1], "w", encoding="utf-8") as f:
    f.write("// Traced from Inputes/DETAILS logos by scripts/trace_logos.py (potrace). One path per glyph, evenodd.\n")
    for k, v in out.items():
        f.write(f"export const {k} = {json.dumps(v)} as const;\n")
