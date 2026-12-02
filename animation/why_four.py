#!/usr/bin/env python3
"""
why_four.py — renders the "¿Por qué el 4?" (why the 4th?) animation for the page.

    26  → her birthday (day 26)
    2   → my birthday (day 2)

    Proof 1:  2 × 2 = 4          (the 2 of her 26 times my 2)
    Proof 2:  6 − 2 = 4          (the difference between the digits of 26)
    Proof 3:  26 + 2 = 28  →  8 ÷ 2 = 4
    Final:    4 / 12  → the 4th of December (and 12 is my favorite number)

Usage (from the project folder):
    python3 -m venv .venv-anim
    .venv-anim/bin/pip install pillow
    .venv-anim/bin/python animation/why_four.py

Creates:
    img/why-four.mp4   (the animation; needs ffmpeg → `brew install ffmpeg`)
    img/why-four.jpg   (still of the last frame, used as the video poster)
Without ffmpeg it creates img/why-four.gif instead (heavier).

Other options:
    --frame 12.5     only saves the frame at second 12.5 to img/preview.png (for review)

On-screen texts are in Spanish on purpose: the page is written for her.
"""

import math
import random
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

# ------------------------------------------------------------------
# On-screen texts (edit freely)
# ------------------------------------------------------------------
TITLE = "¿Por qué el 4?"
LABEL_HER = "tu cumple"
LABEL_ME = "el mío"
CAPTION_1 = "el 2 de tu 26 × mi 2"
CAPTION_2 = "la diferencia entre el 6 y el 2 de tu 26"
CAPTION_3A = "tu día + mi día"
CAPTION_3B = "y el 8 del 28, partido en 2"
FINAL = "Por eso, el 4."
DATE = "el 4 del 12"
DATE_SUB = "y el 12 es mi número favorito"

# ------------------------------------------------------------------
# Settings
# ------------------------------------------------------------------
W = H = 720
FPS = 30
DURATION = 30.5

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT.parent / "img"
FONTS = ROOT / "fonts"

NIGHT = (26, 21, 48)
DEEP = (45, 34, 80)
SAND = (247, 208, 138)
LILAC = (180, 139, 232)
SUNSET = (242, 166, 90)
RED = (215, 38, 61)
TEXT = (245, 240, 255)
MUTED = (190, 178, 220)


