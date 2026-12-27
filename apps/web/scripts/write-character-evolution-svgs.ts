import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import { buildCharacterSvg, COLOR, drawCelebrateEffects, drawThinkBubble } from "./character-proposal-svg-parts"

/**
 * 学びに合わせて育つキャラクターの案（デジタルの相棒）の SVG を書き出す。案ごとに最初の段階の 3 ポーズを、
 * 推奨の案だけ成長の段階 2・3 の待機も、静止画と動く版の組で作る。`apps/web` で `pnpm character:evolution` を手で流す
 */

type EvolutionPose = "celebrate" | "idle" | "think"

type EvolutionStage = 1 | 2 | 3

type EvolutionProposal = {
  id: string
  css: string
  defs: string
  drawBody: (stage: EvolutionStage, pose: EvolutionPose) => string
  /**
   * 待機の絵を書き出す段階。1 は 3 ポーズとも書き出す
   */
  exportedStages: readonly EvolutionStage[]
  label: string
}

const PROPOSAL_DIR = resolve(import.meta.dirname, "../public/characters/proposals")

const POSES: readonly EvolutionPose[] = ["idle", "celebrate", "think"]

const POSE_LABELS: Record<EvolutionPose, string> = {
  celebrate: "喜ぶ",
  idle: "待機",
  think: "考え中",
}

const INK = "#1d1a45"
const CHEEK = "#ff8fb0"

/**
 * 案の id ごとに、ぼかし（陰・照り返し）と光のにじみのフィルタを作る
 */
const buildLightFilters = (id: string): string => `<filter id="${id}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="${id}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`

/**
 * 足もとのぼけた接地の影を描く。喜ぶときは跳ぶのに合わせて縮む
 */
const drawSoftShadow = (id: string, rx: number): string =>
  `<ellipse class="cp-shadow" cx="120" cy="210" rx="${rx}" ry="7" fill="#000" opacity=".42" filter="url(#${id}-soft)"/>`

/**
 * 左上からの光が球の面に作る、ぼけた白いハイライトを描く
 */
