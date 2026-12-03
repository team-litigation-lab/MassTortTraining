#!/usr/bin/env python3
"""Draw img/us-flag-light.webp: the page background, a light, washed-out waving American flag (css/mt-bold.css).

Usage: python3 tools/make_flag_bg.py
"""
import math, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H = 2400, 1350                      # the background, 16:9
FW = 2700; FH = int(FW / 1.9)          # the flag, 1.9:1
RED, BLUE = (178, 34, 52), (60, 59, 110)
STRENGTH = 0.28                        # how much flag shows through the light wash (0 = white, 1 = full colour)

f = Image.new("RGB", (FW, FH), "white"); d = ImageDraw.Draw(f)
sh = FH / 13
for i in range(0, 13, 2):
    d.rectangle([0, round(i * sh), FW, round((i + 1) * sh)], fill=RED)
cw, ch = FW * 0.76 / 1.9, sh * 7
d.rectangle([0, 0, cw, ch], fill=BLUE)
r = FH * 0.0616 / 2
for row in range(9):
    for c in range(6 if row % 2 == 0 else 5):
        x, y = cw / 12 * (2 * c + 1 + row % 2), ch / 10 * (row + 1)
        d.polygon([(x + (r if k % 2 == 0 else r * .382) * math.cos(-math.pi / 2 + k * math.pi / 5),
                    y + (r if k % 2 == 0 else r * .382) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)], fill="white")

a = np.asarray(f).astype(np.float32)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
amp = 36
phase = xs / W * 2 * math.pi * 1.6 + ys / H * 0.6
sx = np.clip(xs * (FW - 60) / W + 20, 0, FW - 1).astype(int)
sy = np.clip(ys * (FH - 2 * amp - 60) / H + amp + 30 + amp * np.sin(phase), 0, FH - 1).astype(int)
img = np.clip(a[sy, sx] * (1 + 0.13 * np.cos(phase))[..., None], 0, 255)
img = img * STRENGTH + np.array([246, 247, 251], np.float32) * (1 - STRENGTH)
(ROOT / "img").mkdir(exist_ok=True)
Image.fromarray(img.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)).save(ROOT / "img/us-flag-light.webp", "WEBP", quality=82, method=6)
print("wrote img/us-flag-light.webp")