# ------------------------------------------------------------------
# Fonts
# ------------------------------------------------------------------
def _font(path, size, variation=None):
    try:
        f = ImageFont.truetype(str(path), size)
        if variation:
            try:
                f.set_variation_by_name(variation)
            except Exception:
                pass
        return f
    except OSError:
        for fallback in ("/System/Library/Fonts/Avenir Next.ttc",
                         "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
                         "C:/Windows/Fonts/arialbd.ttf",
                         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
            try:
                return ImageFont.truetype(fallback, size)
            except OSError:
                continue
        return ImageFont.load_default(size)


_font_cache = {}


def font(kind, size):
    size = max(6, int(round(size)))
    key = (kind, size)
    if key not in _font_cache:
        if kind == "num":
            _font_cache[key] = _font(FONTS / "Bungee-Regular.ttf", size)
        else:
            _font_cache[key] = _font(FONTS / "Caveat.ttf", size, b"Bold")
    return _font_cache[key]


# ------------------------------------------------------------------
# Easing and interpolation
# ------------------------------------------------------------------
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(t):  # easeInOutCubic
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_back(t):  # small bounce at the end
    t = clamp(t)
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


def lerp(a, b, t):
    return a + (b - a) * t


def mix(c1, c2, t):
    return tuple(int(round(lerp(a, b, t))) for a, b in zip(c1, c2))


# ------------------------------------------------------------------
# Actors: a text with keyframes (t, x, y, size, opacity, color)
# ------------------------------------------------------------------
class Actor:
    def __init__(self, text, kind="num", color=TEXT, glow=False, z=0):
        self.text, self.kind, self.color, self.glow, self.z = text, kind, color, glow, z
        self.keys = []  # (t, dict)
        self.pop = []   # times when it "pops" (scale bounce)

    def key(self, t, **v):
        prev = dict(self.keys[-1][1]) if self.keys else {"x": W / 2, "y": H / 2, "s": 100, "a": 0.0, "c": self.color}
        prev.update(v)
        self.keys.append((t, prev))
        return self

    def hold(self, t):
        return self.key(t)

    def state(self, t):
        if not self.keys or t < self.keys[0][0]:
            return None
        if t >= self.keys[-1][0]:
            st = dict(self.keys[-1][1])
        else:
            for (t0, k0), (t1, k1) in zip(self.keys, self.keys[1:]):
                if t0 <= t < t1:
                    p = ease((t - t0) / (t1 - t0))
                    st = {k: (mix(k0[k], k1[k], p) if k == "c" else lerp(k0[k], k1[k], p)) for k in k0}
                    break
        for tp in self.pop:
            d = t - tp
            if 0 <= d < 0.5:
                st["s"] *= 1 + 0.35 * math.sin(math.pi * d / 0.5) * (1 - d / 0.5)
        return st


_text_cache = {}


def text_sprite(text, kind, size, color, glow):
    size = int(round(size))
    key = (text, kind, size, color, glow)
    if key in _text_cache:
        return _text_cache[key]
    f = font(kind, size)
    l, t, r, b = f.getbbox(text, anchor="mm")
    pad = int(size * 0.45) if glow else 6
    w, h = int(r - l) + pad * 2, int(b - t) + pad * 2
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ox, oy = pad - l, pad - t
    if glow:
        g = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(g).text((ox, oy), text, font=f, anchor="mm", fill=color + (255,))
        g = g.filter(ImageFilter.GaussianBlur(max(4, size * 0.12)))
        img = Image.alpha_composite(img, g)
        img = Image.alpha_composite(img, g)
    ImageDraw.Draw(img).text((ox, oy), text, font=f, anchor="mm", fill=color + (255,))
    _text_cache[key] = (img, ox, oy)
    if len(_text_cache) > 1500:
        _text_cache.clear()
    return _text_cache[key]


def draw_actor(frame, actor, t):
    st = actor.state(t)
    if not st or st["a"] <= 0.01 or st["s"] < 4:
        return
    img, ox, oy = text_sprite(actor.text, actor.kind, st["s"], tuple(st["c"]), actor.glow)
    if st["a"] < 0.99:
        img = img.copy()
        alpha = img.getchannel("A").point(lambda v, a=st["a"]: int(v * a))
        img.putalpha(alpha)
    frame.paste(img, (int(round(st["x"] - ox)), int(round(st["y"] - oy))), img)


# ------------------------------------------------------------------
# Background: night sky, twinkling stars and mountains
# ------------------------------------------------------------------
rng = random.Random(26 + 2)
STARS = [(rng.uniform(0, W), rng.uniform(0, H * 0.72), rng.uniform(0.6, 2.0), rng.uniform(0, math.tau), rng.uniform(0.6, 1.8))
         for _ in range(90)]


def make_background():
    bg = Image.new("RGB", (W, H), NIGHT)
    d = ImageDraw.Draw(bg)
    for y in range(H):
        p = y / H
        d.line([(0, y), (W, y)], fill=mix((14, 11, 30), DEEP, p ** 1.4))
    # moon
    moon = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(moon)
    md.ellipse((560, 70, 640, 150), fill=(233, 226, 255, 255))
    md.ellipse((585, 60, 665, 140), fill=(0, 0, 0, 0))
    halo = moon.filter(ImageFilter.GaussianBlur(18))
    bg.paste(halo, (0, 0), halo)
    bg.paste(moon, (0, 0), moon)
    # mountains
    layers = [
        ([(0, 610), (90, 560), (170, 590), (280, 520), (360, 575), (470, 540), (560, 570), (650, 530), (720, 570), (720, 720), (0, 720)], (58, 44, 102)),
        ([(0, 660), (120, 610), (220, 645), (330, 595), (430, 640), (540, 600), (640, 640), (720, 615), (720, 720), (0, 720)], (40, 31, 74)),
        ([(0, 700), (160, 670), (300, 690), (460, 665), (600, 690), (720, 675), (720, 720), (0, 720)], (24, 19, 46)),
    ]
    for pts, col in layers:
        d.polygon(pts, fill=col)
    # snow on the highest peak
    d.polygon([(470, 540), (494, 558), (482, 556), (472, 566), (460, 555), (447, 560)], fill=(200, 190, 235))
    return bg


def draw_stars(frame, t, extra=0.0):
    d = ImageDraw.Draw(frame, "RGBA")
    for x, y, r, ph, sp in STARS:
        a = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * sp * 2 + ph))
        a = clamp(a + extra)
        rr = r * (1 + extra * 0.6)
        d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(245, 240, 255, int(255 * a)))


