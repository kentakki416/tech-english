import { type CSSProperties, type Ref, useId } from "react"

import { defineClassNames } from "@/libs/class-names"

export type FireflyCageState = "closed" | "open" | "opening"

export const FIREFLY_CAGE_OPEN_MS = 1200

/**
 * 幅 ÷ 高さ（viewBox 120 × 150）
 */
export const FIREFLY_CAGE_ASPECT = 120 / 150

/**
 * 台の底（viewBox の y = 140）の、高さに対する割合
 */
export const FIREFLY_CAGE_BASE_RATIO = 140 / 150

/**
 * 籠の口（屋根の縁、viewBox の y = 66）の、高さに対する割合
 */
export const FIREFLY_CAGE_MOUTH_RATIO = 66 / 150

/**
 * openDeg：開き切ったときに、下の端（originX, 128）を支点に回す角度
 */
type CageBar = { d: string, openDeg: number, originX: number }

const BACK_BARS: CageBar[] = [
  { d: "M42.3 128 C37.6 108 37.6 82 44.7 66", openDeg: -20.1, originX: 42.3 },
  { d: "M54 128 C52.4 108 52.4 82 54.8 66", openDeg: -6.8, originX: 54 },
  { d: "M66 128 C67.6 108 67.6 82 65.2 66", openDeg: 6.8, originX: 66 },
  { d: "M77.7 128 C82.4 108 82.4 82 75.3 66", openDeg: 20.1, originX: 77.7 },
]

const FRONT_BARS: CageBar[] = [
  { d: "M30 128 C22 108 22 82 34 66", openDeg: -34, originX: 30 },
  { d: "M35.7 128 C29.2 108 29.2 82 38.9 66", openDeg: -27.5, originX: 35.7 },
  { d: "M50.7 128 C48.2 108 48.2 82 51.9 66", openDeg: -10.5, originX: 50.7 },
  { d: "M69.3 128 C71.8 108 71.8 82 68.1 66", openDeg: 10.5, originX: 69.3 },
  { d: "M84.3 128 C90.8 108 90.8 82 81.1 66", openDeg: 27.5, originX: 84.3 },
  { d: "M90 128 C98 108 98 82 86 66", openDeg: 34, originX: 90 },
]

const STATE_CLASS: Record<FireflyCageState, string> = defineClassNames({
  closed: "",
  open: "is-open",
  opening: "is-opening",
})

/**
 * 籠の骨 1 本の style を作る。開き切ったときの角度を CSS 変数 --open に入れ、下の端（originX, 128）を回す支点にする
 */
const buildBarStyle = (bar: CageBar): CSSProperties =>
  ({ "--open": `${bar.openDeg}deg`, transformOrigin: `${bar.originX}px 128px` }) as CSSProperties

/**
 * 絵の色も globals.css に集めるため、色の値は .firefly-cage に --cage-* として置き、ここには名前だけを並べる
 */
type CageColor =
  | "indigo-400"
  | "indigo-500"
  | "indigo-700"
  | "indigo-800"
  | "indigo-900"
  | "lavender-100"
  | "lavender-300"
  | "lavender-500"
  | "light-50"
  | "light-100"
  | "light-300"
  | "light-500"
  | "light-800"
  | "light-900"
  | "white"

/**
 * 籠の色の名前から、CSS 変数 --cage-{名前} を読む var() を作る
 */
const buildCageColor = (name: CageColor): string => `var(--cage-${name})`

/**
 * 籠の SVG の中の id に付ける頭の文字列を、useId の値から英数字・_・- 以外を除いて作る
 */
const buildSvgIdPrefix = (reactId: string): string =>
  /**
   * useId の値の形は React の版で変わることがあるので、id と url(#…) に使える文字だけを残す
   */
  `cage${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`

/**
 * 蛍籠（ユニットを終えたときに開く報酬の箱）を、ページに直接置く SVG で描く。state のクラスに合わせて globals.css の CSS が籠を開き、
 * 時計は持たないので opening から open へは自分では進めない
 */
