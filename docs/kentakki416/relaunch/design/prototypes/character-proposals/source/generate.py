import os, sys
OUT = sys.argv[1]

def pct(ms, cycle): return f"{ms/cycle*100:.3f}%"

def blink_css(p, cycle, blinks, glance, off, glance_dx=2.6):
    kf = [f"0% {{ transform: translateY(-{off}px) }}"]
    for b in blinks:
        kf.append(f"{pct(b,cycle)} {{ transform: translateY(-{off}px); animation-timing-function: ease-in }}")
        kf.append(f"{pct(b+50,cycle)} {{ transform: translateY(0) }}")
        kf.append(f"{pct(b+120,cycle)} {{ transform: translateY(0); animation-timing-function: ease-out }}")
        kf.append(f"{pct(b+190,cycle)} {{ transform: translateY(-{off}px) }}")
    kf.append(f"100% {{ transform: translateY(-{off}px) }}")
    g0, g1 = glance
    gk = [f"0%, {pct(g0,cycle)} {{ transform: translate(0, 0) }}",
          f"{pct(g0+80,cycle)}, {pct(g1,cycle)} {{ transform: translate({glance_dx}px, 0.3px) }}",
          f"{pct(g1+80,cycle)}, 100% {{ transform: translate(0, 0) }}"]
    return (f".{p}-lid {{ transform: translateY(-{off}px); animation: {p}-blink {cycle/1000}s linear infinite }}\n"
            f".{p}-look {{ animation: {p}-look {cycle/1000}s ease-in-out infinite }}\n"
            f"@keyframes {p}-blink {{ {' '.join(kf)} }}\n"
            f"@keyframes {p}-look {{ {' '.join(gk)} }}\n")

def eye(p, side, cx, cy, rx, ry, color, lid_fill, mode, brow=False):
    animated = p.endswith("-a")
    """mode: open / happy"""
    if mode == "happy":
        return (f'<path d="M{cx-rx} {cy+3} Q{cx} {cy-ry-2} {cx+rx} {cy+3}" fill="none" stroke="{color}" stroke-width="3.6" stroke-linecap="round"/>')
    lid_top = cy - 3 * ry
    edge = cy + 0.45 * ry
    out = [f'<g class="{p}-look"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{color}"/>',
           f'<circle cx="{cx-rx*0.32:.1f}" cy="{cy-ry*0.4:.1f}" r="{rx*0.36:.1f}" fill="#ffffff"/>',
           f'<circle cx="{cx+rx*0.36:.1f}" cy="{cy+ry*0.42:.1f}" r="{rx*0.16:.1f}" fill="#ffffff" opacity="0.85"/></g>',
           f'<g clip-path="url(#{p}-eyeclip-{side})"><g class="{p}-lid">' if animated else '',
           f'<path d="M{cx-rx-6} {lid_top:.1f} H{cx+rx+6} V{edge:.1f} Q{cx} {cy+1.35*ry:.1f} {cx-rx-6} {edge:.1f} Z" fill="{lid_fill}"/>' if animated else '',
           f'<path d="M{cx-rx+0.5} {edge-0.6:.1f} Q{cx} {cy+1.2*ry:.1f} {cx+rx-0.5} {edge-0.6:.1f}" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round"/>' if animated else '',
           '</g></g>' if animated else '']
    return "\n".join(out)

def eye_clip(p, side, cx, cy, rx, ry):
    return f'<clipPath id="{p}-eyeclip-{side}"><ellipse cx="{cx}" cy="{cy}" rx="{rx+0.8}" ry="{ry+0.8}"/></clipPath>'

def brows(cx_l, cx_r, y, color):
    return (f'<path d="M{cx_l-9} {y-1} Q{cx_l-1} {y-3} {cx_l+7} {y+1.5}" fill="none" stroke="{color}" stroke-width="3.6" stroke-linecap="round"/>'
            f'<path d="M{cx_r+9} {y-1} Q{cx_r+1} {y-3} {cx_r-7} {y+1.5}" fill="none" stroke="{color}" stroke-width="3.6" stroke-linecap="round"/>')

