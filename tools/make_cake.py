# -*- coding: utf-8 -*-
"""生成蛋糕 SVG（内联到 index.html），并替换原蛋糕区块"""
import math
import re
from pathlib import Path

W, H = 420, 400
CX = 210

CREAM = "#fff6e6"
CREAM_D = "#f2dcb8"
ROSE = "#ff9dbb"
ROSE_D = "#d64f80"
ROSE_L = "#ffc3d6"
GOLD = "#e9c377"
GOLD_D = "#b98a37"
PURPLE = "#c9a2ff"

out = []
A = out.append


def arc_y(x, ytop, rx, ry):
    """椭圆前缘的 y 值（x 在 [CX-rx, CX+rx] 内）"""
    t = (x - CX) / rx
    t = max(-1.0, min(1.0, t))
    return ytop + ry * math.sqrt(max(0.0, 1 - t * t))


def tier(x0, x1, ytop, ybot, rx, ry, side, drip, drip_r=13, step=19):
    """一层蛋糕：侧面 + 奶油垂坠 + 顶面"""
    r = 12
    A(f'<path d="M{x0} {ytop}h{x1 - x0}v{ybot - ytop - r}a{r} {r} 0 0 1-{r} {r}'
      f'H{x0 + r}a{r} {r} 0 0 1-{r}-{r}z" fill="{side}"/>')
    # 侧面竖向高光
    A(f'<path d="M{x0 + 14} {ytop + 6}v{ybot - ytop - 18}" stroke="#ffffff" stroke-opacity=".18" '
      f'stroke-width="10" stroke-linecap="round"/>')
    # 奶油垂坠（沿椭圆前缘的一串圆）
    n = int((x1 - x0) / step)
    for i in range(n + 1):
        x = x0 + i * step
        y = arc_y(x, ytop, rx, ry) + 9
        rr = drip_r + (3 if i % 3 == 0 else 0)
        A(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rr}" fill="{drip}"/>')
    # 顶面
    A(f'<ellipse cx="{CX}" cy="{ytop}" rx="{rx}" ry="{ry}" fill="{drip}"/>')
    A(f'<ellipse cx="{CX}" cy="{ytop}" rx="{rx - 16}" ry="{ry - 4}" fill="#ffffff" opacity=".34"/>')


A(f'<svg class="cake-svg" viewBox="0 0 {W} {H}" role="img" aria-label="二十岁生日蛋糕" xmlns="http://www.w3.org/2000/svg">')
A('<defs>')
A('<linearGradient id="gCream" x1="0" y1="0" x2="0" y2="1">'
  f'<stop offset="0" stop-color="{CREAM}"/><stop offset="1" stop-color="{CREAM_D}"/></linearGradient>')
A('<linearGradient id="gRose" x1="0" y1="0" x2="0" y2="1">'
  f'<stop offset="0" stop-color="{ROSE}"/><stop offset=".55" stop-color="#f07aa2"/><stop offset="1" stop-color="{ROSE_D}"/></linearGradient>')
A('<linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">'
  '<stop offset="0" stop-color="#fff3cf"/><stop offset=".45" stop-color="#e9c377"/>'
  '<stop offset="1" stop-color="#a8762a"/></linearGradient>')
A('<linearGradient id="gPlate" x1="0" y1="0" x2="1" y2="0">'
  '<stop offset="0" stop-color="#3a2a52"/><stop offset=".5" stop-color="#8d7aa8"/><stop offset="1" stop-color="#33254a"/></linearGradient>')
A('<radialGradient id="gFlame" cx=".5" cy=".62" r=".62">'
  '<stop offset="0" stop-color="#fffdf2"/><stop offset=".4" stop-color="#ffe08a"/>'
  '<stop offset=".78" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ff6a00" stop-opacity=".1"/></radialGradient>')
