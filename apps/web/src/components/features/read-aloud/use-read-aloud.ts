"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { AttemptBlock, GetAttemptAudioResponse } from "@repo/api-schema"

import {
  buildReadAloudTimeline,
  calculateBlockPositionMs,
  calculateReadAloudProgress,
  findWordIndexAt,
  type ReadAloudTimeline,
  type TimelineBlock,
} from "@/features/read-aloud/read-aloud-timeline"

import { type ReadAloudRate, useReadAloudRate } from "./use-read-aloud-rate"

/**
 * 音声の情報の状態。loading は画面を開いてから取得が終わるまで、error は取得か再生の失敗（どちらも時刻表を捨ててあり、再生ボタンで取り直す）
 */
export type ReadAloudAvailability = "error" | "failed" | "loading" | "pending" | "ready"

export type ReadAloudMode = "all" | "block"

export type ReadAloudPlayback = {
  blockIndex: number
  isPlaying: boolean
  mode: ReadAloudMode
  partIndex: number
  /**
   * 読み上げ中の単語（パートの words の添字）。最初の単語より前は -1
   */
  wordIndex: number
}

export type ReadAloudReading = {
  blockIndex: number
  segmentEnd: number
  segmentStart: number
}

type UseReadAloudOptions = {
  attemptId: number
  blocks: AttemptBlock[]
  /**
   * false なら（api のできることの can_change_playback_rate が false）、保存した速度に関わらず 1 倍で鳴らし、速度を変えない
   */
  canChangeRate: boolean
  /**
   * false の間は音声の情報を取得しない（解答画面は、hydration の後に作り直す前の描画で取得しないよう false にする）。既定は true
   */
  isEnabled?: boolean
  /**
   * ブロックの中の再生位置が 1 秒を超えたとき、ブロックごとに 1 回呼ぶ
   */
  onBlockListened?: (blockIndex: number) => void
}

type FetchedAudio =
  | { availability: "error" | "failed" | "pending", timeline: null }
  | { availability: "ready", timeline: ReadAloudTimeline }

/**
 * 再生中の位置。audio のイベントと requestAnimationFrame から読むので、React の state とは別に持つ
 */
type PlaybackCursor = {
  blockIndex: number
  mode: ReadAloudMode
  partIndex: number
}

type PlaybackUpdate = (current: ReadAloudPlayback | null) => ReadAloudPlayback | null

type PlayerEvents = {
  /**
   * 音声の読み込みの失敗など。再生は止めてから呼ぶ（呼び出し側は時刻表を捨てて、次の再生ボタンでマニフェストを取り直す）
   */
  onError: () => void
  onListened: (blockIndex: number) => void
  onPlaybackChange: (update: PlaybackUpdate) => void
}

type ReadAloudPlayer = ReturnType<typeof createReadAloudPlayer>

/**
 * この再生位置（ブロックの中のミリ秒）を超えたら「聞いた段落」に数える
 */
const LISTENED_THRESHOLD_MS = 1000

/**
 * 挑戦の音声のマニフェストを `/api/attempts/{attemptId}/audio` から取得し、blocks と合わせた時刻表を返す。
 * 応答が失敗なら error、音声がまだ無い・作れないときはその状態だけを返し、時刻表に入るブロックが無ければ failed にする。通信できなかったとき（中断を含む）は throw する
 */
const fetchAudioTimeline = async (attemptId: number, blocks: AttemptBlock[], signal: AbortSignal): Promise<FetchedAudio> => {
  const res = await fetch(`/api/attempts/${attemptId}/audio`, { signal })
  if (!res.ok) return { availability: "error", timeline: null }
  /**
   * レスポンスは Route Handler が api-schema で検証済みなので、ここでは型を付けるだけにする（Zod のスキーマを bundle に入れないため）
   */
  const audioManifest = await res.json() as GetAttemptAudioResponse
  if (audioManifest.status !== "ready") return { availability: audioManifest.status, timeline: null }
  const timeline = buildReadAloudTimeline(blocks, audioManifest)
  return timeline.blocks.length === 0 ? { availability: "failed", timeline: null } : { availability: "ready", timeline }
}

