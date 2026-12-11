"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * 再生中のもの。word は単語の発音、sentence は 1 文
 */
export type PronunciationTarget = "sentence" | "word"

/**
 * 鳴らす mp3。1 文は段落の音声のうちの区間（startMs〜endMs）だけを鳴らし、単語は最初から最後まで鳴らす
 */
export type PronunciationSource = { endMs?: number, startMs?: number, url: string }

export type Pronunciation = {
  playing: PronunciationTarget | null
  /**
   * 単語の mp3 を先に読んでおく（カードが出たとき）
   */
  preload: (url: string) => void
  stop: () => void
  /**
   * 同じものを再生中なら止める。別のものを再生中なら止めてから鳴らす
   */
  toggle: (target: PronunciationTarget, source: PronunciationSource) => void
}

/**
 * 今の再生。token は再生ごとに作り、前の再生の後始末（play() の失敗・ended）が次の再生を止めないようにする
 */
type ActivePlayback = {
  audio: HTMLAudioElement
  cleanup: () => void
  source: PronunciationSource
  target: PronunciationTarget
  token: symbol
}

/**
 * 先に読み込む設定（preload が auto）の audio を作り、url があれば src に入れる
 */
const createAudio = (url?: string): HTMLAudioElement => {
  const audio = new Audio()
  audio.preload = "auto"
  if (url) audio.src = url
  return audio
}

/**
 * audio を止めて src を外し、音声の読み込みを止める
 */
const unloadAudio = (audio: HTMLAudioElement) => {
  audio.pause()
  /**
   * src="" は error イベントになるので使わない
   */
  audio.removeAttribute("src")
  audio.load()
}

/**
 * 単語カードの単語と 1 文の発音を鳴らす・止める操作と、今鳴っているもの（playing）を返す。
 * 1 文は段落の mp3 を鳴らす HTMLAudioElement を 1 つ使い回して区間（startMs〜endMs）だけを鳴らし、単語は preload で URL ごとに作っておいた Audio を鳴らす。
 * タブが隠れると止め、画面を離れると止めて読んでおいた mp3 を手放す
 */
