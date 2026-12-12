import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

/**
 * キャラクターの案（ルミのほかの候補）の SVG を書き出す。案ごと・ポーズごとに、静止画と、静止画に動きの CSS を埋め込んだ動く版を同じ部品から作る。
 * Node 22.18 以上（.ts の型を外して実行できる版）で `node apps/web/scripts/write-character-proposal-svgs.ts` を手で流す
 */

type ProposalPose = "celebrate" | "encourage" | "idle" | "think"

type CharacterProposal = {
  id: string
  css: string
  defs: string
  drawBody: (pose: ProposalPose) => string
  label: string
}

const PROPOSAL_DIR = resolve(import.meta.dirname, "../public/characters/proposals")

const POSE_LABELS: Record<ProposalPose, string> = {
  celebrate: "喜ぶ",
  encourage: "励ます",
  idle: "待機",
  think: "考え中",
}

/**
 * デザインシステムのトークンの値。img で読む SVG からは CSS の変数を参照できないので、値を写す
 */
const COLOR = {
  bright: "#e3f887",
  canvas: "#111221",
  control: "#6a6d83",
  deep: "#7d9d28",
  faint: "#8b8da3",
  lineStrong: "#44465b",
  muted: "#adb0c3",
  overlay: "#2b2d41",
  primary: "#cbe954",
  raised: "#222336",
  shade: "#516f05",
  surface: "#191a2a",
  white: "#ffffff",
} as const

const RIM = `stroke="${COLOR.faint}" stroke-opacity=".5" stroke-width="2"`

/**
 * どの案も同じ class の部品を持つので、まばたき・揺れ・喜ぶ・励ます・考え中の動きはこの 1 つにまとめる。
 * まばたき（5.3 秒）と視線（8.2 秒）と揺れ（3.8 秒）の周期をそろえないのは、重なり方が毎回変わって同じ繰り返しに見えないようにするため
 */
const SHARED_CSS = `
.cp-body{transform-box:view-box;transform-origin:120px 208px;animation:cp-sway 3.8s ease-in-out infinite}
@keyframes cp-sway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}
.cp-eye{transform-box:fill-box;transform-origin:50% 50%;animation:cp-blink 5.3s linear infinite}
@keyframes cp-blink{0%,40%{transform:scaleY(1)}41.5%{transform:scaleY(.1)}43%,84%{transform:scaleY(1)}85.2%{transform:scaleY(.1)}86.4%{transform:scaleY(1)}87.6%{transform:scaleY(.1)}88.8%,100%{transform:scaleY(1)}}
.cp-pupil{animation:cp-glance 8.2s ease-in-out infinite}
@keyframes cp-glance{0%,20%{transform:translate(0,0)}23%,34%{transform:translate(3px,0)}37%,64%{transform:translate(0,0)}67%,76%{transform:translate(-3px,0)}79%,100%{transform:translate(0,0)}}
.cp-twinkle{transform-box:fill-box;transform-origin:50% 50%;animation:cp-twinkle .9s ease-in-out infinite}
.cp-twinkle:nth-of-type(even){animation-delay:-.45s}
@keyframes cp-twinkle{0%,100%{opacity:.35;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.1) rotate(20deg)}}
.cp-bit{animation:cp-bit 1.6s ease-out infinite}
.cp-bit:nth-of-type(2){animation-delay:-.55s}
.cp-bit:nth-of-type(3){animation-delay:-1.1s}
@keyframes cp-bit{0%{opacity:0;transform:translateY(8px)}20%{opacity:1}100%{opacity:0;transform:translateY(-26px)}}
.cp-dot{animation:cp-dot 1.2s ease-in-out infinite}
.cp-dot:nth-of-type(2){animation-delay:.2s}
.cp-dot:nth-of-type(3){animation-delay:.4s}
@keyframes cp-dot{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.cp-pump{transform-box:view-box;animation:cp-pump 1.1s ease-in-out infinite}
@keyframes cp-pump{0%,100%{transform:rotate(0)}50%{transform:rotate(-10deg)}}
.cp--celebrate .cp-body{animation:cp-hop .8s cubic-bezier(.3,0,.4,1) infinite}
@keyframes cp-hop{0%,100%{transform:translateY(0) scale(1.04,.96)}40%{transform:translateY(-14px) scale(.97,1.04)}70%{transform:translateY(0) scale(1,1)}}
.cp--celebrate .cp-shadow{transform-box:fill-box;transform-origin:50% 50%;animation:cp-shadow .8s cubic-bezier(.3,0,.4,1) infinite}
@keyframes cp-shadow{0%,70%,100%{transform:scale(1)}40%{transform:scale(.75);opacity:.15}}
.cp--encourage .cp-body{animation:cp-nod 1.1s ease-in-out infinite}
@keyframes cp-nod{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(2px) rotate(-1.5deg)}}
.cp--think .cp-body{animation:cp-ponder 4s ease-in-out infinite}
@keyframes cp-ponder{0%,100%{transform:rotate(0)}50%{transform:rotate(-3deg)}}
.cp--think .cp-pupil{animation:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`