# ------------------------------------------------------------------
# Composition
# ------------------------------------------------------------------
NUM = 128        # size of the numbers in the equations
EQ_Y = 330       # y of the equations
CAP_Y = 450      # y of the captions
SLOT_Y = 560     # row where the three 4s are collected
SLOTS = [250, 360, 470]
GAP = 26


def layout(tokens, size=NUM, gap=GAP):
    """Return the center x of each token so the equation is centered."""
    ws = [font("num", size).getlength(tk) for tk in tokens]
    total = sum(ws) + gap * (len(tokens) - 1)
    x = (W - total) / 2
    xs = []
    for w in ws:
        xs.append(x + w / 2)
        x += w + gap
    return xs


actors = []


def A(*args, **kw):
    a = Actor(*args, **kw)
    actors.append(a)
    return a


def caption(text, t_in, t_out, y=CAP_Y, color=MUTED, size=40):
    A(text, "hand", color).key(t_in, x=W / 2, y=y + 14, s=size, a=0).key(t_in + 0.5, y=y, a=1).hold(t_out).key(t_out + 0.4, a=0)


def build():
    # ---------- Scene 0: title, 26 and 2 ----------
    A(TITLE, "hand", LILAC).key(0.2, x=W / 2, y=92, s=58, a=0).key(0.9, a=1).hold(DURATION - 1.4).key(DURATION - 0.6, a=0)

    big = 190
    n26 = A("26", "num", SAND, glow=True)
    n26.key(0.5, x=245, y=300, s=big * 0.8, a=0).key(1.2, s=big, a=1).hold(2.9)
    n2 = A("2", "num", LILAC, glow=True)
    n2.key(1.0, x=520, y=300, s=big * 0.8, a=0).key(1.7, s=big, a=1).hold(2.9)
    for txt, x, t0 in ((LABEL_HER, 245, 0.9), (LABEL_ME, 520, 1.4)):
        A(txt, "hand", MUTED).key(t0, x=x, y=430, s=42, a=0).key(t0 + 0.5, y=418, a=1).hold(2.8).key(3.2, a=0)

    # ---------- Proof 1: 2 × 2 = 4 ----------
    t = 2.9
    xs = layout(["2", "×", "2", "=", "4"])
    # the 26 splits: the "2" stays, the "6" fades out
    w2 = font("num", big).getlength("2")
    w6 = font("num", big).getlength("6")
    left2_x = 245 - (w2 + w6) / 2 + w2 / 2
    right6_x = 245 + (w2 + w6) / 2 - w6 / 2
    n26.key(t + 0.01, a=0)  # replaced by its two digits
    a2 = A("2", "num", SAND, glow=True).key(t, x=left2_x, y=300, s=big, a=1)
    a6 = A("6", "num", SAND, glow=True).key(t, x=right6_x, y=300, s=big, a=1)
    a6.key(t + 0.5, x=right6_x + 30, y=260, a=0.0)
    a2.key(t + 0.4).key(t + 1.2, x=xs[0], y=EQ_Y, s=NUM)
    n2.key(t + 0.4).key(t + 1.2, x=xs[2], y=EQ_Y, s=NUM)
    A("×", "num", TEXT).key(t + 1.0, x=xs[1], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 1.4, s=NUM * 0.8, a=1).hold(t + 4.0).key(t + 4.4, a=0)
    A("=", "num", TEXT).key(t + 1.5, x=xs[3], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 1.9, s=NUM * 0.8, a=1).hold(t + 4.0).key(t + 4.4, a=0)
    caption(CAPTION_1, t + 1.6, t + 4.0)
    a2.hold(t + 4.0).key(t + 4.4, a=0)
    n2.hold(t + 4.0).key(t + 4.4, a=0)
    four1 = A("4", "num", SUNSET, glow=True)
    four1.key(t + 2.1, x=xs[4], y=EQ_Y, s=NUM * 0.3, a=0).key(t + 2.5, s=NUM * 1.15, a=1).key(t + 2.8, s=NUM)
    four1.hold(t + 4.0).key(t + 4.8, x=SLOTS[0], y=SLOT_Y, s=64)
    four1.pop.append(t + 2.8)

    # ---------- Proof 2: 6 − 2 = 4 ----------
    t = 7.6
    xs = layout(["6", "−", "2", "=", "4"])
    n = A("26", "num", SAND, glow=True).key(t, x=W / 2, y=EQ_Y - 10, s=NUM * 0.7, a=0).key(t + 0.6, s=NUM * 1.1, a=1).hold(t + 1.0)
    n.key(t + 1.01, a=0)
    w2 = font("num", NUM * 1.1).getlength("2")
    w6 = font("num", NUM * 1.1).getlength("6")
    lx = W / 2 - (w2 + w6) / 2 + w2 / 2
    rx = W / 2 + (w2 + w6) / 2 - w6 / 2
    d2 = A("2", "num", SAND, glow=True).key(t + 1.0, x=lx, y=EQ_Y - 10, s=NUM * 1.1, a=1)
    d6 = A("6", "num", SAND, glow=True).key(t + 1.0, x=rx, y=EQ_Y - 10, s=NUM * 1.1, a=1)
    # they split and cross: the 6 moves to the front
    d2.key(t + 1.4, x=lx - 30, y=EQ_Y + 50).key(t + 2.1, x=xs[2], y=EQ_Y, s=NUM)
    d6.key(t + 1.4, x=rx + 30, y=EQ_Y - 70).key(t + 2.1, x=xs[0], y=EQ_Y, s=NUM)
    A("−", "num", TEXT).key(t + 1.9, x=xs[1], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 2.3, s=NUM * 0.8, a=1).hold(t + 4.4).key(t + 4.8, a=0)
    A("=", "num", TEXT).key(t + 2.2, x=xs[3], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 2.6, s=NUM * 0.8, a=1).hold(t + 4.4).key(t + 4.8, a=0)
    caption(CAPTION_2, t + 2.2, t + 4.4, size=36)
    d2.hold(t + 4.4).key(t + 4.8, a=0)
    d6.hold(t + 4.4).key(t + 4.8, a=0)
    four2 = A("4", "num", SUNSET, glow=True)
    four2.key(t + 2.8, x=xs[4], y=EQ_Y, s=NUM * 0.3, a=0).key(t + 3.2, s=NUM * 1.15, a=1).key(t + 3.5, s=NUM)
    four2.hold(t + 4.4).key(t + 5.2, x=SLOTS[1], y=SLOT_Y, s=64)
    four2.pop.append(t + 3.5)

    # ---------- Proof 3: 26 + 2 = 28 → 8 ÷ 2 = 4 ----------
    t = 12.6
    S = NUM * 0.85
    xs = layout(["26", "+", "2", "=", "28"], size=S, gap=20)
    A("26", "num", SAND, glow=True).key(t, x=xs[0], y=EQ_Y, s=S * 0.7, a=0).key(t + 0.5, s=S, a=1).hold(t + 2.6).key(t + 3.0, a=0)
    A("+", "num", TEXT).key(t + 0.4, x=xs[1], y=EQ_Y, s=S * 0.5, a=0).key(t + 0.8, s=S * 0.8, a=1).hold(t + 2.6).key(t + 3.0, a=0)
    A("2", "num", LILAC, glow=True).key(t + 0.7, x=xs[2], y=EQ_Y, s=S * 0.7, a=0).key(t + 1.1, s=S, a=1).hold(t + 2.6).key(t + 3.0, a=0)
    A("=", "num", TEXT).key(t + 1.1, x=xs[3], y=EQ_Y, s=S * 0.5, a=0).key(t + 1.5, s=S * 0.8, a=1).hold(t + 2.6).key(t + 3.0, a=0)
    n28 = A("28", "num", RED, glow=True)
    n28.key(t + 1.5, x=xs[4], y=EQ_Y, s=S * 0.3, a=0).key(t + 1.9, s=S * 1.1, a=1).key(t + 2.2, s=S)
    n28.pop.append(t + 2.2)
    caption(CAPTION_3A, t + 1.2, t + 2.7)
    # the 28 travels to the center and splits into 2 and 8
    n28.hold(t + 2.7).key(t + 3.4, x=W / 2, y=EQ_Y, s=NUM * 1.1)
    n28.key(t + 3.41, a=0)
    xs2 = layout(["8", "÷", "2", "=", "4"])
    w2 = font("num", NUM * 1.1).getlength("2")
    w8 = font("num", NUM * 1.1).getlength("8")
    lx = W / 2 - (w2 + w8) / 2 + w2 / 2
    rx = W / 2 + (w2 + w8) / 2 - w8 / 2
    e2 = A("2", "num", RED, glow=True).key(t + 3.4, x=lx, y=EQ_Y, s=NUM * 1.1, a=1)
    e8 = A("8", "num", RED, glow=True).key(t + 3.4, x=rx, y=EQ_Y, s=NUM * 1.1, a=1)
    e2.key(t + 3.8, x=lx - 20, y=EQ_Y + 60).key(t + 4.5, x=xs2[2], y=EQ_Y, s=NUM, c=SAND)
    e8.key(t + 3.8, x=rx + 20, y=EQ_Y - 70).key(t + 4.5, x=xs2[0], y=EQ_Y, s=NUM, c=SAND)
    A("÷", "num", TEXT).key(t + 4.2, x=xs2[1], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 4.6, s=NUM * 0.8, a=1).hold(t + 6.6).key(t + 7.0, a=0)
    A("=", "num", TEXT).key(t + 4.5, x=xs2[3], y=EQ_Y, s=NUM * 0.6, a=0).key(t + 4.9, s=NUM * 0.8, a=1).hold(t + 6.6).key(t + 7.0, a=0)
    caption(CAPTION_3B, t + 4.4, t + 6.6)
    e2.hold(t + 6.6).key(t + 7.0, a=0)
    e8.hold(t + 6.6).key(t + 7.0, a=0)
    four3 = A("4", "num", SUNSET, glow=True)
    four3.key(t + 5.1, x=xs2[4], y=EQ_Y, s=NUM * 0.3, a=0).key(t + 5.5, s=NUM * 1.15, a=1).key(t + 5.8, s=NUM)
    four3.hold(t + 6.6).key(t + 7.4, x=SLOTS[2], y=SLOT_Y, s=64)
    four3.pop.append(t + 5.8)

    # ---------- Final: the three 4s merge into one ----------
    t = 20.6
    for f in (four1, four2, four3):
        f.hold(t).key(t + 0.9, x=W / 2, y=EQ_Y, s=NUM * 1.3, a=1)
        f.key(t + 0.91, a=0)
    big4 = A("4", "num", SUNSET, glow=True, z=1)
    big4.key(t + 0.9, x=W / 2, y=EQ_Y, s=NUM * 1.3, a=1).key(t + 1.3, s=290, c=SAND)
    big4.pop.append(t + 1.3)
    A(FINAL, "hand", TEXT).key(t + 1.4, x=W / 2, y=CAP_Y + 40, s=52, a=0).key(t + 1.9, y=CAP_Y + 26, a=1).hold(t + 3.8).key(t + 4.2, a=0)

    # ---------- The 4th of December ----------
    t2 = t + 4.0
    D = 190
    xs = layout(["4", "/", "12"], size=D, gap=14)
    big4.hold(t2).key(t2 + 0.8, x=xs[0], y=EQ_Y, s=D)
    A("/", "num", TEXT).key(t2 + 0.6, x=xs[1], y=EQ_Y, s=D * 0.6, a=0).key(t2 + 1.0, s=D * 0.85, a=1)
    n12 = A("12", "num", LILAC, glow=True, z=1)
    n12.key(t2 + 0.9, x=xs[2], y=EQ_Y, s=D * 0.3, a=0).key(t2 + 1.3, s=D * 1.1, a=1).key(t2 + 1.6, s=D)
    n12.pop.append(t2 + 1.6)
    A(DATE, "hand", SAND).key(t2 + 1.7, x=W / 2, y=CAP_Y + 26, s=60, a=0).key(t2 + 2.2, y=CAP_Y + 10, a=1)
    A(DATE_SUB, "hand", MUTED).key(t2 + 2.6, x=W / 2, y=CAP_Y + 74, s=40, a=0).key(t2 + 3.1, y=CAP_Y + 62, a=1)
    return t + 0.9, (t2 + 1.4, xs[2])  # bursts: the 4 and the 12


