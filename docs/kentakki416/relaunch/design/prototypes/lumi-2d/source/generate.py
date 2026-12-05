"""ルミの 2D の SVG（部品に分けた形）を、ポーズの定義から書き出す。

python3 generate.py <出力先>
  <出力先>/lumi-{pose}.svg         … 静止画（動きを減らす設定・48px 以下・SNS の書き出し）
  <出力先>/lumi-{pose}-motion.svg  … 静止画と同じ絵に、まぶたと明かりの芯を足し、../lumi-motion.css を埋め込んだもの
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
INK = "#1d1a45"

PALETTES = {
    "normal": dict(
        head=["#d3d6ff", "#9da1f7", "#6b6ee0", "#4845a5"], body=["#b9bdfd", "#7a7ee6", "#3d3a94"], belly=["#ffffff", "#c9ccf7"],
        lantern=[(0, "#fbffe6"), (0.32, "#e3f887"), (0.74, "#cbe954"), (1, "#7f9f16")],
        halo=[(0, "#cbe954", 0.55), (0.45, "#cbe954", 0.16), (1, "#cbe954", 0)], wing=(0.8, 0.22),
        stripe=("#7f9f16", 0.35, 0.3), rim=("#e3f887", 0.55, 0.5), foot="#35328a"),
    "bright": dict(
        head=["#d3d6ff", "#9da1f7", "#6b6ee0", "#4845a5"], body=["#b9bdfd", "#7a7ee6", "#3d3a94"], belly=["#ffffff", "#c9ccf7"],
        lantern=[(0, "#ffffff"), (0.3, "#eaff9e"), (0.72, "#c9ef4a"), (1, "#8fad29")],
        halo=[(0, "#d6f56a", 0.7), (0.45, "#cbe954", 0.22), (1, "#cbe954", 0)], wing=(0.85, 0.25),
        stripe=("#8fad29", 0.3, 0.25), rim=("#eaff9e", 0.6, 0.55), foot="#35328a"),
    "celebrate": dict(
        head=["#d3d6ff", "#9da1f7", "#6b6ee0", "#4845a5"], body=["#b9bdfd", "#7a7ee6", "#3d3a94"], belly=["#ffffff", "#c9ccf7"],
        lantern=[(0, "#ffffff"), (0.36, "#f1ffc0"), (0.74, "#d2f25e"), (1, "#94b52c")],
        halo=[(0, "#e3f887", 0.8), (0.45, "#cbe954", 0.26), (1, "#cbe954", 0)], wing=(0.85, 0.25),
        stripe=("#94b52c", 0.3, 0.25), rim=("#f1ffc0", 0.65, 0.6), foot="#35328a"),
    "proud": dict(
        head=["#d3d6ff", "#9da1f7", "#6b6ee0", "#4845a5"], body=["#b9bdfd", "#7a7ee6", "#3d3a94"], belly=["#ffffff", "#c9ccf7"],
        lantern=[(0, "#ffffff"), (0.4, "#f1ffc0"), (0.76, "#d6f56a"), (1, "#94b52c")],
        halo=[(0, "#e3f887", 0.85), (0.45, "#cbe954", 0.3), (1, "#cbe954", 0)], wing=(0.85, 0.25),
        stripe=("#94b52c", 0.3, 0.25), rim=("#f1ffc0", 0.65, 0.6), foot="#35328a"),
    "sleepy": dict(
        head=["#c3c6f2", "#8e92e6", "#6063cf", "#403d97"], body=["#a9adf0", "#6e72d6", "#37348a"], belly=["#f1f1fb", "#c1c4ec"],
        lantern=[(0, "#d9dcc4"), (0.5, "#9aa46b"), (1, "#5d6640")],
        halo=[(0, "#cbe954", 0.16), (1, "#cbe954", 0)], wing=(0.6, 0.18),
        stripe=("#4a5232", 0.35, 0.3), rim=None, foot="#302d7c"),
}
HEAD_STOPS = [0, 0.38, 0.78, 1]
HEAD = (120, 102, 64, 56)


def stops(items):
    out = []
    for item in items:
        if len(item) == 3:
            out.append(f'<stop offset="{item[0]}" stop-color="{item[1]}" stop-opacity="{item[2]}"/>')
        else:
            out.append(f'<stop offset="{item[0]}" stop-color="{item[1]}"/>')
    return "".join(out)


def defs(pal, head, extra, has_eyes):
    hx, hy, hrx, hry = head
    cx, cy, r = hx - hrx + 0.34 * 2 * hrx, hy - hry + 0.28 * 2 * hry, 0.8 * 2 * hrx
    head_stops = stops(list(zip(HEAD_STOPS, pal["head"])))
    d = [
        f'<radialGradient id="X-head" cx="0.34" cy="0.28" r="0.8">{head_stops}</radialGradient>',
        f'<radialGradient id="X-body" cx="0.36" cy="0.22" r="0.85">{stops(list(zip([0, 0.5, 1], pal["body"])))}</radialGradient>',
        f'<radialGradient id="X-belly" cx="0.4" cy="0.3" r="0.75">{stops(list(zip([0, 1], pal["belly"])))}</radialGradient>',
        f'<radialGradient id="X-lantern" cx="0.38" cy="0.32" r="0.72">{stops(pal["lantern"])}</radialGradient>',
        f'<radialGradient id="X-halo">{stops(pal["halo"])}</radialGradient>',
        '<radialGradient id="X-tip"><stop offset="0" stop-color="#fbffe6"/><stop offset="0.6" stop-color="#e3f887"/><stop offset="1" stop-color="#9cc22a"/></radialGradient>',
        f'<linearGradient id="X-wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="{pal["wing"][0]}"/><stop offset="1" stop-color="#b1b7fd" stop-opacity="{pal["wing"][1]}"/></linearGradient>',
        '<filter id="X-blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>',
        '<filter id="X-blur1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>',
    ]
    if has_eyes:
        d.append('<radialGradient id="X-eye" cx="0.45" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="0.8" stop-color="#f1f1fb"/><stop offset="1" stop-color="#cfd2ee"/></radialGradient>')
        d.append(f'<radialGradient id="X-lid" gradientUnits="userSpaceOnUse" cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.1f}" gradientTransform="translate({cx:.2f} {cy:.2f}) scale(1 {hry / hrx:.4f}) translate({-cx:.2f} {-cy:.2f})">{head_stops}</radialGradient>')
    return "\n".join(d + extra)


def eye(side, e, motion):
    cx, cy, rx, ry = e["white"]
    pcx, pcy, prx, pry = e["pupil"]
    shines = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffffff"{"" if op == 1 else f" opacity=\"{op}\""}/>' for x, y, r, op in e["shines"])
    out = [f'<g class="lumi-eye lumi-eye-{side}">', f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#X-eye)"/>',
           f'<g class="lumi-pupil"><ellipse cx="{pcx}" cy="{pcy}" rx="{prx}" ry="{pry}" fill="{INK}"/>{shines}</g>']
    if motion:
        edge, ctrl = cy + 0.47 * ry, cy + 1.53 * ry
        lash, lctrl = cy + 0.41 * ry, cy + 1.24 * ry
        out += [f'<clipPath id="X-eyeclip-{side}"><ellipse cx="{cx}" cy="{cy}" rx="{rx + 1.5}" ry="{ry + 1.5}"/></clipPath>',
                f'<g clip-path="url(#X-eyeclip-{side})"><g class="lumi-lid">',
                f'<path d="M{cx - rx - 6} {cy - 2.4 * ry:.1f} H{cx + rx + 6} V{edge:.1f} Q{cx} {ctrl:.1f} {cx - rx - 6} {edge:.1f} Z" fill="url(#X-lid)"/>',
                f'<path d="M{cx - rx - 2} {lash:.1f} Q{cx} {lctrl:.1f} {cx + rx + 2} {lash:.1f}" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>',
                '</g></g>']
    out.append('</g>')
    return "".join(out)


def antenna(side, path, tip, glow_r=11, glow_op=0.25, tip_fill="url(#X-tip)", foot="#35328a", blur=True):
    x, y = tip
    g = f'<circle cx="{x}" cy="{y}" r="{glow_r}" fill="#cbe954" opacity="{glow_op}" filter="url(#X-blur3)"/>' if blur else ""
    return f'<g class="lumi-antenna-{side}"><path d="{path}" fill="none" stroke="{foot}" stroke-width="4.5" stroke-linecap="round"/>{g}<circle cx="{x}" cy="{y}" r="{6 if not blur else 6.5}" fill="{tip_fill}"/></g>'


def wings(l, r, op=0.65, vein=True):
    (lcx, lcy, lrx, lry, la, lv), (rcx, rcy, rrx, rry, ra, rv) = l, r
    lvein = f'<path d="{lv}" fill="none" stroke-opacity="0.45"/>' if lv else ""
    rvein = f'<path d="{rv}" fill="none" stroke-opacity="0.45"/>' if rv else ""
    return (f'<g class="lumi-wing-l" stroke="#ffffff" stroke-opacity="{op}" stroke-width="1.5"><ellipse cx="{lcx}" cy="{lcy}" rx="{lrx}" ry="{lry}" fill="url(#X-wing)" transform="rotate({la} {lcx} {lcy})"/>{lvein}</g>'
            f'<g class="lumi-wing-r" stroke="#ffffff" stroke-opacity="{op}" stroke-width="1.5"><ellipse cx="{rcx}" cy="{rcy}" rx="{rrx}" ry="{rry}" fill="url(#X-wing)" transform="rotate({ra} {rcx} {rcy})"/>{rvein}</g>')


def lantern(pal, cx=166, cy=182, r=29, shine=(158, 168, 9, 5, 0.7), motion=False):
    c, o1, o2 = pal["stripe"]
    edge = ("#4a5232", 0.5) if c == "#4a5232" else ("#5f7a10", 0.6)
    s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#X-lantern)" stroke="{edge[0]}" stroke-width="2.2" stroke-opacity="{edge[1]}"/>'
    s += f'<path d="M{cx - 23} {cy - 11} Q{cx} {cy - 19} {cx + 23} {cy - 11}" fill="none" stroke="{c}" stroke-opacity="{o1}" stroke-width="2.5" stroke-linecap="round"/>'
    s += f'<path d="M{cx - 26} {cy + 5} Q{cx} {cy - 3} {cx + 26} {cy + 5}" fill="none" stroke="{c}" stroke-opacity="{o2}" stroke-width="2.5" stroke-linecap="round"/>'
    if shine:
        sx, sy, srx, sry, sop = shine
        s += f'<ellipse cx="{sx}" cy="{sy}" rx="{srx}" ry="{sry}" fill="#ffffff" opacity="{sop}" transform="rotate(-20 {sx} {sy})"/>'
    if motion:
        s += f'<circle class="lumi-lantern-core" cx="{cx - 2}" cy="{cy - 4}" r="{r - 9}" fill="#fbffe6" filter="url(#X-blur3)"/>'
    return f'<g class="lumi-lantern">{s}</g>'


def body(pal, cx=118, cy=171, rx=37, ry=34, belly=(114, 180, 21, 19)):
    bx, by, brx, bry = belly
    rim = ""
    if pal["rim"]:
        c, o, _ = pal["rim"]
        rim = f'<path d="M{cx + 32} {cy - 3} A{rx} {ry} 0 0 1 {cx + 20} {cy + 27}" fill="none" stroke="{c}" stroke-width="3" stroke-opacity="{o}" filter="url(#X-blur1)"/>'
    return f'<g class="lumi-body"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#X-body)"/><ellipse cx="{bx}" cy="{by}" rx="{brx}" ry="{bry}" fill="url(#X-belly)" opacity="0.95"/>{rim}</g>'


def head_shape(pal, cy=102, highlight=True, rim=True, cheeks=((83, 128, 9.5, 5.5, 0.5), (157, 128, 9.5, 5.5, 0.5)), hl=((90, 70, 19, 9, 0.5), (113, 57, 5, 3, 0.45))):
    s = f'<ellipse cx="120" cy="{cy}" rx="64" ry="56" fill="url(#X-head)"/>'
    if rim and pal["rim"]:
        c, _, o = pal["rim"]
        s += f'<path d="M182 {cy + 10} A64 56 0 0 1 150 {cy + 50}" fill="none" stroke="{c}" stroke-width="3.5" stroke-opacity="{o}" filter="url(#X-blur1)"/>'
    if highlight:
        (x1, y1, rx1, ry1, o1), *rest = hl
        s += f'<ellipse cx="{x1}" cy="{y1}" rx="{rx1}" ry="{ry1}" fill="#ffffff" opacity="{o1}" transform="rotate(-24 {x1} {y1})"/>'
        for x, y, rx, ry, o in rest:
            s += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#ffffff" opacity="{o}"/>'
    for x, y, rx, ry, o in cheeks:
        s += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#ff8fb0" opacity="{o}"/>'
    return s


def feet(pal, l=(103, 206, 12.5, 7.5, None), r=(134, 207, 12.5, 7.5, None), shine=True):
    s = ""
    for x, y, rx, ry, rot in (l, r):
        t = f' transform="rotate({rot} {x} {y})"' if rot is not None else ""
        s += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{pal["foot"]}"{t}/>'
    if shine:
        s += f'<ellipse cx="{l[0] - 3}" cy="{l[1] - 3}" rx="5" ry="2.2" fill="#ffffff" opacity="0.25"/><ellipse cx="{r[0] - 3}" cy="{r[1] - 3}" rx="5" ry="2.2" fill="#ffffff" opacity="0.25"/>'
    return f'<g class="lumi-feet">{s}</g>'


def arm(side, cx, cy, rx, ry, rot, fill="url(#X-body)"):
    return f'<g class="lumi-arm-{side}"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" transform="rotate({rot} {cx} {cy})"/></g>'


def star(x, y, s, fill="#e3f887", op=None):
    o = f' opacity="{op}"' if op else ""
    return f'<path d="M{x} {y - s} l{s / 3:.2f} {s * 2 / 3:.2f} {s * 2 / 3:.2f} {s / 3:.2f} {-s * 2 / 3:.2f} {s / 3:.2f} {-s / 3:.2f} {s * 2 / 3:.2f} {-s / 3:.2f} {-s * 2 / 3:.2f} {-s * 2 / 3:.2f} {-s / 3:.2f} {s * 2 / 3:.2f} {-s / 3:.2f} z" fill="{fill}"{o}/>'


OPEN_SMILE = f'<path d="M112 129 Q120 137 128 129" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round"/>'
HAPPY_EYES = f'<path d="M86 110 Q98 94 110 110" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M130 110 Q142 94 154 110" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
OPEN_MOUTH = f'<path d="M107 124 Q120 148 133 124 Z" fill="#2a1f55" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="120" cy="136" rx="6.5" ry="4" fill="#ff8fa8"/>'
IDLE_EYES = [
    dict(white=(98, 106, 14, 17), pupil=(100, 109, 9.5, 12), shines=[(96, 103, 4.2, 1), (104, 115, 1.8, 0.85)]),
    dict(white=(142, 106, 14, 17), pupil=(144, 109, 9.5, 12), shines=[(140, 103, 4.2, 1), (148, 115, 1.8, 0.85)]),
]
IDLE_WINGS = ((80, 138, 20, 33, -32, "M86 124 Q78 140 70 152"), (158, 134, 20, 33, 30, "M152 120 Q160 136 168 148"))
IDLE_ANTENNAE = (("M103 58 C99 38 90 28 79 23", (78, 22)), ("M139 56 C145 36 155 28 166 23", (167, 22)))


def shift_eye(e, dx, dy):
    cx, cy, rx, ry = e["pupil"]
    return dict(white=e["white"], pupil=(cx + dx, cy + dy, rx, ry), shines=[(x + dx, y + dy, r, o) for x, y, r, o in e["shines"]])


def pose_defs():
    P = PALETTES
    poses = {}
    n = P["normal"]
    poses["idle"] = dict(name="待機", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
                         feet=feet(n), wings=wings(*IDLE_WINGS), lantern=dict(), body=body(n),
                         arms=arm("l", 82, 174, 9, 14, 28) + arm("r", 153, 172, 9, 14, -26),
                         antennae=[antenna("l", *IDLE_ANTENNAE[0]), antenna("r", *IDLE_ANTENNAE[1])],
                         head=head_shape(n), eyes=IDLE_EYES, mouth=OPEN_SMILE)
    b = P["bright"]
    poses["jump"] = dict(name="ジャンプ", pal="bright", outer="translate(120 208) scale(0.94 1.06) translate(-120 -208)",
                         halo='<circle cx="164" cy="174" r="72" fill="url(#X-halo)"/>',
                         fx_back='<g fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.45"><path d="M38 96 Q30 108 34 122"/><path d="M202 92 Q210 104 206 118"/></g>',
                         feet=feet(b, (106, 200, 11, 7, -18), (132, 201, 11, 7, 16), shine=False),
                         wings=wings((70, 118, 22, 38, -58, "M80 112 Q66 116 50 116"), (170, 114, 22, 38, 56, "M160 108 Q174 112 190 112"), op=0.7),
                         lantern=dict(cx=164, cy=180, r=31, shine=(156, 165, 10, 5.5, 0.8)),
                         body=body(b, 118, 170, 36, 34, (114, 179, 20, 18)),
                         arms=arm("l", 78, 146, 8.5, 15, -42) + arm("r", 160, 144, 8.5, 15, 42),
                         antennae=[antenna("l", "M103 58 C97 42 86 33 74 29", (73, 28), 12, 0.35), antenna("r", "M139 56 C147 40 158 33 171 29", (172, 28), 12, 0.35)],
                         head=head_shape(b, cheeks=((82, 124, 10, 6, 0.6), (158, 124, 10, 6, 0.6))), eyes=None, eyes_raw=HAPPY_EYES, mouth=OPEN_MOUTH,
                         fx='<g fill="#e3f887">' + star(36, 66, 12) + star(206, 72.7, 8.7) + '</g>' + star(198, 164.8, 6.8, "#ffffff", 0.8))
    poses["cheer"] = dict(name="喜ぶ", pal="bright", halo='<circle cx="167" cy="178" r="68" fill="url(#X-halo)"/>',
                          feet=feet(b), wings=wings((75, 128, 21, 35, -45, "M83 118 Q72 128 60 134"), (165, 124, 21, 35, 44, "M157 114 Q168 124 180 130"), op=0.7),
                          lantern=dict(r=30, shine=(158, 167, 10, 5.5, 0.8)), body=body(b),
                          arms=arm("l", 65, 141, 9, 20, -50) + arm("r", 172, 139, 9, 20, 50),
                          antennae=[antenna("l", "M103 58 C98 40 87 30 75 25", (74, 24), 12, 0.35), antenna("r", "M139 56 C146 38 157 30 169 25", (170, 24), 12, 0.35)],
                          head=head_shape(b, cheeks=((82, 124, 10, 6, 0.6), (158, 124, 10, 6, 0.6))), eyes=None, eyes_raw=HAPPY_EYES, mouth=OPEN_MOUTH,
                          fx='<g class="lumi-fx-lines" fill="none" stroke="#e3f887" stroke-width="3" stroke-linecap="round"><path d="M34 124 l-9 -2"/><path d="M38 112 l-7 -7"/><path d="M48 104 l-2 -9"/><path d="M206 120 l9 -2"/><path d="M202 108 l7 -7"/><path d="M192 100 l2 -9"/></g>')
    poses["read"] = dict(name="読む", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
                         feet=feet(n), wings=wings(*IDLE_WINGS), lantern=dict(shine=None), body=body(n), arms="",
                         antennae=[antenna("l", *IDLE_ANTENNAE[0]), antenna("r", *IDLE_ANTENNAE[1])],
                         head=head_shape(n, cheeks=((83, 126, 9.5, 5.5, 0.5), (157, 126, 9.5, 5.5, 0.5))),
                         eyes=[dict(white=(98, 106, 14, 17), pupil=(99, 112, 9.5, 10.5), shines=[(95, 107, 4, 1), (103, 117, 1.7, 0.85)]),
                               dict(white=(142, 106, 14, 17), pupil=(143, 112, 9.5, 10.5), shines=[(139, 107, 4, 1), (147, 117, 1.7, 0.85)])],
                         mouth=f'<path d="M113 130 Q120 136 127 130" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round"/>',
                         extra_defs=['<linearGradient id="X-cover" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4845a5"/><stop offset="1" stop-color="#2a2770"/></linearGradient>',
                                     '<linearGradient id="X-page-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.75" stop-color="#f2e8d5"/><stop offset="1" stop-color="#d8c9ac"/></linearGradient>',
                                     '<linearGradient id="X-page-r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8c9ac"/><stop offset="0.25" stop-color="#f2e8d5"/><stop offset="1" stop-color="#f6f9df"/></linearGradient>'],
                         front='<g class="lumi-prop-book"><path d="M120 162 C105 152 89 150 75 154 Q71 174 75 194 C89 190 105 192 120 201 C135 192 151 190 165 194 Q169 174 165 154 C151 150 135 152 120 162 Z" fill="url(#X-cover)"/>'
                               '<path d="M120 158 C108 149 93 147 79 151 Q75 170 79 189 C93 185 108 187 120 196 Z" fill="#d8c9ac"/><path d="M120 158 C132 149 147 147 161 151 Q165 170 161 189 C147 185 132 187 120 196 Z" fill="#d8c9ac"/>'
                               '<path d="M120 156 C108 147 93 145 80 148 Q76 167 80 186 C93 182 108 184 120 193 Z" fill="url(#X-page-l)"/><path d="M120 156 C132 147 147 145 160 148 Q164 167 160 186 C147 182 132 184 120 193 Z" fill="url(#X-page-r)"/>'
                               '<path d="M126 167 Q139 161 153 164" fill="none" stroke="#cbe954" stroke-width="6.5" stroke-opacity="0.8" stroke-linecap="round"/>'
                               '<g fill="none" stroke="#b9ab8f" stroke-width="2.4" stroke-linecap="round"><path d="M88 157 Q101 154 113 159"/><path d="M88 165 Q101 162 113 167"/><path d="M88 173 Q99 170 108 174"/><path d="M127 159 Q139 154 152 157"/><path d="M127 167 Q139 162 152 165"/><path d="M127 175 Q137 170 146 173"/></g>'
                               '<path d="M165 158 Q169 174 165 192" fill="none" stroke="#e3f887" stroke-width="3" stroke-opacity="0.6" filter="url(#X-blur1)"/></g>'
                               + arm("l", 79, 176, 9, 13, 14) + arm("r", 161, 176, 9, 13, -14))
    poses["think"] = dict(name="考える", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
                          feet=feet(n), wings=wings(*IDLE_WINGS), lantern=dict(), body=body(n), arms=arm("r", 153, 172, 9, 14, -26),
                          antennae=[antenna("l", "M101 58 C95 40 84 32 72 30", (71, 30)), antenna("r", "M138 55 C142 38 151 29 163 24", (164, 23))],
                          head_rot="rotate(5 120 150)", head=head_shape(n),
                          eyes=[dict(white=(98, 106, 14, 17), pupil=(102, 100, 9, 10.5), shines=[(98, 95, 3.8, 1), (106, 105, 1.7, 0.85)]),
                                dict(white=(142, 106, 14, 17), pupil=(146, 100, 9, 10.5), shines=[(142, 95, 3.8, 1), (150, 105, 1.7, 0.85)])],
                          brows=f'<path d="M140 80 Q147 75 154 78" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"/>',
                          mouth=f'<path d="M121 134 Q127 135 133 131" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round"/>',
                          front=arm("l", 100, 158, 9, 14, 48),
                          fx='<g class="lumi-fx-question"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M190 42 Q190 30 201 30 Q212 30 212 40 Q212 47 204 50 Q200 52 200 58" stroke="#4845a5" stroke-width="9"/><path d="M190 42 Q190 30 201 30 Q212 30 212 40 Q212 47 204 50 Q200 52 200 58" stroke="#b1b7fd" stroke-width="5"/></g><circle cx="200" cy="68" r="5.2" fill="#4845a5"/><circle cx="200" cy="68" r="3.2" fill="#b1b7fd"/></g>')
    s = P["sleepy"]
    poses["sleepy"] = dict(name="眠い", pal="sleepy", halo='<circle cx="166" cy="184" r="44" fill="url(#X-halo)"/>',
                           feet=feet(s, (103, 206, 12.5, 7.5, None), (134, 207, 12.5, 7.5, None), shine=False),
                           wings=(f'<g class="lumi-wing-l" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.5"><ellipse cx="84" cy="146" rx="18" ry="30" fill="url(#X-wing)" transform="rotate(-14 84 146)"/></g>'
                                  f'<g class="lumi-wing-r" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.5"><ellipse cx="154" cy="144" rx="18" ry="30" fill="url(#X-wing)" transform="rotate(12 154 144)"/></g>'),
                           lantern=dict(cy=186, r=27, shine=None), body=body(s, 118, 174, 37, 33, (114, 182, 21, 18)),
                           arms=arm("l", 86, 182, 8.5, 14, 12) + arm("r", 150, 182, 8.5, 14, -12),
                           antennae=[antenna("l", "M103 64 C92 52 80 52 72 62", (71, 64), tip_fill="#9aa46b", foot="#302d7c", blur=False),
                                     antenna("r", "M139 62 C150 50 162 50 170 60", (171, 62), tip_fill="#9aa46b", foot="#302d7c", blur=False)],
                           head_rot="rotate(-6 120 110)",
                           head=head_shape(s, cy=108, rim=False, cheeks=((83, 134, 9, 5, 0.35), (157, 134, 9, 5, 0.35)), hl=((90, 76, 18, 8, 0.35),)).replace('rx="64" ry="56"', 'rx="64" ry="55"'),
                           eyes=None,
                           eyes_raw=(f'<path d="M84 113 Q98 120 112 113" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M128 113 Q142 120 156 113" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
                                     f'<path d="M88 108 Q98 104 108 108" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="0.5"/><path d="M132 108 Q142 104 152 108" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="0.5"/>'),
                           mouth='<ellipse cx="120" cy="137" rx="5" ry="4" fill="#2a1f55"/>',
                           fx='<g class="lumi-fx-z" fill="none" stroke="#b1b7fd" stroke-linecap="round" stroke-linejoin="round"><path class="lumi-z" d="M181 50 h14 l-14 16 h14" stroke-width="4"/><path class="lumi-z" d="M200 31 h10 l-10 11 h10" stroke-width="3.2" opacity="0.75"/><path class="lumi-z" d="M215 16 h7 l-7 8 h7" stroke-width="2.6" opacity="0.5"/></g>')
    poses["oops"] = dict(name="惜しい", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
                         feet=feet(n), wings=wings((80, 140, 20, 33, -26, "M85 126 Q78 142 72 154"), (158, 136, 20, 33, 24, "M153 122 Q160 138 166 150")),
                         lantern=dict(), body=body(n), arms=arm("l", 82, 174, 9, 14, 28),
                         antennae=[antenna("l", "M102 60 C94 46 84 40 74 40", (73, 40)), antenna("r", "M137 56 C143 38 153 30 165 27", (166, 26))],
                         head_rot="rotate(-4 120 150)", head=head_shape(n, cheeks=((83, 128, 9.5, 5.5, 0.55), (157, 128, 9.5, 5.5, 0.55))),
                         eyes=[dict(white=(98, 107, 14, 16), pupil=(97, 110, 8.5, 10.5), shines=[(94, 105, 3.8, 1), (101, 115, 1.6, 0.85)]),
                               dict(white=(142, 107, 14, 16), pupil=(141, 110, 8.5, 10.5), shines=[(138, 105, 3.8, 1), (145, 115, 1.6, 0.85)])],
                         brows=f'<g fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"><path d="M86 87 Q95 81 105 80"/><path d="M135 80 Q145 81 154 87"/></g>',
                         mouth=f'<path d="M109 133 q3.7 -3.5 7.3 0 t7.3 0 t7.3 0" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
                         extra_defs=['<linearGradient id="X-drop" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset="1" stop-color="#6ac7f5"/></linearGradient>'],
                         front=('<g class="lumi-arm-r"><ellipse cx="167" cy="150" rx="8.5" ry="16" fill="url(#X-body)" transform="rotate(47 167 150)"/>'
                                '<ellipse cx="169" cy="124" rx="9" ry="16" fill="#2a2770" opacity="0.4" filter="url(#X-blur1)" transform="rotate(-21 169 124)"/>'
                                '<ellipse cx="173" cy="121" rx="9" ry="17" fill="url(#X-body)" transform="rotate(-21 173 121)"/></g>'),
                         fx='<g class="lumi-fx-drop"><path d="M54 60 C58 68 63 74 63 80 A9 9 0 0 1 45 80 C45 74 50 68 54 60 Z" fill="url(#X-drop)" stroke="#2f6f9e" stroke-width="2" stroke-linejoin="round"/><ellipse cx="50" cy="79" rx="2.2" ry="3.6" fill="#ffffff" opacity="0.85"/></g>')
    c = P["celebrate"]
    poses["celebrate"] = dict(name="祝う", pal="celebrate", outer="rotate(-5 120 208)",
                              halo='<circle cx="164" cy="174" r="76" fill="url(#X-halo)"/>',
                              feet=feet(c, (106, 202, 11, 7, -18), (132, 203, 11, 7, 16), shine=False),
                              wings=wings((70, 120, 22, 38, -58, "M80 114 Q66 118 50 118"), (170, 116, 22, 38, 56, "M160 110 Q174 114 190 114"), op=0.7),
                              lantern=dict(cx=165, cy=181, r=31, shine=(157, 166, 10, 5.5, 0.85)), body=body(c),
                              arms=arm("l", 65, 141, 9, 20, -50) + arm("r", 172, 139, 9, 20, 50),
                              antennae=[antenna("l", "M103 58 C97 42 86 33 74 29", (73, 28), 12, 0.4), antenna("r", "M139 56 C147 40 158 33 171 29", (172, 28), 12, 0.4)],
                              head=head_shape(c, cheeks=((81, 128, 10, 6, 0.6), (159, 128, 10, 6, 0.6)), hl=((88, 74, 17, 8, 0.5),)),
                              eyes=[dict(white=(98, 104, 15, 18), pupil=(99, 106, 10.5, 13), shines=[(95, 100, 4.8, 1), (104, 112, 2.2, 0.9), (94, 112, 1.4, 0.8)]),
                                    dict(white=(142, 104, 15, 18), pupil=(143, 106, 10.5, 13), shines=[(139, 100, 4.8, 1), (148, 112, 2.2, 0.9), (138, 112, 1.4, 0.8)])],
                              mouth=f'<path d="M105 126 Q120 154 135 126 Z" fill="#2a1f55" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="120" cy="141" rx="7.5" ry="4.5" fill="#ff8fa8"/>',
                              head_props='<g class="lumi-prop-hat" transform="rotate(-10 122 54)"><path d="M99 54 Q122 63 145 54 L126 23 Q122 17 118 23 Z" fill="url(#X-hat)" stroke="#a4c232" stroke-width="2.5" stroke-linejoin="round"/><path d="M107 50 L118 28" fill="none" stroke="#ffffff" stroke-width="3" stroke-opacity="0.55" stroke-linecap="round"/><circle cx="122" cy="19" r="10" fill="#ffffff" opacity="0.4" filter="url(#X-blur3)"/><circle cx="122" cy="19" r="6.5" fill="url(#X-tip)"/></g>',
                              extra_defs=['<linearGradient id="X-hat" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="#e3f887"/><stop offset="0.3" stop-color="#cbe954"/><stop offset="0.3" stop-color="#9ca1f8"/><stop offset="0.48" stop-color="#9ca1f8"/><stop offset="0.48" stop-color="#cbe954"/><stop offset="0.7" stop-color="#b5d43e"/><stop offset="0.7" stop-color="#9ca1f8"/><stop offset="0.86" stop-color="#7a7ee6"/><stop offset="0.86" stop-color="#a4c232"/><stop offset="1" stop-color="#a4c232"/></linearGradient>'],
                              fx=('<g fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.45"><path d="M30 150 Q26 170 40 186"/><path d="M206 140 Q214 160 202 178"/></g>'
                                  '<g class="lumi-fx-confetti"><g stroke-width="4" stroke-linecap="round"><path d="M30 70 l7 -5" stroke="#cbe954"/><path d="M206 82 l6 6" stroke="#9ca1f8"/><path d="M196 36 l-4 -7" stroke="#cbe954"/><path d="M20 112 l8 2" stroke="#9ca1f8"/></g>'
                                  '<circle cx="50" cy="40" r="3.5" fill="#9ca1f8"/><circle cx="218" cy="112" r="3" fill="#cbe954"/><circle cx="40" cy="92" r="2.4" fill="#ffffff"/>' + star(212, 63.4, 9.4) + '</g>'))
    pr = P["proud"]
    poses["proud"] = dict(name="胸を張る", pal="proud", halo='<circle cx="167" cy="180" r="70" fill="url(#X-halo)"/>',
                          fx_back='<g class="lumi-fx-rays" fill="none" stroke="#e3f887" stroke-width="3.5" stroke-linecap="round" opacity="0.85"><path d="M173 143 l2 -10"/><path d="M193 154 l8 -6"/><path d="M204 177 l10 0"/><path d="M199 201 l8 5"/></g>',
                          feet=feet(pr, (101, 206, 12.5, 7.5, None), (136, 207, 12.5, 7.5, None)),
                          wings=wings((78, 134, 20, 34, -38, "M85 122 Q76 136 66 146"), (160, 130, 20, 34, 36, "M154 118 Q163 132 172 142"), op=0.7),
                          lantern=dict(r=31, shine=(158, 166, 10, 5.5, 0.85)), body=body(pr, 118, 170, 38, 35, (115, 177, 23, 21)),
                          arms=arm("l", 80, 177, 8.5, 13.5, -38) + arm("r", 156, 177, 8.5, 13.5, 38),
                          antennae=[antenna("l", "M104 58 C101 40 93 29 82 23", (81, 22), 12, 0.4), antenna("r", "M138 56 C141 38 149 29 160 23", (161, 22), 12, 0.4)],
                          head=head_shape(pr, cy=100, cheeks=((82, 122, 10, 6, 0.65), (158, 122, 10, 6, 0.65)), hl=((90, 68, 19, 9, 0.5), (113, 55, 5, 3, 0.45))),
                          eyes=None, eyes_raw=f'<path d="M86 104 Q98 93 110 103" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M130 103 Q142 93 154 104" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>',
                          mouth=f'<path d="M106 121 Q120 133 134 121" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>',
                          fx='<g fill="#e3f887">' + star(40, 70, 12) + star(204, 56.7, 8.7) + '</g>')
    for side, sign in (("left", -1), ("right", 1)):
        dx = 3.5 * sign
        poses[f"look-up-{side}"] = dict(
            name=f"見上げる（{'左' if side == 'left' else '右'}）", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
            feet=feet(n), wings=wings(*IDLE_WINGS), lantern=dict(), body=body(n),
            arms=arm("l", 84, 168, 9, 14, 40 if side == "left" else 28) + arm("r", 152, 168, 9, 14, -28 if side == "left" else -40),
            antennae=[antenna("l", *IDLE_ANTENNAE[0]), antenna("r", *IDLE_ANTENNAE[1])],
            head_rot=f"rotate({6 * sign} 120 150) translate(0 -3)", head=head_shape(n),
            eyes=[shift_eye(IDLE_EYES[0], dx, -6), shift_eye(IDLE_EYES[1], dx, -6)],
            mouth=f'<ellipse cx="{120 + 2 * sign}" cy="131" rx="5.5" ry="6.5" fill="#2a1f55"/><ellipse cx="{120 + 2 * sign}" cy="134" rx="3.2" ry="2" fill="#ff8fa8"/>')
    poses["encourage"] = dict(
        name="励ます", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
        feet=feet(n), wings=wings(*IDLE_WINGS), lantern=dict(), body=body(n), arms=arm("l", 82, 174, 9, 14, 28),
        antennae=[antenna("l", *IDLE_ANTENNAE[0]), antenna("r", *IDLE_ANTENNAE[1])],
        head=head_shape(n), eyes=IDLE_EYES,
        brows=f'<g fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"><path d="M86 85 Q97 82 108 88"/><path d="M132 88 Q143 82 154 85"/></g>',
        mouth=f'<path d="M110 128 Q120 137 130 128" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>',
        front=('<g class="lumi-arm-r"><ellipse cx="171" cy="153" rx="8.5" ry="17" fill="url(#X-body)" transform="rotate(42 171 153)"/>'
               '<circle cx="189" cy="131" r="11" fill="url(#X-body)"/><path d="M182 126 Q189 122 196 126" fill="none" stroke="#3d3a94" stroke-width="2.2" stroke-opacity="0.65" stroke-linecap="round"/></g>'),
        fx='<g class="lumi-fx-lines" fill="none" stroke="#e3f887" stroke-width="3" stroke-linecap="round"><path d="M204 116 l7 -6"/><path d="M208 131 l9 0"/><path d="M204 146 l7 5"/></g>')
    poses["fly"] = dict(
        name="飛ぶ", pal="normal", halo='<circle cx="168" cy="180" r="62" fill="url(#X-halo)"/>',
        feet=feet(n, (106, 201, 11.5, 7, -24), (132, 202, 11.5, 7, 24), shine=False),
        wings=wings((78, 126, 22, 36, -42, "M86 112 Q76 128 66 140"), (160, 122, 22, 36, 40, "M152 108 Q162 124 172 136")),
        lantern=dict(), body=body(n), arms=arm("l", 78, 160, 9, 14, 64) + arm("r", 158, 158, 9, 14, -62),
        antennae=[antenna("l", *IDLE_ANTENNAE[0]), antenna("r", *IDLE_ANTENNAE[1])],
        head=head_shape(n), eyes=IDLE_EYES, mouth=OPEN_SMILE)
    return poses


def build(pose, d, motion, css):
    pal = PALETTES[d["pal"]]
    p = f"lumi-{pose}"
    has_eyes = d.get("eyes") is not None
    head_cy = 108 if pose == "sleepy" else (100 if pose == "proud" else 102)
    df = defs(pal, (120, head_cy, 64, 55 if pose == "sleepy" else 56), d.get("extra_defs", []), has_eyes)
    eyes = "".join(eye(s, e, motion) for s, e in zip(("l", "r"), d["eyes"])) if has_eyes else d.get("eyes_raw", "")
    face = f'{eyes}{d.get("brows", "")}<g class="lumi-mouth">{d["mouth"]}</g>'
    inner_head = f'{d["head"]}{face}{d.get("head_props", "")}'
    if d.get("head_rot"):
        inner_head = f'<g transform="{d["head_rot"]}">{inner_head}</g>'
    head = f'<g class="lumi-head">{"".join(d["antennae"])}{inner_head}</g>'
    lantern_svg = lantern(pal, motion=motion, **d["lantern"])
    breath = f'<g class="lumi-breath">{d["wings"]}{lantern_svg}{d["body"]}{d["arms"]}{head}{d.get("front", "")}</g>'
    figure = f'<g class="lumi-halo">{d["halo"]}</g>{d.get("fx_back", "")}{d["feet"]}{breath}'
    if d.get("outer"):
        figure = f'<g transform="{d["outer"]}">{figure}</g>'
    fx = f'<g class="lumi-fx">{d["fx"]}</g>' if d.get("fx") else ""
    style = f"<style>\n{css}\n</style>\n" if motion else ""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" role="img" aria-labelledby="X-title" class="lumi lumi--{pose}">\n'
           f'<title id="X-title">ルミ（{d["name"]}）</title>\n{style}<defs>\n{df}\n</defs>\n{figure}\n{fx}\n</svg>\n')
    return svg.replace("X-", f"{p}-").replace('class="lumi lumi--', 'class="lumi lumi--')


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    css = open(os.path.join(HERE, "..", "lumi-motion.css")).read().strip()
    for pose, d in pose_defs().items():
        open(os.path.join(out, f"lumi-{pose}.svg"), "w").write(build(pose, d, False, css))
        open(os.path.join(out, f"lumi-{pose}-motion.svg"), "w").write(build(pose, d, True, css))
    print("ok")


main()


def cage_svg():
    """蛍籠（O13）。ページに直接置き（インライン）、class の付け替えで開く。viewBox は 120 × 150、台の底が y = 140"""
    bars_front = [-1.0, -0.81, -0.31, 0.31, 0.81, 1.0]
    bars_back = [-0.59, -0.2, 0.2, 0.59]

    def bar(o, cls, color, width, op=1):
        x0, xm, xt = 60 + o * 30, 60 + o * 38, 60 + o * 26
        ang = o * 34
        return (f'<path class="cage-bar {cls}" style="--open: {ang:.1f}deg; transform-origin: {x0:.1f}px 128px" '
                f'd="M{x0:.1f} 128 C{xm:.1f} 108 {xm:.1f} 82 {xt:.1f} 66" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round"{"" if op == 1 else f" opacity=\"{op}\""}/>')
    back = "".join(bar(o, "cage-bar-back", "#6b6ee0", 2.6, 0.85) for o in bars_back)
    front = "".join(bar(o, "cage-bar-front", "url(#cage-bar)", 3.4) for o in bars_front)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" class="firefly-cage" overflow="visible" aria-hidden="true">
<defs>
<linearGradient id="cage-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b6ee0"/><stop offset="1" stop-color="#2a2770"/></linearGradient>
<linearGradient id="cage-bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d3d6ff"/><stop offset="1" stop-color="#9da1f7"/></linearGradient>
<radialGradient id="cage-roof" cx="0.36" cy="0.3" r="0.9"><stop offset="0" stop-color="#d3d6ff"/><stop offset="0.5" stop-color="#9da1f7"/><stop offset="1" stop-color="#4845a5"/></radialGradient>
<radialGradient id="cage-ball" cx="0.38" cy="0.32" r="0.72"><stop offset="0" stop-color="#fbffe6"/><stop offset="0.32" stop-color="#e3f887"/><stop offset="0.74" stop-color="#cbe954"/><stop offset="1" stop-color="#7f9f16"/></radialGradient>
<radialGradient id="cage-halo"><stop offset="0" stop-color="#cbe954" stop-opacity="0.6"/><stop offset="0.5" stop-color="#cbe954" stop-opacity="0.18"/><stop offset="1" stop-color="#cbe954" stop-opacity="0"/></radialGradient>
<linearGradient id="cage-column" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e3f887" stop-opacity="0.7"/><stop offset="0.6" stop-color="#cbe954" stop-opacity="0.25"/><stop offset="1" stop-color="#cbe954" stop-opacity="0"/></linearGradient>
<filter id="cage-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
</defs>
<g class="cage-whole">
<path class="cage-column" d="M48 100 L72 100 L88 -50 L32 -50 Z" fill="url(#cage-column)"/>
<g class="cage-base"><ellipse cx="60" cy="133" rx="40" ry="9" fill="url(#cage-base)"/><ellipse cx="60" cy="129" rx="37" ry="7" fill="#7a7ee6"/><ellipse cx="60" cy="129" rx="37" ry="7" fill="none" stroke="#b9bdfd" stroke-width="1.5" stroke-opacity="0.7"/></g>
<g class="cage-bars-back">{back}</g>
<path class="cage-glass" d="M31 127 C21 106 21 84 34 67 L86 67 C99 84 99 106 89 127 Z" fill="#ffffff" opacity="0.07"/>
<g class="cage-light"><circle cx="60" cy="100" r="26" fill="url(#cage-halo)"/><circle class="cage-ball" cx="60" cy="100" r="11" fill="url(#cage-ball)"/><circle cx="47" cy="90" r="1.8" fill="#f1ffc0"/><circle cx="73" cy="110" r="1.5" fill="#f1ffc0"/></g>
<g class="cage-bars-front">{front}</g>
<path class="cage-glass-shine" d="M33 112 C29 98 30 86 36 76" fill="none" stroke="#ffffff" stroke-width="2" stroke-opacity="0.35" stroke-linecap="round"/>
<g class="cage-roof">
<ellipse cx="60" cy="66" rx="27" ry="5" fill="none" stroke="#b9bdfd" stroke-width="3"/>
<path d="M27 66 Q27 44 60 38 Q93 44 93 66 Q60 74 27 66 Z" fill="url(#cage-roof)"/>
<path d="M27 66 Q60 74 93 66" fill="none" stroke="#3d3a94" stroke-width="2" stroke-opacity="0.6"/>
<path d="M38 52 Q46 44 58 42" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.5" stroke-linecap="round"/>
<circle cx="60" cy="29" r="6.5" fill="none" stroke="#9da1f7" stroke-width="3.5"/>
<circle cx="60" cy="38" r="6" fill="#cbe954" opacity="0.5" filter="url(#cage-blur)"/><circle cx="60" cy="38" r="3.2" fill="#e3f887"/>
</g>
</g>
</svg>
'''


open(os.path.join(sys.argv[1], "firefly-cage.svg"), "w").write(cage_svg())