/**
 * 足もとの影を描く。喜ぶときは跳ぶのに合わせて縮む
 */
const drawShadow = (): string => "<ellipse class=\"cp-shadow\" cx=\"120\" cy=\"211\" rx=\"44\" ry=\"6\" fill=\"#000\" opacity=\".3\"/>"

/**
 * (x, y) を中心に、半径 r の 4 つの角の光を描く。光は明滅する
 */
const drawSparkle = (x: number, y: number, r: number): string =>
  `<path class="cp-twinkle" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${COLOR.bright}"/>`

/**
 * 喜ぶときの光の粒と、上へ昇る四角い粒（ビット）
 */
const drawCelebrateEffects = (): string => `<g>${drawSparkle(38, 70, 9)}${drawSparkle(202, 62, 8)}${drawSparkle(26, 150, 6)}${drawSparkle(214, 140, 7)}</g>
<g fill="${COLOR.primary}"><rect class="cp-bit" x="64" y="92" width="6" height="6"/><rect class="cp-bit" x="170" y="86" width="6" height="6"/><rect class="cp-bit" x="118" y="28" width="5" height="5"/></g>`

/**
 * 考え中・読み込み中の吹き出し。3 つの点が順に光る
 */
const drawThinkBubble = (x: number, y: number): string => `<g><ellipse cx="${x - 10}" cy="${y + 34}" rx="3.5" ry="3.5" fill="${COLOR.surface}" stroke="${COLOR.primary}" stroke-width="1.5"/>
<rect x="${x}" y="${y}" width="56" height="26" rx="10" fill="${COLOR.surface}" stroke="${COLOR.primary}" stroke-width="2"/>
<circle class="cp-dot" cx="${x + 16}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/><circle class="cp-dot" cx="${x + 28}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/><circle class="cp-dot" cx="${x + 40}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/></g>`

/**
 * ヘックスの腕（パーカーの袖）を、袖の線 d と (hx, hy) の手で描く
 */
const drawHexArm = (d: string, hx: number, hy: number): string =>
  `<path d="${d}" fill="none" stroke="${COLOR.faint}" stroke-opacity=".5" stroke-width="18" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${COLOR.overlay}" stroke-width="15" stroke-linecap="round"/><circle cx="${hx}" cy="${hy}" r="8" fill="${COLOR.deep}"/>`

/**
 * 縦長の瞳の目。まぶた（lid）を目の内側へ下がる斜めにし、少し伏せた目で不敵に見せる。lid は 0 で開き、大きいほど伏せる
 */
const drawHexEye = (cx: number, dx: number, dy: number, lid: number): string => {
  const inner = cx < 120 ? 1 : -1
  return `<g class="cp-eye"><circle cx="${cx}" cy="114" r="14" fill="url(#hex-eye)"/><g class="cp-pupil"><ellipse cx="${cx + dx}" cy="${115 + dy}" rx="3.4" ry="10" fill="${COLOR.canvas}"/></g><circle cx="${cx - 5}" cy="${108 + lid}" r="3" fill="${COLOR.white}"/>`
    + `<path clip-path="url(#hex-eye-clip-${cx})" d="M${cx - 16} 96H${cx + 16}V${104 + lid + 2 * inner}L${cx - 16} ${104 + lid - 2 * inner}Z" fill="${COLOR.deep}"/>`
    + `<circle cx="${cx}" cy="114" r="14" fill="none" stroke="${COLOR.canvas}" stroke-width="3"/></g>`
}

