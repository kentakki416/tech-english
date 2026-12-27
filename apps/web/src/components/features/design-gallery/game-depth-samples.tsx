"use client"

import { type ReactNode, useState } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { convertProgressToPercent } from "@/components/ui/progress-percent"
import { defineClassNames } from "@/libs/class-names"

import type { EffectSample } from "./effect-samples"

type RaisedSize = "lg" | "md" | "sm"

type RaisedVariant = "primary" | "secondary"

/**
 * 立体の押せる物の形。厚みの分だけ下に余白を取り、押して沈んでも周りを動かさない
 */
const RAISED_SHAPE_CLASS = defineClassNames("relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none mb-(--depth)")

/**
 * 押すときは 80ms で沈み、離すと少し行き過ぎてはねて戻る（transition は行き先の状態の値が使われるので、戻りの時間と曲線を地の状態に書く）。
 * 動きを減らす設定では沈むのを動きにせず、押した瞬間に切り替える
 */
const RAISED_REST_CLASS = defineClassNames("cursor-pointer shadow-raised transition-[translate,box-shadow] duration-[180ms] ease-back active:translate-y-(--depth) active:shadow-raised-pressed active:duration-[80ms] active:ease-out focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none")

const RAISED_PRESSED_CLASS = defineClassNames("translate-y-(--depth) shadow-raised-pressed")

/**
 * sm は見た目が 34px なので、透明な広がり（before）で押せる範囲を上下 5px ずつ足して 44px にする
 */
const RAISED_SIZE_CLASS: Record<RaisedSize, string> = defineClassNames({
  lg: "h-[54px] rounded-control px-7 text-[17px] [--depth:6px]",
  md: "h-11 rounded-control px-5 text-[15px] [--depth:5px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--depth:4px] before:absolute before:inset-x-0 before:inset-y-[-5px]",
})

/**
 * 面は地の色に白の縦のグラデーションを重ね、上ほど明るくする。色を替えても同じ重ね方で光の向きがそろう
 */
const FACE_LIGHT_CLASS = defineClassNames("bg-linear-to-b from-white/30 to-white/0 to-60%")

const FACE_LIGHT_SOFT_CLASS = defineClassNames("bg-linear-to-b from-white/[0.07] to-white/0 to-60%")

const RAISED_VARIANT_CLASS: Record<RaisedVariant, string> = defineClassNames({
  primary: `${FACE_LIGHT_CLASS} bg-primary text-on-primary [--rim:rgb(255_255_255/0.6)] [--wall:var(--color-primary-deep)] hover:bg-primary-bright`,
  secondary: `${FACE_LIGHT_SOFT_CLASS} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--rim:rgb(255_255_255/0.1)] [--wall:var(--color-line-strong)] hover:bg-overlay`,
})

/**
 * 立体の札の面。上の縁の光と下の暗い厚みで、地から浮いた板に見せる
 */
const SLAB_CLASS = defineClassNames(`rounded-card border border-line bg-surface p-5 shadow-slab ${FACE_LIGHT_SOFT_CLASS}`)

/**
 * 見本の立体のボタンを size・variant の見た目で描き、押すと onClick を呼ぶ。押すと沈み、離すとはねて戻る
 */
function RaisedButton({ children, isBlock = false, size = "md", variant = "primary", onClick }: { children: ReactNode, isBlock?: boolean, size?: RaisedSize, variant?: RaisedVariant, onClick?: () => void }) {
  return (
    <button className={`${RAISED_SHAPE_CLASS} ${RAISED_REST_CLASS} focus-visible:outline-offset-3 ${RAISED_SIZE_CLASS[size]} ${RAISED_VARIANT_CLASS[variant]} ${isBlock ? "w-full" : ""}`} type="button" onClick={onClick}>
      {children}
    </button>
  )
}

/**
 * 押した状態の見本。押せないので、ボタンにせず形だけを出す
 */
function PressedRaisedPreview({ children, variant }: { children: ReactNode, variant: RaisedVariant }) {
  return <span className={`${RAISED_SHAPE_CLASS} ${RAISED_PRESSED_CLASS} ${RAISED_SIZE_CLASS.md} ${RAISED_VARIANT_CLASS[variant]}`}>{children}</span>
}

/**
 * 見本の名前（label）を、見本の部品（children）の下に小さく添えて出す。isSpaced なら、足元の影の分だけ名前を離す
 */
function LabeledPreview({ children, isSpaced = false, label }: { children: ReactNode, isSpaced?: boolean, label: string }) {
  return (
    <figure className={`grid justify-items-center ${isSpaced ? "gap-5" : "gap-2"}`}>
      {children}
      <figcaption className="text-xs text-fg-muted">{label}</figcaption>
    </figure>
  )
}

