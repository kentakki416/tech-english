/**
 * キャラクターの案の SVG の部品。トークンの色・どの案にも効く動きの CSS・光の粒と吹き出しの絵・SVG の外枠を持つ
 */

/**
 * デザインシステムのトークンの値。img で読む SVG からは CSS の変数を参照できないので、値を写す
 */
export const COLOR = {
  bright: "#e3f887",
  canvas: "#111221",
  control: "#6a6d83",
  correct: "#5addc7",
  correctDeep: "#148d7f",
  deep: "#7d9d28",
  faint: "#8b8da3",
  levelEasy: "#6ac7f5",
  lineStrong: "#44465b",
  muted: "#adb0c3",
  overlay: "#2b2d41",
  primary: "#cbe954",
  raised: "#222336",
  select: "#9ca1f8",
  selectDeep: "#5b5cb7",
  shade: "#516f05",
  surface: "#191a2a",
  white: "#ffffff",
} as const

/**
 * どの案も同じ class の部品を持つので、まばたき・揺れ・喜ぶ・励ます・考え中の動きはこの 1 つにまとめる。
 * まばたき（5.3 秒）と視線（8.2 秒）と揺れ（3.8 秒）の周期をそろえないのは、重なり方が毎回変わって同じ繰り返しに見えないようにするため
 */
export const SHARED_CSS = `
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
 * (x, y) を中心に、半径 r の 4 つの角の光を描く。光は明滅する
 */
export const drawSparkle = (x: number, y: number, r: number): string =>
  `<path class="cp-twinkle" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${COLOR.bright}"/>`

/**
 * 喜ぶときの光の粒と、上へ昇る四角い粒（ビット）
 */
export const drawCelebrateEffects = (): string => `<g>${drawSparkle(38, 70, 9)}${drawSparkle(202, 62, 8)}${drawSparkle(26, 150, 6)}${drawSparkle(214, 140, 7)}</g>
<g fill="${COLOR.primary}"><rect class="cp-bit" x="64" y="92" width="6" height="6"/><rect class="cp-bit" x="170" y="86" width="6" height="6"/><rect class="cp-bit" x="118" y="28" width="5" height="5"/></g>`

/**
 * 考え中・読み込み中の吹き出し。3 つの点が順に光る
 */
export const drawThinkBubble = (x: number, y: number): string => `<g><ellipse cx="${x - 10}" cy="${y + 34}" rx="3.5" ry="3.5" fill="${COLOR.surface}" stroke="${COLOR.primary}" stroke-width="1.5"/>
<rect x="${x}" y="${y}" width="56" height="26" rx="10" fill="${COLOR.surface}" stroke="${COLOR.primary}" stroke-width="2"/>
<circle class="cp-dot" cx="${x + 16}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/><circle class="cp-dot" cx="${x + 28}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/><circle class="cp-dot" cx="${x + 40}" cy="${y + 13}" r="4" fill="${COLOR.primary}"/></g>`

/**
 * キャラクターの絵 1 枚の SVG の文字列を作る。ルートに cp と cp--{pose} の class を付け、isMotion なら動きの CSS（共通の CSS と css）を埋め込む
 */
export const buildCharacterSvg = ({ body, css, defs, id, isMotion, pose, title }: {
  body: string
  css: string
  defs: string
  id: string
  isMotion: boolean
  pose: string
  title: string
}): string => [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" role="img" aria-labelledby="${id}-title" class="cp cp--${pose}">`,
  `<title id="${id}-title">${title}</title>`,
  isMotion ? `<style>${SHARED_CSS}${css}</style>` : "",
  `<defs>${defs}</defs>`,
  body,
  "</svg>",
  "",
].join("\n")