/**
 * ヘックスの笑って細めた目（上に凸の弧）を、cx を中心に描く
 */
const drawHexHappyEye = (cx: number): string =>
  `<path d="M${cx - 11} 118Q${cx} 104 ${cx + 11} 118" fill="none" stroke="${COLOR.canvas}" stroke-width="4.5" stroke-linecap="round"/>`

const HEX_MOUTHS: Record<ProposalPose, string> = {
  celebrate: `<path d="M100 134Q120 158 140 134Z" fill="${COLOR.canvas}"/>`,
  encourage: `<path d="M102 138Q122 146 142 132" fill="none" stroke="${COLOR.canvas}" stroke-width="3" stroke-linecap="round"/><path d="M127 141L131 149L134 139Z" fill="${COLOR.white}"/>`,
  idle: `<path d="M102 138Q120 146 140 136" fill="none" stroke="${COLOR.canvas}" stroke-width="3" stroke-linecap="round"/>`,
  think: `<path d="M110 140L128 137" fill="none" stroke="${COLOR.canvas}" stroke-width="3" stroke-linecap="round"/>`,
}

const HEX_IDLE_LEFT_ARM = drawHexArm("M96 164C84 172 80 184 84 194", 85, 197)
const HEX_IDLE_RIGHT_ARM = drawHexArm("M144 164C156 172 160 184 156 194", 155, 197)

/**
 * フードをかぶったヤモリ。顔の上をフードの縁が覆い、縦長の瞳が影の中で光る
 */
const drawHexBody = (pose: ProposalPose): string => {
  const eyes = pose === "celebrate"
    ? drawHexHappyEye(94) + drawHexHappyEye(146)
    : pose === "encourage"
      ? `${drawHexEye(94, 0, 0, 2) }<path d="M135 117Q146 108 157 117" fill="none" stroke="${COLOR.canvas}" stroke-width="4.5" stroke-linecap="round"/>`
      : pose === "think" ? drawHexEye(94, 3, -4, 0) + drawHexEye(146, 3, -4, 0) : drawHexEye(94, 0, 0, 5) + drawHexEye(146, 0, 0, 5)
  const backArms = pose === "celebrate" ? "" : (pose === "think" ? "" : HEX_IDLE_LEFT_ARM) + (pose === "encourage" ? "" : HEX_IDLE_RIGHT_ARM)
  const frontArms = {
    celebrate: drawHexArm("M96 164C78 158 64 146 58 128", 56, 123) + drawHexArm("M144 164C162 158 176 146 182 128", 184, 123),
    encourage: `<g class="cp-pump" style="transform-origin:144px 164px">${drawHexArm("M144 164C164 164 182 156 190 146", 192, 140)}<rect x="188" y="118" width="8" height="18" rx="4" fill="${COLOR.deep}"/><circle cx="192" cy="140" r="9.5" fill="${COLOR.deep}"/><path d="M185 138h10M185 143h10" stroke="${COLOR.shade}" stroke-width="1.5" stroke-linecap="round"/></g>`,
    idle: "",
    think: drawHexArm("M96 164C86 158 90 150 104 148", 108, 150),
  }[pose]
  const effects = {
    celebrate: drawCelebrateEffects(),
    encourage: `<g>${drawSparkle(214, 112, 7)}${drawSparkle(208, 92, 5)}</g>`,
    idle: "",
    think: drawThinkBubble(160, 14),
  }[pose]

  return `${drawShadow()}
<g class="cp-body">
<g class="hex-tail"><path d="M148 200C184 206 206 184 198 162C192 148 176 148 174 160" fill="none" stroke="${COLOR.deep}" stroke-width="14" stroke-linecap="round"/><path d="M160 202C186 202 200 184 196 166" fill="none" stroke="${COLOR.primary}" stroke-width="4" stroke-linecap="round" stroke-dasharray="5 9"/></g>
<path d="M84 206C82 174 96 150 120 150C144 150 158 174 156 206Z" fill="url(#hex-hood)" ${RIM}/>
<path d="M100 186Q120 180 140 186L142 202L98 202Z" fill="${COLOR.surface}" opacity=".7"/>
<g fill="${COLOR.deep}"><ellipse cx="103" cy="207" rx="13" ry="6"/><ellipse cx="137" cy="207" rx="13" ry="6"/></g>
<g fill="${COLOR.primary}"><circle cx="93" cy="208" r="3.2"/><circle cx="103" cy="211" r="3.2"/><circle cx="113" cy="208" r="3.2"/><circle cx="127" cy="208" r="3.2"/><circle cx="137" cy="211" r="3.2"/><circle cx="147" cy="208" r="3.2"/></g>
${backArms}
<path d="M56 142C46 86 80 46 120 46C160 46 194 86 184 142C168 156 72 156 56 142Z" fill="url(#hex-hood)" ${RIM}/>
<ellipse cx="120" cy="120" rx="50" ry="36" fill="url(#hex-skin)"/>
<ellipse cx="120" cy="98" rx="46" ry="14" fill="${COLOR.canvas}" opacity=".3"/>
${eyes}
<path d="M64 120C64 82 90 62 120 62C150 62 176 82 176 120C164 98 146 88 120 88C94 88 76 98 64 120Z" fill="url(#hex-hood)"/>
<path d="M64 120C76 98 94 88 120 88C146 88 164 98 176 120" fill="none" stroke="${COLOR.primary}" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="114" cy="128" r="1.8" fill="${COLOR.shade}"/><circle cx="126" cy="128" r="1.8" fill="${COLOR.shade}"/>
${HEX_MOUTHS[pose]}
<g stroke="${COLOR.primary}" stroke-width="2.5" stroke-linecap="round"><path d="M110 153L108 170"/><path d="M130 153L132 170"/></g><circle cx="108" cy="172" r="3.2" fill="${COLOR.bright}"/><circle cx="132" cy="172" r="3.2" fill="${COLOR.bright}"/>
${frontArms}
</g>
${effects}`
}