def sparkle(x, y, s, color="#e3f887"):
    return f'<path d="M{x} {y-s} Q{x+s*0.18} {y-s*0.18} {x+s} {y} Q{x+s*0.18} {y+s*0.18} {x} {y+s} Q{x-s*0.18} {y+s*0.18} {x-s} {y} Q{x-s*0.18} {y-s*0.18} {x} {y-s} Z" fill="{color}"/>'

def wrap(p, title, defs, body, css):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" role="img" aria-labelledby="{p}-title">
<title id="{p}-title">{title}</title>
<style>
{css}
@media (prefers-reduced-motion: reduce) {{ * {{ animation: none !important }} }}
</style>
<defs>
{defs}
</defs>
{body}
</svg>
'''

INK = "#262050"
# ---------------- Peta (sticky note) ----------------
def peta(pose, animated):
    p = f"peta-{pose}" + ("-a" if animated else "")
    defs = f'''<radialGradient id="{p}-note" gradientUnits="userSpaceOnUse" cx="86" cy="70" r="150">
<stop offset="0" stop-color="#fff6d2"/><stop offset="0.45" stop-color="#ffe390"/><stop offset="1" stop-color="#f4bf55"/></radialGradient>
<linearGradient id="{p}-flap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ffe6a6"/></linearGradient>
{eye_clip(p,"l",98,116,8.5,11)}{eye_clip(p,"r",142,116,8.5,11)}
<filter id="{p}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>'''
    eyes_mode = "happy" if pose == "joy" else "open"
    if pose == "joy":
        arms = f'''<ellipse cx="44" cy="104" rx="9" ry="14" fill="#f4bf55" transform="rotate(-38 44 104)"/>
<ellipse cx="196" cy="104" rx="9" ry="14" fill="#f4bf55" transform="rotate(38 196 104)"/>'''
        flap = f'''<path d="M154 52 L184 82 Q204 60 188 34 Q170 40 154 52 Z" fill="url(#{p}-flap)" stroke="#e7b04a" stroke-width="1.5"/>'''
        mouth = f'''<path d="M106 134 Q120 154 134 134 Z" fill="#5a2340"/><path d="M113 143 Q120 150 127 143 Q120 139 113 143 Z" fill="#ff8aa6"/>'''
        extra = sparkle(34, 66, 9) + sparkle(210, 62, 7) + sparkle(200, 150, 6)
        y_shift = -8
    elif pose == "encourage":
        arms = f'''<ellipse cx="48" cy="150" rx="9" ry="13" fill="#f4bf55" transform="rotate(22 48 150)"/>
<ellipse cx="190" cy="128" rx="9" ry="12" fill="#f4bf55" transform="rotate(-10 190 128)"/>
<circle cx="194" cy="114" r="10" fill="#f8c962"/><path d="M188 110 Q194 107 200 110" fill="none" stroke="#d9993a" stroke-width="2" stroke-linecap="round"/>'''
        flap = f'''<path d="M154 52 L184 82 L160 80 Q154 70 154 52 Z" fill="url(#{p}-flap)" stroke="#e7b04a" stroke-width="1.5"/>'''
        mouth = f'''<path d="M109 133 Q120 145 131 133" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"/>'''
        extra = brows(98, 142, 99, INK)
        y_shift = 0
    else:
        arms = f'''<ellipse cx="48" cy="150" rx="9" ry="13" fill="#f4bf55" transform="rotate(22 48 150)"/>
<ellipse cx="192" cy="150" rx="9" ry="13" fill="#f4bf55" transform="rotate(-22 192 150)"/>'''
        flap = f'''<g class="{p}-ear"><path d="M154 52 L184 82 L160 80 Q154 70 154 52 Z" fill="url(#{p}-flap)" stroke="#e7b04a" stroke-width="1.5"/></g>'''
        mouth = f'''<path d="M112 134 Q120 141 128 134" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'''
        extra = ""
        y_shift = 0
    body = f'''<ellipse cx="102" cy="201" rx="11" ry="7.5" fill="#d99a3e"/><ellipse cx="138" cy="201" rx="11" ry="7.5" fill="#d99a3e"/>
<g class="{p}-body" transform="translate(0 {y_shift})">
<rect x="58" y="58" width="130" height="134" rx="12" fill="#e9a944" transform="rotate(4 122 125)"/>
<g class="{p}-arms">{arms}</g>
<path d="M64 52 H154 L184 82 V176 Q184 188 172 188 H64 Q52 188 52 176 V64 Q52 52 64 52 Z" fill="url(#{p}-note)"/>
<path d="M64 52 H154 L166 64 V72 H52 V64 Q52 52 64 52 Z" fill="#ffd46a" opacity="0.6"/>
<path d="M154 52 L184 82 L156 84 Z" fill="#d99a3e" opacity="0.35" filter="url(#{p}-soft)"/>
{flap}
<path d="M68 168 H106" stroke="#cbe954" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
<path d="M68 178 H92" stroke="#e6b453" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
<ellipse cx="80" cy="134" rx="9.5" ry="5.5" fill="#ff8f7a" opacity="0.5"/><ellipse cx="160" cy="134" rx="9.5" ry="5.5" fill="#ff8f7a" opacity="0.5"/>
{eye(p,"l",98,116,8.5,11,INK,f"url(#{p}-note)",eyes_mode)}
{eye(p,"r",142,116,8.5,11,INK,f"url(#{p}-note)",eyes_mode)}
{mouth}
</g>
{extra}'''
    css = ""
    if animated:
        css = blink_css(p, 5600, [1200, 3900, 4130], (2300, 3100), 30) + f'''
.{p}-body {{ transform-box: view-box; transform-origin: 120px 196px; animation: {p}-breathe 2.6s ease-in-out infinite }}
.{p}-ear {{ transform-box: view-box; transform-origin: 154px 52px; animation: {p}-ear 2.8s ease-in-out infinite }}
.{p}-arms {{ transform-box: view-box; transform-origin: 120px 150px; animation: {p}-arms 2.6s ease-in-out infinite }}
@keyframes {p}-breathe {{ 0%, 100% {{ transform: scale(1, 1) }} 50% {{ transform: scale(1.015, 0.975) }} }}
@keyframes {p}-ear {{ 0%, 70%, 100% {{ transform: scale(1) }} 78% {{ transform: scale(0.82, 0.9) }} 86% {{ transform: scale(1.04) }} }}
@keyframes {p}-arms {{ 0%, 100% {{ transform: translateY(0) }} 50% {{ transform: translateY(1.5px) }} }}'''
    names = {"idle": "待機", "joy": "喜ぶ", "encourage": "励ます"}
    return wrap(p, f"ペタ（{names[pose]}）", defs, body, css)

