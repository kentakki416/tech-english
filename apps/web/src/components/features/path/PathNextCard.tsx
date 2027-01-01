import type { CSSProperties, ReactNode } from "react"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { buildTileX, isNextCardOnLeft } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"
import { markPageTransition, PAGE_TRANSITION_TYPES, TILE_ENTER_MORPH_PROPS } from "@/libs/page-transition"

import type { NextCardArrival } from "./use-jump-celebration"

/**
 * 置き場所は CSS で決め、読み込みの後にずれないようにする。ボードの列が 624px 未満はマスの下（後ろの未到達のマスの上に重ね、ボードの 4px 内側に収める）、
 * 624px 以上はマスの横に出す。624px は、ボード（最大 480px）の外にはみ出すカードの分（最大 67px）を列が持てる幅。
 * 三角はカードと同じ地と枠で、マスの中心を指す
 */
const BASE_CLASS = defineClassNames([
  "absolute z-20",
  "[--card-w:min(100cqw-8px,300px)] [--card-left:clamp(4px,calc(var(--tile-x)-var(--card-w)/2),calc(100cqw-4px-var(--card-w)))]",
  "top-[calc(var(--tile-top)+52px)] left-(--card-left) w-(--card-w)",
  "before:absolute before:-top-[7.5px] before:left-[calc(var(--tile-x)-var(--card-left)-8px)] before:size-3.5 before:rotate-45 before:border-t before:border-l before:border-line before:bg-surface before:content-['']",
  "@min-[624px]/board-column:top-[calc(var(--tile-top)-56px)] @min-[624px]/board-column:w-60 @min-[624px]/board-column:before:top-10",
].join(" "))

const ARRIVAL_CLASS: Record<NextCardArrival, string> = defineClassNames({
  arriving: "motion-safe:animate-next-card-arrive",
  held: "invisible",
  shown: "",
})

/**
 * 次の頁の切り替えの動きを、カードが文法の節の見出しの区画へ広がる動き（tileEnter）にする
 */
const markTileEnter = () => markPageTransition(PAGE_TRANSITION_TYPES.tileEnter)

const SIDE_CLASS = defineClassNames({
  left: "@min-[624px]/board-column:left-[calc(var(--tile-x)-var(--tile-half)-258px)] @min-[624px]/board-column:before:right-[-7.5px] @min-[624px]/board-column:before:left-auto @min-[624px]/board-column:before:border-l-0 @min-[624px]/board-column:before:border-r",
  right: "@min-[624px]/board-column:left-[calc(var(--tile-x)+var(--tile-half)+18px)] @min-[624px]/board-column:before:left-[-7.5px] @min-[624px]/board-column:before:border-t-0 @min-[624px]/board-column:before:border-b",
})

/**
 * 現在地のマスに付ける「次の 1 マス」のカード。小見出し（eyebrow）・action の見出しと説明・ホームの主要ボタンを出し、ボードの列の幅でマスの下か横に置く。
 * 1024px 未満では footer をカードの下の段に出す。arrival が held の間は見せず押せなくし、arriving で縮んだ形から出す。
 * isSectionEntry なら、主要ボタンで移るときにカードが文法の節の見出しの区画へ広がる（PAGE_TRANSITION_TYPES.tileEnter）
 */
export function PathNextCard({
  action,
  arrival,
  eyebrow,
  footer,
  isReward,
  isSectionEntry,
  offset,
  top,
}: {
  action: HomePrimaryAction
  arrival: NextCardArrival
  eyebrow: string
  footer?: ReactNode
  isReward: boolean
  isSectionEntry: boolean
  offset: number
  top: number
}) {
  const side = isNextCardOnLeft(offset) ? "left" : "right"
  const style = { "--tile-half": isReward ? "48px" : "39px", "--tile-top": `${top}px`, "--tile-x": buildTileX(offset) } as CSSProperties

  return (
    // ホームの主要ボタンを現在地のマスに付け、ボードと主要ボタンを離さない（「スタート」の吹き出しの代わり）。
    // 縦の余白を詰め、マスの下に出したときに札の厚みが 2 つ先のマスの縁にかからないようにする
    <Panel aria-labelledby="next-tile-heading" className={`${BASE_CLASS} ${SIDE_CLASS[side]} ${ARRIVAL_CLASS[arrival]}`} data-next-card-side={side} {...(isSectionEntry ? TILE_ENTER_MORPH_PROPS : {})} inert={arrival === "held"} padding="compact" style={style} variant="slab">
      <p className="font-display text-[11px] leading-none font-extrabold tracking-[0.08em] text-select">{eyebrow}</p>
      <h2 className="mt-1.5 text-[15px] leading-snug font-bold text-fg" id="next-tile-heading">{action.heading}</h2>
      <p className="mt-0.5 mb-2 text-xs text-balance text-fg-muted [word-break:auto-phrase]">{action.caption}</p>
      <ButtonLink isBlock data-next-card-action="" href={action.href} size="lg" onNavigate={isSectionEntry ? markTileEnter : undefined}>{action.label}</ButtonLink>
      {footer && <div className="-mx-5 mt-3.5 -mb-3.5 lg:hidden">{footer}</div>}
    </Panel>
  )
}