const HEX: CharacterProposal = {
  id: "hex",
  css: `
.hex-tail{transform-box:view-box;transform-origin:150px 200px;animation:hex-tail 2.6s ease-in-out infinite}
@keyframes hex-tail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}
.cp--celebrate .hex-tail{animation-duration:.4s}
.cp--think .hex-tail{animation-duration:1s}
`,
  defs: `<radialGradient id="hex-skin" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${COLOR.bright}"/><stop offset=".45" stop-color="${COLOR.primary}"/><stop offset="1" stop-color="${COLOR.deep}"/></radialGradient>
<linearGradient id="hex-hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.lineStrong}"/><stop offset=".55" stop-color="${COLOR.overlay}"/><stop offset="1" stop-color="${COLOR.surface}"/></linearGradient>
<clipPath id="hex-eye-clip-94"><circle cx="94" cy="114" r="14"/></clipPath><clipPath id="hex-eye-clip-146"><circle cx="146" cy="114" r="14"/></clipPath>
<radialGradient id="hex-eye" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".55" stop-color="#fbffe6"/><stop offset="1" stop-color="${COLOR.bright}"/></radialGradient>`,
  drawBody: drawHexBody,
  label: "ヘックス",
}

/**
 * ルークの光る目を cx を中心に描く。瞳は (dx, dy) だけずらし、視線を向ける
 */
const drawRookEye = (cx: number, dx: number, dy: number): string =>
  `<g class="cp-eye"><ellipse cx="${cx}" cy="102" rx="12" ry="13" fill="url(#rook-eye)"/><g class="cp-pupil"><circle cx="${cx + dx}" cy="${103 + dy}" r="6" fill="${COLOR.canvas}"/></g><circle cx="${cx - 4}" cy="97" r="2.6" fill="${COLOR.white}"/></g>`

/**
 * ルークの笑って細めた目（上に凸の黄緑の弧）を、cx を中心に描く
 */
const drawRookArc = (cx: number): string =>
  `<path d="M${cx - 12} 104Q${cx} 90 ${cx + 12} 104" fill="none" stroke="${COLOR.primary}" stroke-width="5" stroke-linecap="round"/>`

