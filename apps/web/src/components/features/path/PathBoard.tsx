"use client"

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathNextCard } from "@/components/features/path/PathNextCard"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import { type AcknowledgeCelebrationsAction, useJumpCelebration } from "@/components/features/path/use-jump-celebration"
import { LUMI_GROUND_RATIO, type LumiPose } from "@/components/ui/lumi-poses"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { countDisplayedCompletedTiles, resolveCageState, resolveDisplayedTileState } from "@/features/path/jump-sequence"
import { buildLumiJumpKeyframes, calculateJumpVector, calculateLumiJumpRise } from "@/features/path/lumi-jump-keyframes"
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
  PATH_LUMI_SIZE,
  resolveLumiStand,
  resolveTileOffset,
  TILE_SPACING,
} from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

const HINT_DURATION_MS = 2500

const CARD_BOTTOM_GAP = 16

/**
 * ユニットの中でいちばん高く上がるのは、足の位置がほかのマスより下にある報酬のマスへの跳び
 */
const HIGHEST_JUMP_DY = TILE_SPACING + resolveLumiStand({ isReward: true, offset: 0 }).y - resolveLumiStand({ isReward: false, offset: 0 }).y

/**
 * 跳ぶと頭が始点より上がるので、その最高点の上にも 8px 空けて上のバーに隠さない
 */
const LUMI_TOP_GAP = Math.ceil(calculateLumiJumpRise({
  headHeight: LUMI_GROUND_RATIO * PATH_LUMI_SIZE,
  keyframes: buildLumiJumpKeyframes(calculateJumpVector({ from: { x: 0, y: 0 }, to: { x: 0, y: HIGHEST_JUMP_DY } })),
})) + 8

/**
 * カードの置き場所（ボードの列の幅で横か下か）と下の段の有無（1024px 以上では出さない）で、トラックの下に足す空きを CSS で選ぶ
 */
const TRACK_WITH_CARD_CLASS = defineClassNames("[--next-card-footer-space:var(--next-card-footer-height)] [--next-card-space:var(--next-card-side-space)] lg:[--next-card-footer-space:0px] @max-[624px]/board-column:[--next-card-space:var(--next-card-below-space)]")

type PathBoardProps = {
  cardFooter?: ReactNode
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  /**
   * 埋まった順に並ぶ
   */
  pendingCelebrationTileKeys: string[]
  primaryAction: HomePrimaryAction
  units: LearningPathUnit[]
  acknowledgeAction: AcknowledgeCelebrationsAction
}

/**
 * 演出待ちのマスがあれば、巻き戻した状態から描き始め、ルミが 1 マスずつ跳んで api の状態にそろえる
 */
