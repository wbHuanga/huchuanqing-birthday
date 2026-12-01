# -*- coding: utf-8 -*-
"""生成生日页所需素材：高清人像 + 透明生日帽（含定位信息）"""
import json
import math
from math import cos, sin, radians
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "source.jpg"
OUT = ROOT / "assets"

PAD_TOP = 60          # 顶部补出留白，给帽子腾出空间（源图坐标）
F = 3                 # 最终放大倍率
SS = 2                # 帽子绘制超采样倍数

src = Image.open(SRC).convert("RGB")
W, H = src.size
print("source:", W, H)

# ---------------------------------------------------------------- 人像
top_strip = src.crop((0, 0, W, PAD_TOP)).transpose(Image.FLIP_TOP_BOTTOM)
top_strip = top_strip.filter(ImageFilter.GaussianBlur(2.4))
padded = Image.new("RGB", (W, PAD_TOP + H))
padded.paste(top_strip, (0, 0))
padded.paste(src, (0, PAD_TOP))

port = padded.resize((W * F, (PAD_TOP + H) * F), Image.LANCZOS)
port = ImageEnhance.Color(port).enhance(1.08)
port = ImageEnhance.Contrast(port).enhance(1.06)
port = ImageEnhance.Brightness(port).enhance(1.02)
# 轻微暖调
warm = Image.new("RGB", port.size, (255, 214, 170))
port = Image.blend(port, warm, 0.06)

# 暗角
pw, ph = port.size
yy, xx = np.mgrid[0:ph, 0:pw]
nx = (xx - pw / 2) / (pw / 2)
ny = (yy - ph / 2) / (ph / 2)
r = np.sqrt(nx ** 2 * 0.75 + ny ** 2)
vig = np.clip(1.0 - 0.30 * np.clip((r - 0.55) / 0.75, 0, 1) ** 1.6, 0, 1)[..., None]
port = Image.fromarray((np.asarray(port).astype(np.float32) * vig).clip(0, 255).astype(np.uint8))
port.save(OUT / "portrait.jpg", quality=93, subsampling=1)
print("portrait:", port.size)

# ---------------------------------------------------------------- 生日帽
# 源图坐标 -> 最终像素
def S(x, y):
    return (x * F, (y + PAD_TOP) * F)

BASE_C = S(148, 90)      # 帽檐中心
BASE_W = 116 * F         # 帽底宽
CONE_H = 118 * F         # 锥体高
TILT = radians(12)       # 顺时针倾斜
c, s = cos(TILT), sin(TILT)


def P(u, v):
    """帽子局部坐标 (u 向右, v 向下) -> 画布坐标"""
    return (BASE_C[0] + u * c - v * s, BASE_C[1] + u * s + v * c)


CW, CH = port.size
canvas = Image.new("RGBA", (CW * SS, CH * SS), (0, 0, 0, 0))
d = ImageDraw.Draw(canvas)

SC = SS
def P2(u, v):
    x, y = P(u, v)
    return (x * SC, y * SC)

CREAM = (255, 240, 216, 255)
ROSE = (247, 112, 154, 255)
GOLD = (232, 178, 74, 255)
GOLD_D = (176, 124, 38, 255)
GOLD_L = (255, 224, 150, 255)

apex = P2(0, -CONE_H)
half = BASE_W / 2
SKIRT = 26 * F          # 条纹多铺一段，藏在缎带下面，避免透出阴影
N = 9
edges = [-half + i * (BASE_W / N) for i in range(N + 1)]

# 条纹三角形
for i in range(N):
    pts = [apex, P2(edges[i], SKIRT), P2(edges[i + 1], SKIRT)]
    d.polygon(pts, fill=CREAM if i % 2 == 0 else ROSE)

# 帽檐（向下鼓出的金色缎带）
def band(off0, off1):
    top, bot = [], []
    for k in range(33):
        u = -half + BASE_W * k / 32
        bulge = 10 * F * (1 - (2 * u / BASE_W) ** 2)
        top.append(P2(u, bulge + off0))
        bot.append(P2(u, bulge + off1))
    return top + bot[::-1]