const ROOK_BROW_L = `<path d="M80 84L116 94L116 99L80 93Z" fill="${COLOR.surface}"/><path d="M82 85L116 95" stroke="${COLOR.faint}" stroke-width="3" stroke-linecap="round"/>`
const ROOK_BROW_R = `<path d="M160 84L124 94L124 99L160 93Z" fill="${COLOR.surface}"/><path d="M158 85L124 95" stroke="${COLOR.faint}" stroke-width="3" stroke-linecap="round"/>`
const ROOK_WING_L = `<path class="rook-wing-l" d="M68 116C48 138 50 176 76 192C72 178 74 160 80 150C76 140 74 128 68 116Z" fill="${COLOR.surface}" ${RIM}/>`
const ROOK_WING_R = `<path class="rook-wing-r" d="M172 116C192 138 190 176 164 192C168 178 166 160 160 150C164 140 166 128 172 116Z" fill="${COLOR.surface}" ${RIM}/>`
const ROOK_BEAK = `<path d="M104 114Q120 106 136 114Q131 134 122 150Q120 153 118 150Q109 134 104 114Z" fill="url(#rook-beak)"/><path d="M112 115Q118 112 125 113" fill="none" stroke="${COLOR.white}" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`

/**
 * 黄緑のスカーフを巻いたワタリガラス。斜めの眉の羽が目の上を切り、鋭い目つきにする
 */
const drawRookBody = (pose: ProposalPose): string => {
  const face = {
    celebrate: `${drawRookArc(98)}${drawRookArc(142)}<path d="M108 122Q120 148 132 122Q120 132 108 122Z" fill="${COLOR.canvas}"/><path d="M110 136Q120 132 130 136Q126 148 120 152Q114 148 110 136Z" fill="${COLOR.control}"/><path d="M104 114Q120 106 136 114Q130 126 120 130Q110 126 104 114Z" fill="url(#rook-beak)"/>`,
    encourage: `${drawRookEye(98, 0, 0)}${ROOK_BROW_L}${drawRookArc(142)}<path d="M158 85L126 93" stroke="${COLOR.faint}" stroke-width="3" stroke-linecap="round"/>${ROOK_BEAK}<path d="M110 124Q122 130 132 121" fill="none" stroke="${COLOR.lineStrong}" stroke-width="2" stroke-linecap="round"/>`,
    idle: `${drawRookEye(98, 0, 0)}${drawRookEye(142, 0, 0)}${ROOK_BROW_L}${ROOK_BROW_R}${ROOK_BEAK}<path d="M110 124Q120 128 130 124" fill="none" stroke="${COLOR.lineStrong}" stroke-width="2" stroke-linecap="round"/>`,
    think: `${drawRookEye(98, -3, -4)}${drawRookEye(142, -3, -4)}<path d="M80 80L116 92L116 96L80 88Z" fill="${COLOR.surface}"/><path d="M82 81L116 93" stroke="${COLOR.faint}" stroke-width="3" stroke-linecap="round"/>${ROOK_BROW_R}${ROOK_BEAK}`,
  }[pose]
  const wings = {
    celebrate: `<path class="rook-wing-l" d="M74 122C54 110 36 88 34 60L46 70L48 58L58 70L62 58L70 74C74 92 78 106 84 118Z" fill="${COLOR.surface}" ${RIM}/><path class="rook-wing-r" d="M166 122C186 110 204 88 206 60L194 70L192 58L182 70L178 58L170 74C166 92 162 106 156 118Z" fill="${COLOR.surface}" ${RIM}/>`,
    encourage: `${ROOK_WING_L}<g class="cp-pump" style="transform-origin:164px 130px"><path d="M162 132C182 124 198 110 206 90L196 94L200 80L188 88L188 76C178 96 168 108 158 116Z" fill="${COLOR.surface}" ${RIM}/></g>`,
    idle: ROOK_WING_L + ROOK_WING_R,
    think: `${ROOK_WING_R}<path d="M70 118C54 138 62 160 96 152C106 150 110 144 108 138C94 142 84 136 80 124Z" fill="${COLOR.surface}" ${RIM}/>`,
  }[pose]
  const effects = {
    celebrate: drawCelebrateEffects(),
    encourage: `<g>${drawSparkle(214, 76, 8)}${drawSparkle(198, 60, 5)}</g>`,
    idle: "",
    think: drawThinkBubble(162, 14),
  }[pose]

  return `${drawShadow()}
<g class="cp-body">
<path d="M136 182L178 204L164 208L156 200L152 212L128 196Z" fill="${COLOR.raised}" ${RIM} stroke-linejoin="round"/>
<g stroke="${COLOR.muted}" stroke-width="3.5" stroke-linecap="round"><path d="M104 196V210M104 204L96 211M104 204L112 211"/><path d="M136 196V210M136 204L128 211M136 204L144 211"/></g>
<path class="rook-crest" d="M106 60L96 34L114 52L118 26L127 52L144 36L136 62Z" fill="${COLOR.overlay}" ${RIM} stroke-linejoin="round"/>
<path d="M120 50C164 50 182 94 180 138C178 184 154 206 120 206C86 206 62 184 60 138C58 94 76 50 120 50Z" fill="url(#rook-body)" ${RIM}/>
<ellipse cx="120" cy="174" rx="34" ry="27" fill="${COLOR.overlay}" opacity=".85"/>
<g fill="none" stroke="${COLOR.lineStrong}" stroke-width="2.5" stroke-linecap="round"><path d="M106 166l6 6 6-6"/><path d="M122 182l6 6 6-6"/></g>
<g class="rook-scarf"><path d="M146 150C162 160 178 160 194 150L190 166C176 174 160 170 144 160Z" fill="${COLOR.primary}"/><path d="M142 156C152 172 164 180 182 184L172 194C156 188 146 178 138 162Z" fill="${COLOR.deep}"/></g>
<path d="M72 132Q120 152 168 132L170 146Q120 168 70 146Z" fill="${COLOR.primary}"/><path d="M71 139Q120 160 169 139" fill="none" stroke="${COLOR.deep}" stroke-width="2"/>
${face}
${wings}
</g>
${effects}`
}