export function PathBoard({ cardFooter, currentTileKey, isCompleted, lumiPose, pendingCelebrationTileKeys, primaryAction, units, acknowledgeAction }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  const celebration = useJumpCelebration({ acknowledgeAction, boardRef, currentTileKey, pendingTileKeys: pendingCelebrationTileKeys, units })
  const { display, hasCelebration } = celebration
  /**
   * 全部の章を終えたときは、ルミとカードを最後のマスに置き、達成を地図に残す。
   * カードは演出の間も api の現在地（跳び終える先）に置き、カードの行き先とマスを食い違わせない
   */
  const lumiTileKey = celebration.lumiTileKey ?? findLastTileKey(units)
  const cardTileKey = currentTileKey ?? findLastTileKey(units)
  const pose: LumiPose = celebration.lumiPose ?? (isCompleted && !celebration.isPlaying ? "proud" : lumiPose)
  const lastUnitOrder = units.at(-1)?.order ?? 0
  /**
   * 現在地へは開いたときの 1 回だけ送る（演出の途中で 1 マスごとに画面が動かないように）
   */
  const initialLumiTileKeyRef = useRef(lumiTileKey)

  useEffect(() => {
    const tileKey = initialLumiTileKeyRef.current
    if (tileKey === null) return
    const tile = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)
    if (!tile) return
    const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]") ?? tile
    const lumi = boardRef.current?.querySelector<HTMLElement>("[data-lumi-part=\"mover\"]") ?? tile
    /**
     * 上のバーと下のタブ（640px 未満）の高さは、AppShell が中身の要素に付ける scroll-margin から読む
     */
    const cardStyle = getComputedStyle(card)
    const top = calculateScrollTarget({
      actionBottom: (card.querySelector("[data-next-card-action]") ?? card).getBoundingClientRect().bottom,
      bottomInset: (Number.parseFloat(cardStyle.scrollMarginBottom) || 0) + CARD_BOTTOM_GAP,
      cardBottom: card.getBoundingClientRect().bottom,
      elementTop: tile.getBoundingClientRect().top,
      lumiTop: hasCelebration ? lumi.getBoundingClientRect().top : undefined,
      scrollY: window.scrollY,
      topInset: (Number.parseFloat(cardStyle.scrollMarginTop) || 0) + LUMI_TOP_GAP,
      viewportHeight: window.innerHeight,
    })
    if (top !== null) window.scrollTo({ behavior: "instant", top })
  }, [hasCelebration])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), HINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [hint])

  return (
    <section aria-labelledby="path-heading" className="mx-auto w-full max-w-[480px]">
      <h2 className="sr-only" id="path-heading">学習パス</h2>
      <p aria-live="polite" className="sr-only">{celebration.announcement}</p>
      <div ref={boardRef} className="@container relative">
        {units.map((unit, unitIndex) => {
          const lastIndex = unit.tiles.length - 1
          const cardTileIndex = unit.tiles.findIndex(tile => tile.key === cardTileKey)
          return (
            <div key={unit.key} className="mt-10 first:mt-0">
              <PathUnitHeader
                completedTileCount={countDisplayedCompletedTiles(unit, display)}
                isCelebrating={celebration.celebratingUnitKey === unit.key}
                unit={unit}
              />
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
                {boardWidth !== null && (
                  <PathConnectors boardWidth={boardWidth} completedTileKeys={display.completedTileKeys} tiles={unit.tiles} unitIndex={unitIndex} />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  const displayedTile = { ...tile, state: resolveDisplayedTileState(tile, display) }
                  return (
                    <PathTile
                      key={tile.key}
                      ariaLabel={buildTileAriaLabel({ tile: displayedTile, tileIndex, unitOrder: unit.order })}
                      href={resolveTileHref(displayedTile)}
                      icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastIndex, tile: displayedTile })}
                      isLighting={celebration.lightingTileKey === tile.key}
                      isReward={tileIndex === lastIndex}
                      offset={resolveTileOffset(tileIndex, unitIndex)}
                      state={displayedTile.state}
                      tileKey={tile.key}
                      top={calculateTileTop(tileIndex)}
                      onUnavailablePress={() => setHint({ message: buildUnavailableTileHint(displayedTile), tileKey: tile.key })}
                    />
                  )
                })}
                {lastIndex >= 0 && (
                  <PathRewardCage
                    isBursting={celebration.celebratingUnitKey === unit.key}
                    offset={resolveTileOffset(lastIndex, unitIndex)}
                    state={resolveCageState({ display, isOpening: celebration.openingUnitKey === unit.key, lastTileKey: unit.tiles[lastIndex].key })}
                    top={calculateTileTop(lastIndex)}
                  />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  if (tile.key !== lumiTileKey) return null
                  const offset = resolveTileOffset(tileIndex, unitIndex)
                  return (
                    <PathLumi
                      key={tile.key}
                      hasJumpPose={celebration.hasJumpPose}
                      offset={offset}
                      pose={pose}
                      preloadPoses={celebration.preloadPoses}
                      stand={resolveLumiStand({ isReward: tileIndex === lastIndex, offset })}
                      top={calculateTileTop(tileIndex)}
                    />
                  )
                })}
                {unit.tiles.map((tile, tileIndex) => {
                  if (tile.key !== cardTileKey) return null
                  const offset = resolveTileOffset(tileIndex, unitIndex)
                  return (
                    <PathNextCard
                      key={tile.key}
                      action={primaryAction}
                      eyebrow={buildNextCardEyebrow({ isPathCompleted: isCompleted, tileCount: unit.tiles.length, tileIndex, unitOrder: lastUnitOrder })}
                      footer={cardFooter}
                      isReward={tileIndex === lastIndex}
                      offset={offset}
                      top={calculateTileTop(tileIndex)}
                    />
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
      {isCompleted && !celebration.isPlaying && (
        <p className="mt-4 flex items-center justify-center gap-2.5 text-[13px] text-fg-muted">
          <span aria-hidden className="size-2.5 rounded-full bg-line-strong" />
          次の章を準備しています
        </p>
      )}
    </section>
  )
}
