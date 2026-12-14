"""Backgrounds (soft blue blobs), handwritten accents, hero network — for the WikiGraph deck."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = sys.argv[1]
FONT_HAND = sys.argv[2]
W, H = 2400, 1350  # 16:9 at 180 dpi for 13.333 x 7.5 in
rng = np.random.default_rng(3)

ROYAL = (37, 99, 235); DEEP = (30, 58, 138); NAVY = (11, 27, 63); SKY = (147, 197, 253); PALE = (219, 234, 254)


def blob_mask(cx, cy, r, wobble=0.18, seed=0, size=(W, H)):
    g = np.random.default_rng(seed)
    t = np.linspace(0, 2 * math.pi, 400)
    rad = np.ones_like(t)
    for k in range(2, 6):
        rad += wobble / k * np.sin(k * t + g.uniform(0, 2 * math.pi))
    pts = [(cx + r * rr * math.cos(a), cy + r * rr * math.sin(a)) for a, rr in zip(t, rad)]
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


def gradient(size, c1, c2, angle=45):
    w, h = size
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    a = math.radians(angle)
    t = (x * math.cos(a) + y * math.sin(a)); t = (t - t.min()) / (t.max() - t.min())
    arr = np.zeros((h, w, 3))
    for i in range(3):
        arr[..., i] = c1[i] * (1 - t) + c2[i] * t
    return Image.fromarray(arr.astype(np.uint8))


def add_blob(base, cx, cy, r, c1, c2, alpha=1.0, blur=0, seed=0, angle=45, wobble=0.18):
    m = blob_mask(cx, cy, r, wobble, seed, base.size)
    if blur:
        m = m.filter(ImageFilter.GaussianBlur(blur))
    m = m.point(lambda v: int(v * alpha))
    layer = gradient(base.size, c1, c2, angle).convert("RGBA")
    layer.putalpha(m)
    base.alpha_composite(layer)


def content_bg(name, spots):
    im = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    for s in spots:
        add_blob(im, **s)
    im.convert("RGB").save(os.path.join(OUT, name), quality=95)


# light content backgrounds: blobs hugging corners (like the reference)
content_bg("bg_a.png", [
    dict(cx=2450, cy=-120, r=560, c1=PALE, c2=SKY, alpha=0.9, blur=6, seed=1),
    dict(cx=2380, cy=60, r=330, c1=SKY, c2=ROYAL, alpha=0.85, blur=4, seed=2),
    dict(cx=2520, cy=1420, r=300, c1=PALE, c2=SKY, alpha=0.7, blur=8, seed=3),
])
content_bg("bg_b.png", [
    dict(cx=2500, cy=1450, r=600, c1=PALE, c2=SKY, alpha=0.9, blur=6, seed=4),
    dict(cx=2420, cy=1330, r=330, c1=SKY, c2=ROYAL, alpha=0.85, blur=4, seed=5),
    dict(cx=-150, cy=1480, r=330, c1=PALE, c2=SKY, alpha=0.55, blur=10, seed=6),
])
content_bg("bg_c.png", [
    dict(cx=2480, cy=-80, r=420, c1=PALE, c2=SKY, alpha=0.85, blur=6, seed=7),
    dict(cx=2500, cy=1430, r=520, c1=PALE, c2=SKY, alpha=0.85, blur=6, seed=8),
    dict(cx=2440, cy=1360, r=280, c1=SKY, c2=ROYAL, alpha=0.8, blur=4, seed=9),
])

# dark title / closing background: navy -> royal with glowing blobs
dark = gradient((W, H), (8, 20, 56), (24, 64, 175), angle=20).convert("RGBA")
add_blob(dark, 2050, 650, 820, (30, 64, 175), (59, 130, 246), alpha=0.55, blur=40, seed=10)
add_blob(dark, 1650, 1250, 520, (37, 99, 235), (96, 165, 250), alpha=0.45, blur=50, seed=11)
add_blob(dark, 2350, 80, 380, (59, 130, 246), (147, 197, 253), alpha=0.35, blur=60, seed=12)
add_blob(dark, -100, 1400, 500, (30, 64, 175), (37, 99, 235), alpha=0.5, blur=60, seed=13)
dark.convert("RGB").save(os.path.join(OUT, "bg_dark.png"), quality=95)

# hero: glowing network constellation (transparent)
hw, hh = 1500, 1300
hero = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))
n = 46
pts = []
while len(pts) < n:
    p = rng.normal([hw / 2, hh / 2], [hw / 4.2, hh / 4.2])
    if 60 < p[0] < hw - 60 and 60 < p[1] < hh - 60:
        pts.append(p)
pts = np.array(pts)
kind = rng.choice(["editor", "page", "bot"], size=n, p=[0.45, 0.42, 0.13])
lines = Image.new("RGBA", (hw, hh), (0, 0, 0, 0)); dl = ImageDraw.Draw(lines)
for i in range(n):
    d = np.linalg.norm(pts - pts[i], axis=1)
    for j in np.argsort(d)[1:4]:
        dl.line([tuple(pts[i]), tuple(pts[j])], fill=(191, 219, 254, 150), width=3)
glow = Image.new("RGBA", (hw, hh), (0, 0, 0, 0)); dg = ImageDraw.Draw(glow)
nodes = Image.new("RGBA", (hw, hh), (0, 0, 0, 0)); dn = ImageDraw.Draw(nodes)
col = {"editor": (96, 165, 250), "page": (219, 234, 254), "bot": (255, 138, 76)}
for p, k in zip(pts, kind):
    r = {"editor": 17, "page": 12, "bot": 20}[k]
    dg.ellipse([p[0] - r * 2.6, p[1] - r * 2.6, p[0] + r * 2.6, p[1] + r * 2.6], fill=col[k] + (120,))
    if k == "page":
        dn.rounded_rectangle([p[0] - r, p[1] - r, p[0] + r, p[1] + r], radius=4, fill=col[k] + (255,))
    else:
        dn.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col[k] + (255,))
glow = glow.filter(ImageFilter.GaussianBlur(18))
hero.alpha_composite(lines); hero.alpha_composite(glow); hero.alpha_composite(nodes)
hero.save(os.path.join(OUT, "hero_network.png"))


# handwritten accents with a hand-drawn arrow; the arrow tip position is saved so the
# deck can place the tip exactly on the element it points at
import json
TIPS = {}


def hand(name, text, direction="down", color=ROYAL, size=110, L=230, rot=-6):
    font = ImageFont.truetype(FONT_HAND, size)
    font.set_variation_by_axes([600])
    lines = text.split("\n")
    lh = int(size * 1.0)
    tw = max(int(font.getlength(l)) for l in lines) + 40 * len(lines) + 40
    tl = Image.new("RGBA", (tw, lh * len(lines) + 40), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tl)
    for i, l in enumerate(lines):
        dt.text((20 + i * 40, 10 + i * lh), l, font=font, fill=color + (255,))
    tl = tl.rotate(rot, expand=True, resample=Image.BICUBIC)
    tl = tl.crop(tl.getbbox())
    pad = L + 80
    cv = Image.new("RGBA", (tl.width + 2 * pad, tl.height + 2 * pad), (0, 0, 0, 0))
    cv.alpha_composite(tl, (pad, pad))
    x0, y0, x1, y1 = pad, pad, pad + tl.width, pad + tl.height
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    if direction == "up":
        a, b = (cx - 30, y0 - 15), (cx - 70, y0 - L)
    elif direction == "down":
        a, b = (cx, y1 + 15), (cx + 40, y1 + L)
    elif direction == "left":
        a, b = (x0 - 15, cy), (x0 - L, cy + 30)
    elif direction == "up-left":
        a, b = (x0 + 20, y0 - 10), (x0 - L * 0.75, y0 - L * 0.7)
    elif direction == "down-left":
        a, b = (x0 + 40, y1 + 10), (x0 - L * 0.7, y1 + L * 0.75)
    else:
        raise ValueError(direction)
    # quadratic bezier with a gentle bend
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    dx, dy = b[0] - a[0], b[1] - a[1]
    ctrl = (mx - dy * 0.28, my + dx * 0.28)
    P = [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * ctrl[0] + t * t * b[0],
          (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * ctrl[1] + t * t * b[1]) for t in np.linspace(0, 1, 60)]
    d = ImageDraw.Draw(cv)
    d.line(P, fill=color + (255,), width=7, joint="curve")
    ex, ey = P[-1]; px, py = P[-8]
    ang = math.atan2(ey - py, ex - px)
    for s in (0.55, -0.55):
        d.line([(ex, ey), (ex - 40 * math.cos(ang + s), ey - 40 * math.sin(ang + s))], fill=color + (255,), width=7)
    bb = cv.getbbox()
    cv = cv.crop(bb)
    TIPS[name] = {"tx": (ex - bb[0]) / cv.width, "ty": (ey - bb[1]) / cv.height}
    cv.save(os.path.join(OUT, name))


hand("hand_problem.png", "Bot atau\nmanusia?", "down")
hand("hand_graph.png", "Datanya sudah\nberbentuk graf!", "up")
hand("hand_real.png", "Diambil langsung\ndari Neo4j", "left")
hand("hand_found.png", "Label pun\nbisa bolong!", "down-left")
hand("hand_next.png", "Mulai dari\nfase 01", "up")
hand("hand_thanks.png", "Graf + GNN\n+ realtime", "up-left", color=(219, 234, 254))
json.dump(TIPS, open(os.path.join(OUT, "hands.json"), "w"), indent=1)
print("assets ok")