/**
 * 立体のボタンの主・副と、それぞれの押した状態を並べる
 */
function RaisedButtonSamples() {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
      <LabeledPreview label="主（lg）"><RaisedButton size="lg">始める</RaisedButton></LabeledPreview>
      <LabeledPreview label="主"><RaisedButton>答える</RaisedButton></LabeledPreview>
      <LabeledPreview label="副"><RaisedButton variant="secondary">文法ガイド</RaisedButton></LabeledPreview>
      <LabeledPreview label="主を押した状態"><PressedRaisedPreview variant="primary">答える</PressedRaisedPreview></LabeledPreview>
      <LabeledPreview label="副を押した状態"><PressedRaisedPreview variant="secondary">文法ガイド</PressedRaisedPreview></LabeledPreview>
    </div>
  )
}

/**
 * 立体の札の見本。ホームの「次の 1 マス」のカードを札にした形で、中に立体の主ボタンを置く
 */
function SlabCardSample() {
  return (
    <div className={`${SLAB_CLASS} max-w-sm`}>
      <p className="text-xs font-bold tracking-[0.08em] text-select">1 / 5 マス目</p>
      <p className="mt-1 text-base font-bold text-fg">最初のマスから始めましょう</p>
      <p className="mt-1 text-sm text-fg-muted">主語と動詞を先に探す（約 9 分）</p>
      <div className="mt-4">
        <RaisedButton isBlock size="lg">始める</RaisedButton>
      </div>
    </div>
  )
}

type TileSampleState = "completed" | "current" | "locked"

/**
 * マスの形。壁（厚み）は 12px。足元の楕円（after）は床に落ちる影で、マスが床に立って見える。押してマスが沈んでも、床の影は床に残す
 * （影はマスと同じ時間と曲線で逆向きに動かし、打ち消す）
 */
const TILE_SHAPE_CLASS = defineClassNames("relative grid h-[66px] w-[78px] place-items-center rounded-tile mb-(--depth) [--depth:12px] after:absolute after:inset-x-0 after:bottom-[-26px] after:-z-10 after:h-4 after:rounded-full after:bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] after:transition-[translate] after:duration-[180ms] after:ease-back active:after:-translate-y-(--depth) active:after:duration-[80ms] active:after:ease-out motion-reduce:after:transition-none")

const TILE_STATE_CLASS: Record<TileSampleState, string> = defineClassNames({
  completed: `${FACE_LIGHT_CLASS} bg-primary text-on-primary [--rim:rgb(255_255_255/0.65)] [--wall:var(--color-primary-deep)] before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:shadow-glow-primary`,
  current: `${FACE_LIGHT_SOFT_CLASS} bg-tile-current-top text-primary [--rim:rgb(255_255_255/0.14)] [--wall:var(--color-tile-current-wall)] before:absolute before:inset-[-9px] before:rounded-[30px] before:shadow-[0_0_0_3px_var(--color-primary),0_3px_0_3px_var(--color-primary-deep)]`,
  locked: `${FACE_LIGHT_SOFT_CLASS} bg-tile-locked-top text-fg-faint [--rim:rgb(255_255_255/0.08)] [--wall:var(--color-tile-locked-wall)]`,
})

const TILE_SAMPLES: readonly { icon: ReactNode, label: string, state: TileSampleState }[] = [
  { icon: <PathTileIcon className="-translate-y-0.5" name="grammar" />, label: "今", state: "current" },
  { icon: <PathTileIcon name="check" />, label: "済み", state: "completed" },
  {
    icon: (
      <svg aria-hidden className="size-[26px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
        <rect height="10" rx="2" width="14" x="5" y="11" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
    ),
    label: "鍵",
    state: "locked",
  },
]

/**
 * ボードのマスの 3 つの状態（今・済み・鍵）を並べる。押すと沈み、離すとはねて戻る
 */
function TileSamples() {
  return (
    /**
      * ボードと同じページの地（canvas）に置く。足元の影（-z-10）が地の下に回らないよう、ここで重なりの層を作る
      */
    <div className="isolate flex flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-card bg-canvas px-4 pt-6 pb-4">
      {TILE_SAMPLES.map(tile => (
        <LabeledPreview key={tile.state} isSpaced label={tile.label}>
          <button aria-label={`マスの見本：${tile.label}`} className={`${TILE_SHAPE_CLASS} ${RAISED_REST_CLASS} focus-visible:outline-offset-[6px] ${TILE_STATE_CLASS[tile.state]}`} type="button">
            {tile.icon}
          </button>
        </LabeledPreview>
      ))}
    </div>
  )
}