export function FireflyCage({
  className = "",
  ref,
  state,
}: {
  className?: string
  ref?: Ref<SVGSVGElement>
  state: FireflyCageState
}) {
  const svgIdPrefix = buildSvgIdPrefix(useId())
  /**
   * 籠の SVG の中の id を、この籠に固有の頭を付けて作る
   */
  const buildId = (name: string): string => `${svgIdPrefix}-${name}`
  /**
   * 籠の SVG の中の id を指す url(#…) を作る
   */
  const buildUrl = (name: string): string => `url(#${buildId(name)})`

  return (
    <svg
      ref={ref}
      aria-hidden
      className={`firefly-cage ${STATE_CLASS[state]} ${className}`}
      data-firefly-cage=""
      overflow="visible"
      viewBox="0 0 120 150"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={buildId("base")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: buildCageColor("indigo-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("indigo-900") }} />
        </linearGradient>
        <linearGradient id={buildId("bar")} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: buildCageColor("lavender-100") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("lavender-500") }} />
        </linearGradient>
        <radialGradient cx="0.36" cy="0.3" id={buildId("roof")} r="0.9">
          <stop offset="0" style={{ stopColor: buildCageColor("lavender-100") }} />
          <stop offset="0.5" style={{ stopColor: buildCageColor("lavender-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("indigo-700") }} />
        </radialGradient>
        <radialGradient cx="0.38" cy="0.32" id={buildId("ball")} r="0.72">
          <stop offset="0" style={{ stopColor: buildCageColor("light-50") }} />
          <stop offset="0.32" style={{ stopColor: buildCageColor("light-300") }} />
          <stop offset="0.74" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("light-800") }} />
        </radialGradient>
        <radialGradient id={buildId("halo")}>
          <stop offset="0" stopOpacity="0.6" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="0.5" stopOpacity="0.18" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" stopOpacity="0" style={{ stopColor: buildCageColor("light-500") }} />
        </radialGradient>
        <linearGradient id={buildId("column")} x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopOpacity="0.7" style={{ stopColor: buildCageColor("light-300") }} />
          <stop offset="0.6" stopOpacity="0.25" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" stopOpacity="0" style={{ stopColor: buildCageColor("light-500") }} />
        </linearGradient>
        <filter height="200%" id={buildId("blur")} width="200%" x="-50%" y="-50%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <g className="cage-whole">
        <path className="cage-column" d="M48 100 L72 100 L88 -50 L32 -50 Z" fill={buildUrl("column")} />
        <g>
          <ellipse cx="60" cy="133" fill={buildUrl("base")} rx="40" ry="9" />
          <ellipse cx="60" cy="129" rx="37" ry="7" style={{ fill: buildCageColor("indigo-400") }} />
          <ellipse cx="60" cy="129" fill="none" rx="37" ry="7" strokeOpacity="0.7" strokeWidth="1.5" style={{ stroke: buildCageColor("lavender-300") }} />
        </g>
        <g>
          {BACK_BARS.map(bar => (
            <path
              key={bar.d}
              className="cage-bar"
              d={bar.d}
              fill="none"
              opacity="0.85"
              strokeLinecap="round"
              strokeWidth="2.6"
              style={{ ...buildBarStyle(bar), stroke: buildCageColor("indigo-500") }}
            />
          ))}
        </g>
        <path className="cage-glass" d="M31 127 C21 106 21 84 34 67 L86 67 C99 84 99 106 89 127 Z" opacity="0.07" style={{ fill: buildCageColor("white") }} />
        <g className="cage-light">
          <circle cx="60" cy="100" fill={buildUrl("halo")} r="26" />
          {/**
            * 縁が無いと、完了した黄緑のマスの上で開いた籠を残したときに、光の玉がマスの色に溶ける（ルミの明かりと同じ縁）
            */}
          <circle cx="60" cy="100" fill={buildUrl("ball")} r="11" strokeOpacity="0.6" strokeWidth="2.2" style={{ stroke: buildCageColor("light-900") }} />
          <circle cx="47" cy="90" r="1.8" style={{ fill: buildCageColor("light-100") }} />
          <circle cx="73" cy="110" r="1.5" style={{ fill: buildCageColor("light-100") }} />
        </g>
        <g>
          {FRONT_BARS.map(bar => (
            <path
              key={bar.d}
              className="cage-bar"
              d={bar.d}
              fill="none"
              stroke={buildUrl("bar")}
              strokeLinecap="round"
              strokeWidth="3.4"
              style={buildBarStyle(bar)}
            />
          ))}
        </g>
        <path className="cage-glass-shine" d="M33 112 C29 98 30 86 36 76" fill="none" strokeLinecap="round" strokeOpacity="0.35" strokeWidth="2" style={{ stroke: buildCageColor("white") }} />
        <g className="cage-roof">
          <ellipse cx="60" cy="66" fill="none" rx="27" ry="5" strokeWidth="3" style={{ stroke: buildCageColor("lavender-300") }} />
          <path d="M27 66 Q27 44 60 38 Q93 44 93 66 Q60 74 27 66 Z" fill={buildUrl("roof")} />
          <path d="M27 66 Q60 74 93 66" fill="none" strokeOpacity="0.6" strokeWidth="2" style={{ stroke: buildCageColor("indigo-800") }} />
          <path d="M38 52 Q46 44 58 42" fill="none" strokeLinecap="round" strokeOpacity="0.5" strokeWidth="2.5" style={{ stroke: buildCageColor("white") }} />
          <circle cx="60" cy="29" fill="none" r="6.5" strokeWidth="3.5" style={{ stroke: buildCageColor("lavender-500") }} />
          <circle cx="60" cy="38" filter={buildUrl("blur")} opacity="0.5" r="6" style={{ fill: buildCageColor("light-500") }} />
          <circle cx="60" cy="38" r="3.2" style={{ fill: buildCageColor("light-300") }} />
        </g>
      </g>
    </svg>
  )
}
