"use client"

import { type ReactNode, useState } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { DEEP_PRESSABLE_CLASS, FACE_LIGHT_CLASS, PRESSABLE_CLASS, PRESSED_CLASS } from "@/components/ui/pressable-class-name"
import { convertProgressToPercent } from "@/components/ui/progress-percent"
import { defineClassNames } from "@/libs/class-names"

import type { EffectSample } from "./effect-samples"

type PressableSize = "lg" | "md" | "sm"

type PressableVariant = "primary" | "secondary"

const BUTTON_SHAPE_CLASS = defineClassNames("relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none")

/**
 * sm は見た目が 34px なので、透明な広がり（before）で押せる範囲を上下 5px ずつ足して 44px にする
 */
const BUTTON_SIZE_CLASS: Record<PressableSize, string> = defineClassNames({
  lg: "h-[54px] rounded-control px-7 text-[17px] [--depth:6px]",
  md: "h-11 rounded-control px-5 text-[15px] [--depth:5px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--depth:4px] before:absolute before:inset-x-0 before:inset-y-[-5px]",
})

const BUTTON_VARIANT_CLASS: Record<PressableVariant, string> = defineClassNames({
  primary: `${FACE_LIGHT_CLASS.bright} bg-primary text-on-primary [--wall:var(--color-primary-deep)] hover:bg-primary-bright`,
  secondary: `${FACE_LIGHT_CLASS.dark} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--wall:var(--color-line-strong)] hover:bg-overlay`,
})

/**
 * 押せない札。面は平らにし、枠と同じ色の厚みと遠くへ落ちる影で、地から浮いた板に見せる
 */
const SLAB_CLASS = defineClassNames("rounded-card border border-line bg-surface p-5 shadow-slab")

/**
 * 見本の立体のボタンを size・variant の見た目で描き、押すと onClick を呼ぶ。押すと沈み、離すと少し行き過ぎて戻る
 */
function PressableButton({ children, isBlock = false, size = "md", variant = "primary", onClick }: { children: ReactNode, isBlock?: boolean, size?: PressableSize, variant?: PressableVariant, onClick?: () => void }) {
  return (
    <button className={`${BUTTON_SHAPE_CLASS} ${PRESSABLE_CLASS} focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus ${BUTTON_SIZE_CLASS[size]} ${BUTTON_VARIANT_CLASS[variant]} ${isBlock ? "w-full" : ""}`} type="button" onClick={onClick}>
      {children}
    </button>
  )
}

/**
 * 押した状態の見本。押せないので、ボタンにせず形だけを出す
 */
function PressedButtonPreview({ children, variant }: { children: ReactNode, variant: PressableVariant }) {
  return <span className={`${BUTTON_SHAPE_CLASS} ${PRESSED_CLASS} ${BUTTON_SIZE_CLASS.md} ${BUTTON_VARIANT_CLASS[variant]}`}>{children}</span>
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
 * 見本（children）を、ホームのボードと同じページの地（canvas）の上に置く。足元の影（-z-10）が地の下に回らないよう、ここで重なりの層を作る
 */
function CanvasStage({ children }: { children: ReactNode }) {
  return <div className="isolate rounded-card bg-canvas px-4 pt-6 pb-4">{children}</div>
}

/**
 * 立体のボタンの主・副と、それぞれの押した状態を並べる
 */
function PressableButtonSamples() {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
      <LabeledPreview label="主（lg）"><PressableButton size="lg">始める</PressableButton></LabeledPreview>
      <LabeledPreview label="主"><PressableButton>答える</PressableButton></LabeledPreview>
      <LabeledPreview label="副"><PressableButton variant="secondary">文法ガイド</PressableButton></LabeledPreview>
      <LabeledPreview label="主を押した状態"><PressedButtonPreview variant="primary">答える</PressedButtonPreview></LabeledPreview>
      <LabeledPreview label="副を押した状態"><PressedButtonPreview variant="secondary">文法ガイド</PressedButtonPreview></LabeledPreview>
    </div>
  )
}

/**
 * 立体の札の見本。ホームの「次の 1 マス」のカードを札にした形で、ボードと同じ地の上に置き、中に立体の主ボタンを置く
 */