const ROOK: CharacterProposal = {
  id: "rook",
  css: `
.rook-scarf{transform-box:view-box;transform-origin:146px 154px;animation:rook-scarf 1.8s ease-in-out infinite}
@keyframes rook-scarf{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(6deg) skewX(-4deg)}}
.rook-crest{transform-box:view-box;transform-origin:120px 60px;animation:rook-crest 3.2s ease-in-out infinite}
@keyframes rook-crest{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.cp--celebrate .rook-scarf{animation-duration:.5s}
.cp--celebrate .rook-wing-l{transform-box:view-box;transform-origin:80px 120px;animation:rook-flap-l .4s ease-in-out infinite alternate}
.cp--celebrate .rook-wing-r{transform-box:view-box;transform-origin:160px 120px;animation:rook-flap-r .4s ease-in-out infinite alternate}
@keyframes rook-flap-l{0%{transform:rotate(0)}100%{transform:rotate(-12deg)}}
@keyframes rook-flap-r{0%{transform:rotate(0)}100%{transform:rotate(12deg)}}
`,
  defs: `<radialGradient id="rook-body" cx=".36" cy=".26" r=".9"><stop offset="0" stop-color="${COLOR.control}"/><stop offset=".35" stop-color="${COLOR.lineStrong}"/><stop offset=".75" stop-color="${COLOR.overlay}"/><stop offset="1" stop-color="${COLOR.surface}"/></radialGradient>
<linearGradient id="rook-beak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.muted}"/><stop offset="1" stop-color="${COLOR.control}"/></linearGradient>
<radialGradient id="rook-eye" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".45" stop-color="${COLOR.bright}"/><stop offset="1" stop-color="${COLOR.primary}"/></radialGradient>`,
  drawBody: drawRookBody,
  label: "ルーク",
}

const GLOW = "filter=\"url(#ping-glow)\""

/**
 * ピングの腕を、腕の線 d と (hx, hy) の手で描く
 */
const drawPingArm = (d: string, hx: number, hy: number): string =>
  `<path d="${d}" fill="none" stroke="${COLOR.control}" stroke-width="6" stroke-linecap="round"/><circle cx="${hx}" cy="${hy}" r="7" fill="${COLOR.lineStrong}" ${RIM}/>`

/**
 * ピングの画面に光る四角い目を、(x, y) から高さ height で描く
 */
const drawPingEye = (x: number, y: number, height: number): string =>
  `<g class="cp-eye"><g class="cp-pupil"><rect x="${x}" y="${y}" width="16" height="${height}" rx="6" fill="${COLOR.primary}" ${GLOW}/></g></g>`