A('<filter id="fGlow" x="-120%" y="-120%" width="340%" height="340%">'
  '<feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
A('<filter id="fSoft" x="-40%" y="-40%" width="180%" height="180%">'
  '<feGaussianBlur stdDeviation="7"/></filter>')
A('</defs>')

# 投影 / 盘子
A(f'<ellipse cx="{CX}" cy="368" rx="150" ry="14" fill="#1a0b26" opacity=".55" filter="url(#fSoft)"/>')
A(f'<ellipse cx="{CX}" cy="360" rx="172" ry="17" fill="url(#gPlate)"/>')
A(f'<ellipse cx="{CX}" cy="354" rx="150" ry="11" fill="#150a22" opacity=".55"/>')

# 三层
tier(60, 360, 252, 344, 150, 21, "url(#gRose)", "url(#gCream)", drip_r=14)
tier(104, 316, 176, 258, 106, 17, "url(#gCream)", "#ffb3cb", drip_r=12)
tier(146, 274, 112, 180, 64, 11, "url(#gRose)", "url(#gCream)", drip_r=10)

# 金珠
for (y, xs) in [(300, range(96, 330, 26)), (214, range(126, 300, 24))]:
    for x in xs:
        A(f'<circle cx="{x}" cy="{y}" r="3" fill="url(#gGold)" opacity=".9"/>')

# 20 牌
A('<g>')
A('<rect x="168" y="276" width="84" height="46" rx="10" fill="#8c2350" opacity=".55"/>')
A('<rect x="168" y="272" width="84" height="46" rx="10" fill="none" stroke="url(#gGold)" stroke-width="2"/>')
A(f'<text x="210" y="308" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" '
  f'font-size="34" font-weight="700" fill="#fff6e6" stroke="url(#gGold)" stroke-width="1.1">20</text>')
A('</g>')

# 糖针
import random
random.seed(7)
for i in range(26):
    x = random.uniform(96, 324)
    y = random.uniform(196, 246)
    ang = random.uniform(0, 180)
    col = random.choice(["#ffd9e4", "#ffe9b8", "#c9a2ff", "#8fd6ff", "#fff"])
    A(f'<rect x="{x:.1f}" y="{y:.1f}" width="6" height="2.4" rx="1.2" fill="{col}" '
      f'opacity=".85" transform="rotate({ang:.0f} {x:.1f} {y:.1f})"/>')

# 蜡烛
candle_x = [166, 188, 210, 232, 254]
heights = [40, 44, 38, 44, 40]
colors = [ROSE, "#ffe9b8", PURPLE, "#ffe9b8", ROSE]
stripe = ["#fff6e6", "#e2b45c", "#fff6e6", "#e2b45c", "#fff6e6"]
A('<g id="candles" class="candles">')
for x, h, col, st in zip(candle_x, heights, colors, stripe):
    base = 121
    top = base - h
    A(f'<g class="candle" transform="translate({x} 0)">')
    A(f'<rect x="-3.6" y="{top}" width="7.2" height="{h}" rx="3" fill="{col}"/>')
    A(f'<path d="M-3.6 {top + 8}h7.2M-3.6 {top + 18}h7.2M-3.6 {top + 28}h7.2" '
      f'stroke="{st}" stroke-width="2.6" opacity=".9"/>')
    A(f'<line x1="0" y1="{top}" x2="0" y2="{top - 6}" stroke="#4a3320" stroke-width="2"/>')
    A(f'<g class="flame"><ellipse cx="0" cy="{top - 15}" rx="5" ry="9.5" fill="url(#gFlame)" filter="url(#fGlow)"/></g>')
    A(f'<g class="smoke"><path d="M0 {top - 8}c-6-9 6-13 0-22" stroke="#d8d0e6" stroke-width="2.4" '
      f'fill="none" stroke-linecap="round"/></g>')
    A('</g>')
A('</g>')

# 星星装饰
def star(cx, cy, r, fill, op="1"):
    pts = []
    for k in range(8):
        ang = -math.pi / 2 + k * math.pi / 4
        rr = r if k % 2 == 0 else r * .34
        pts.append(f"{cx + rr * math.cos(ang):.1f},{cy + rr * math.sin(ang):.1f}")
    A(f'<polygon points="{" ".join(pts)}" fill="{fill}" opacity="{op}"/>')


star(120, 150, 9, "#fff2c8", ".85")
star(300, 160, 7, "#ffd9e4", ".9")
star(86, 236, 6, "#fff2c8", ".7")
star(336, 246, 5.5, "#ffe9b8", ".8")

A('</svg>')

svg = "\n".join(out)

path = Path(__file__).resolve().parent.parent / "index.html"
html = path.read_text(encoding="utf-8")
if not re.search(r'<svg class="cake-svg".*?</svg>', html, re.S):
    raise SystemExit("index.html 里没找到 cake-svg 区块")
new = re.sub(r'<svg class="cake-svg".*?</svg>', svg, html, flags=re.S)
path.write_text(new, encoding="utf-8")
print("cake svg replaced, length:", len(svg))