function SlabCardSample() {
  return (
    <CanvasStage>
      <div className={`${SLAB_CLASS} mx-auto max-w-sm`}>
        <p className="text-xs font-bold tracking-[0.08em] text-select">1 / 5 マス目</p>
        <p className="mt-1 text-base font-bold text-fg">最初のマスから始めましょう</p>
        <p className="mt-1 text-sm text-fg-muted">主語と動詞を先に探す（約 9 分）</p>
        <div className="mt-4">
          <PressableButton isBlock size="lg">始める</PressableButton>
        </div>
      </div>
    </CanvasStage>
  )
}

type TileSampleState = "completed" | "current" | "locked"

/**
 * マスの形。壁（厚み）は 12px。足元の楕円（after）は床に落ちる影で、マスが床に立って見える。押してマスが沈んでも、床の影は床に残す
 * （影はマスと同じ時間と曲線で逆向きに動かし、打ち消す）
 */
const TILE_SHAPE_CLASS = defineClassNames("relative grid h-[66px] w-[78px] place-items-center rounded-tile [--depth:12px] after:absolute after:inset-x-0 after:bottom-[-26px] after:-z-10 after:h-4 after:rounded-full after:bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] after:transition-[translate] after:duration-[180ms] after:ease-back active:after:-translate-y-(--depth) active:after:duration-[80ms] active:after:ease-out motion-reduce:after:transition-none")