const PING_IDLE_ARMS = drawPingArm("M96 162C84 166 78 174 80 184", 80, 187) + drawPingArm("M144 162C156 166 162 174 160 184", 160, 187)

/**
 * 顔が端末の画面の小さなドローン。画面の光の目と口で表情を出し、下の光で浮く
 */
const drawPingBody = (pose: ProposalPose): string => {
  const face = {
    celebrate: `<path d="M89 110L99 96L109 110" fill="none" stroke="${COLOR.primary}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" ${GLOW}/><path d="M131 110L141 96L151 110" fill="none" stroke="${COLOR.primary}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" ${GLOW}/><path d="M106 122Q120 142 134 122Z" fill="${COLOR.primary}" ${GLOW}/>`,
    encourage: `<g class="cp-eye"><path d="M91 96L107 101V113Q107 116 104 116H94Q91 116 91 113Z" fill="${COLOR.primary}" ${GLOW}/></g><g class="cp-eye"><path d="M149 96L133 101V113Q133 116 136 116H146Q149 116 149 113Z" fill="${COLOR.primary}" ${GLOW}/></g><path d="M108 126Q121 136 134 124" fill="none" stroke="${COLOR.primary}" stroke-width="4" stroke-linecap="round" ${GLOW}/>`,
    idle: `${drawPingEye(91, 90, 25)}${drawPingEye(133, 90, 25)}<path d="M110 128Q120 135 130 128" fill="none" stroke="${COLOR.primary}" stroke-width="4" stroke-linecap="round" ${GLOW}/>`,
    think: `${drawPingEye(95, 84, 20)}${drawPingEye(137, 84, 20)}<path d="M112 122H128" fill="none" stroke="${COLOR.primary}" stroke-width="4" stroke-linecap="round" ${GLOW}/><rect x="94" y="134" width="52" height="5" rx="2.5" fill="${COLOR.overlay}"/><rect class="ping-load" x="94" y="134" width="18" height="5" rx="2.5" fill="${COLOR.primary}" ${GLOW}/>`,
  }[pose]
  const backArms = pose === "idle" ? PING_IDLE_ARMS : pose === "think" ? drawPingArm("M144 162C156 166 162 174 160 184", 160, 187) : pose === "encourage" ? drawPingArm("M96 162C84 166 78 174 80 184", 80, 187) : ""
  const frontArms = {
    celebrate: drawPingArm("M96 160C80 150 68 136 64 120", 63, 116) + drawPingArm("M144 160C160 150 172 136 176 120", 177, 116),
    encourage: `<g class="cp-pump" style="transform-origin:144px 160px">${drawPingArm("M144 160C160 158 170 148 172 136", 172, 136)}<rect x="167" y="106" width="8" height="18" rx="4" fill="${COLOR.lineStrong}" ${RIM}/><rect x="164" y="122" width="17" height="16" rx="5" fill="${COLOR.lineStrong}" ${RIM}/></g>`,
    idle: "",
    think: drawPingArm("M96 162C84 160 82 152 90 148", 93, 150),
  }[pose]
  const effects = {
    celebrate: drawCelebrateEffects(),
    encourage: `<g>${drawSparkle(200, 98, 7)}${drawSparkle(192, 80, 5)}</g>`,
    idle: "",
    think: drawThinkBubble(160, 10),
  }[pose]

  return `<path class="ping-beam" d="M102 178L138 178L158 206L82 206Z" fill="url(#ping-beam)"/>
<ellipse class="cp-shadow" cx="120" cy="207" rx="36" ry="5" fill="${COLOR.primary}" opacity=".3"/>
<g class="cp-body"><g class="ping-hover">
<path d="M120 58V40" stroke="${COLOR.control}" stroke-width="4" stroke-linecap="round"/><circle class="ping-led" cx="120" cy="34" r="7" fill="${COLOR.primary}" ${GLOW}/>
<rect x="40" y="90" width="18" height="40" rx="8" fill="${COLOR.overlay}" ${RIM}/><rect x="182" y="90" width="18" height="40" rx="8" fill="${COLOR.overlay}" ${RIM}/>
<path d="M45 102h8M45 110h8M45 118h8M187 102h8M187 110h8M187 118h8" stroke="${COLOR.primary}" stroke-width="2" opacity=".8"/>
<rect x="94" y="148" width="52" height="30" rx="14" fill="${COLOR.overlay}" ${RIM}/><rect x="104" y="166" width="32" height="5" rx="2.5" fill="${COLOR.deep}"/>
${backArms}
<rect x="54" y="56" width="132" height="104" rx="32" fill="url(#ping-shell)" stroke="${COLOR.faint}" stroke-opacity=".6" stroke-width="2"/>
<path d="M78 64Q120 58 162 64" fill="none" stroke="${COLOR.white}" stroke-opacity=".2" stroke-width="4" stroke-linecap="round"/>
<rect x="66" y="68" width="108" height="80" rx="22" fill="url(#ping-screen)" stroke="${COLOR.primary}" stroke-opacity=".35" stroke-width="2"/>
<g clip-path="url(#ping-screen-clip)"><path class="ping-scan" d="M60 64H180M60 72H180M60 80H180M60 88H180M60 96H180M60 104H180M60 112H180M60 120H180M60 128H180M60 136H180M60 144H180M60 152H180" stroke="${COLOR.primary}" stroke-opacity=".07" stroke-width="2"/></g>
${face}
${frontArms}
</g></g>
${effects}`
}