/**
 * 時刻表のパートを順に鳴らす読み上げのプレーヤーを作り、開始・一時停止・再開・停止・速度の変更の操作を返す。
 * audio を 1 つ使い回してパートごとに src を差し替え、再生中だけ requestAnimationFrame で読み上げ中の単語を追い、単語が変わったときだけ events.onPlaybackChange を呼ぶ
 */
const createReadAloudPlayer = (events: PlayerEvents) => {
  let audio: HTMLAudioElement | null = null
  /**
   * 次のパートを先に読み込む（ブラウザのキャッシュに載せる）だけの audio。再生はしない
   */
  let preloadAudio: HTMLAudioElement | null = null
  let timeline: ReadAloudTimeline | null = null
  let cursor: PlaybackCursor | null = null
  let rate: ReadAloudRate = 1
  let wordIndex = -1
  let frameId: number | null = null
  /**
   * 外から止めた（一時停止の操作・上部バーの一時停止・タブの切り替えなど。pause() と toggle() の一時停止）。
   * 立っている間にパートの終わり（ended）が届いたら、次のパートの src を差し替えるだけで鳴らさない（止める直前にパートが終わっていると、
   * 止めた後に ended が届いて次のパートが勝手に鳴るため）。再開（audio の play イベント。toggle の再開に加えて、メディアキー・イヤホン・
   * ブラウザのメディアコントロールで再開したときも）と、自分の操作で始めたとき（start）に下ろす
   */
  let isPauseRequested = false
  /**
   * 「聞いた段落」として通知したブロック。親も重複を除くので、二重に通知しても害は無い
   */
  const listenedBlocks = new Set<number>()

  /**
   * 時刻表から blockIndex のブロックを返す。時刻表に無ければ undefined
   */
  const findBlock = (blockIndex: number): TimelineBlock | undefined => timeline?.blocks.find(block => block.blockIndex === blockIndex)

  /**
   * 時刻表で blockIndex より後にある最初のブロックを返す。無ければ undefined
   */
  const findNextBlock = (blockIndex: number): TimelineBlock | undefined => timeline?.blocks.find(block => block.blockIndex > blockIndex)

  /**
   * current の次に鳴らす位置を返す。同じブロックの次のパート → 全文なら次のブロックの最初のパートの順で探し、無ければ（段落の再生の最後・全文の最後）null
   */
  const findNextCursor = (current: PlaybackCursor): PlaybackCursor | null => {
    const block = findBlock(current.blockIndex)
    if (block && current.partIndex + 1 < block.parts.length) return { ...current, partIndex: current.partIndex + 1 }
    const nextBlock = current.mode === "all" ? findNextBlock(current.blockIndex) : undefined
    return nextBlock ? { blockIndex: nextBlock.blockIndex, mode: "all", partIndex: 0 } : null
  }

  /**
   * 読み上げ中の単語を追う requestAnimationFrame を取り消す
   */
  const stopTracking = () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId)
    frameId = null
  }

  /**
   * 再生位置から読み上げ中の単語を求め、変わっていれば onPlaybackChange で wordIndex を更新する。ブロックの中の再生位置が
   * LISTENED_THRESHOLD_MS を超えたら、ブロックごとに 1 回だけ onListened で知らせる。次のフレームにも自分を予約する
   */
  const trackWord = () => {
    frameId = null
    const block = cursor ? findBlock(cursor.blockIndex) : undefined
    const part = cursor ? block?.parts[cursor.partIndex] : undefined
    if (!audio || !cursor || !block || !part) return

    const { blockIndex, partIndex } = cursor
    const positionMs = audio.currentTime * 1000
    const nextWordIndex = findWordIndexAt(part.words, positionMs)
    /**
     * 画面全体を毎フレーム描き直さないよう、React の state は単語が変わったときだけ更新する
     */
    if (nextWordIndex !== wordIndex) {
      wordIndex = nextWordIndex
      events.onPlaybackChange(current =>
        current && current.blockIndex === blockIndex && current.partIndex === partIndex ? { ...current, wordIndex: nextWordIndex } : current,
      )
    }
    if (!listenedBlocks.has(blockIndex) && calculateBlockPositionMs(block, partIndex, positionMs) >= LISTENED_THRESHOLD_MS) {
      listenedBlocks.add(blockIndex)
      events.onListened(blockIndex)
    }
    frameId = window.requestAnimationFrame(trackWord)
  }

  /**
   * 読み上げ中の単語を追う requestAnimationFrame を、まだ予約していなければ予約する
   */
  const startTracking = () => {
    if (frameId === null) frameId = window.requestAnimationFrame(trackWord)
  }

  /**
   * 再生中の audio を止めて src を外し、音声の読み込みを止める
   */
  const unloadAudio = () => {
    if (!audio) return
    audio.pause()
    /**
     * src="" は error イベントになるので使わない
     */
    audio.removeAttribute("src")
    audio.load()
  }

  /**
   * 再生を止めて待機に戻す。単語を追うのをやめ、再生位置・止めた印・先読みを捨てて src を外し、onPlaybackChange で playback を null にする
   */
  const stop = () => {
    stopTracking()
    cursor = null
    wordIndex = -1
    isPauseRequested = false
    preloadAudio = null
    unloadAudio()
    events.onPlaybackChange(() => null)
  }

  /**
   * element を鳴らす。自動再生の制限などで鳴らせず止まったままなら、playback を一時停止の表示にする
   */
  const playAudio = (element: HTMLAudioElement) => {
    element.play().catch(() => {
      /**
       * src を差し替えたときの中断（AbortError）も届くが、そのときは次の play が続いているので、止まったままのときだけ表示を合わせる
       */
      if (element.paused && cursor !== null) events.onPlaybackChange(current => current && { ...current, isPlaying: false })
    })
  }

  /**
   * audio の play イベントで、止めた印を下ろし、playback を再生中にして単語を追い始める
   */
  const handlePlay = () => {
    /**
     * 再開したので「止めた」印も下ろす（メディアキー・AirPods・ブラウザのメディアコントロールは toggle を通らずに audio を再開するので、
     * 下ろさないとパートの終わりで次のパートを用意するだけになり、段落の境目で止まる。shouldPlay: false の startPart は play しないので
     * play イベントは来ず、止めた後に届いたパートの終わりで次のパートを一時停止のまま用意する動きとは矛盾しない）
     */
    isPauseRequested = false
    events.onPlaybackChange(current => current && { ...current, isPlaying: true })
    startTracking()
  }

  /**
   * audio の pause イベントで、単語を追うのをやめ、playback を一時停止の表示にする（パートの終わりの pause は除く）
   */
  const handlePause = () => {
    /**
     * パートの終わりにも pause が届く。続きのパートに進むかは ended で決めるので、その間は再生中のまま見せる
     */
    if (audio?.ended) return
    stopTracking()
    events.onPlaybackChange(current => current && { ...current, isPlaying: false })
  }

  /**
   * audio の ended イベントで、次のパートへ進む。同じブロックの次のパート → 全文なら次のブロック → 終わり の順で、外から止めた後に届いたときは、
   * 次のパートを一時停止のまま用意する（再開すると次のパートの最初から鳴る）。次が無ければ止めたかに関わらず待機に戻す
   */
  const handleEnded = () => {
    stopTracking()
    if (!cursor) return
    const nextCursor = findNextCursor(cursor)
    if (!nextCursor) {
      stop()
      return
    }
    startPart(nextCursor.blockIndex, nextCursor.partIndex, nextCursor.mode, { shouldPlay: !isPauseRequested })
  }

  /**
   * audio の error イベントで、再生を止めて待機に戻し、events.onError で失敗を知らせる。止めて src を外した後の error は見ない
   */
  const handleError = () => {
    /**
     * 停止で src を外したときは再生していないので無視する
     */
    if (!cursor) return
    stop()
    events.onError()
  }

  /**
   * 再生に使う audio を返す。まだ無ければ、速度を変えても音の高さを保つ設定と、play・pause・ended・error のイベントを付けて作る
   */
  const ensureAudio = (): HTMLAudioElement => {
    if (audio) return audio
    const element = new Audio()
    element.preservesPitch = true
    /**
     * 再生中かは自分の操作ではなく audio の play / pause で決める（イヤホンが外れたなど、ブラウザが止めたときも表示を合わせる）
     */
    element.addEventListener("play", handlePlay)
    element.addEventListener("pause", handlePause)
    element.addEventListener("ended", handleEnded)
    element.addEventListener("error", handleError)
    audio = element
    return element
  }

  /**
   * 次のパート（同じブロックの次のパート、全文なら次のブロックの最初のパート）を、鳴らさない audio で先に読み込む。
   * 次が無ければ先読みを捨て、同じ URL を読み込んでいれば何もしない
   */
  const preloadNextPart = (blockIndex: number, partIndex: number, mode: ReadAloudMode) => {
    const nextPart = findBlock(blockIndex)?.parts[partIndex + 1] ?? (mode === "all" ? findNextBlock(blockIndex)?.parts[0] : undefined)
    if (!nextPart) {
      preloadAudio = null
      return
    }
    if (preloadAudio?.src === nextPart.url) return
    const element = new Audio()
    element.preload = "auto"
    element.src = nextPart.url
    /**
     * 参照を持っておくのは、解放されると読み込みが止まることがあるため
     */
    preloadAudio = element
  }

  /**
   * blockIndex のブロックの partIndex のパートへ src を差し替え、playback をその位置にして最初から鳴らし、次のパートを先読みする。
   * shouldPlay が false なら差し替えるだけで鳴らさず、一時停止の表示にする
   */
  const startPart = (blockIndex: number, partIndex: number, mode: ReadAloudMode, options: { shouldPlay: boolean }) => {
    const part = findBlock(blockIndex)?.parts[partIndex]
    if (!part) return
    const element = ensureAudio()
    stopTracking()
    cursor = { blockIndex, mode, partIndex }
    wordIndex = -1
    events.onPlaybackChange(current => ({
      blockIndex,
      /**
       * パートの終わりの pause は audio.ended のため handlePause が表示に反映しないので、鳴らさないときはここで一時停止の表示に合わせる
       */
      isPlaying: options.shouldPlay && (current?.isPlaying ?? false),
      mode,
      partIndex,
      wordIndex: -1,
    }))
    element.src = part.url
    /**
     * src を差し替えると playbackRate が defaultPlaybackRate に戻るので、差し替えた後に設定する
     */
    element.defaultPlaybackRate = rate
    element.playbackRate = rate
    if (options.shouldPlay) playAudio(element)
    preloadNextPart(blockIndex, partIndex, mode)
  }

  /**
   * 止めた印（isPauseRequested）を立てて一時停止する。パートの終わり（audio.ended）で止まっている間に呼んでも、続く ended で次のパートを鳴らさない
   */
  const requestPause = () => {
    isPauseRequested = true
    audio?.pause()
  }

  return {
    /**
     * 再生を止めて src を外し、再生位置・止めた印・先読みを捨てる。stop と違い onPlaybackChange を呼ばない（React の state を更新しない）
     */
    dispose: () => {
      stopTracking()
      cursor = null
      isPauseRequested = false
      preloadAudio = null
      unloadAudio()
    },
    /**
     * 再生中・一時停止中の位置を返す。待機中は null
     */
    getCursor: (): PlaybackCursor | null => cursor,
    /**
     * 再生中・一時停止中なら、止めた印を立てて一時停止する。待機中は何もしない
     */
    pause: () => {
      if (cursor) requestPause()
    },
    /**
     * 再生速度を nextRate に変える。audio があればすぐに効かせ、次に差し替えるパートにも使う
     */
    setRate: (nextRate: ReadAloudRate) => {
      rate = nextRate
      if (!audio) return
      audio.defaultPlaybackRate = nextRate
      audio.playbackRate = nextRate
    },
    /**
     * 時刻表と速度を受け取り、blockIndex のブロックの最初から鳴らす。全文は最後のブロックまで、段落はそのブロックだけを読む
     */
    start: (input: { blockIndex: number, mode: ReadAloudMode, rate: ReadAloudRate, timeline: ReadAloudTimeline }) => {
      timeline = input.timeline
      rate = input.rate
      isPauseRequested = false
      startPart(input.blockIndex, 0, input.mode, { shouldPlay: true })
    },
    stop,
    /**
     * 再生中なら一時停止し、一時停止中なら続きから鳴らす。パートの終わり（ended が届く前）は再生中として扱い、一時停止にする
     */
    toggle: () => {
      if (!audio || !cursor) return
      /**
       * paused だけで見ると、終わったパートを最初から鳴らし直してしまうので、ended のときは再生中として扱う
       */
      if (audio.paused && !audio.ended) {
        isPauseRequested = false
        playAudio(audio)
        return
      }
      requestPause()
    },
  }
}