const TILE_STATE_CLASS: Record<TileSampleState, string> = defineClassNames({
  completed: `${FACE_LIGHT_CLASS.bright} bg-primary text-on-primary [--wall:var(--color-primary-deep)] before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:shadow-glow-primary`,
  current: `${FACE_LIGHT_CLASS.dark} bg-tile-current-top text-primary [--wall:var(--color-tile-current-wall)] before:absolute before:inset-[-9px] before:rounded-[30px] before:shadow-[0_0_0_3px_var(--color-primary),0_3px_0_3px_var(--color-primary-deep)]`,
  locked: `${FACE_LIGHT_CLASS.dark} bg-tile-locked-top text-fg-faint [--wall:var(--color-tile-locked-wall)]`,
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
 * ボードのマスの 3 つの状態（今・済み・鍵）を、ボードと同じ地の上に並べる。押すと沈み、離すとはねて戻る
 */
function TileSamples() {
  return (
    <CanvasStage>
      <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-6 sm:gap-x-10">
        {TILE_SAMPLES.map(tile => (
          <LabeledPreview key={tile.state} isSpaced label={tile.label}>
            <button aria-label={`マスの見本：${tile.label}`} className={`${TILE_SHAPE_CLASS} ${DEEP_PRESSABLE_CLASS} focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-focus ${TILE_STATE_CLASS[tile.state]}`} type="button">
              {tile.icon}
            </button>
          </LabeledPreview>
        ))}
      </div>
    </CanvasStage>
  )
}

const PROGRESS_STEP_COUNT = 5

/**
 * 板に彫り込んだ形。暗く彫り、下の縁にだけ細い光を入れる。進みのバーの溝と、右端の着く先の受け皿に使う
 */
const ENGRAVED_CLASS = defineClassNames("bg-canvas shadow-[inset_0_3px_4px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.06)]")

const PROGRESS_TRACK_CLASS = defineClassNames(`relative h-5 flex-1 rounded-full ${ENGRAVED_CLASS}`)

/**
 * 値の棒は、面の光・下の縁の濃い黄緑・上の光の筋（before）で丸い管に見せ、先の端（after）を光らせる
 */
const PROGRESS_FILL_CLASS = defineClassNames(`absolute inset-y-0 left-0 rounded-full bg-primary ${FACE_LIGHT_CLASS.bright} shadow-[inset_0_-3px_0_var(--color-primary-deep),inset_0_1.5px_0_rgb(255_255_255/0.55)] transition-[width] duration-[600ms] ease-out-soft motion-reduce:transition-none before:absolute before:inset-x-2 before:top-[3px] before:h-[3px] before:rounded-full before:bg-shine after:absolute after:top-1/2 after:right-1 after:size-2.5 after:-translate-y-1/2 after:rounded-full after:bg-primary-bright after:shadow-glow-primary-sm`)

/**
 * 進みのバーの右端の着く先。押せないので立体にせず、溝と同じく彫り込んだ受け皿にする
 */
const PROGRESS_GOAL_CLASS = defineClassNames("relative grid size-10 shrink-0 place-items-center rounded-full")

/**
 * 着くまでは暗い受け皿に灰色の星、着いたら受け皿が黄緑に灯る（彫り込みの内側の影は残す）
 */
const PROGRESS_GOAL_STATE_CLASS: Record<"done" | "waiting", string> = defineClassNames({
  done: "bg-primary text-on-primary shadow-[inset_0_3px_4px_rgb(0_0_0/0.3),0_1px_0_rgb(255_255_255/0.06)] before:absolute before:inset-0 before:-z-10 before:rounded-full before:shadow-glow-primary",
  waiting: `${ENGRAVED_CLASS} text-fg-faint`,
})

/**
 * 進みのバーを 5 マスで 1 マスずつ進める。右端に着くと受け皿が灯り、光の粒が出る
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
        <PressableButton size="sm" variant="secondary" onClick={() => setStepCount(count => (count === PROGRESS_STEP_COUNT ? 0 : count + 1))}>
          {isDone ? "最初から" : "1 マス進める"}
        </PressableButton>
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
const BADGE_FACE_CLASS = defineClassNames(`absolute inset-0 grid place-items-center overflow-hidden rounded-full bg-primary ${FACE_LIGHT_CLASS.bright} text-on-primary shadow-[inset_0_0_0_5px_var(--color-primary-deep),inset_0_7px_0_rgb(255_255_255/0.35)] backface-hidden`)

/**
 * 節目のバッジ（連続 7 日）が回りながら出て正面で止まり、光の粒が出て、名前と XP がせり上がる
 */
function BadgeRewardSample() {
  return (
    <div className="grid justify-items-center gap-3 pt-2 pb-1">
      <div className="relative grid size-32 place-items-center">
        <span aria-hidden className="absolute -bottom-1 h-3.5 w-24 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] motion-safe:animate-badge-shadow" />
        {/**
          * 出てくるときの薄さはこの包みで付け、回る要素（transform-3d）の opacity は動かさない
          */}
        <div className="perspective-[700px] motion-safe:animate-badge-appear">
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
    id: "pressable-buttons",
    description: "面は上ほど明るく、上の縁に光、下に厚みと床に落ちる影。押すと 80ms で厚みの分だけ沈み、離すと 180ms で 1〜1.5px 行き過ぎてはねて戻る。厚みは sm 4px・md 5px・lg 6px（今より 1px 厚い）",
    reducedMotionAppearance: "沈む・戻るを動きにせず、押した瞬間に切り替える。面と厚みはそのまま",
    render: () => <PressableButtonSamples />,
    title: "立体のボタン",
  },
  {
    id: "slab-card",
    description: "押せない札は、面を平らにし、枠と同じ色の 4px の厚みと遠くへ落ちる影で、ボードの地から浮いた板にする。ホームの次の 1 マス・完了の札・ユニットの帯に使う想定。ふつうの説明のカードは平らのまま",
    reducedMotionAppearance: "動きがないので同じ",
    render: () => <SlabCardSample />,
    title: "立体の札",
  },
  {
    id: "path-tiles",
    description: "キーキャップのマスの壁を 12px にし、面に光、足元に床の影を足す。今のマスの輪にも厚みを付け、済みは黄緑に光る。押すと沈み、離すと少しはねて戻る",
    reducedMotionAppearance: "沈む・戻るを動きにせず、押した瞬間に切り替える",
    render: () => <TileSamples />,
    title: "ボードのマス（今・済み・鍵）",
  },
  {
    id: "progress-bar",
    description: "溝を彫り込み、値の棒を光の筋のある管にして、先の端を光らせる。右端の着く先（星）は押せないので立体にせず、溝と同じく彫り込んだ受け皿にし、着くと灯って光の粒が出る",
    reducedMotionAppearance: "棒は伸びずに切り替わり、光の粒は出ない",
    render: () => <ProgressSample />,
    title: "進みのバー",
  },
  {
    id: "badge-reward",
    description: "連続日数の節目のバッジ。厚みのあるコインが下から 2 回転して出て（裏の星と側面の厚みが見える）、少し行き過ぎて正面で止まり、光の帯が面を横切る。760ms で光の粒、900ms で名前と XP がせり上がる（1.8 秒以内）",
    reducedMotionAppearance: "回らずに正面の形で出し、光の帯と光の粒は出さない。名前と XP は最初から出ている",
    render: () => <BadgeRewardSample />,
    title: "報酬：節目のバッジ",
  },
]