const PING: CharacterProposal = {
  id: "ping",
  css: `
.ping-hover{animation:ping-hover 2.4s ease-in-out infinite}
@keyframes ping-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.ping-beam{animation:ping-beam 2.4s ease-in-out infinite}
@keyframes ping-beam{0%,100%{opacity:1}50%{opacity:.55}}
.ping-led{animation:ping-led 2s steps(1) infinite}
@keyframes ping-led{0%,70%{opacity:1}72%,80%{opacity:.25}82%,100%{opacity:1}}
.cp--celebrate .ping-led{animation-duration:.4s}
.cp--think .ping-led{animation-duration:.8s}
.ping-load{animation:ping-load 1.3s ease-in-out infinite alternate}
@keyframes ping-load{0%{transform:translateX(0)}100%{transform:translateX(34px)}}
.ping-scan{animation:ping-scan 3s linear infinite}
@keyframes ping-scan{0%{transform:translateY(0)}100%{transform:translateY(8px)}}
`,
  defs: `<linearGradient id="ping-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.control}"/><stop offset=".45" stop-color="${COLOR.lineStrong}"/><stop offset="1" stop-color="${COLOR.overlay}"/></linearGradient>
<radialGradient id="ping-screen" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${COLOR.raised}"/><stop offset="1" stop-color="${COLOR.canvas}"/></radialGradient>
<linearGradient id="ping-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.primary}" stop-opacity=".45"/><stop offset="1" stop-color="${COLOR.primary}" stop-opacity="0"/></linearGradient>
<filter id="ping-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="ping-screen-clip"><rect x="66" y="68" width="108" height="80" rx="22"/></clipPath>`,
  drawBody: drawPingBody,
  label: "ピング",
}

/**
 * 案の pose の SVG の文字列を作る。isMotion なら動きの CSS を埋め込んだ動く版、でなければ静止画にする
 */
const buildProposalSvg = (proposal: CharacterProposal, pose: ProposalPose, isMotion: boolean): string => [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" role="img" aria-labelledby="${proposal.id}-${pose}-title" class="cp cp--${pose}">`,
  `<title id="${proposal.id}-${pose}-title">${proposal.label}（${POSE_LABELS[pose]}）</title>`,
  isMotion ? `<style>${SHARED_CSS}${proposal.css}</style>` : "",
  `<defs>${proposal.defs}</defs>`,
  proposal.drawBody(pose),
  "</svg>",
  "",
].join("\n")

for (const proposal of [HEX, ROOK, PING]) {
  const dir = resolve(PROPOSAL_DIR, proposal.id)
  mkdirSync(dir, { recursive: true })
  for (const pose of Object.keys(POSE_LABELS) as ProposalPose[]) {
    writeFileSync(resolve(dir, `${proposal.id}-${pose}.svg`), buildProposalSvg(proposal, pose, false))
    writeFileSync(resolve(dir, `${proposal.id}-${pose}-motion.svg`), buildProposalSvg(proposal, pose, true))
  }
}