/**
 * 挑戦の本文の読み上げを扱う。開くと音声の時刻表を取得し、全文・段落の再生、一時停止、停止、速度の変更の操作と、
 * 再生の状態・読み上げ中の単語の位置・進みを返す。返す関数はすべて参照が変わらず、タブが隠れると一時停止する
 */
export function useReadAloud({ attemptId, blocks, canChangeRate, isEnabled = true, onBlockListened }: UseReadAloudOptions): {
  availability: ReadAloudAvailability
  /**
   * 待機中は null
   */
  playback: ReadAloudPlayback | null
  progress: number
  rate: ReadAloudRate
  /**
   * 単語が無いとき null
   */
  reading: ReadAloudReading | null
  pause: () => void
  playBlock: (blockIndex: number) => void
  setRate: (rate: ReadAloudRate) => void
  stop: () => void
  togglePlay: () => void
} {
  const [availability, setAvailability] = useState<ReadAloudAvailability>("loading")
  const [timeline, setTimeline] = useState<ReadAloudTimeline | null>(null)
  const [playback, setPlayback] = useState<ReadAloudPlayback | null>(null)
  /**
   * 増やすと音声の情報を取り直す（取得・再生の失敗の後に再生ボタンを押したとき）
   */
  const [fetchCount, setFetchCount] = useState(0)
  const [savedRate, saveRate] = useReadAloudRate()
  const rate: ReadAloudRate = canChangeRate ? savedRate : 1

  /**
   * 操作の関数の参照を変えないよう、最新の値を ref にも持つ（イベントハンドラーからだけ読む）
   */
  const availabilityRef = useRef<ReadAloudAvailability>("loading")
  const timelineRef = useRef<ReadAloudTimeline | null>(null)
  const rateRef = useRef(rate)
  const onBlockListenedRef = useRef(onBlockListened)
  /**
   * 初めて再生するときに作る
   */
  const playerRef = useRef<ReadAloudPlayer | null>(null)

  useEffect(() => {
    rateRef.current = rate
  }, [rate])

  useEffect(() => {
    onBlockListenedRef.current = onBlockListened
  }, [onBlockListened])

  /**
   * 音声の状態を、操作の関数が読む ref と画面に出す state の両方に入れる
   */
  const updateAvailability = useCallback((nextAvailability: ReadAloudAvailability) => {
    availabilityRef.current = nextAvailability
    setAvailability(nextAvailability)
  }, [])

  /**
   * 画面を開いた後に取得する（挑戦の取得のレスポンスを重くしない。押す前に「準備中」を出すため、押したときではなく開いたときに取る）。
   * 画面を離れた後に届いた結果は捨てる
   */
  useEffect(() => {
    if (!isEnabled) return
    const controller = new AbortController()
    fetchAudioTimeline(attemptId, blocks, controller.signal)
      .then((fetchedAudio) => {
        if (controller.signal.aborted) return
        timelineRef.current = fetchedAudio.timeline
        setTimeline(fetchedAudio.timeline)
        updateAvailability(fetchedAudio.availability)
      })
      .catch(() => {
        if (!controller.signal.aborted) updateAvailability("error")
      })
    return () => controller.abort()
  }, [attemptId, blocks, fetchCount, isEnabled, updateAvailability])

  /**
   * 取得・再生に失敗したことにして、時刻表を捨て、音声の状態を error にする（次の再生ボタンでマニフェストを取り直す）
   */
  const markPlaybackFailed = useCallback(() => {
    /**
     * 再公開で音声が作り直されて古い mp3 が消えていると、同じ時刻表の URL では失敗し続けるので、時刻表を捨てる
     */
    timelineRef.current = null
    setTimeline(null)
    updateAvailability("error")
  }, [updateAvailability])

  /**
   * 読み上げのプレーヤーを返す。初めて呼んだときに作り、それからは同じものを返す
   */
  const getPlayer = useCallback((): ReadAloudPlayer => {
    playerRef.current ??= createReadAloudPlayer({
      onError: markPlaybackFailed,
      onListened: blockIndex => onBlockListenedRef.current?.(blockIndex),
      onPlaybackChange: setPlayback,
    })
    return playerRef.current
  }, [markPlaybackFailed])

  /**
   * 今の速度で、時刻表の blockIndex のブロックから mode（全文・段落だけ）の再生を始める
   */
  const startPlayback = useCallback((currentTimeline: ReadAloudTimeline, blockIndex: number, mode: ReadAloudMode) => {
    getPlayer().start({ blockIndex, mode, rate: rateRef.current, timeline: currentTimeline })
  }, [getPlayer])

  /**
   * 再生のボタンの操作。待機中なら最初のブロックから全文を鳴らし、再生中・一時停止中なら一時停止と再開を切り替える。
   * 取得・再生に失敗した後は、音声の情報を取り直すだけにする
   */
  const togglePlay = useCallback(() => {
    /**
     * 取得・再生の失敗の後は取り直すだけ（取り直したら待機に戻り、もう一度押すと再生する）
     */
    if (availabilityRef.current === "error") {
      updateAvailability("loading")
      setFetchCount(count => count + 1)
      return
    }
    const currentTimeline = timelineRef.current
    const firstBlock = currentTimeline?.blocks[0]
    if (availabilityRef.current !== "ready" || !currentTimeline || !firstBlock) return
    const player = getPlayer()
    if (player.getCursor() === null) startPlayback(currentTimeline, firstBlock.blockIndex, "all")
    else player.toggle()
  }, [getPlayer, startPlayback, updateAvailability])

  /**
   * blockIndex の段落だけを鳴らす。その段落だけを再生中・一時停止中なら、一時停止と再開を切り替える。音声の準備ができていないか、時刻表に無い段落なら何もしない
   */
  const playBlock = useCallback((blockIndex: number) => {
    const currentTimeline = timelineRef.current
    if (availabilityRef.current !== "ready" || !currentTimeline) return
    if (!currentTimeline.blocks.some(block => block.blockIndex === blockIndex)) return
    const player = getPlayer()
    const cursor = player.getCursor()
    if (cursor?.blockIndex === blockIndex && cursor.mode === "block") player.toggle()
    else startPlayback(currentTimeline, blockIndex, "block")
  }, [getPlayer, startPlayback])

  /**
   * 再生中なら一時停止する。まだ一度も鳴らしていなければ何もしない
   */
  const pause = useCallback(() => {
    playerRef.current?.pause()
  }, [])

  /**
   * 再生を止めて待機に戻す（playback を null にする）
   */
  const stop = useCallback(() => {
    playerRef.current?.stop()
    setPlayback(null)
  }, [])

  /**
   * 読み上げの速度を nextRate に変えて保存し、鳴っている音声にもすぐ効かせる。速度を変えられないときは何もしない
   */
  const setRate = useCallback((nextRate: ReadAloudRate) => {
    if (!canChangeRate) return
    saveRate(nextRate)
    playerRef.current?.setRate(nextRate)
  }, [canChangeRate, saveRate])

  /**
   * 画面を離れたとき（タブの切り替え）は一時停止する。タイマーが止まるのと合わせる
   */
  useEffect(() => {
    /**
     * タブが隠れたら一時停止する
     */
    const pauseOnHidden = () => {
      if (document.visibilityState === "hidden") playerRef.current?.pause()
    }
    document.addEventListener("visibilitychange", pauseOnHidden)
    return () => document.removeEventListener("visibilitychange", pauseOnHidden)
  }, [])

  useEffect(() => () => {
    playerRef.current?.dispose()
    playerRef.current = null
  }, [])

  const playingPart = playback && timeline ? timeline.blocks.find(block => block.blockIndex === playback.blockIndex)?.parts[playback.partIndex] : undefined
  const readingWord = playback && playback.wordIndex >= 0 ? playingPart?.words[playback.wordIndex] : undefined
  const reading: ReadAloudReading | null = playback && readingWord
    ? { blockIndex: playback.blockIndex, segmentEnd: readingWord.segmentEnd, segmentStart: readingWord.segmentStart }
    : null
  /**
   * 単語の単位で進める（ミニプレーヤーが幅の変化を補間する）
   */
  const progress = playback && timeline
    ? calculateReadAloudProgress(timeline, { blockIndex: playback.blockIndex, mode: playback.mode, partIndex: playback.partIndex, positionMs: readingWord?.startMs ?? 0 })
    : 0

  return { availability, pause, playback, playBlock, progress, rate, reading, setRate, stop, togglePlay }
}
