"use client"

import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"

import { FIREFLY_CAGE_OPEN_MS } from "@/components/features/path/FireflyCage"
import {
  clearTileLights,
  fadeOutLumiPose,
  finishBoardAnimations,
  isNextCardActionInView,
  type JumpCallbacks,
  playInPlaceStep,
  playInstantLights,
  playJumpStep,
  playReducedJumpStep,
  readStepRevealTarget,
  scrollWindowTo,
  waitForCageOpen,
  waitForJumpPose,
} from "@/components/features/path/jump-animation"
import type { LumiPose } from "@/components/ui/lumi-poses"
import {
  applyInstantTiles,
  applyJumpStep,
  buildCelebrationAnnouncement,
  buildSettledDisplay,
  hasLumiCelebration,
  type JumpStep,
  type PathDisplayState,
  planJumpSequence,
  rewindPendingTiles,
} from "@/features/path/jump-sequence"
import type { LearningPathUnit } from "@/features/path/path-labels"
import { waitForPageTransitionEnd } from "@/libs/page-transition"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"
import { useIsClient } from "@/libs/use-is-client"

export type AcknowledgeCelebrationsAction = (tileKeys: string[]) => Promise<{ status: "failed" | "saved" }>

export type CelebrationLumiPose = "celebrate" | "look-up-left" | "look-up-right"

/**
 * 次の 1 マスのカードの出方。held はルミが着地するまで見せずに待ち、arriving は縮んだ形から出し、shown は初めから出す
 */
export type NextCardArrival = "arriving" | "held" | "shown"

/**
 * 現在地へのスクロールが落ち着いてから始める
 */
const START_DELAY_MS = 300

const JUMP_POSE_WAIT_MS = 1500

/**
 * ルミが次のマスに着地する前でも、演出を始めてからこの時間で次の 1 マスのカードを出し、主要ボタンを長く待たせない
 */
const NEXT_CARD_HOLD_LIMIT_MS = 1000

/**
 * 画面を押して演出を飛ばしたとき、指を離してからこの時間 click が来なければ（長押しなど）、待たせていたカードを出す
 */
const PRESS_CLICK_WAIT_MS = 300

const CELEBRATE_AFTER_LANDING_MS = 900

/**
 * 着地から、籠の口から出た光の粒が消えるまで
 */
const UNIT_CELEBRATION_MS = 1280

/**
 * 動きを減らす設定で、籠が開いた・マスを塗った状態を見せておく時間（画面がすぐに移るので、止めないと塗った状態が一瞬で消える）
 */
const REDUCED_HOLD_MS = 600

/**
 * ユニットを終えて止まったとき、喜ぶ絵を着地からこの時間まで残してから、開き直したときと同じ待機の絵に替える。
 * 喜ぶのは着地から 900ms 後で、演出の終わり（1.28 秒）に替えると 0.4 秒ほどしか見えないため
 */
const CELEBRATE_HOLD_AFTER_LANDING_MS = 2400

const UNIT_CELEBRATION_POSES: readonly LumiPose[] = ["celebrate", "look-up-left", "look-up-right"]

const NO_POSES: readonly LumiPose[] = []

/**
 * このタブで記録できたマス。戻るボタンでホームに戻ると、Next.js は記録の前に取ったボードのデータを使い回すので、同じ完了でもう一度演出しないよう除く。
 * 記録は演出の後（ブラウザの中）でしか足さないので、サーバーの描画では空のまま
 */
const acknowledgedTileKeys = new Set<string>()

/**
 * 報酬のマスの籠の側（data-cage-side）から、ルミが籠を見上げる絵を選ぶ。右なら look-up-right、左なら look-up-left、籠の側が無いマスなら celebrate
 */
const resolveLookUpPose = (board: HTMLElement, tileKey: string): CelebrationLumiPose => {
  const cageSide = board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)?.dataset.cageSide
  if (cageSide === undefined) return "celebrate"
  // 籠を見上げる絵は左右反転で作らず、籠の側で選ぶ
  return cageSide === "right" ? "look-up-right" : "look-up-left"
}

/**
 * 演出の 1 歩（step）と同じ画面でまとめて塗る取り残しのマスのキーを返す。その場で塗る歩なら演出の並びの取り残しのマス（instantStrandedTileKeys）、跳ぶ歩なら空
 */
