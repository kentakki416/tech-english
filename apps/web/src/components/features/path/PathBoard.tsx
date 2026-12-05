"use client"

import { type CSSProperties, Fragment, type ReactNode, useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathNextCard } from "@/components/features/path/PathNextCard"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import type { LumiPose } from "@/components/ui/lumi-poses"
import type { HomePrimaryAction } from "@/features/home/home-state"
import {
  buildNextCardEyebrow,
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastTileKey,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"
import {
  buildTileLeft,
  calculateScrollTarget,
  calculateTileTop,
  calculateTrackHeight,
  buildNextCardTrackMargin,
  NEXT_CARD_BELOW_SPACE,
  NEXT_CARD_FOOTER_SPACE,
  NEXT_CARD_SIDE_SPACE,
  resolveLumiStand,
  resolveTileOffset,
} from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

const HINT_DURATION_MS = 2500

const CARD_BOTTOM_GAP = 16

/**
 * カードの置き場所（ボードの列の幅で横か下か）と下の段の有無（1024px 以上では出さない）で、トラックの下に足す空きを CSS で選ぶ
 */
const TRACK_WITH_CARD_CLASS = defineClassNames("[--next-card-footer-space:var(--next-card-footer-height)] [--next-card-space:var(--next-card-side-space)] lg:[--next-card-footer-space:0px] @max-[624px]/board-column:[--next-card-space:var(--next-card-below-space)]")

type PathBoardProps = {
  cardFooter?: ReactNode
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  primaryAction: HomePrimaryAction
  units: LearningPathUnit[]
}

/**
 * api が返した状態をそのまま描く（演出待ちのマスも完了として描く）
 */
export function PathBoard({ cardFooter, currentTileKey, isCompleted, lumiPose, primaryAction, units }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  /**
   * 全部の章を終えたときは、ルミとカードを最後のマスに置き、達成を地図に残す
   */
  const lumiTileKey = currentTileKey ?? findLastTileKey(units)
  const pose: LumiPose = isCompleted ? "proud" : lumiPose
  const lastUnitOrder = units.at(-1)?.order ?? 0

  useEffect(() => {
    if (lumiTileKey === null) return
    const tile = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${lumiTileKey}"]`)
    if (!tile) return
    const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]") ?? tile
    /**
     * 下のタブ（640px 未満）の高さは、AppShell が中身の要素に付ける scroll-margin-bottom から読む
     */
    const tabsInset = Number.parseFloat(getComputedStyle(card).scrollMarginBottom) || 0
    const top = calculateScrollTarget({
      bottomInset: tabsInset + CARD_BOTTOM_GAP,
      cardBottom: card.getBoundingClientRect().bottom,
      elementTop: tile.getBoundingClientRect().top,
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
    })
    if (top !== null) window.scrollTo({ behavior: "instant", top })
  }, [lumiTileKey])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), HINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [hint])

  return (
    <section aria-labelledby="path-heading" className="mx-auto w-full max-w-[480px]">
      <h2 className="sr-only" id="path-heading">学習パス</h2>
      <div ref={boardRef} className="@container relative">
        {units.map((unit, unitIndex) => {
          const lastIndex = unit.tiles.length - 1
          const cardTileIndex = unit.tiles.findIndex(tile => tile.key === lumiTileKey)
          return (
            <div key={unit.key} className="mt-10 first:mt-0">
              <PathUnitHeader completedTileCount={unit.completed_tile_count} unit={unit} />
              {/**
                * 高さを style で決めているので、カードの分の空きは padding ではなく margin で足す
                */}
              <div
                className={`relative select-none ${cardTileIndex >= 0 ? TRACK_WITH_CARD_CLASS : ""}`}
                style={{
                  "--next-card-below-space": `${NEXT_CARD_BELOW_SPACE}px`,
                  "--next-card-footer-height": cardFooter ? `${NEXT_CARD_FOOTER_SPACE}px` : "0px",
                  "--next-card-side-space": `${NEXT_CARD_SIDE_SPACE}px`,
                  "height": calculateTrackHeight(unit.tiles.length),
                  "marginBottom": cardTileIndex >= 0 ? buildNextCardTrackMargin(lastIndex - cardTileIndex) : undefined,
                } as CSSProperties}
              >
                {boardWidth !== null && <PathConnectors boardWidth={boardWidth} tiles={unit.tiles} unitIndex={unitIndex} />}
                {unit.tiles.map((tile, tileIndex) => (
                  <PathTile
                    key={tile.key}
                    ariaLabel={buildTileAriaLabel({ tile, tileIndex, unitOrder: unit.order })}
                    href={resolveTileHref(tile)}
                    icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastIndex, tile })}
                    isReward={tileIndex === lastIndex}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    state={tile.state}
                    tileKey={tile.key}
                    top={calculateTileTop(tileIndex)}
                    onUnavailablePress={() => setHint({ message: buildUnavailableTileHint(tile), tileKey: tile.key })}
                  />
                ))}
                {lastIndex >= 0 && (
                  <PathRewardCage
                    offset={resolveTileOffset(lastIndex, unitIndex)}
                    state={unit.is_completed ? "open" : "closed"}
                    top={calculateTileTop(lastIndex)}
                  />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  if (tile.key !== lumiTileKey) return null
                  const offset = resolveTileOffset(tileIndex, unitIndex)
                  const isReward = tileIndex === lastIndex
                  return (
                    <Fragment key={tile.key}>
                      <PathLumi offset={offset} pose={pose} stand={resolveLumiStand({ isReward, offset })} top={calculateTileTop(tileIndex)} />
                      <PathNextCard
                        action={primaryAction}
                        eyebrow={buildNextCardEyebrow({ isPathCompleted: isCompleted, tileCount: unit.tiles.length, tileIndex, unitOrder: lastUnitOrder })}
                        footer={cardFooter}
                        isReward={isReward}
                        offset={offset}
                        top={calculateTileTop(tileIndex)}
                      />
                    </Fragment>
                  )
                })}
                {unit.tiles.map((tile, tileIndex) => hint?.tileKey === tile.key && (
                  <p
                    key={tile.key}
                    aria-hidden
                    className="absolute z-30 w-[min(100cqw-16px,280px)] -translate-x-1/2 rounded-control border border-line-strong bg-overlay px-3 py-2 text-center text-xs text-balance text-fg shadow-float [word-break:auto-phrase]"
                    style={{ left: `clamp(calc(min(100cqw - 16px, 280px) / 2 + 8px), ${buildTileLeft(resolveTileOffset(tileIndex, unitIndex))}, calc(100cqw - min(100cqw - 16px, 280px) / 2 - 8px))`, top: calculateTileTop(tileIndex) + 52 }}
                  >
                    {hint.message}
                  </p>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <p className="sr-only" role="status">{hint?.message}</p>
      {isCompleted && (
        <p className="mt-4 flex items-center justify-center gap-2.5 text-[13px] text-fg-muted">
          <span aria-hidden className="size-2.5 rounded-full bg-line-strong" />
          次の章を準備しています
        </p>
      )}
    </section>
  )
}