# ---------------- Yura (jellyfish) ----------------
def yura(pose, animated):
    p = f"yura-{pose}" + ("-a" if animated else "")
    defs = f'''<radialGradient id="{p}-bell" gradientUnits="userSpaceOnUse" cx="96" cy="56" r="120">
<stop offset="0" stop-color="#ffe3f7"/><stop offset="0.35" stop-color="#f2a9e0"/><stop offset="0.75" stop-color="#c26fd0"/><stop offset="1" stop-color="#8a4bb8"/></radialGradient>
<linearGradient id="{p}-tent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79be6"/><stop offset="1" stop-color="#9b63c9"/></linearGradient>
<radialGradient id="{p}-core"><stop offset="0" stop-color="#f3ffc0" stop-opacity="0.95"/><stop offset="0.5" stop-color="#cbe954" stop-opacity="0.45"/><stop offset="1" stop-color="#cbe954" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}-tip"><stop offset="0" stop-color="#fbffe6"/><stop offset="0.6" stop-color="#e3f887"/><stop offset="1" stop-color="#9cc22a"/></radialGradient>
{eye_clip(p,"l",100,100,9.5,10.5)}{eye_clip(p,"r",140,100,9.5,10.5)}
<filter id="{p}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>'''
    xs = [86, 108, 132, 154]
    tents = []
    for i, x in enumerate(xs):
        rot = 0
        if pose == "joy" and i in (0, 3): rot = 112 if i == 0 else -112
        if pose == "encourage" and i == 3: rot = 0
        d = f"M{x} 128 C{x-9} 146 {x+9} 162 {x} 182"
        tip = f'<circle cx="{x}" cy="187" r="9" fill="#cbe954" opacity="0.3" filter="url(#{p}-blur)"/><circle cx="{x}" cy="187" r="5.5" fill="url(#{p}-tip)"/>'
        if pose == "encourage" and i == 3:
            d = f"M{x} 128 C{x+14} 138 {x+22} 118 {x+14} 104"
            tip = f'<circle cx="{x+14}" cy="100" r="9" fill="#cbe954" opacity="0.35" filter="url(#{p}-blur)"/><circle cx="{x+14}" cy="100" r="7" fill="url(#{p}-tip)"/>'
        tents.append(f'<g class="{p}-t{i}" transform="rotate({rot} {x} 128)"><path d="{d}" fill="none" stroke="url(#{p}-tent)" stroke-width="7" stroke-linecap="round"/>{tip}</g>')
    eyes_mode = "happy" if pose == "joy" else "open"
    if pose == "joy":
        mouth = '<path d="M108 114 Q120 132 132 114 Z" fill="#5a2340"/><path d="M114 122 Q120 128 126 122 Q120 119 114 122 Z" fill="#ff8aa6"/>'
        extra = sparkle(46, 44, 9) + sparkle(196, 40, 7) + sparkle(206, 120, 6)
        core_op = 1.0; lift = -10
    elif pose == "encourage":
        mouth = f'<path d="M110 115 Q120 126 130 115" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"/>'
        extra = brows(100, 140, 84, INK)
        core_op = 0.8; lift = 0
    else:
        mouth = f'<path d="M113 115 Q120 122 127 115" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'
        extra = ""; core_op = 0.7; lift = 0
    body = f'''<g class="{p}-float" transform="translate(0 {lift})">
<g>{"".join(tents)}</g>
<g class="{p}-bellg">
<path d="M50 120 C50 62 86 34 120 34 C154 34 190 62 190 120 Q181 132 170 124 Q160 134 148 125 Q136 135 120 126 Q104 135 92 125 Q80 134 70 124 Q59 132 50 120 Z" fill="url(#{p}-bell)" opacity="0.96"/>
<circle class="{p}-core" cx="120" cy="70" r="38" fill="url(#{p}-core)" opacity="{core_op}"/>
<path d="M58 118 Q66 126 72 120 Q82 128 92 121 Q104 129 120 122 Q136 129 148 121 Q158 128 168 120 Q176 126 182 118" fill="none" stroke="#ffe8f8" stroke-width="2" stroke-opacity="0.6"/>
<ellipse cx="86" cy="58" rx="18" ry="8" fill="#ffffff" opacity="0.55" transform="rotate(-28 86 58)"/>
<ellipse cx="108" cy="44" rx="5" ry="3" fill="#ffffff" opacity="0.5"/>
<ellipse cx="84" cy="112" rx="9" ry="5" fill="#ff7fb0" opacity="0.5"/><ellipse cx="156" cy="112" rx="9" ry="5" fill="#ff7fb0" opacity="0.5"/>
{eye(p,"l",100,100,9.5,10.5,INK,f"url(#{p}-bell)",eyes_mode)}
{eye(p,"r",140,100,9.5,10.5,INK,f"url(#{p}-bell)",eyes_mode)}
{mouth}
</g>
</g>
{extra}'''
    css = ""
    if animated:
        css = blink_css(p, 6800, [2000, 4700], (3000, 3800), 28) + f'''
.{p}-float {{ animation: {p}-float 3.4s ease-in-out infinite }}
.{p}-bellg {{ transform-box: view-box; transform-origin: 120px 120px; animation: {p}-pulse 1.7s ease-in-out infinite }}
.{p}-core {{ animation: {p}-core 3.4s ease-in-out infinite }}
.{p}-t0, .{p}-t1, .{p}-t2, .{p}-t3 {{ transform-box: view-box; animation: {p}-wave 1.7s ease-in-out infinite }}
.{p}-t0 {{ transform-origin: 86px 128px }} .{p}-t1 {{ transform-origin: 108px 128px; animation-delay: -0.2s }}
.{p}-t2 {{ transform-origin: 132px 128px; animation-delay: -0.4s }} .{p}-t3 {{ transform-origin: 154px 128px; animation-delay: -0.6s }}
@keyframes {p}-float {{ 0%, 100% {{ transform: translateY(0) }} 50% {{ transform: translateY(-6px) }} }}
@keyframes {p}-pulse {{ 0%, 100% {{ transform: scale(1, 1) }} 50% {{ transform: scale(1.035, 0.965) }} }}
@keyframes {p}-core {{ 0%, 100% {{ opacity: 0.55 }} 50% {{ opacity: 0.95 }} }}
@keyframes {p}-wave {{ 0%, 100% {{ transform: rotate(-5deg) }} 50% {{ transform: rotate(5deg) }} }}'''
    names = {"idle": "待機", "joy": "喜ぶ", "encourage": "励ます"}
    return wrap(p, f"ユラ（{names[pose]}）", defs, body, css)