const PROGRESS_STEP_COUNT = 5

/**
 * 溝は暗く彫り込み、下の縁にだけ細い光を入れて、板に刻んだ溝に見せる
 */
const PROGRESS_TRACK_CLASS = defineClassNames("relative h-5 flex-1 rounded-full bg-canvas shadow-[inset_0_3px_4px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.06)]")

/**
 * 値の棒は、面の光・下の縁の濃い黄緑・上の光の筋（before）で丸い管に見せ、先の端（after）を光らせる
 */
const PROGRESS_FILL_CLASS = defineClassNames(`absolute inset-y-0 left-0 rounded-full bg-primary ${FACE_LIGHT_CLASS} shadow-[inset_0_-3px_0_var(--color-primary-deep),inset_0_1.5px_0_rgb(255_255_255/0.55)] transition-[width] duration-[600ms] ease-out-soft motion-reduce:transition-none before:absolute before:inset-x-2 before:top-[3px] before:h-[3px] before:rounded-full before:bg-shine after:absolute after:top-1/2 after:right-1 after:size-2.5 after:-translate-y-1/2 after:rounded-full after:bg-primary-bright after:shadow-glow-primary-sm`)

/**
 * 進みのバーの右端の札。着くまでは灰色の星、着いたら黄緑に灯る
 */
const PROGRESS_GOAL_CLASS = defineClassNames("relative grid size-10 shrink-0 place-items-center rounded-full mb-(--depth) [--depth:4px] shadow-raised transition-colors duration-[160ms]")

const PROGRESS_GOAL_STATE_CLASS = defineClassNames({
  done: `${FACE_LIGHT_CLASS} bg-primary text-on-primary [--rim:rgb(255_255_255/0.6)] [--wall:var(--color-primary-deep)] before:absolute before:inset-0 before:-z-10 before:rounded-full before:shadow-glow-primary`,
  waiting: `${FACE_LIGHT_SOFT_CLASS} bg-tile-locked-top text-fg-faint [--rim:rgb(255_255_255/0.08)] [--wall:var(--color-tile-locked-wall)]`,
})

/**
 * 進みのバーを 5 マスで 1 マスずつ進める。右端に着くと札が灯り、光の粒が出る
 */
function ProgressSample() {
  const [stepCount, setStepCount] = useState(1)
  const isDone = stepCount === PROGRESS_STEP_COUNT
  const percent = convertProgressToPercent(stepCount / PROGRESS_STEP_COUNT)

  return (
    <div className="grid gap-4">
      <div className="isolate flex items-center gap-3">
        <div aria-label="ユニットの進み" aria-valuemax={100} aria-valuemin={0} aria-valuenow={percent} className={PROGRESS_TRACK_CLASS} role="progressbar">
          {/**
            * 幅が 0 でも先の端の光（after）は溝の左に出るので、0 のときは棒ごと見せない
            */}
          <span className={`${PROGRESS_FILL_CLASS} ${percent === 0 ? "opacity-0" : ""}`} style={{ width: `${percent}%` }} />
        </div>
        <span className={`${PROGRESS_GOAL_CLASS} ${PROGRESS_GOAL_STATE_CLASS[isDone ? "done" : "waiting"]}`}>
          <PathTileIcon className="size-5" name="star" />
          <span className="absolute top-1/2 left-1/2">
            <LightBurst isPlaying={isDone} scale={0.45} />
          </span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <RaisedButton size="sm" variant="secondary" onClick={() => setStepCount(count => (count === PROGRESS_STEP_COUNT ? 0 : count + 1))}>
          {isDone ? "最初から" : "1 マス進める"}
        </RaisedButton>
        <p className="text-sm text-fg-muted tabular-nums">{stepCount} / {PROGRESS_STEP_COUNT}</p>
      </div>
    </div>
  )
}

const BADGE_EDGE_LAYER_COUNT = 8

/**
 * コインの厚みの円の depth 枚目の置き方（奥へ depth px、下へ depth の 0.6 倍 px）を transform の値で返す
 */
const buildBadgeEdgeTransform = (depth: number): string => `translate3d(0, ${depth * 0.6}px, ${-depth}px)`

/**
 * コインの面。黄緑の面に白の光を重ね、縁の内側を濃い黄緑で囲んで浮き彫りに見せる
 */
const BADGE_FACE_CLASS = defineClassNames(`absolute inset-0 grid place-items-center overflow-hidden rounded-full bg-primary ${FACE_LIGHT_CLASS} text-on-primary shadow-[inset_0_0_0_5px_var(--color-primary-deep),inset_0_7px_0_rgb(255_255_255/0.35)] backface-hidden`)