# Sparks of the final burst
SPARKS = [(rng.uniform(0, math.tau), rng.uniform(140, 330), rng.uniform(2, 5), rng.choice([SAND, SUNSET, LILAC, RED, TEXT]))
          for _ in range(70)]


def draw_burst(frame, t, t0, cx=W / 2, scale=1.0, sparks=None):
    sparks = sparks or SPARKS
    d = t - t0
    if d < 0 or d > 1.6:
        return
    p = d / 1.6
    dr = ImageDraw.Draw(frame, "RGBA")
    for ang, dist, r, col in sparks:
        k = 1 - (1 - p) ** 3
        dist *= scale
        x = cx + math.cos(ang) * dist * k
        y = EQ_Y + math.sin(ang) * dist * k + 40 * p * p
        a = int(255 * (1 - p))
        rr = r * (1 - p * 0.6)
        dr.ellipse((x - rr, y - rr, x + rr, y + rr), fill=col + (a,))
    # ring
    rad = (60 + 260 * ease(p)) * scale
    dr.ellipse((cx - rad, EQ_Y - rad, cx + rad, EQ_Y + rad), outline=SAND + (int(160 * (1 - p)),), width=3)


SPARKS_12 = [(rng.uniform(0, math.tau), rng.uniform(100, 230), rng.uniform(2, 4.5), rng.choice([LILAC, TEXT, SAND]))
             for _ in range(45)]