const listStrandedTileKeysOfStep = ({ instantStrandedTileKeys, step }: { instantStrandedTileKeys: string[], step: JumpStep }): string[] =>
  step.isInPlace ? instantStrandedTileKeys : []

/**
 * 演出の 1 歩（step）で塗るマスと一緒にまとめて塗るマス（instantTileKeys）・跳ぶところ・ユニットを終える歩の籠を見せるスクロールの位置を、
 * 画面の要素から測って返す。もう画面に入っていれば null
 */
const readRevealTargetOfStep = ({ board, instantTileKeys, isReduced, step }: { board: HTMLElement, instantTileKeys: string[], isReduced: boolean, step: JumpStep }): number | null =>
  readStepRevealTarget({
    board,
    instantTileKeys,
    isCompletingUnit: step.completesUnitKey !== null,
    isReduced,
    jump: step.isInPlace ? null : { toTileKey: step.toTileKey },
    tileKey: step.fromTileKey,
  })

/**
 * ボードの跳ぶ演出を進め、ボードに描く状態（マスの状態・ルミのマスと絵・塗っているマス・開く籠・次の 1 マスのカードの出方・読み上げの文）を返す。
 * 演出待ちのマスを巻き戻した状態から描き、ハイドレーションの後に頁の切り替えの動きが終わるのを待ってから 1 マスずつ跳ばせて（取り残しを埋めたマスはルミを動かさずにその場で塗り）
 * api の状態にそろえ、キーか画面を押すと飛ばす。クライアントの遷移で開いた（ほかの頁から戻った）ボードでルミが跳ぶときは、次の 1 マスのカード（cardTileKey のマスに付く）を
 * ルミがそのマスに着地するまで出さない（NEXT_CARD_HOLD_LIMIT_MS まで。画面を押して飛ばしたときは、その押しの click が済むまで。
 * 塗るマス・跳ぶところ・籠を見せるために送った画面でカードの主要ボタンが隠れるときは、画面を戻すまで）。
 * 最後まで見たとき・飛ばしたときに演出待ちのマスのキーを acknowledgeAction で記録する。途中で画面を離れたら記録せず、次に開いたときにもう一度演出する。
 * 演出の前に最初の歩を見せる位置へ送る scrollToFirstStep も返す
 */