export function usePronunciation(): Pronunciation {
  const [playing, setPlaying] = useState<PronunciationTarget | null>(null)
  const activePlaybackRef = useRef<ActivePlayback | null>(null)
  const sentenceAudioRef = useRef<HTMLAudioElement | null>(null)
  /**
   * 1 回分は最大 10 語なので、URL ごとの Audio の数に上限は置かない
   */
  const wordAudiosRef = useRef(new Map<string, HTMLAudioElement>())

  /**
   * 今の再生を止めて、付けたイベントと終わりの見張りを外し、playing を null にする
   */
  const stop = useCallback(() => {
    const activePlayback = activePlaybackRef.current
    activePlaybackRef.current = null
    if (activePlayback) {
      activePlayback.cleanup()
      activePlayback.audio.pause()
    }
    setPlaying(null)
  }, [])

  /**
   * url の audio を作り、今の再生でない audio が鳴り始めたら止めるようにする（止めた後に、メディアキー・ロック画面・メディアの通知から再開されたとき）。
   * 自分の再生は play() の前に activePlaybackRef に入れるので止めない
   */
  const createGuardedAudio = useCallback((url?: string): HTMLAudioElement => {
    const audio = createAudio(url)
    audio.addEventListener("play", () => {
      /**
       * 止め直さないと、表示は止まったまま段落の最後まで鳴る
       */
      if (activePlaybackRef.current?.audio !== audio) audio.pause()
    })
    return audio
  }, [])

  /**
   * url の単語の発音の audio を返す。まだ作っていなければ作って、URL ごとに持っておく
   */
  const ensureWordAudio = useCallback((url: string): HTMLAudioElement => {
    const existingAudio = wordAudiosRef.current.get(url)
    if (existingAudio) return existingAudio
    const audio = createGuardedAudio(url)
    wordAudiosRef.current.set(url, audio)
    return audio
  }, [createGuardedAudio])

  /**
   * 単語の発音の mp3 を、鳴らす前に読み込んでおく
   */
  const preload = useCallback((url: string) => {
    ensureWordAudio(url)
  }, [ensureWordAudio])

  /**
   * target（単語か 1 文）の発音を source で鳴らす。同じもの（同じ URL・同じ始めの位置）を再生中なら止めるだけにし、別のものを再生中なら止めてから鳴らす。
   * 1 文は区間の終わりを過ぎたら止め、鳴り終わり・失敗・一時停止で playing を戻す
   */
  const toggle = useCallback((target: PronunciationTarget, source: PronunciationSource) => {
    /**
     * 同じ段落の mp3 を別のカードの 1 文で鳴らすこともあるので、URL に加えて始めの位置でも比べる
     */
    const activePlayback = activePlaybackRef.current
    const isSamePlayback = activePlayback?.target === target && activePlayback.source.url === source.url && activePlayback.source.startMs === source.startMs
    stop()
    if (isSamePlayback) return

    let audio: HTMLAudioElement
    if (target === "word") {
      audio = ensureWordAudio(source.url)
    } else {
      sentenceAudioRef.current ??= createGuardedAudio()
      audio = sentenceAudioRef.current
      if (audio.getAttribute("src") !== source.url) audio.src = source.url
    }
    /**
     * 読み込みに失敗した audio は play() しても読み込み直さないので、押すたびに読み込み直す（回線が戻った後に鳴るように）
     */
    if (audio.error !== null) audio.load()

    const token = Symbol(target)
    const startSeconds = (source.startMs ?? 0) / 1000
    /**
     * 区間の終わりは次の単語の始まりで、文の後の間を含むので、余白は足さない
     */
    const stopAtMs = source.endMs ?? null
    let frameId: number | null = null

    /**
     * この再生がまだ今の再生なら止める
     */
    const stopIfStillActive = () => {
      if (activePlaybackRef.current?.token === token) stop()
    }
    /**
     * 1 文の区間の終わり（stopAtMs）を過ぎたら止め、過ぎていなければ次のフレームでもう一度見る
     */
    const watchSentenceEnd = () => {
      frameId = null
      if (stopAtMs !== null && !audio.seeking && audio.currentTime * 1000 >= stopAtMs) {
        stopIfStillActive()
        return
      }
      frameId = window.requestAnimationFrame(watchSentenceEnd)
    }
    /**
     * 再生位置が始めの位置（startSeconds）からずれていれば、始めの位置に合わせ直す
     */
    const seekToStart = () => {
      if (Math.abs(audio.currentTime - startSeconds) > 0.05) audio.currentTime = startSeconds
    }
    /**
     * この再生のために audio に付けたイベントを外し、区間の終わりの見張りを取り消す
     */
    const cleanup = () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      audio.removeEventListener("ended", stopIfStillActive)
      audio.removeEventListener("error", stopIfStillActive)
      audio.removeEventListener("pause", stopIfStillActive)
      audio.removeEventListener("loadedmetadata", seekToStart)
    }

    audio.addEventListener("ended", stopIfStillActive)
    audio.addEventListener("error", stopIfStillActive)
    /**
     * イヤホンが外れた・メディアキーなど、ブラウザや OS が止めたときも表示を戻す（自分で止めるときは cleanup の後に pause するので届かない）
     */
    audio.addEventListener("pause", stopIfStillActive)
    /**
     * 読み込み前に入れた開始位置を使わないブラウザのために、読み込めたら合わせ直す
     */
    if (audio.readyState < HTMLMediaElement.HAVE_METADATA) audio.addEventListener("loadedmetadata", seekToStart, { once: true })
    activePlaybackRef.current = { audio, cleanup, source, target, token }
    setPlaying(target)

    /**
     * Safari は利用者の操作の中で play() を呼ばないと鳴らさないので、読み込みを待たずに play() を呼び、
     * 始める位置は play() の前に currentTime に入れておく（読み込み前に入れた値は再生の開始位置になる）
     */
    audio.currentTime = startSeconds
    /**
     * 自動再生の制限・読み込めない mp3 は、押す前の状態に戻すだけにする（止めた・切り替えたときの中断も届くが、token が違うので何もしない）
     */
    audio.play()
      .then(() => {
        if (stopAtMs !== null && activePlaybackRef.current?.token === token) frameId = window.requestAnimationFrame(watchSentenceEnd)
      })
      .catch(stopIfStillActive)
  }, [createGuardedAudio, ensureWordAudio, stop])

  /**
   * タブを隠したら止める。画面を離れたら止めて、読んでおいた mp3 を手放す
   */
  useEffect(() => {
    /**
     * タブが隠れたら発音を止める
     */
    const stopOnHidden = () => {
      if (document.visibilityState === "hidden") stop()
    }
    document.addEventListener("visibilitychange", stopOnHidden)
    const wordAudios = wordAudiosRef.current
    return () => {
      document.removeEventListener("visibilitychange", stopOnHidden)
      stop()
      for (const audio of wordAudios.values()) unloadAudio(audio)
      wordAudios.clear()
      if (sentenceAudioRef.current) unloadAudio(sentenceAudioRef.current)
    }
  }, [stop])

  return { playing, preload, stop, toggle }
}