def draw_slots(frame, t):
    """Three dotted slots where the 4s are collected."""
    a = clamp((t - 6.6) / 0.5) * (1 - clamp((t - 20.4) / 0.4))
    if a <= 0:
        return
    dr = ImageDraw.Draw(frame, "RGBA")
    for x in SLOTS:
        r = 44
        for k in range(24):
            ang = k / 24 * math.tau
            px, py = x + math.cos(ang) * r, SLOT_Y + math.sin(ang) * r
            dr.ellipse((px - 1.6, py - 1.6, px + 1.6, py + 1.6), fill=LILAC + (int(150 * a),))


def render_frame(bg, t, bursts):
    burst_t, (burst12_t, x12) = bursts
    frame = bg.copy()
    extra = 0.5 * clamp(1 - abs(t - burst_t - 0.3) / 1.2) if t > burst_t - 0.5 else 0
    draw_stars(frame, t, extra)
    draw_slots(frame, t)
    for a in sorted(actors, key=lambda a: a.z):
        draw_actor(frame, a, t)
    draw_burst(frame, t, burst_t)
    draw_burst(frame, t, burst12_t, cx=x12, scale=1.15, sparks=SPARKS_12)
    # fade in/out so the loop doesn't jump
    edge = min(clamp(t / 0.4), clamp((DURATION - t) / 0.4))
    if edge < 1:
        frame = Image.blend(bg, frame, edge)
    return frame