# ---------------- Mebu (keycap sprout) ----------------
def mebu(pose, animated):
    p = f"mebu-{pose}" + ("-a" if animated else "")
    defs = f'''<linearGradient id="{p}-cap" gradientUnits="userSpaceOnUse" x1="0" y1="84" x2="0" y2="196"><stop offset="0" stop-color="#f6f4ff"/><stop offset="0.55" stop-color="#dcd8f7"/><stop offset="1" stop-color="#b3acdf"/></linearGradient>
<linearGradient id="{p}-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e7e4fb"/></linearGradient>
<linearGradient id="{p}-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaff9e"/><stop offset="0.5" stop-color="#b6dc45"/><stop offset="1" stop-color="#6e9a1c"/></linearGradient>
{eye_clip(p,"l",100,130,8,10.5)}{eye_clip(p,"r",140,130,8,10.5)}
<filter id="{p}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>'''
    leaf_l = f'<g class="{p}-leaf-l"><path d="M120 54 C106 30 84 28 74 40 C88 56 106 60 120 54 Z" fill="url(#{p}-leaf)"/><path d="M118 53 Q98 44 80 40" fill="none" stroke="#6e9a1c" stroke-width="1.6" stroke-opacity="0.6"/></g>'
    leaf_r = f'<g class="{p}-leaf-r"><path d="M120 50 C136 24 162 22 172 36 C156 54 136 58 120 50 Z" fill="url(#{p}-leaf)"/><path d="M122 50 Q146 40 166 36" fill="none" stroke="#6e9a1c" stroke-width="1.6" stroke-opacity="0.6"/></g>'
    eyes_mode = "happy" if pose == "joy" else "open"
    bud = ""
    if pose == "joy":
        leaf_l = f'<g transform="rotate(28 120 56)">{leaf_l}</g>'
        leaf_r = f'<g transform="rotate(-28 120 52)">{leaf_r}</g>'
        bud = f'<path d="M120 42 C114 30 118 20 128 16 C132 26 128 38 120 42 Z" fill="url(#{p}-leaf)"/>'
        arms = '<ellipse cx="46" cy="112" rx="9" ry="14" fill="#cfcaf2" transform="rotate(-36 46 112)"/><ellipse cx="194" cy="112" rx="9" ry="14" fill="#cfcaf2" transform="rotate(36 194 112)"/>'
        mouth = '<path d="M107 146 Q120 166 133 146 Z" fill="#5a2340"/><path d="M113 155 Q120 161 127 155 Q120 151 113 155 Z" fill="#ff8aa6"/>'
        extra = sparkle(40, 70, 8) + sparkle(204, 66, 7); glow = 0.75; lift = -8
        stem_top = 40
    elif pose == "encourage":
        leaf_r = f'<g transform="rotate(38 120 52)">{leaf_r}</g>'
        arms = '<ellipse cx="50" cy="160" rx="9" ry="13" fill="#cfcaf2" transform="rotate(20 50 160)"/><ellipse cx="190" cy="138" rx="9" ry="12" fill="#cfcaf2" transform="rotate(-10 190 138)"/><circle cx="194" cy="124" r="10" fill="#dcd8f7"/>'
        mouth = f'<path d="M109 147 Q120 159 131 147" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"/>'
        extra = brows(100, 140, 113, INK); glow = 0.5; lift = 0; stem_top = 52
    else:
        arms = '<ellipse cx="50" cy="160" rx="9" ry="13" fill="#cfcaf2" transform="rotate(20 50 160)"/><ellipse cx="190" cy="160" rx="9" ry="13" fill="#cfcaf2" transform="rotate(-20 190 160)"/>'
        mouth = f'<path d="M113 148 Q120 155 127 148" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'
        extra = ""; glow = 0.45; lift = 0; stem_top = 52
    body = f'''<ellipse class="{p}-glow" cx="120" cy="198" rx="70" ry="10" fill="#cbe954" opacity="{glow}" filter="url(#{p}-blur)"/>
<ellipse cx="102" cy="203" rx="11" ry="6.5" fill="#7f78bf"/><ellipse cx="138" cy="203" rx="11" ry="6.5" fill="#7f78bf"/>
<g class="{p}-body" transform="translate(0 {lift})">
{arms}
<g class="{p}-sprout"><path d="M120 86 Q118 70 120 {stem_top}" fill="none" stroke="#7fb02a" stroke-width="5" stroke-linecap="round"/>{leaf_l}{leaf_r}{bud}</g>
<path d="M70 84 H170 Q178 84 180 92 L188 184 Q189 196 177 196 H63 Q51 196 52 184 L60 92 Q62 84 70 84 Z" fill="url(#{p}-cap)"/>
<rect x="70" y="74" width="100" height="26" rx="11" fill="url(#{p}-top)"/>
<ellipse cx="120" cy="86" rx="38" ry="6" fill="#d6d2f4" opacity="0.7"/>
<path d="M66 100 Q120 106 174 100" fill="none" stroke="#ffffff" stroke-width="2" stroke-opacity="0.7"/>
<path d="M182 108 L188 180" stroke="#9d96d6" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
<ellipse cx="84" cy="148" rx="9" ry="5" fill="#ff8fb0" opacity="0.5"/><ellipse cx="156" cy="148" rx="9" ry="5" fill="#ff8fb0" opacity="0.5"/>
{eye(p,"l",100,130,8,10.5,INK,f"url(#{p}-cap)",eyes_mode)}
{eye(p,"r",140,130,8,10.5,INK,f"url(#{p}-cap)",eyes_mode)}
{mouth}
</g>
{extra}'''
    css = ""
    if animated:
        css = blink_css(p, 6200, [900, 3300, 3530], (4300, 5100), 28) + f'''
.{p}-body {{ transform-box: view-box; transform-origin: 120px 196px; animation: {p}-breathe 2.5s ease-in-out infinite }}
.{p}-sprout {{ transform-box: view-box; transform-origin: 120px 86px; animation: {p}-sway 3.1s ease-in-out infinite }}
.{p}-leaf-l {{ transform-box: view-box; transform-origin: 120px 54px; animation: {p}-leaf-l 2.2s ease-in-out infinite }}
.{p}-leaf-r {{ transform-box: view-box; transform-origin: 120px 50px; animation: {p}-leaf-r 2.2s ease-in-out -0.5s infinite }}
.{p}-glow {{ animation: {p}-glow 3.1s ease-in-out infinite }}
@keyframes {p}-breathe {{ 0%, 100% {{ transform: scale(1, 1) }} 50% {{ transform: scale(1.012, 0.98) }} }}
@keyframes {p}-sway {{ 0%, 100% {{ transform: rotate(-4deg) }} 50% {{ transform: rotate(4deg) }} }}
@keyframes {p}-leaf-l {{ 0%, 100% {{ transform: rotate(0deg) }} 50% {{ transform: rotate(-7deg) }} }}
@keyframes {p}-leaf-r {{ 0%, 100% {{ transform: rotate(0deg) }} 50% {{ transform: rotate(7deg) }} }}
@keyframes {p}-glow {{ 0%, 100% {{ opacity: 0.3 }} 50% {{ opacity: 0.6 }} }}'''
    names = {"idle": "待機", "joy": "喜ぶ", "encourage": "励ます"}
    return wrap(p, f"メブ（{names[pose]}）", defs, body, css)

for name, fn in (("peta", peta), ("yura", yura), ("mebu", mebu)):
    d = os.path.join(OUT, name)
    os.makedirs(d, exist_ok=True)
    for pose in ("idle", "joy", "encourage"):
        open(os.path.join(d, f"{name}-{pose}.svg"), "w").write(fn(pose, False))
    open(os.path.join(d, f"{name}-idle-animated.svg"), "w").write(fn("idle", True))
print("ok")