d.polygon(band(0, 11 * F), fill=GOLD)
d.polygon(band(0, 3.2 * F), fill=GOLD_L)
d.polygon(band(8.8 * F, 11 * F), fill=GOLD_D)

# 底部小珠边
for k in range(16):
    u = -half * 0.94 + (BASE_W * 0.94) * k / 15
    bulge = 10 * F * (1 - (2 * u / BASE_W) ** 2) + 5.8 * F
    x, y = P2(u, bulge)
    rr = 2.6 * F
    d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=GOLD_L)

# 绒球
pc = P2(0, -CONE_H - 4 * F)
R = 16 * F
for dx, dy, col in [(-0.55, 0.15, GOLD_D), (0.55, 0.2, GOLD_D), (0, -0.5, GOLD),
                    (-0.35, -0.15, GOLD), (0.4, -0.1, GOLD), (0, 0, GOLD), (0.05, 0.05, GOLD)]:
    x, y = pc[0] + dx * R, pc[1] + dy * R
    d.ellipse([x - R, y - R, x + R, y + R], fill=col)
d.ellipse([pc[0] - R * 0.60, pc[1] - R * 0.70, pc[0] + R * 0.16, pc[1] - R * 0.06], fill=GOLD_L)

# 金色小星星装饰
def star(cx, cy, rad, col):
    pts = []
    for k in range(8):
        ang = -math.pi / 2 + k * math.pi / 4
        rr = rad if k % 2 == 0 else rad * 0.34
        pts.append((cx + rr * cos(ang), cy + rr * sin(ang)))
    d.polygon(pts, fill=col)

for (uu, vv, rad) in [(-0.22, -0.62, 4.2), (0.18, -0.40, 3.2), (0.05, -0.80, 2.6),
                      (-0.30, -0.30, 2.4)]:
    x, y = P2(uu * BASE_W, vv * CONE_H)
    star(x, y, rad * F, GOLD_L)

# 阴影着色：按局部 u 做圆柱明暗
arr = np.asarray(canvas).astype(np.float32)
h, w = arr.shape[:2]
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
dx = xx - BASE_C[0] * SC
dy = yy - BASE_C[1] * SC
u = (dx * c + dy * s) / SC          # 局部横向
v = (-dx * s + dy * c) / SC         # 局部纵向
un = np.clip(u / (BASE_W / 2), -1.2, 1.2)
vn = np.clip(-v / CONE_H, -0.2, 1.1)
shade = 0.84 + 0.30 * (0.5 - un * 0.5) * 1.0
shade = shade * (1.0 + 0.10 * np.clip(vn, 0, 1))
shade = np.clip(shade, 0.62, 1.25)[..., None]
arr[..., :3] = np.clip(arr[..., :3] * shade, 0, 255)
canvas = Image.fromarray(arr.astype(np.uint8))
canvas = canvas.resize((CW, CH), Image.LANCZOS)

bbox = canvas.getbbox()
print("hat bbox:", bbox)
hat = canvas.crop(bbox)
hat.save(OUT / "hat.png")
print("hat png:", hat.size)

# ---------------------------------------------------------------- 合成检查图
shadow = canvas.split()[3].point(lambda a: int(a * 0.26))
shadow = shadow.filter(ImageFilter.GaussianBlur(13))
sh = Image.new("RGBA", canvas.size, (26, 8, 18, 255))
sh.putalpha(shadow)
comp = port.convert("RGBA")
sh_off = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
sh_off.paste(sh, (4, 9))
comp = Image.alpha_composite(comp, sh_off)
comp = Image.alpha_composite(comp, canvas)
comp.convert("RGB").save(OUT / "_check_hat.jpg", quality=92)

info = {
    "portrait": [CW, CH],
    "hat": {"w": hat.size[0], "h": hat.size[1], "x": bbox[0], "y": bbox[1]},
}
with open(OUT / "hat.json", "w", encoding="utf-8") as f:
    json.dump(info, f, ensure_ascii=False, indent=2)
print(json.dumps(info))

