"use client"

import { type ReactNode, useState } from "react"

import { TILE_PRESSABLE_CLASS, TILE_STATE_CLASS } from "@/components/features/path/PathTile"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { MilestoneBadgeReveal } from "@/components/features/streak/MilestoneBadgeReveal"
import { Button } from "@/components/ui/Button"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { defineClassNames } from "@/libs/class-names"

import type { EffectSample } from "./effect-samples"

/**
 * 押せない札。面は平らにし、枠と同じ色の厚みと遠くへ落ちる影で、地から浮いた板に見せる
 */
const SLAB_CLASS = defineClassNames("rounded-card border border-line bg-surface p-5 shadow-slab")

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
 * 本物の立体のボタン（Button）の主・副と、押せない状態を並べる
 */
function PressableButtonSamples() {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
      <LabeledPreview label="主（lg）"><Button size="lg">始める</Button></LabeledPreview>
      <LabeledPreview label="主"><Button>答える</Button></LabeledPreview>
      <LabeledPreview label="副"><Button variant="secondary">文法ガイド</Button></LabeledPreview>
      <LabeledPreview label="押せない"><Button disabled>答える</Button></LabeledPreview>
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
          <Button isBlock size="lg">始める</Button>
        </div>
      </div>
    </CanvasStage>
  )
}

type TileSampleState = "completed" | "current" | "locked"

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
 * ボードのマスの 3 つの状態（今・済み・鍵）を、本番のマスと同じクラスでボードと同じ地の上に並べる。押すと沈み、離すとはねて戻る
 */
function TileSamples() {
  return (
    <CanvasStage>
      <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-6 sm:gap-x-10">
        {TILE_SAMPLES.map(tile => (
          <LabeledPreview key={tile.state} isSpaced label={tile.label}>
            <button aria-label={`マスの見本：${tile.label}`} className={`relative grid h-[66px] w-[78px] place-items-center rounded-tile ${TILE_PRESSABLE_CLASS} ${TILE_STATE_CLASS[tile.state]}`} type="button">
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
 * 本物の進みのバー（lg）を 5 マスで 1 マスずつ進める。右端に着くと受け皿が灯り、光の粒が出る
 */
function ProgressSample() {
  const [stepCount, setStepCount] = useState(1)
  const isDone = stepCount === PROGRESS_STEP_COUNT

  return (
    <div className="grid gap-4">
      <ProgressBar goal={{ icon: <PathTileIcon name="star" />, isBursting: isDone }} label="ユニットの進み" size="lg" value={stepCount / PROGRESS_STEP_COUNT} />
      <div className="flex items-center gap-3">
        <Button size="sm" variant="secondary" onClick={() => setStepCount(count => (count === PROGRESS_STEP_COUNT ? 0 : count + 1))}>
          {isDone ? "最初から" : "1 マス進める"}
        </Button>
        <p className="text-sm text-fg-muted tabular-nums">{stepCount} / {PROGRESS_STEP_COUNT}</p>
      </div>
    </div>
  )
}

/**
 * 節目のバッジ（連続 7 日）を本番のお祝いと同じ部品で回しながら出し、名前と XP をせり上げる
 */
function BadgeRewardSample() {
  return (
    <div className="grid justify-items-center gap-3 pt-2 pb-1">
      <MilestoneBadgeReveal milestone={7} />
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
    description: "本物の Button。面は上ほど明るく、上の縁に光、下に厚みと床に落ちる影。押すと 80ms で厚みの分だけ沈み、離すと 180ms で 1〜1.5px 行き過ぎてはねて戻る。厚みは sm 4px・md 5px・lg 6px。押せないときは床の影の無い 2px の厚みに沈む",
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
    description: "連続日数の節目のバッジ。厚みのあるコインが下から 2 回転して出て（星の面と側面の厚みが見える）、少し行き過ぎて正面で止まり、表の数が浮かんで光の帯が面を横切る。680ms で光の粒、900ms で名前と XP がせり上がる（光の粒が消えるまで 1.76 秒）",
    reducedMotionAppearance: "回らずに正面の形で出し、光の帯と光の粒は出さない。名前と XP は最初から出ている",
    render: () => <BadgeRewardSample />,
    title: "報酬：節目のバッジ",
  },
]