def main():
    bursts = build()
    bg = make_background()
    OUT_DIR.mkdir(exist_ok=True)

    if "--frame" in sys.argv:
        t = float(sys.argv[sys.argv.index("--frame") + 1])
        out = OUT_DIR / "preview.png"
        render_frame(bg, t, bursts).save(out)
        print(f"Frame at {t}s saved to {out}")
        return

    total = int(DURATION * FPS)
    poster_t = DURATION - 1.2
    render_frame(bg, poster_t, bursts).save(OUT_DIR / "why-four.jpg", quality=88)

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        out = OUT_DIR / "why-four.mp4"
        cmd = [ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
               "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "slow",
               "-movflags", "+faststart", "-an", str(out)]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(total):
            proc.stdin.write(render_frame(bg, i / FPS, bursts).tobytes())
            if i % FPS == 0:
                print(f"\r  rendering… {i / FPS:4.0f}/{DURATION:.0f} s", end="", flush=True)
        proc.stdin.close()
        proc.wait()
        print(f"\nDone: {out} ({out.stat().st_size / 1024:.0f} KB)")
    else:
        out = OUT_DIR / "why-four.gif"
        frames = [render_frame(bg, i / 15, bursts).resize((480, 480), Image.LANCZOS) for i in range(int(DURATION * 15))]
        frames[0].save(out, save_all=True, append_images=frames[1:], duration=int(1000 / 15), loop=0, optimize=True)
        print(f"ffmpeg not found; saved a GIF instead: {out}. In data.js set fourAnimation: \"img/why-four.gif\"")
    print(f"Poster: {OUT_DIR / 'why-four.jpg'}")


if __name__ == "__main__":
    main()
