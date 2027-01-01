"use client"

import { type CSSProperties, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import { FireflyCageMarkSymbol } from "@/components/features/path/FireflyCage"
import { calculatePathLumiJumpRise } from "@/components/features/path/jump-animation"
import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathFloorGlow } from "@/components/features/path/PathFloorGlow"
import { PathLockedTileCard } from "@/components/features/path/PathLockedTileCard"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathNextCard } from "@/components/features/path/PathNextCard"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { PathUnitStickyBand } from "@/components/features/path/PathUnitStickyBand"
import { useElementWidth } from "@/components/features/path/use-element-width"
import { type AcknowledgeCelebrationsAction, useJumpCelebration } from "@/components/features/path/use-jump-celebration"
import type { LumiPose } from "@/components/ui/lumi-poses"
import { GRAMMAR_STEP_WITH_LOCKED_CHAPTERS } from "@/features/grammar/grammar-toc"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { countDisplayedCompletedTiles, resolveCageState, resolveDisplayedTileState } from "@/features/path/jump-sequence"
import {
  buildNextCardEyebrow,
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastUnlockedTileKey,
  hasLockedTile,
  isTileSectionEntry,
  type LearningPathUnit,
  resolveLockedTileReadHref,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"
import {
  buildLumiStandLeft,
  buildTileLeft,
  calculateCardBottomInset,
  calculateScrollTarget,
  calculateTileTop,
  calculateTrackHeight,
  buildNextCardTrackMargin,
  findStuckUnitKey,
  HIGHEST_JUMP_DY,
  isCardCoveredByNotice,
  LUMI_APEX_TOP_GAP,
  NEXT_CARD_BELOW_SPACE,
  NEXT_CARD_FOOTER_SPACE,
  NEXT_CARD_SIDE_SPACE,
  resolveLumiStand,
  resolveTileOffset,
  type VerticalSpan,
} from "@/features/path/path-layout"
import { bottomNoticeStore } from "@/libs/bottom-notice"
import { defineClassNames } from "@/libs/class-names"

const HINT_DURATION_MS = 2500

const CARD_BOTTOM_GAP = 16

/**
 * 跳ぶと頭が始点より上がるので、その最高点の上にも LUMI_APEX_TOP_GAP 空けて上のバーに隠さない
 */
const LUMI_TOP_GAP = Math.ceil(calculatePathLumiJumpRise({ from: { x: 0, y: 0 }, to: { x: 0, y: HIGHEST_JUMP_DY } })) + LUMI_APEX_TOP_GAP

/**
 * カードの置き場所（ボードの列の幅で横か下か）と下の段の有無（1024px 以上では出さない）で、トラックの下に足す空きを CSS で選ぶ
 */
const TRACK_WITH_CARD_CLASS = defineClassNames("[--next-card-footer-space:var(--next-card-footer-height)] [--next-card-space:var(--next-card-side-space)] lg:[--next-card-footer-space:0px] @max-[624px]/board-column:[--next-card-space:var(--next-card-below-space)]")

/**
 * 縮めた帯が張り付いたときの上端と下端（画面の上からの px）を、張り付く要素の CSS の top と帯の高さから返す。今の位置ではなく、張り付いたときの位置を返す
 */
const readStuckStickyBandSpan = (anchor: HTMLElement): VerticalSpan => {
  // 上端は画面の幅で変わるので、CSS の top から読む
  const top = Number.parseFloat(getComputedStyle(anchor).top) || 0
  return { bottom: top + ((anchor.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0), top }
}

/**
 * カードの主要ボタン（action）より前に並ぶ要素（小見出し・見出し・説明）の字の行の上端と下端（画面の上からの px）を返す。
 * 行は要素の高さを行の高さで割って出し、行の高さが読めない要素は 1 行とする
 */
const readHeadingLineSpans = (action: Element): VerticalSpan[] => {
  const lines: VerticalSpan[] = []
  for (let element = action.previousElementSibling; element; element = element.previousElementSibling) {
    const rect = element.getBoundingClientRect()
    const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight)
    const lineCount = lineHeight > 0 ? Math.max(1, Math.round(rect.height / lineHeight)) : 1
    for (let index = 0; index < lineCount; index += 1) {
      lines.push({ bottom: rect.top + rect.height * (index + 1) / lineCount, top: rect.top + rect.height * index / lineCount })
    }
  }
  return lines
}

/**
 * 高さ 500px 以下の画面で、縮めた帯の上から画面の上端まで（640px 未満は上のバーの裏も）と帯の上半分の裏を、ページの背景と同じ不透明の絵で埋める地。
 * 低い画面ではボードがカードを帯の近くまで送るので、カードの字を上のバーと帯の間やバーの裏に途中から見せない。
 * `canvas` の単色は後ろの背景より暗く、帯の上に板が見えるので、背景の絵を写す（`app-backdrop-copy`）。
 * 帯の上の角丸の外も埋めるよう帯の縦の真ん中まで伸ばし、下端までは伸ばさない（帯の下の角丸の外で、後ろのマスや字が帯の縁より手前で消えるため）
 */
const STICKY_BAND_GROUND_CLASS = defineClassNames("app-backdrop-copy pointer-events-none absolute inset-x-0 top-[calc(-1*var(--sticky-band-top))] bottom-1/2 hidden [transition:opacity_var(--sticky-band-swap-duration)_var(--ease-out-soft)] short-window:block")

/**
 * 縮めた帯の上を埋める地に、ページの背景の絵を画面の左上にそろえて描くため、張り付く要素（anchor）の画面の左端からの位置と画面の幅を、anchor の CSS 変数に書く
 */
const alignStickyBandGroundToBackdrop = (anchor: HTMLElement) => {
  anchor.style.setProperty("--app-backdrop-offset-x", `${-anchor.getBoundingClientRect().left}px`)
  anchor.style.setProperty("--app-backdrop-width", `${document.documentElement.clientWidth}px`)
}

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
 * 学習パスのボード（ユニットごとのマス・つなぎの溝と点線・報酬の籠・ルミと足元の光の輪・次の 1 マスのカードと、張り付く縮めた帯）を出し、開いたときに現在地へ送る。
 * 演出待ちのマスがあれば、巻き戻した状態から描き始めてルミを 1 マスずつ跳ばす（取り残しを埋めたマスはルミを動かさずにその場で塗る）。
 * まだ届いていないマスを押すとその理由を HINT_DURATION_MS の間出し、鍵のマスを押すと閉じるまで Pro の案内のカードを出す
 */
export function PathBoard({ cardFooter, currentTileKey, isCompleted, lumiPose, pendingCelebrationTileKeys, primaryAction, units, acknowledgeAction }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const stickyBandRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [unavailableTileHint, setUnavailableTileHint] = useState<{ message: string, tileKey: string } | null>(null)
  const [lockedCardTileKey, setLockedCardTileKey] = useState<string | null>(null)
  const closeLockedCard = useCallback(() => setLockedCardTileKey(null), [])
  // 隠すときも中身を残して消すので、出していたユニットを覚えておく
  const [stickyBand, setStickyBand] = useState<{ isShown: boolean, unitKey: string | null }>({ isShown: false, unitKey: units[0]?.key ?? null })
  // 演出の後に替える先と、開き直したときの絵を同じにする
  const settledLumiPose: LumiPose = isCompleted ? "proud" : lumiPose
  // 全部の章を終えたときは、カードを最後のマス（後ろの章が鍵なら、その前の最後のマス）に置く。
  // カードは演出の間も api の現在地（跳び終える先）に置き、カードの行き先とマスを食い違わせない
  const cardTileKey = currentTileKey ?? findLastUnlockedTileKey(units)
  const celebration = useJumpCelebration({
    acknowledgeAction,
    boardRef,
    cardTileKey,
    currentTileKey,
    pendingTileKeys: pendingCelebrationTileKeys,
    settledLumiPose,
    units,
  })
  const { display, hasCelebration, scrollToFirstStep } = celebration
  // 全部の章を終えたときは、ルミもカードと同じ最後のマスに置き、達成を地図に残す
  const lumiTileKey = celebration.lumiTileKey ?? findLastUnlockedTileKey(units)
  const displayedLumiPose: LumiPose = celebration.lumiPose ?? (celebration.isPlaying ? lumiPose : settledLumiPose)
  // 現在地へ送る先は、開いたときのマスに決めておく（演出の途中で 1 マスごとに画面が動かないように）
  const initialLumiTileKeyRef = useRef(lumiTileKey)
  const stickyUnit = units.find(unit => unit.key === stickyBand.unitKey)

  useEffect(() => {
    const board = boardRef.current
    if (!board) return
    /**
     * 見出しが縮めた帯の下に隠れたユニットを探し、そのユニットの縮めた帯を出す。無ければ帯を隠し、出していたユニットは残す
     */
    const updateStickyBand = () => {
      const anchor = stickyBandRef.current
      if (!anchor) return
      const unitKey = findStuckUnitKey(
        Array.from(board.querySelectorAll<HTMLElement>("[data-unit-key]"), unit => ({
          bottom: unit.getBoundingClientRect().bottom,
          headerBottom: unit.querySelector("header")?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY,
          key: unit.dataset.unitKey ?? "",
        })),
        readStuckStickyBandSpan(anchor).bottom,
      )
      setStickyBand((current) => {
        if (unitKey === null) return current.isShown ? { ...current, isShown: false } : current
        return current.isShown && current.unitKey === unitKey ? current : { isShown: true, unitKey }
      })
    }
    /**
     * 縮めた帯を出すかを決め直し、帯の上の地の絵を画面の左上にそろえ直す
     */
    const updateStickyBandAndGround = () => {
      updateStickyBand()
      if (stickyBandRef.current) alignStickyBandGroundToBackdrop(stickyBandRef.current)
    }
    updateStickyBandAndGround()
    window.addEventListener("scroll", updateStickyBand, { passive: true })
    window.addEventListener("resize", updateStickyBandAndGround)
    return () => {
      window.removeEventListener("scroll", updateStickyBand)
      window.removeEventListener("resize", updateStickyBandAndGround)
    }
  }, [])

  // 描いた後に動く effect で送ると、WebKit では頁の上端のボード（1024px 未満は今日の記録）が送る前に 1〜2 コマ見えるので、描く前に送る
  useLayoutEffect(() => {
    const tileKey = initialLumiTileKeyRef.current
    if (tileKey === null) return
    /**
     * 開いたときのマス（tileKey）とカードが画面に入る位置へ、画面をすぐに送る。今の位置のままでよいときは動かさない
     */
    const scrollToCurrentTile = () => {
      const tile = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)
      if (!tile) return
      const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]") ?? tile
      const lumi = boardRef.current?.querySelector<HTMLElement>("[data-lumi-part=\"mover\"]") ?? tile
      // 上のバーと縮めた帯、下のタブ（640px 未満）の高さは、AppShell とボードが中身の要素に付ける scroll-margin から読む
      const cardStyle = getComputedStyle(card)
      const cardRect = card.getBoundingClientRect()
      const stickyTopHeight = Number.parseFloat(cardStyle.scrollMarginTop) || 0
      const anchor = stickyBandRef.current
      const action = card.querySelector("[data-next-card-action]")
      const scrollTargetTop = calculateScrollTarget({
        action: (action ?? card).getBoundingClientRect(),
        actionTopInset: stickyTopHeight,
        bottomInset: calculateCardBottomInset({
          card: cardRect,
          gap: CARD_BOTTOM_GAP,
          marginBottom: Number.parseFloat(cardStyle.scrollMarginBottom) || 0,
          notice: bottomNoticeStore.read()?.getBoundingClientRect() ?? null,
          viewportHeight: window.innerHeight,
        }),
        cardBottom: cardRect.bottom,
        elementTop: tile.getBoundingClientRect().top,
        headingLines: action ? readHeadingLineSpans(action) : undefined,
        lumiTop: hasCelebration ? lumi.getBoundingClientRect().top : undefined,
        maxScrollY: document.documentElement.scrollHeight - window.innerHeight,
        scrollY: window.scrollY,
        stickyBand: anchor ? readStuckStickyBandSpan(anchor) : undefined,
        topInset: stickyTopHeight + LUMI_TOP_GAP,
        unitHeader: tile.closest("[data-unit-key]")?.querySelector("header")?.getBoundingClientRect(),
        viewportHeight: window.innerHeight,
      })
      if (scrollTargetTop !== null) window.scrollTo({ behavior: "instant", top: scrollTargetTop })
    }
    /**
     * 開いたときのマスとカードが入る位置へ送り、演出待ちの最初の歩（跳ぶところなど）がそこで画面に入らなければ、その歩を見せる位置へ送り直す
     */
    const scrollToOpeningView = () => {
      scrollToCurrentTile()
      // 低い画面ではカードを見せる位置で跳ぶところが画面に入らない。演出を始めてから画面を上へ送って戻すと、跳ぶのが遅れてカードが下のタブの裏で出るので、
      // 描く前に跳ぶところを見せる位置へ送っておく
      scrollToFirstStep()
    }
    scrollToOpeningView()
    // 画面の下の知らせは、最初に送った後（ハイドレーションの後）に開く。覆わないときに送り直すと、知らせの分だけ伸びたページの終わりへ
    // 画面が動くので、覆うときだけ送り直す。跳ぶところを見せる位置へ送った後はカードが画面の下寄りにあるので、そこで覆わなければカードを見せる位置でも覆わない
    return bottomNoticeStore.subscribeOpen(() => {
      const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]")
      const notice = bottomNoticeStore.read()
      if (!card || !notice) return
      if (isCardCoveredByNotice({ card: card.getBoundingClientRect(), gap: CARD_BOTTOM_GAP, notice: notice.getBoundingClientRect() })) scrollToOpeningView()
    })
  }, [hasCelebration, scrollToFirstStep])

  useEffect(() => {
    if (!unavailableTileHint) return
    const timer = window.setTimeout(() => setUnavailableTileHint(null), HINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [unavailableTileHint])

  return (
    // 縮めた帯の分（640px 未満は上のバーの下の 48 + 8px、以上は 16 + 52px と輪の 4px）を上の scroll-margin に足し、
    // Tab で移ったマスとボタン、現在地へ送るときのルミの頭を縮めた帯に隠さない。
    // 640px 以上は下のタブの余白が無く、後ろのマスへ送るとページの終わりで止まり、帯を隠す位置まで送れずに切れる。
    // 帯が切れる位置から隠す位置までは最大で「帯の高さ − 52px」（縮めた帯の上端 16px と下端 68px の差）送るので、帯の高さ（説明が 2 行に折り返して約 180px）に合わせて下に 128px 足す。
    // それでも足りないとき（説明が長い帯）は、現在地へ送るときに帯を丸ごと見せる位置へ戻す。
    // 元の帯・縮めた帯・帯の上の地の出し入れの長さ（--sticky-band-swap-duration）はここで 1 つに決める。長さがずれると、入れ替えの途中で 1 つだけが先に消え、後ろの字が覗くため
    <section aria-labelledby="path-heading" className="mx-auto w-full max-w-[480px] [--sticky-band-swap-duration:160ms] [--top-sticky-bar-h:3.5rem] sm:pb-32 sm:**:scroll-mt-[4.5rem]">
      <h2 className="sr-only" id="path-heading">学習パス</h2>
      <p aria-live="polite" className="sr-only">{celebration.announcement}</p>
      {/* ユニットの帯の受け皿に並ぶ籠の印は、ここに 1 回だけ描いた絵を参照する */}
      <FireflyCageMarkSymbol />
      {/*
        * 高さ 0 の要素を張り付かせて帯をその下に重ね、ボードの並びを押し下げない。640px 未満は上のバーの下 8px、以上は画面の上から 16px。
        * 出すユニットが無くなっても、位置を測り続けられるよう張り付く要素は残す
        */}
      <div ref={stickyBandRef} className="sticky top-(--sticky-band-top) z-25 h-0 [--sticky-band-top:4rem] sm:[--sticky-band-top:1rem]">
        {stickyUnit && (
          <div className="absolute inset-x-0 top-0">
            <div className={`${STICKY_BAND_GROUND_CLASS} ${stickyBand.isShown ? "" : "opacity-0"}`} />
            <PathUnitStickyBand
              completedTileCount={countDisplayedCompletedTiles(stickyUnit, display)}
              isCelebrating={celebration.celebratingUnitKey === stickyUnit.key}
              isShown={stickyBand.isShown}
              unit={stickyUnit}
            />
          </div>
        )}
      </div>
      <div ref={boardRef} className="@container relative">
        {units.map((unit, unitIndex) => {
          const lastTileIndex = unit.tiles.length - 1
          const cardTileIndex = unit.tiles.findIndex(tile => tile.key === cardTileKey)
          return (
            <div key={unit.key} className="mt-10 first:mt-0" data-unit-key={unit.key}>
              <PathUnitHeader
                completedTileCount={countDisplayedCompletedTiles(unit, display)}
                isCelebrating={celebration.celebratingUnitKey === unit.key}
                isCoveredByStickyBand={stickyBand.isShown && stickyBand.unitKey === unit.key}
                unit={unit}
              />
              {/* 高さを style で決めているので、カードの分の空きは padding ではなく margin で足す */}
              <div
                className={`relative select-none ${cardTileIndex >= 0 ? TRACK_WITH_CARD_CLASS : ""}`}
                style={{
                  "--next-card-below-space": `${NEXT_CARD_BELOW_SPACE}px`,
                  "--next-card-footer-height": cardFooter ? `${NEXT_CARD_FOOTER_SPACE}px` : "0px",
                  "--next-card-side-space": `${NEXT_CARD_SIDE_SPACE}px`,
                  "height": calculateTrackHeight(unit.tiles.length),
                  "marginBottom": cardTileIndex >= 0 ? buildNextCardTrackMargin(lastTileIndex - cardTileIndex) : undefined,
                } as CSSProperties}
              >
                {/* 光の輪はつなぎとマスより先に置き、その下の床に描く */}
                {unit.tiles.map((tile, tileIndex) => {
                  if (tile.key !== lumiTileKey) return null
                  const offset = resolveTileOffset(tileIndex, unitIndex)
                  const stand = resolveLumiStand({ isReward: tileIndex === lastTileIndex, offset })
                  return <PathFloorGlow key={tile.key} left={buildLumiStandLeft(offset, stand.x)} top={calculateTileTop(tileIndex) + stand.y} />
                })}
                {boardWidth !== null && (
                  <PathConnectors boardWidth={boardWidth} completedTileKeys={display.completedTileKeys} tiles={unit.tiles} unitIndex={unitIndex} />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  const displayedTile = { ...tile, state: resolveDisplayedTileState(tile, display) }
                  return (
                    <PathTile
                      key={tile.key}
                      ariaLabel={buildTileAriaLabel({ tile: displayedTile, tileIndex, unitOrder: unit.order })}
                      hasLumi={tile.key === lumiTileKey}
                      href={resolveTileHref(displayedTile)}
                      icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastTileIndex, tile: displayedTile })}
                      isLighting={celebration.lightingTileKey === tile.key}
                      isReward={tileIndex === lastTileIndex}
                      offset={resolveTileOffset(tileIndex, unitIndex)}
                      state={displayedTile.state}
                      tileKey={tile.key}
                      top={calculateTileTop(tileIndex)}
                      onUnavailablePress={() => {
                        if (displayedTile.state === "locked") {
                          setUnavailableTileHint(null)
                          setLockedCardTileKey(tile.key)
                          return
                        }
                        setLockedCardTileKey(null)
                        setUnavailableTileHint({ message: buildUnavailableTileHint(displayedTile), tileKey: tile.key })
                      }}
                    />
                  )
                })}
                {lastTileIndex >= 0 && (
                  <PathRewardCage
                    isBursting={celebration.celebratingUnitKey === unit.key}
                    offset={resolveTileOffset(lastTileIndex, unitIndex)}
                    state={resolveCageState({ display, isOpening: celebration.openingUnitKey === unit.key, unit })}
                    top={calculateTileTop(lastTileIndex)}
                  />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  if (tile.key !== lumiTileKey) return null
                  const offset = resolveTileOffset(tileIndex, unitIndex)
                  return (
                    <PathLumi
                      key={tile.key}
                      fadingPose={celebration.fadingLumiPose}
                      hasJumpPose={celebration.hasJumpPose}
                      offset={offset}
                      pose={displayedLumiPose}
                      preloadPoses={celebration.preloadPoses}
                      stand={resolveLumiStand({ isReward: tileIndex === lastTileIndex, offset })}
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
                      arrival={celebration.nextCardArrival}
                      eyebrow={buildNextCardEyebrow({ isPathCompleted: isCompleted, tileCount: unit.tiles.length, tileIndex, unitOrder: unit.order })}
                      footer={cardFooter}
                      isReward={tileIndex === lastTileIndex}
                      isSectionEntry={isTileSectionEntry({ actionHref: primaryAction.href, tile })}
                      offset={offset}
                      top={calculateTileTop(tileIndex)}
                    />
                  )
                })}
                {unit.tiles.map((tile, tileIndex) => unavailableTileHint?.tileKey === tile.key && (
                  <p
                    key={tile.key}
                    aria-hidden
                    className="absolute z-30 w-[min(100cqw-16px,280px)] -translate-x-1/2 rounded-control border border-line-strong bg-overlay px-3 py-2 text-center text-xs text-balance text-fg shadow-float [word-break:auto-phrase]"
                    style={{ left: `clamp(calc(min(100cqw - 16px, 280px) / 2 + 8px), ${buildTileLeft(resolveTileOffset(tileIndex, unitIndex))}, calc(100cqw - min(100cqw - 16px, 280px) / 2 - 8px))`, top: calculateTileTop(tileIndex) + 52 }}
                  >
                    {unavailableTileHint.message}
                  </p>
                ))}
                {unit.tiles.map((tile, tileIndex) => lockedCardTileKey === tile.key && (
                  <PathLockedTileCard
                    key={tile.key}
                    left={`clamp(calc(min(100cqw - 16px, 280px) / 2 + 8px), ${buildTileLeft(resolveTileOffset(tileIndex, unitIndex))}, calc(100cqw - min(100cqw - 16px, 280px) / 2 - 8px))`}
                    readHref={resolveLockedTileReadHref(tile)}
                    top={calculateTileTop(tileIndex) + 52}
                    onClose={closeLockedCard}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <p className="sr-only" role="status">{unavailableTileHint?.message}</p>
      {isCompleted && !celebration.isPlaying && (
        <p className="mt-4 flex items-center justify-center gap-2.5 text-[13px] text-fg-muted">
          <span aria-hidden className="size-2.5 rounded-full bg-line-strong" />
          {hasLockedTile(units) ? GRAMMAR_STEP_WITH_LOCKED_CHAPTERS.title : "次の章を準備しています"}
        </p>
      )}
    </section>
  )
}