const drawSpecular = (id: string, cx: number, cy: number, rx: number, ry: number): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${COLOR.white}" opacity=".6" filter="url(#${id}-blur)"/>`

/**
 * 楕円 (cx, cy, rx, ry) の右下の縁に、黄緑の照り返し（リムライト）を描く
 */
const drawRimLight = (id: string, cx: number, cy: number, rx: number, ry: number): string =>
  `<path d="M${cx + rx * 0.2} ${cy + ry * 0.97}Q${cx + rx * 0.92} ${cy + ry * 0.78} ${cx + rx * 0.97} ${cy + ry * 0.05}" fill="none" stroke="${COLOR.bright}" stroke-width="3.2" stroke-linecap="round" opacity=".6" filter="url(#${id}-blur)"/>`

/**
 * 白目・黒目・光の目を描く。黒目は (dx, dy) だけずらして視線を向ける。白目の下に落ちる陰で、目を顔から浮かせる
 */
const drawRoundEye = ({ cx, cy, dx = 0, dy = 0, pupil, rx, ry, white }: {
  cx: number
  cy: number
  dx?: number
  dy?: number
  pupil: string
  rx: number
  ry: number
  white: string
}): string => `<g class="cp-eye"><ellipse cx="${cx}" cy="${cy + 2.5}" rx="${rx}" ry="${ry}" fill="${INK}" opacity=".35"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${white})"/>`
  + `<g class="cp-pupil"><ellipse cx="${cx + dx}" cy="${cy + dy + ry * 0.12}" rx="${rx * 0.52}" ry="${ry * 0.6}" fill="${pupil}"/><circle cx="${cx + dx - rx * 0.22}" cy="${cy + dy - ry * 0.18}" r="${rx * 0.24}" fill="${COLOR.white}"/><circle cx="${cx + dx + rx * 0.2}" cy="${cy + dy + ry * 0.32}" r="${rx * 0.1}" fill="${COLOR.white}" opacity=".85"/></g></g>`

/**
 * 笑って閉じた目（上に凸の弧）を、(cx, cy) を中心に幅 width で描く
 */
const drawHappyEye = (cx: number, cy: number, width: number, color: string): string =>
  `<path d="M${cx - width / 2} ${cy + 4}Q${cx} ${cy - width * 0.55} ${cx + width / 2} ${cy + 4}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/>`

/**
 * 開いた口と舌を、(cx, top) から幅 width で描く
 */
const drawOpenMouth = (cx: number, top: number, width: number, color: string): string =>
  `<path d="M${cx - width / 2} ${top}Q${cx} ${top + width * 0.95} ${cx + width / 2} ${top}Z" fill="${color}"/><path d="M${cx - width * 0.26} ${top + width * 0.42}Q${cx} ${top + width * 0.28} ${cx + width * 0.26} ${top + width * 0.42}Q${cx} ${top + width * 0.68} ${cx - width * 0.26} ${top + width * 0.42}Z" fill="${CHEEK}"/>`

/**
 * 左右のほおを描く
 */
const drawCheeks = (cxLeft: number, cxRight: number, cy: number, rx: number): string =>
  `<g fill="${CHEEK}" opacity=".45"><ellipse cx="${cxLeft}" cy="${cy}" rx="${rx}" ry="${rx * 0.55}"/><ellipse cx="${cxRight}" cy="${cy}" rx="${rx}" ry="${rx * 0.55}"/></g>`

const BASH_COLOR = {
  darkest: "#34357e",
  deep: COLOR.selectDeep,
  highlight: "#eceeff",
  light: "#c4c7fb",
  mid: COLOR.select,
} as const

type BashStageShape = {
  body: { cx: number, cy: number, rx: number, ry: number }
  clawRadius: number
  eye: { cy: number, rx: number, ry: number, spread: number }
  shadowRx: number
  stalkBaseY: number
}

const BASH_STAGE_SHAPES: Record<EvolutionStage, BashStageShape> = {
  1: { body: { cx: 120, cy: 178, rx: 40, ry: 24 }, clawRadius: 14, eye: { cy: 128, rx: 13, ry: 15, spread: 17 }, shadowRx: 58, stalkBaseY: 160 },
  2: { body: { cx: 120, cy: 178, rx: 48, ry: 26 }, clawRadius: 17, eye: { cy: 122, rx: 12.5, ry: 14.5, spread: 19 }, shadowRx: 66, stalkBaseY: 158 },
  3: { body: { cx: 120, cy: 176, rx: 54, ry: 28 }, clawRadius: 20, eye: { cy: 118, rx: 12.5, ry: 14.5, spread: 21 }, shadowRx: 74, stalkBaseY: 154 },
}

/**
 * 段階 1 の殻：学習パスのマスと同じ形のキーキャップを、少し傾けて背負う。下の縁の厚みで立体にし、面に点滅するカーソルのプロンプト（>_）を光らせる
 */
const drawBashKeycapShell = (): string => `<g transform="rotate(-6 120 160)"><rect x="72" y="72" width="96" height="96" rx="24" fill="${COLOR.surface}"/>
<rect x="72" y="62" width="96" height="96" rx="24" fill="url(#bash-cap-face)"/>
<rect x="80" y="68" width="80" height="80" rx="18" fill="url(#bash-cap-dish)"/>
<path d="M94 63H146" stroke="${COLOR.white}" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
<g fill="none" stroke="${COLOR.primary}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#bash-glow)"><path d="M102 80L111 88L102 96"/><path class="bash-cursor" d="M117 97H131"/></g></g>`

/**
 * 段階 2 の殻：背負った端末の窓。奥行きの面と、プロンプトの行と点滅するカーソルを持つ
 */
const drawBashTerminalShell = (): string => `<path d="M66 40L78 30H182L170 40Z" fill="url(#bash-box-top)"/>
<path d="M170 40L182 30V140L170 150Z" fill="${COLOR.raised}"/>
<rect x="62" y="40" width="108" height="110" rx="10" fill="url(#bash-skirt)"/>
<path d="M72 41H160" stroke="${COLOR.white}" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
<g><circle cx="76" cy="49" r="3" fill="${COLOR.primary}"/><circle cx="86" cy="49" r="3" fill="${COLOR.control}"/><circle cx="96" cy="49" r="3" fill="${COLOR.control}"/></g>
<rect x="69" y="57" width="94" height="86" rx="6" fill="url(#bash-screen)"/>
<g fill="none" stroke-linecap="round" stroke-width="3.5"><g stroke="${COLOR.primary}" stroke-linejoin="round" filter="url(#bash-glow)"><path d="M76 66L81 70L76 74"/><path d="M86 70H112"/></g><path d="M78 82H130" stroke="${COLOR.control}"/><g stroke="${COLOR.primary}" stroke-linejoin="round" filter="url(#bash-glow)"><path d="M76 90L81 94L76 98"/><path class="bash-cursor" d="M87 98H96"/></g></g>
<path d="M71 59L101 59L77 141L71 141Z" fill="${COLOR.white}" opacity=".06"/>`

/**
 * 段階 3 の殻：背負ったサーバー。3 段の筐体に点滅する明かりと、上にアンテナを持つ
 */
const drawBashServerShell = (): string => {
  const units = [38, 72, 106].map((y, index) => `<rect x="67" y="${y}" width="94" height="30" rx="5" fill="url(#bash-unit)"/><path d="M67 ${y + 1}H161" stroke="${COLOR.white}" stroke-opacity=".18" stroke-width="1.2"/>`
    + `<g stroke="${COLOR.canvas}" stroke-width="2.5" stroke-linecap="round"><path d="M75 ${y + 10}H97"/><path d="M75 ${y + 15}H97"/><path d="M75 ${y + 20}H97"/></g>`
    + `<circle class="bash-led" cx="140" cy="${y + 15}" r="3.4" fill="${COLOR.primary}" filter="url(#bash-glow)" style="animation-delay:-${index * 0.7}s"/><circle cx="151" cy="${y + 15}" r="3.4" fill="${COLOR.correct}"/>`).join("")
  return `<path d="M60 30L74 19H182L168 30Z" fill="url(#bash-box-top)"/>
<path d="M168 30L182 19V141L168 152Z" fill="${COLOR.raised}"/>
<rect x="60" y="30" width="108" height="122" rx="10" fill="url(#bash-skirt)"/>
<path d="M70 31H158" stroke="${COLOR.white}" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
<path d="M150 25L155 16" stroke="${COLOR.control}" stroke-width="3" stroke-linecap="round"/><circle class="bash-led" cx="156" cy="14" r="4" fill="${COLOR.primary}" filter="url(#bash-glow)"/>
${units}`
}

const BASH_SHELLS: Record<EvolutionStage, () => string> = {
  1: drawBashKeycapShell,
  2: drawBashTerminalShell,
  3: drawBashServerShell,
}

/**
 * バッシュのはさみを、肩 (sx, sy) から手 (cx, cy) へ伸ばした腕の先に、半径 r で描く。
 * angle ははさみの開く向き（0 で外向き、-90 で上向き）。動く版では肩を支点に振る。段階 3 は、はさみに黄緑の線の入った装甲を付ける
 */
const drawBashClaw = ({ angle, cls, cx, cy, isArmored, r, side, sx, sy }: {
  angle: number
  cls: string
  cx: number
  cy: number
  isArmored: boolean
  r: number
  side: "left" | "right"
  sx: number
  sy: number
}): string => {
  const outward = side === "left" ? -1 : 1
  const rotation = side === "left" ? -angle : angle
  const armor = isArmored
    ? `<path d="M${cx - r * 0.55} ${cy - r * 0.78}Q${cx} ${cy - r * 1.02} ${cx + r * 0.55} ${cy - r * 0.78}L${cx + r * 0.5} ${cy - r * 0.42}Q${cx} ${cy - r * 0.6} ${cx - r * 0.5} ${cy - r * 0.42}Z" fill="${BASH_COLOR.darkest}"/><path d="M${cx - r * 0.42} ${cy - r * 0.6}Q${cx} ${cy - r * 0.78} ${cx + r * 0.42} ${cy - r * 0.6}" fill="none" stroke="${COLOR.primary}" stroke-width="2" stroke-linecap="round"/>`
    : ""
  return `<g class="${cls}" style="transform-origin:${sx}px ${sy}px"><path d="M${sx} ${sy}Q${(sx + cx) / 2} ${Math.max(sy, cy) + 4} ${cx} ${cy}" fill="none" stroke="${BASH_COLOR.deep}" stroke-width="${r * 0.55}" stroke-linecap="round"/>`
    + `<g transform="rotate(${rotation} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.84}" fill="url(#bash-body)"/>`
    + `<path d="M${cx + outward * r * 0.12} ${cy - r * 0.02}L${cx + outward * r * 1.06} ${cy - r * 0.5}Q${cx + outward * r * 1.12} ${cy - r * 0.12} ${cx + outward * r * 1.04} ${cy + r * 0.16}Z" fill="${BASH_COLOR.darkest}"/>`
    + `<ellipse cx="${cx - outward * r * 0.3}" cy="${cy - r * 0.4}" rx="${r * 0.32}" ry="${r * 0.2}" fill="${COLOR.white}" opacity=".55" filter="url(#bash-blur)"/>${armor}</g></g>`
}

/**
 * シェル（殻）を背負ったヤドカリ。段階で殻がキーキャップ → 端末の窓 → サーバーに替わり、体とはさみが大きくなる。目は柄の先で動く
 */
const drawBashBody = (stage: EvolutionStage, pose: EvolutionPose): string => {
  const shape = BASH_STAGE_SHAPES[stage]
  const { cx, cy, rx, ry } = shape.body
  const { spread } = shape.eye
  const eyeLeftX = cx - spread
  const eyeRightX = cx + spread
  /**
   * 体の (baseX, 付け根の高さ) から目の (eyeX, 目の高さ) へ伸びる、目の柄を描く
   */
  const drawStalk = (baseX: number, eyeX: number) => `<path d="M${baseX} ${shape.stalkBaseY}Q${(baseX + eyeX) / 2} ${shape.eye.cy + 18} ${eyeX} ${shape.eye.cy + 4}" fill="none" stroke="url(#bash-stalk)" stroke-width="6.5" stroke-linecap="round"/>`
  /**
   * 柄の先の目を eyeX に描く。喜ぶは笑って閉じた目、考え中は黒目を右上に向ける
   */
  const drawEye = (eyeX: number) => {
    if (pose === "celebrate") return `<ellipse cx="${eyeX}" cy="${shape.eye.cy}" rx="${shape.eye.rx}" ry="${shape.eye.ry}" fill="url(#bash-body)"/>${drawHappyEye(eyeX, shape.eye.cy, shape.eye.rx * 1.4, INK)}`
    const look = pose === "think" ? { dx: 3, dy: -5 } : { dx: 0, dy: 0 }
    return drawRoundEye({ cx: eyeX, cy: shape.eye.cy, pupil: INK, rx: shape.eye.rx, ry: shape.eye.ry, white: "bash-eye", ...look })
  }
  const brows = stage === 3 && pose !== "celebrate"
    ? `<g stroke="${BASH_COLOR.darkest}" stroke-width="4" stroke-linecap="round"><path d="M${eyeLeftX - 10} ${shape.eye.cy - 21}L${eyeLeftX + 8} ${shape.eye.cy - 18}"/><path d="M${eyeRightX + 10} ${shape.eye.cy - 21}L${eyeRightX - 8} ${shape.eye.cy - 18}"/></g>`
    : ""
  const mouth = {
    celebrate: drawOpenMouth(cx, cy + 6, 18, INK),
    idle: `<path d="M${cx - 8} ${cy + 8}Q${cx} ${cy + 14} ${cx + 8} ${cy + 8}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    think: `<path d="M${cx - 3} ${cy + 11}L${cx + 8} ${cy + 9}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  }[pose]
  const clawRadius = shape.clawRadius
  const isArmored = stage === 3
  const leftShoulder = { sx: cx - rx * 0.8, sy: cy + 4 }
  const rightShoulder = { sx: cx + rx * 0.8, sy: cy + 4 }
  const claws = {
    celebrate: drawBashClaw({ angle: -70, cls: "bash-claw-l", cx: cx - rx - clawRadius * 0.6, cy: cy - ry - clawRadius * 1.6, isArmored, r: clawRadius, side: "left", ...leftShoulder })
      + drawBashClaw({ angle: -70, cls: "bash-claw-r", cx: cx + rx + clawRadius * 0.6, cy: cy - ry - clawRadius * 1.6, isArmored, r: clawRadius, side: "right", ...rightShoulder }),
    idle: drawBashClaw({ angle: -12, cls: "bash-claw-l", cx: cx - rx - clawRadius * 0.35, cy: cy + 8, isArmored, r: clawRadius, side: "left", ...leftShoulder })
      + drawBashClaw({ angle: -12, cls: "bash-claw-r", cx: cx + rx + clawRadius * 0.35, cy: cy + 8, isArmored, r: clawRadius, side: "right", ...rightShoulder }),
    think: drawBashClaw({ angle: -12, cls: "bash-claw-l", cx: cx - rx - clawRadius * 0.35, cy: cy + 8, isArmored, r: clawRadius, side: "left", ...leftShoulder })
      + drawBashClaw({ angle: -115, cls: "bash-claw-r", cx: cx + rx + 2, cy: cy - ry - 4, isArmored, r: clawRadius * 0.9, side: "right", ...rightShoulder }),
  }[pose]
  const legs = [-1, 1].map(direction => [0.35, 0.6, 0.85].map(position => {
    const legX = cx + direction * rx * position
    return `<path d="M${legX} ${cy + ry * 0.6}L${legX + direction * 9} 209" stroke="${BASH_COLOR.deep}" stroke-width="5.5" stroke-linecap="round"/>`
  }).join("")).join("")
  const effects = {
    celebrate: drawCelebrateEffects(),
    idle: "",
    think: drawThinkBubble(170, 10),
  }[pose]

  return `${drawSoftShadow("bash", shape.shadowRx)}
<g class="cp-body">
${BASH_SHELLS[stage]()}
<ellipse cx="${cx}" cy="${cy - ry * 0.7}" rx="${rx * 0.95}" ry="10" fill="${COLOR.canvas}" opacity=".45" filter="url(#bash-soft)"/>
${legs}
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#bash-body)"/>
${drawRimLight("bash", cx, cy, rx, ry)}
${drawSpecular("bash", cx - rx * 0.42, cy - ry * 0.48, rx * 0.24, ry * 0.18)}
${drawCheeks(cx - rx * 0.55, cx + rx * 0.55, cy + 6, 6.5)}
${mouth}
<g class="bash-stalk-l" style="transform-origin:${cx - 8}px ${shape.stalkBaseY}px">${drawStalk(cx - 8, eyeLeftX)}${drawEye(eyeLeftX)}</g>
<g class="bash-stalk-r" style="transform-origin:${cx + 8}px ${shape.stalkBaseY}px">${drawStalk(cx + 8, eyeRightX)}${drawEye(eyeRightX)}</g>
${brows}
${claws}
</g>
${effects}`
}

const BASH: EvolutionProposal = {
  id: "bash",
  css: `
.bash-stalk-l,.bash-stalk-r{transform-box:view-box;animation:bash-stalk 3.1s ease-in-out infinite}
.bash-stalk-r{animation-delay:-.45s}
@keyframes bash-stalk{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
.bash-claw-l,.bash-claw-r{transform-box:view-box;animation:bash-snip 4.4s ease-in-out infinite}
.bash-claw-r{animation-delay:-2.2s}
@keyframes bash-snip{0%,80%,100%{transform:rotate(0)}84%{transform:rotate(-7deg)}88%{transform:rotate(0)}92%{transform:rotate(-7deg)}96%{transform:rotate(0)}}
.bash-cursor{animation:bash-cursor 1.06s steps(1) infinite}
@keyframes bash-cursor{0%,55%{opacity:1}56%,100%{opacity:0}}
.bash-led{animation:bash-led 2.3s steps(1) infinite}
@keyframes bash-led{0%,62%{opacity:1}64%,72%{opacity:.25}74%,100%{opacity:1}}
.cp--celebrate .bash-claw-l,.cp--celebrate .bash-claw-r{animation:bash-cheer .8s ease-in-out infinite}
@keyframes bash-cheer{0%,100%{transform:rotate(0)}50%{transform:rotate(-10deg)}}
.cp--celebrate .bash-cursor{animation-duration:.4s}
.cp--think .bash-claw-r{animation:none}
.cp--think .bash-stalk-l,.cp--think .bash-stalk-r{animation-duration:5s}
`,
  defs: `${buildLightFilters("bash")}
<radialGradient id="bash-body" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${BASH_COLOR.highlight}"/><stop offset=".35" stop-color="${BASH_COLOR.light}"/><stop offset=".7" stop-color="${BASH_COLOR.mid}"/><stop offset="1" stop-color="${BASH_COLOR.deep}"/></radialGradient>
<linearGradient id="bash-stalk" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${BASH_COLOR.deep}"/><stop offset="1" stop-color="${BASH_COLOR.mid}"/></linearGradient>
<radialGradient id="bash-eye" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".7" stop-color="${COLOR.white}"/><stop offset="1" stop-color="#d4d6fa"/></radialGradient>
<linearGradient id="bash-skirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a5d78"/><stop offset=".5" stop-color="${COLOR.lineStrong}"/><stop offset="1" stop-color="${COLOR.overlay}"/></linearGradient>
<linearGradient id="bash-cap-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a5d78"/><stop offset=".55" stop-color="${COLOR.lineStrong}"/><stop offset="1" stop-color="${COLOR.overlay}"/></linearGradient>
<radialGradient id="bash-cap-dish" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="${COLOR.lineStrong}"/><stop offset="1" stop-color="${COLOR.overlay}"/></radialGradient>
<linearGradient id="bash-box-top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c7f99"/><stop offset="1" stop-color="#5a5d78"/></linearGradient>
<radialGradient id="bash-screen" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#1c2412"/><stop offset="1" stop-color="${COLOR.canvas}"/></radialGradient>
<linearGradient id="bash-unit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.overlay}"/><stop offset="1" stop-color="${COLOR.surface}"/></linearGradient>`,
  drawBody: drawBashBody,
  exportedStages: [1, 2, 3],
  label: "バッシュ",
}

const BRACE_COLOR = {
  belly: "#effff9",
  bellyShade: "#bdeee3",
  darkest: "#0b4f48",
  deep: COLOR.correctDeep,
  highlight: "#e6fffa",
  light: "#a8f0e2",
  mid: COLOR.correct,
} as const

/**
 * 波かっこの角を、真ん中の尖りが outward（左は -1、右は 1）を向くように、(x, top) から描く。暗い色を右下へずらして重ね、角の厚みを出す
 */
const drawBraceHorn = (x: number, top: number, outward: -1 | 1): string => {
  const d = `M${x} ${top}C${x + outward * 10} ${top} ${x + outward * 10} ${top + 6} ${x + outward * 10} ${top + 12}V${top + 15}C${x + outward * 10} ${top + 19} ${x + outward * 14} ${top + 21} ${x + outward * 18} ${top + 21}C${x + outward * 14} ${top + 21} ${x + outward * 10} ${top + 23} ${x + outward * 10} ${top + 27}V${top + 32}C${x + outward * 10} ${top + 38} ${x + outward * 10} ${top + 44} ${x} ${top + 44}`
  return `<path d="${d}" transform="translate(2.5 2.5)" fill="none" stroke="${COLOR.shade}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="url(#brace-horn)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" transform="translate(-1.2 -1.2)" fill="none" stroke="#f4ffc4" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`
}

/**
 * 波かっこの角の子竜。コンパイラの本の表紙の竜から。しっぽの先はセミコロンで、小さな翼がはためく
 */
const drawBraceBody = (_stage: EvolutionStage, pose: EvolutionPose): string => {
  const eyes = pose === "celebrate"
    ? drawHappyEye(96, 102, 22, BRACE_COLOR.darkest) + drawHappyEye(144, 102, 22, BRACE_COLOR.darkest)
    : [96, 144].map(eyeX => drawRoundEye({ cx: eyeX, cy: 102, pupil: BRACE_COLOR.darkest, rx: 14, ry: 16, white: "brace-eye", ...(pose === "think" ? { dx: 3.5, dy: -5 } : {}) })).join("")
  const mouth = {
    celebrate: drawOpenMouth(120, 134, 22, BRACE_COLOR.darkest),
    idle: `<path d="M108 136Q120 144 132 136" fill="none" stroke="${BRACE_COLOR.darkest}" stroke-width="3" stroke-linecap="round"/><path d="M125 139.5L127.5 145L130 138.5Z" fill="${COLOR.white}"/>`,
    think: `<path d="M114 140L128 138" fill="none" stroke="${BRACE_COLOR.darkest}" stroke-width="3" stroke-linecap="round"/>`,
  }[pose]
  const arms = {
    celebrate: "<ellipse cx=\"80\" cy=\"152\" rx=\"8\" ry=\"13\" fill=\"url(#brace-body)\" transform=\"rotate(35 80 152)\"/><ellipse cx=\"160\" cy=\"152\" rx=\"8\" ry=\"13\" fill=\"url(#brace-body)\" transform=\"rotate(-35 160 152)\"/>",
    idle: "<ellipse cx=\"88\" cy=\"182\" rx=\"8\" ry=\"12\" fill=\"url(#brace-body)\" transform=\"rotate(20 88 182)\"/><ellipse cx=\"152\" cy=\"182\" rx=\"8\" ry=\"12\" fill=\"url(#brace-body)\" transform=\"rotate(-20 152 182)\"/>",
    think: "<ellipse cx=\"88\" cy=\"182\" rx=\"8\" ry=\"12\" fill=\"url(#brace-body)\" transform=\"rotate(20 88 182)\"/><ellipse cx=\"142\" cy=\"150\" rx=\"8\" ry=\"12\" fill=\"url(#brace-body)\" transform=\"rotate(-60 142 150)\"/>",
  }[pose]
  const wingSpread = pose === "celebrate" ? 14 : 0
  const effects = {
    celebrate: drawCelebrateEffects(),
    idle: "",
    think: drawThinkBubble(166, 8),
  }[pose]

  return `${drawSoftShadow("brace", 50)}
<g class="cp-body">
<g class="brace-tail"><path d="M140 196C170 204 194 196 198 176C199 170 194 168 191 173C186 188 168 192 144 186Z" fill="url(#brace-body)"/><path d="M196 172L206 152L190 166Z" fill="${COLOR.primary}"/><circle cx="208" cy="140" r="4.5" fill="${COLOR.primary}"/></g>
<g class="brace-wing-l"><path d="M92 160C${74 - wingSpread} ${150 - wingSpread} ${64 - wingSpread} ${132 - wingSpread} ${72 - wingSpread} ${122 - wingSpread}C78 136 88 140 100 146Z" fill="url(#brace-wing)"/><path d="M95 152L${78 - wingSpread} ${134 - wingSpread}" stroke="${COLOR.deep}" stroke-width="1.6" stroke-linecap="round"/></g>
<g class="brace-wing-r"><path d="M148 160C${166 + wingSpread} ${150 - wingSpread} ${176 + wingSpread} ${132 - wingSpread} ${168 + wingSpread} ${122 - wingSpread}C162 136 152 140 140 146Z" fill="url(#brace-wing)"/><path d="M145 152L${162 + wingSpread} ${134 - wingSpread}" stroke="${COLOR.deep}" stroke-width="1.6" stroke-linecap="round"/></g>
<g fill="${BRACE_COLOR.deep}"><ellipse cx="104" cy="205" rx="13" ry="7"/><ellipse cx="136" cy="205" rx="13" ry="7"/></g>
<g fill="${BRACE_COLOR.light}"><circle cx="98" cy="207" r="2"/><circle cx="104" cy="208" r="2"/><circle cx="110" cy="207" r="2"/><circle cx="130" cy="207" r="2"/><circle cx="136" cy="208" r="2"/><circle cx="142" cy="207" r="2"/></g>
<ellipse cx="120" cy="178" rx="36" ry="30" fill="url(#brace-body)"/>
<ellipse cx="120" cy="184" rx="23" ry="20" fill="url(#brace-belly)"/>
<g fill="none" stroke="${BRACE_COLOR.bellyShade}" stroke-width="1.8" stroke-linecap="round"><path d="M104 178Q120 182 136 178"/><path d="M103 188Q120 192 137 188"/><path d="M107 197Q120 200 133 197"/></g>
${drawRimLight("brace", 120, 178, 36, 30)}
${drawBraceHorn(84, 36, -1)}${drawBraceHorn(156, 36, 1)}
<ellipse cx="120" cy="150" rx="40" ry="8" fill="${BRACE_COLOR.darkest}" opacity=".5" filter="url(#brace-soft)"/>
<ellipse cx="120" cy="108" rx="58" ry="50" fill="url(#brace-body)"/>
${drawRimLight("brace", 120, 108, 58, 50)}
${drawSpecular("brace", 94, 74, 18, 9)}
<ellipse cx="120" cy="129" rx="30" ry="18" fill="url(#brace-muzzle)"/>
<g fill="${BRACE_COLOR.darkest}"><ellipse cx="112" cy="124" rx="2.6" ry="2"/><ellipse cx="128" cy="124" rx="2.6" ry="2"/></g>
${drawCheeks(78, 162, 124, 8)}
${eyes}
${mouth}
${arms}
</g>
${effects}`
}

const BRACE: EvolutionProposal = {
  id: "brace",
  css: `
.brace-tail{transform-box:view-box;transform-origin:142px 192px;animation:brace-tail 2.7s ease-in-out infinite}
@keyframes brace-tail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
.brace-wing-l,.brace-wing-r{transform-box:fill-box;animation:brace-flap 1.9s ease-in-out infinite}
.brace-wing-l{transform-origin:100% 100%}
.brace-wing-r{transform-origin:0 100%;animation-delay:-.2s}
@keyframes brace-flap{0%,100%{transform:rotate(0)}50%{transform:rotate(-8deg)}}
.brace-wing-r{animation-name:brace-flap-r}
@keyframes brace-flap-r{0%,100%{transform:rotate(0)}50%{transform:rotate(8deg)}}
.cp--celebrate .brace-tail{animation-duration:.5s}
.cp--celebrate .brace-wing-l,.cp--celebrate .brace-wing-r{animation-duration:.3s}
`,
  defs: `${buildLightFilters("brace")}
<radialGradient id="brace-body" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${BRACE_COLOR.highlight}"/><stop offset=".35" stop-color="${BRACE_COLOR.light}"/><stop offset=".7" stop-color="${BRACE_COLOR.mid}"/><stop offset="1" stop-color="${BRACE_COLOR.deep}"/></radialGradient>
<radialGradient id="brace-belly" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".6" stop-color="${BRACE_COLOR.belly}"/><stop offset="1" stop-color="${BRACE_COLOR.bellyShade}"/></radialGradient>
<radialGradient id="brace-muzzle" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".55" stop-color="${BRACE_COLOR.highlight}"/><stop offset="1" stop-color="${BRACE_COLOR.light}"/></radialGradient>
<radialGradient id="brace-eye" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".7" stop-color="${COLOR.white}"/><stop offset="1" stop-color="#cfeee8"/></radialGradient>
<linearGradient id="brace-horn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLOR.bright}"/><stop offset="1" stop-color="${COLOR.primary}"/></linearGradient>
<linearGradient id="brace-wing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLOR.bright}"/><stop offset="1" stop-color="${COLOR.deep}"/></linearGradient>`,
  drawBody: drawBraceBody,
  exportedStages: [1],
  label: "ブレイス",
}

const BIT_COLOR = {
  darkest: "#0d2a44",
  deep: "#1f6f9c",
  highlight: "#e1f5ff",
  light: "#9fdcfb",
  mid: COLOR.levelEasy,
  shade: "#3896c9",
} as const

/**
 * 角の丸い立方体を、正面の左上 (x, y) から一辺 size・角の丸み radius・奥行き depth で描く。
 * 正面の面を奥へ少しずつずらして重ね、上と右の厚みの面を作る
 */
const drawRoundedCube = ({ depth, id, radius, size, x, y }: { depth: number, id: string, radius: number, size: number, x: number, y: number }): string => {
  const layerCount = Math.max(4, Math.round(depth / 2))
  const layers = Array.from({ length: layerCount }, (_, index) => {
    const offset = depth * (1 - index / layerCount)
    return `<rect x="${x + offset}" y="${y - offset}" width="${size}" height="${size}" rx="${radius}" fill="url(#${id}-side)"/>`
  }).join("")
  return `${layers}<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" fill="url(#${id}-front)"/>`
    + `<path d="M${x + radius} ${y + 1.5}H${x + size - radius}" stroke="${COLOR.white}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`
}

/**
 * データの 1 ビットの粒の子。角の丸い立方体の体に、0 と 1 で点滅するアンテナの粒を立てる
 */
const drawBitBody = (_stage: EvolutionStage, pose: EvolutionPose): string => {
  const eyes = pose === "celebrate"
    ? drawHappyEye(104, 146, 20, BIT_COLOR.darkest) + drawHappyEye(136, 146, 20, BIT_COLOR.darkest)
    : [104, 136].map(eyeX => drawRoundEye({ cx: eyeX, cy: 146, pupil: BIT_COLOR.darkest, rx: 11, ry: 13, white: "bit-eye", ...(pose === "think" ? { dx: 3, dy: -4 } : {}) })).join("")
  const mouth = {
    celebrate: drawOpenMouth(120, 166, 18, BIT_COLOR.darkest),
    idle: `<path d="M112 168Q120 174 128 168" fill="none" stroke="${BIT_COLOR.darkest}" stroke-width="3" stroke-linecap="round"/>`,
    think: `<path d="M116 171L127 169" fill="none" stroke="${BIT_COLOR.darkest}" stroke-width="3" stroke-linecap="round"/>`,
  }[pose]
  const arms = {
    celebrate: "<rect x=\"62\" y=\"114\" width=\"13\" height=\"24\" rx=\"6.5\" fill=\"url(#bit-front)\" transform=\"rotate(-25 68 126)\"/><rect x=\"172\" y=\"104\" width=\"13\" height=\"24\" rx=\"6.5\" fill=\"url(#bit-side)\" transform=\"rotate(25 178 116)\"/>",
    idle: "<rect x=\"66\" y=\"150\" width=\"13\" height=\"22\" rx=\"6.5\" fill=\"url(#bit-front)\"/><rect x=\"176\" y=\"140\" width=\"13\" height=\"22\" rx=\"6.5\" fill=\"url(#bit-side)\"/>",
    think: "<rect x=\"66\" y=\"150\" width=\"13\" height=\"22\" rx=\"6.5\" fill=\"url(#bit-front)\"/><rect x=\"132\" y=\"164\" width=\"13\" height=\"22\" rx=\"6.5\" fill=\"url(#bit-front)\" transform=\"rotate(-55 138 175)\"/>",
  }[pose]
  const effects = {
    celebrate: drawCelebrateEffects(),
    idle: "",
    think: drawThinkBubble(166, 10),
  }[pose]

  return `${drawSoftShadow("bit", 50)}
<g class="cp-body">
<g fill="${BIT_COLOR.deep}"><rect x="94" y="192" width="20" height="16" rx="7"/><rect x="128" y="192" width="20" height="16" rx="7"/></g>
<g class="bit-float">
<path d="M130 98L134 74" stroke="${BIT_COLOR.deep}" stroke-width="3.5" stroke-linecap="round"/>
<g class="bit-led" filter="url(#bit-glow)">${drawRoundedCube({ depth: 5, id: "bit-led", radius: 3, size: 13, x: 128, y: 62 })}</g>
${drawRoundedCube({ depth: 16, id: "bit", radius: 22, size: 86, x: 77, y: 108 })}
${drawSpecular("bit", 96, 124, 12, 6)}
${drawRimLight("bit", 120, 151, 43, 43)}
${drawCheeks(92, 148, 164, 7)}
${eyes}
${mouth}
${arms}
</g>
</g>
${effects}`
}

const BIT: EvolutionProposal = {
  id: "bit",
  css: `
.bit-float{animation:bit-float 2.6s ease-in-out infinite}
@keyframes bit-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.bit-led{animation:bit-led 1.8s steps(1) infinite}
@keyframes bit-led{0%,48%{opacity:1}50%,64%{opacity:.3}66%,100%{opacity:1}}
.cp--celebrate .bit-led{animation-duration:.45s}
.cp--think .bit-led{animation-duration:.7s}
`,
  defs: `${buildLightFilters("bit")}
<linearGradient id="bit-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BIT_COLOR.light}"/><stop offset=".45" stop-color="${BIT_COLOR.shade}"/><stop offset="1" stop-color="${BIT_COLOR.deep}"/></linearGradient>
<radialGradient id="bit-front" cx=".32" cy=".25" r=".95"><stop offset="0" stop-color="${BIT_COLOR.highlight}"/><stop offset=".4" stop-color="${BIT_COLOR.mid}"/><stop offset="1" stop-color="${BIT_COLOR.shade}"/></radialGradient>
<radialGradient id="bit-eye" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="${COLOR.white}"/><stop offset=".7" stop-color="${COLOR.white}"/><stop offset="1" stop-color="#cfe8f7"/></radialGradient>
<linearGradient id="bit-led-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLOR.primary}"/><stop offset="1" stop-color="${COLOR.shade}"/></linearGradient>
<radialGradient id="bit-led-front" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fbffe6"/><stop offset=".5" stop-color="${COLOR.bright}"/><stop offset="1" stop-color="${COLOR.primary}"/></radialGradient>`,
  drawBody: drawBitBody,
  exportedStages: [1],
  label: "ビット",
}

/**
 * 案の段階 stage・ポーズ pose の SVG の文字列を作る。isMotion なら動きの CSS を埋め込んだ動く版、でなければ静止画にする
 */
const buildEvolutionSvg = (proposal: EvolutionProposal, stage: EvolutionStage, pose: EvolutionPose, isMotion: boolean): string => buildCharacterSvg({
  body: proposal.drawBody(stage, pose),
  css: proposal.css,
  defs: proposal.defs,
  id: `${proposal.id}-s${stage}-${pose}`,
  isMotion,
  pose,
  title: `${proposal.label}・段階 ${stage}（${POSE_LABELS[pose]}）`,
})

/**
 * 案の段階 stage・ポーズ pose の静止画と動く版を、案のフォルダに書き出す
 */
const writeEvolutionPose = (proposal: EvolutionProposal, stage: EvolutionStage, pose: EvolutionPose): void => {
  const dir = resolve(PROPOSAL_DIR, proposal.id)
  mkdirSync(dir, { recursive: true })
  writeFileSync(resolve(dir, `${proposal.id}-s${stage}-${pose}.svg`), buildEvolutionSvg(proposal, stage, pose, false))
  writeFileSync(resolve(dir, `${proposal.id}-s${stage}-${pose}-motion.svg`), buildEvolutionSvg(proposal, stage, pose, true))
}

for (const proposal of [BASH, BRACE, BIT]) {
  for (const pose of POSES) writeEvolutionPose(proposal, 1, pose)
  for (const stage of proposal.exportedStages.filter(exportedStage => exportedStage !== 1)) writeEvolutionPose(proposal, stage, "idle")
}