/**
 * 節目のバッジ（連続 7 日）が回りながら出て正面で止まり、光の粒が出て、名前と XP がせり上がる
 */
function BadgeRewardSample() {
  return (
    <div className="grid justify-items-center gap-3 pt-2 pb-1">
      <div className="relative grid size-32 place-items-center perspective-[700px]">
        <span aria-hidden className="absolute -bottom-1 h-3.5 w-24 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] motion-safe:animate-badge-shadow" />
        <div className="relative size-28 transform-3d motion-safe:animate-badge-spin">
          {/**
            * 厚み。濃い黄緑の円を 1px ずつ奥へ重ね、横を向いたときに側面が見えるようにする。奥ほど少し下にずらし、正面で止まったときもボタンの厚みのように下に側面を見せる
            */}
          {Array.from({ length: BADGE_EDGE_LAYER_COUNT }, (_, index) => (
            <span key={index} aria-hidden className="absolute inset-0 rounded-full bg-primary-deep" style={{ transform: buildBadgeEdgeTransform(index + 1) }} />
          ))}
          <span aria-hidden className={BADGE_FACE_CLASS} style={{ transform: `${buildBadgeEdgeTransform(BADGE_EDGE_LAYER_COUNT + 1)} rotateY(180deg)` }}>
            <PathTileIcon className="size-10" name="star" />
          </span>
          <span className={BADGE_FACE_CLASS}>
            <span className="grid justify-items-center leading-none">
              <span className="font-display text-[44px] font-extrabold">7</span>
              <span className="mt-0.5 text-xs font-bold">日</span>
            </span>
            {/**
              * 止まった後に面を 1 回だけ横切る光の帯
              */}
            <span aria-hidden className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-white/35 motion-safe:animate-badge-shine motion-reduce:hidden" />
          </span>
        </div>
        <span className="absolute top-1/2 left-1/2">
          <LightBurst delayMs={760} isPlaying scale={0.7} />
        </span>
      </div>
      <div className="grid justify-items-center gap-1 text-center motion-safe:animate-completion-rise" style={{ animationDelay: "900ms" }}>
        <p className="font-display text-lg font-extrabold text-fg">連続 7 日のバッジ</p>
        <p className="text-sm font-bold text-select">+20 XP</p>
      </div>
    </div>
  )
}

export const GAME_DEPTH_SAMPLES: readonly EffectSample[] = [
  {
    id: "raised-buttons",
    description: "面は上ほど明るく、上の縁に光、下に厚みと床に落ちる影。押すと 80ms で厚みの分だけ沈み、離すと 180ms で少しはねて戻る。厚みは sm 4px・md 5px・lg 6px（今より 1px 厚い）",
    reducedMotionAppearance: "沈む・戻るを動きにせず、押した瞬間に切り替える。面と厚みはそのまま",
    render: () => <RaisedButtonSamples />,
    title: "立体のボタン",
  },
  {
    id: "slab-card",
    description: "押せない札は、上の縁の光と下の 4px の暗い厚みで、地から浮いた板にする。ホームの次の 1 マス・完了の札・ユニットの帯に使う。ふつうの説明のカードは平らのまま",
    reducedMotionAppearance: "動きがないので同じ",
    render: () => <SlabCardSample />,
    title: "立体の札",
  },
  {
    id: "path-tiles",
    description: "キーキャップのマスの壁を 12px にし、面に光、足元に床の影を足す。今のマスの輪にも厚みを付け、済みは黄緑に光る。押すと沈み、離すとはねて戻る",
    reducedMotionAppearance: "沈む・戻るを動きにせず、押した瞬間に切り替える",
    render: () => <TileSamples />,
    title: "ボードのマス（今・済み・鍵）",
  },
  {
    id: "progress-bar",
    description: "溝を彫り込み、値の棒を光の筋のある管にして、先の端を光らせる。右端に着く先の札（星）を置き、着くと灯って光の粒が出る",
    reducedMotionAppearance: "棒は伸びずに切り替わり、光の粒は出ない",
    render: () => <ProgressSample />,
    title: "進みのバー",
  },
  {
    id: "badge-reward",
    description: "連続日数の節目のバッジ。厚みのあるコインが下から 2 回転して出て、少し行き過ぎて正面で止まり、光の帯が面を横切る。760ms で光の粒、900ms で名前と XP がせり上がる（1.8 秒以内）",
    reducedMotionAppearance: "回らずに正面の形で出し、光の帯と光の粒は出さない。名前と XP は最初から出ている",
    render: () => <BadgeRewardSample />,
    title: "報酬：節目のバッジ",
  },
]