export function useJumpCelebration({
  acknowledgeAction,
  boardRef,
  cardTileKey,
  currentTileKey,
  pendingTileKeys,
  settledLumiPose,
  units,
}: {
  acknowledgeAction: AcknowledgeCelebrationsAction
  boardRef: RefObject<HTMLElement | null>
  cardTileKey: string | null
  currentTileKey: string | null
  pendingTileKeys: string[]
  /**
   * 演出の後に待機する絵（開き直したときの絵）。ユニットを終えた後に喜ぶ絵から替えるので、先に読んでおく
   */
  settledLumiPose: LumiPose
  units: LearningPathUnit[]
}) {
  const unacknowledgedTileKeys = useMemo(() => pendingTileKeys.filter(key => !acknowledgedTileKeys.has(key)), [pendingTileKeys])
  const plan = useMemo(
    () => planJumpSequence({ currentTileKey, pendingTileKeys: unacknowledgedTileKeys, units }),
    [currentTileKey, unacknowledgedTileKeys, units],
  )
  const settledDisplay = useMemo(() => buildSettledDisplay({ currentTileKey, units }), [currentTileKey, units])
  const hasCelebration = plan.steps.length > 0
  // サーバーで描く HTML も演出の前の状態にして、完了の色から灰色へ戻るちらつきを出さない
  const [playingDisplay, setPlayingDisplay] = useState<PathDisplayState>(() => rewindPendingTiles({ currentTileKey, plan, units }))
  const [playingLumiTileKey, setPlayingLumiTileKey] = useState(playingDisplay.currentTileKey)
  const [isPlaying, setIsPlaying] = useState(hasCelebration)
  const [hasJumpPose, setHasJumpPose] = useState(false)
  const [isPreloadingPoses, setIsPreloadingPoses] = useState(false)
  const [lumiPose, setLumiPose] = useState<CelebrationLumiPose | null>(null)
  const [fadingLumiPose, setFadingLumiPose] = useState<CelebrationLumiPose | null>(null)
  const [lightingTileKey, setLightingTileKey] = useState<string | null>(null)
  const [celebratingUnitKey, setCelebratingUnitKey] = useState<string | null>(null)
  const [openingUnitKey, setOpeningUnitKey] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const isAfterHydration = useIsClient()
  // 隠したカードを出すタイマーはハイドレーションの後にしか動かず、直接開いた頁では遅い端末で主要ボタンが長く隠れるので、最初から隠すのはクライアントの遷移で開いたときだけにする
  const [nextCardArrival, setNextCardArrival] = useState<NextCardArrival>(() => (isAfterHydration && plan.steps.some(step => !step.isInPlace) ? "held" : "shown"))
  const sound = useSoundEffects()
  const soundRef = useRef(sound)
  // 1 歩で塗るマス・跳ぶところ・籠を見せるために画面を送る前のスクロールの位置（ルミのいるマスとカードが入る位置）。送っていなければ null。
  // 最初の歩の分は、演出が始まる前に scrollToFirstStep が覚える
  const scrollYBeforeRevealRef = useRef<number | null>(null)
  const hasStartedStepsRef = useRef(false)
  // scrollToFirstStep の参照を描き直しで変えないよう、演出の並びは ref から読む
  const planRef = useRef(plan)

  useLayoutEffect(() => {
    planRef.current = plan
  }, [plan])

  /**
   * 演出の最初の歩（塗るマス・跳ぶところ・籠）が今の画面に入らなければ、その歩を見せる位置へ画面をすぐに送り、今の位置を演出の後に戻す位置として覚える。
   * 送った画面で次の 1 マスのカードの主要ボタンが隠れるなら、出しているカードも画面を戻すまで隠す。入っていれば何もせず、演出の歩を始めた後も何もしない
   */
  const scrollToFirstStep = useCallback(() => {
    const board = boardRef.current
    const currentPlan = planRef.current
    const firstStep = currentPlan.steps[0]
    // 歩を始めた後に送ると、演出がその位置から戻さないまま終わることがある
    if (!board || firstStep === undefined || hasStartedStepsRef.current) return
    const revealTarget = readRevealTargetOfStep({
      board,
      instantTileKeys: listStrandedTileKeysOfStep({ instantStrandedTileKeys: currentPlan.instantStrandedTileKeys, step: firstStep }),
      isReduced: readPrefersReducedMotion(),
      step: firstStep,
    })
    scrollYBeforeRevealRef.current = revealTarget === null ? null : window.scrollY
    if (revealTarget === null) return
    window.scrollTo({ behavior: "instant", top: revealTarget })
    // 直接開いた頁ではカードを初めから出しているので、主要ボタンが下のタブの裏に隠れたカードを跳ぶ間ずっと見せないよう、ここで隠す
    if (!isNextCardActionInView(board)) setNextCardArrival(current => (current === "shown" ? "held" : current))
  }, [boardRef])

  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  useEffect(() => {
    const board = boardRef.current
    if (!board || !hasCelebration) return
    const isReduced = readPrefersReducedMotion()
    let isCancelled = false
    let isSkipping = false
    // 画面を押して飛ばした押しが終わる（click が届く）のを待っている間は true。先にカードを出すと、同じ押しの click が出したばかりのカードのボタンに当たって次の節へ移る
    let isWaitingForPressClick = false
    let pressClickTimer: number | undefined
    /**
     * ルミの着地を待っているカードを出す。飛ばしたときは縮んだ形から出さず、最後の形で出す。画面を押して飛ばした押しが終わるまでと、
     * 塗るマス・跳ぶところ・籠を見せるために送った画面でカードの主要ボタンが隠れている間は出さない（演出の終わりに画面を戻してから出す）
     */
    const releaseNextCard = () => {
      if (isWaitingForPressClick || (scrollYBeforeRevealRef.current !== null && !isNextCardActionInView(board))) return
      setNextCardArrival(current => (current === "held" ? (isSkipping ? "shown" : "arriving") : current))
    }
    const nextCardHoldTimer = window.setTimeout(releaseNextCard, NEXT_CARD_HOLD_LIMIT_MS)
    /**
     * 画面を押して飛ばした押しの終わりを待つのをやめ、待つための登録とタイマーを外す
     */
    const stopWaitingForPressClick = () => {
      isWaitingForPressClick = false
      window.clearTimeout(pressClickTimer)
      window.removeEventListener("click", finishPressSkip, true)
      window.removeEventListener("pointercancel", finishPressSkip, true)
      window.removeEventListener("pointerup", waitForPressClickAfterRelease, true)
    }
    /**
     * 画面を押して飛ばした押しが終わった（click が届いた・スクロールになった・指を離して click が来なかった）ので、待たせていたカードを出す
     */
    const finishPressSkip = () => {
      stopWaitingForPressClick()
      releaseNextCard()
    }
    /**
     * 指を離した後、PRESS_CLICK_WAIT_MS 経っても click が来なければ押しを終える
     */
    const waitForPressClickAfterRelease = () => {
      pressClickTimer = window.setTimeout(finishPressSkip, PRESS_CLICK_WAIT_MS)
    }
    /**
     * 飛ばしたことを skipped の Promise に知らせる。skipped を作るまでは何もしない
     */
    let resolveSkip: () => void = () => undefined
    const skipped = new Promise<void>((resolve) => {
      resolveSkip = resolve
    })
    /**
     * 演出を飛ばす。飛ばした印を立てて途中の待ち（waitUnlessSkipped）をすぐに終わらせ、ボードの終わりのある動きを最後の状態にし、カードを出す。
     * 画面を押して飛ばしたときは、カードをその押しの click が済んでから出す
     */
    const skipCelebration = (event: Event) => {
      isSkipping = true
      resolveSkip()
      finishBoardAnimations(board)
      if (event.type === "pointerdown" && !isWaitingForPressClick) {
        isWaitingForPressClick = true
        window.addEventListener("click", finishPressSkip, true)
        window.addEventListener("pointercancel", finishPressSkip, true)
        window.addEventListener("pointerup", waitForPressClickAfterRelease, true)
      }
      releaseNextCard()
    }
    /**
     * ms だけ待つ。飛ばしたら、待っている途中でもすぐに戻る
     */
    const waitUnlessSkipped = async (ms: number) => Promise.race([new Promise<void>(resolve => window.setTimeout(resolve, ms)), skipped])
    /**
     * 1 歩で塗るマス・跳ぶところ・籠を見せるために送った画面を、送る前の位置（ルミのいるマスとカードが入る位置）へ戻す。動きを減らす設定では REDUCED_HOLD_MS 止めてからすぐに戻し、
     * 飛ばした後はすぐに戻し、画面を離れた後は戻さない
     */
    const restoreScrollAfterReveal = async () => {
      const top = scrollYBeforeRevealRef.current
      if (top === null || isCancelled) return
      if (isReduced) await waitUnlessSkipped(REDUCED_HOLD_MS)
      await Promise.race([scrollWindowTo({ isInstant: isReduced || isSkipping, top }), skipped])
      // 戻し終えるまで送る前の位置を残し、戻す途中に releaseNextCard がカードを出さないようにする
      scrollYBeforeRevealRef.current = null
    }
    /**
     * tileKeys のマスをいっせいに塗り（飛ばした後は塗らずに）、ボードの状態で完了にして塗りの層の動きを外す
     */
    const paintInstantTiles = async (tileKeys: string[]) => {
      if (!isSkipping) await playInstantLights(board, tileKeys)
      flushSync(() => setPlayingDisplay(current => applyInstantTiles(current, tileKeys)))
      clearTileLights(board, tileKeys)
    }

    /**
     * 演出を最初から最後まで進める。先に塗るだけの前へ進むマスを塗り、1 歩ずつ跳ばすかその場で塗り（溜まった取り残しのマスは、その場で塗る歩の前にまとめて塗り）、
     * ユニットを終えた歩では籠が開くのを待つ。
     * 塗るマス・ルミが着くマスと跳ぶ間の頭・ユニットを終える歩の籠が画面に入らないときは、その歩の前に画面を送り（動きを減らす設定で送り直すときは REDUCED_HOLD_MS 止めてから）、
     * 籠の演出の後と最後に戻す。
     * 終わったら最後の状態に描き直し、演出したマスを記録する（跳んでユニットを終えて止まったときは、喜ぶ絵をしばらく残してから待機の絵に替える）
     */
    const playCelebration = async () => {
      // jump の絵は最初の HTML に入れず、ここで置いて読み始める（最初の表示の画像と取り合わない）
      if (!isReduced && plan.steps.some(step => !step.isInPlace)) setHasJumpPose(true)
      setIsPreloadingPoses(true)
      // 動きの途中で初めて AudioContext を作ると、作る間はコマが止まるので、跳び始める前に作っておく
      soundRef.current.prepareAudioContext()
      // 頁の切り替え（ホームの頁が寄ってくる動き）が終わってから数え始め、跳ぶ時刻を切り替えの後にそろえる
      await Promise.race([waitForPageTransitionEnd(), skipped])
      await waitUnlessSkipped(START_DELAY_MS)
      if (isCancelled) return
      hasStartedStepsRef.current = true
      if (plan.instantTileKeys.length > 0) await paintInstantTiles(plan.instantTileKeys)
      let landedAt = 0
      for (const step of plan.steps) {
        if (!step.isInPlace && !isReduced) await Promise.race([waitForJumpPose(board), waitUnlessSkipped(JUMP_POSE_WAIT_MS)])
        if (isCancelled || isSkipping) break
        const isPathEnd = step.toTileKey === null
        const completesUnit = step.completesUnitKey !== null
        // その場で塗る歩ではルミは跳ばないので、ルミの絵は変えない
        const isLumiCelebrating = completesUnit && !step.isInPlace
        const instantStrandedTileKeys = listStrandedTileKeysOfStep({ instantStrandedTileKeys: plan.instantStrandedTileKeys, step })
        const revealTarget = readRevealTargetOfStep({ board, instantTileKeys: instantStrandedTileKeys, isReduced, step })
        if (revealTarget !== null) {
          // 動きを減らす設定では画面がすぐに移るので、前の歩のために送った画面を送り直す前に止め、前の歩で塗ったマスを見せる
          if (isReduced && scrollYBeforeRevealRef.current !== null) await waitUnlessSkipped(REDUCED_HOLD_MS)
          scrollYBeforeRevealRef.current ??= window.scrollY
          await Promise.race([scrollWindowTo({ isInstant: isReduced, top: revealTarget }), skipped])
          if (isCancelled || isSkipping) break
        }
        if (instantStrandedTileKeys.length > 0) {
          await paintInstantTiles(instantStrandedTileKeys)
          if (isCancelled || isSkipping) break
        }
        let cageOpened = Promise.resolve()
        // 部品が外れても動きは時計どおりに進み、finished で呼ばれるので、画面を離れた後は音も状態も変えない
        const callbacks: JumpCallbacks = {
          onLand: () => {
            if (isCancelled) return
            landedAt = performance.now()
            if (!step.isInPlace) soundRef.current.playLanding()
            flushSync(() => {
              setPlayingDisplay(current => applyJumpStep(current, step))
              setLightingTileKey(null)
              if (!step.isInPlace) setLumiPose(isLumiCelebrating ? (isPathEnd && !isReduced ? resolveLookUpPose(board, step.fromTileKey) : "celebrate") : null)
              setCelebratingUnitKey(step.completesUnitKey)
              if (!isReduced) setOpeningUnitKey(step.completesUnitKey)
              if (!step.isInPlace && (step.toTileKey ?? step.fromTileKey) === cardTileKey) releaseNextCard()
            })
            if (completesUnit && !isReduced) cageOpened = waitForCageOpen(board, step.fromTileKey) ?? waitUnlessSkipped(FIREFLY_CAGE_OPEN_MS)
          },
          onSettle: () => {
            if (isCancelled || step.isInPlace) return
            flushSync(() => setPlayingLumiTileKey(step.toTileKey ?? step.fromTileKey))
          },
          onTakeoff: () => {
            if (isCancelled) return
            soundRef.current.playTileLight()
            flushSync(() => setLightingTileKey(step.fromTileKey))
          },
        }
        if (step.isInPlace) await playInPlaceStep({ board, callbacks, isReduced, isSkipped: () => isSkipping, step })
        else if (isReduced) await playReducedJumpStep({ board, callbacks, isSkipped: () => isSkipping, step })
        else await playJumpStep({ board, callbacks, step })
        if (!completesUnit || isCancelled || isSkipping) continue
        if (isReduced) {
          // 画面を戻すときは、restoreScrollAfterReveal が戻す前に止まる
          await (scrollYBeforeRevealRef.current === null ? waitUnlessSkipped(REDUCED_HOLD_MS) : restoreScrollAfterReveal())
          continue
        }
        /**
         * 着地から ms 経つまで待つ。飛ばしたらすぐに戻る
         */
        const waitUntilAfterLanding = async (ms: number) => waitUnlessSkipped(ms - (performance.now() - landedAt))
        await waitUntilAfterLanding(CELEBRATE_AFTER_LANDING_MS)
        if (isLumiCelebrating && isPathEnd && !isSkipping) flushSync(() => setLumiPose("celebrate"))
        await Promise.race([cageOpened, skipped])
        flushSync(() => setOpeningUnitKey(null))
        await waitUntilAfterLanding(UNIT_CELEBRATION_MS)
        await restoreScrollAfterReveal()
      }
      if (isCancelled) return
      await restoreScrollAfterReveal()
      const lastStep = plan.steps.at(-1)
      const isHoldingCelebrate = lastStep !== undefined && lastStep.completesUnitKey !== null && !lastStep.isInPlace && !isSkipping
      flushSync(() => {
        releaseNextCard()
        setIsPlaying(false)
        setHasJumpPose(false)
        setLightingTileKey(null)
        setLumiPose(isHoldingCelebrate ? "celebrate" : null)
        if (!isHoldingCelebrate) setIsPreloadingPoses(false)
        setCelebratingUnitKey(null)
        setOpeningUnitKey(null)
        setAnnouncement(buildCelebrationAnnouncement({ plan, units }))
      })
      // 失敗しても画面は変えない（次にホームを開いたときにもう一度演出するだけ）
      const savingAcknowledgement = acknowledgeAction(unacknowledgedTileKeys).catch(() => null).then((result) => {
        if (result?.status === "saved") for (const key of unacknowledgedTileKeys) acknowledgedTileKeys.add(key)
      })
      if (isHoldingCelebrate) {
        await waitUnlessSkipped(CELEBRATE_HOLD_AFTER_LANDING_MS - (performance.now() - landedAt))
        if (isCancelled) return
        flushSync(() => {
          if (!isSkipping) setFadingLumiPose("celebrate")
          setLumiPose(null)
        })
        await fadeOutLumiPose(board)
        if (isCancelled) return
        flushSync(() => {
          setFadingLumiPose(null)
          setIsPreloadingPoses(false)
        })
      }
      await savingAcknowledgement
    }

    /**
     * 飛ばす操作（キーと画面を押す）を受けるのをやめる
     */
    const removeSkipListeners = () => {
      window.removeEventListener("keydown", skipCelebration)
      window.removeEventListener("pointerdown", skipCelebration)
    }
    window.addEventListener("keydown", skipCelebration)
    window.addEventListener("pointerdown", skipCelebration)
    void playCelebration().finally(removeSkipListeners)
    return () => {
      isCancelled = true
      window.clearTimeout(nextCardHoldTimer)
      removeSkipListeners()
      stopWaitingForPressClick()
    }
  }, [acknowledgeAction, boardRef, cardTileKey, hasCelebration, plan, unacknowledgedTileKeys, units])

  return {
    announcement,
    celebratingUnitKey,
    display: isPlaying ? playingDisplay : settledDisplay,
    fadingLumiPose,
    hasCelebration,
    hasJumpPose,
    isPlaying,
    lightingTileKey,
    lumiPose,
    lumiTileKey: isPlaying ? playingLumiTileKey : currentTileKey,
    nextCardArrival,
    openingUnitKey,
    preloadPoses: isPreloadingPoses && hasLumiCelebration(plan) ? [...UNIT_CELEBRATION_POSES, settledLumiPose] : NO_POSES,
    scrollToFirstStep,
  }
}
