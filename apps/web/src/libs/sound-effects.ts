"use client"

import { useCallback, useSyncExternalStore } from "react"

import { buildChoicePopSamples } from "./choice-pop"

/**
 * 効果音のオン / オフを覚えておく localStorage のキー（"off" のときだけ消す）。単語帳と解答画面で共通。
 * 単語帳だけにあったときの名前のまま。変えると、単語帳でオフにしている人の設定が消えるため
 */
const SOUND_EFFECT_STORAGE_KEY = "tech-english:vocabulary-sound"

/**
 * 「シュッ」の長さ。めくる動き（animate-card-flip の 440ms）の前半で鳴り終わる短さにする
 */
const SWISH_SECONDS = 0.14

/**
 * 音量の山（控えめにする）と、そこまでの時間（短すぎると始まりがブツッと鳴る）
 */
const SWISH_PEAK_GAIN = 0.12
const SWISH_ATTACK_SECONDS = 0.025

/**
 * 全問正解の 1 音。黄緑の明かりが灯る印象の高めの音で、120ms で上がって 0.35 秒で消える。音量の山は「シュッ」と同じくらい控えめにする
 */
const CHIME_START_HZ = 880
const CHIME_PEAK_HZ = 1320
const CHIME_RISE_SECONDS = 0.12
const CHIME_SECONDS = 0.35
const CHIME_PEAK_GAIN = 0.12
const CHIME_ATTACK_SECONDS = 0.015

/**
 * 正解の 2 音（ソから 5 度上のレへ上がる正弦波）。80ms ずらして重ね、合わせて 0.25 秒で鳴り終わる短さにして、帯を読む邪魔をしない
 */
const CORRECT_NOTE_HZ = [784, 1175]
const CORRECT_NOTE_GAP_SECONDS = 0.08
const CORRECT_NOTE_SECONDS = 0.17
const CORRECT_PEAK_GAIN = 0.1

/**
 * 不正解の 1 音。責める音に聞こえないよう、ブザーではなく低めの柔らかい三角波を短く鳴らす
 */
const WRONG_TONE_HZ = 220
const WRONG_TONE_SECONDS = 0.2
const WRONG_PEAK_GAIN = 0.08

/**
 * 音の始まりで山まで上げる時間（短すぎると始まりがブツッと鳴る）
 */
const TONE_ATTACK_SECONDS = 0.015

/**
 * 学習パスのマスが灯る 2 音（B5 から E6 へ上がる正弦波）を 80ms ずらして重ね、約 0.36 秒で鳴り終わる。着地は低い三角波を短く 1 音
 */
const TILE_LIGHT_NOTES = [
  { delaySeconds: 0, frequency: 988, seconds: 0.16 },
  { delaySeconds: 0.08, frequency: 1319, seconds: 0.28 },
]
const TILE_LIGHT_PEAK_GAIN = 0.12
const LANDING_TONE_HZ = 330
const LANDING_TONE_SECONDS = 0.09
const LANDING_PEAK_GAIN = 0.1

/**
 * ポキンの高さを鳴らすたびに変える幅（±3%。同じ音が続いて機械的に聞こえないように）
 */
const CHOICE_POP_PITCH_JITTER = 0.03

const listeners = new Set<() => void>()

/**
 * localStorage に書けなかったときの値（プライベートブラウズなど）。書けないときも、開いている間は切り替えた値で動かす
 */
let fallbackIsEnabled: boolean | null = null

/**
 * 画面をまたいで 1 つだけ使う AudioContext（1 回分を開き直すたびに作ると、閉じない context が増えるため）
 */
let sharedContext: AudioContext | null = null

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/**
 * localStorage が使えない（プライベートブラウズなど）ときは、切り替えた値か、まだ切り替えていなければオン
 */
const readIsEnabled = (): boolean => {
  if (fallbackIsEnabled !== null) return fallbackIsEnabled
  try {
    return window.localStorage.getItem(SOUND_EFFECT_STORAGE_KEY) !== "off"
  } catch {
    return true
  }
}

/**
 * 最初に鳴らすとき（ユーザーの操作の中）に作る（自動再生の制限のため）。AudioContext が無い・作れないブラウザでは null（鳴らさない）。
 * ページでまだ一度も操作していないとき（URL を直接開いた直後など）も null。作っても自動再生の制限で鳴らず、作るのに 100ms ほどかかって、その間は画面の動きが止まるため
 */
const getAudioContext = (): AudioContext | null => {
  if (sharedContext) return sharedContext
  if (typeof window.AudioContext !== "function") return null
  if (navigator.userActivation?.hasBeenActive === false) return null
  try {
    sharedContext = new AudioContext()
  } catch {
    return null
  }
  return sharedContext
}

/**
 * 紙をめくる「シュッ」を 1 回鳴らす。
 * ノイズの低い成分を落とし、中高音の帯域を上へ動かして軽く抜ける音にする。鳴らすたびに高さを ±5% 変える
 */
const playSwish = (context: AudioContext) => {
  const now = context.currentTime
  const length = Math.ceil(context.sampleRate * SWISH_SECONDS)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1

  const source = context.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = 0.95 + Math.random() * 0.1

  const highpass = context.createBiquadFilter()
  highpass.type = "highpass"
  highpass.frequency.value = 1400

  const band = context.createBiquadFilter()
  band.type = "bandpass"
  band.Q.value = 1.1
  band.frequency.setValueAtTime(2800, now)
  band.frequency.exponentialRampToValueAtTime(5600, now + SWISH_SECONDS)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(SWISH_PEAK_GAIN, now + SWISH_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + SWISH_SECONDS)

  source.connect(highpass).connect(band).connect(gain).connect(context.destination)
  source.start(now)
  source.stop(now + SWISH_SECONDS)
}

const playCompletionChime = (context: AudioContext) => {
  const now = context.currentTime
  const oscillator = context.createOscillator()
  oscillator.type = "triangle"
  oscillator.frequency.setValueAtTime(CHIME_START_HZ, now)
  oscillator.frequency.exponentialRampToValueAtTime(CHIME_PEAK_HZ, now + CHIME_RISE_SECONDS)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(CHIME_PEAK_GAIN, now + CHIME_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + CHIME_SECONDS)

  oscillator.connect(gain).connect(context.destination)
  oscillator.start(now)
  oscillator.stop(now + CHIME_SECONDS)
}

const playTone = (
  context: AudioContext,
  { frequency, peakGain, seconds, startAt, type }: { frequency: number, peakGain: number, seconds: number, startAt: number, type: OscillatorType },
) => {
  const oscillator = context.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startAt)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.linearRampToValueAtTime(peakGain, startAt + TONE_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds)

  oscillator.connect(gain).connect(context.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + seconds)
}

const playCorrectChime = (context: AudioContext) => {
  CORRECT_NOTE_HZ.forEach((frequency, index) => {
    playTone(context, {
      frequency,
      peakGain: CORRECT_PEAK_GAIN,
      seconds: CORRECT_NOTE_SECONDS,
      startAt: context.currentTime + index * CORRECT_NOTE_GAP_SECONDS,
      type: "sine",
    })
  })
}

const playWrongTone = (context: AudioContext) => {
  playTone(context, { frequency: WRONG_TONE_HZ, peakGain: WRONG_PEAK_GAIN, seconds: WRONG_TONE_SECONDS, startAt: context.currentTime, type: "triangle" })
}

const playTileLightTones = (context: AudioContext) => {
  for (const note of TILE_LIGHT_NOTES) {
    playTone(context, {
      frequency: note.frequency,
      peakGain: TILE_LIGHT_PEAK_GAIN,
      seconds: note.seconds,
      startAt: context.currentTime + note.delaySeconds,
      type: "sine",
    })
  }
}

const playLandingTone = (context: AudioContext) => {
  playTone(context, { frequency: LANDING_TONE_HZ, peakGain: LANDING_PEAK_GAIN, seconds: LANDING_TONE_SECONDS, startAt: context.currentTime, type: "triangle" })
}

const playChoicePop = (context: AudioContext) => {
  const pitchRatio = 1 - CHOICE_POP_PITCH_JITTER + Math.random() * CHOICE_POP_PITCH_JITTER * 2
  const samples = buildChoicePopSamples(context.sampleRate, pitchRatio)
  const buffer = context.createBuffer(1, samples.length, context.sampleRate)
  buffer.copyToChannel(samples, 0)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.start()
}

/**
 * オン / オフは 1 つの設定を localStorage に覚え、開いている画面と別のタブにすぐ効く。
 * 鳴らせなくても（AudioContext が無い・失敗した）呼び出し元の操作は止めない。
 * 返す関数は、オン / オフが変わるまで同じ参照
 */
export function useSoundEffects() {
  const isEnabled = useSyncExternalStore(subscribe, readIsEnabled, () => true)

  const playWith = useCallback((render: (context: AudioContext) => void) => {
    if (!isEnabled) return
    const context = getAudioContext()
    if (!context) return
    try {
      if (context.state === "suspended") context.resume().catch(() => undefined)
      render(context)
    } catch {
      /**
       * 効果音は飾りなので、鳴らせなくても何もしない
       */
    }
  }, [isEnabled])

  const playChime = useCallback(() => playWith(playCompletionChime), [playWith])

  const playChoice = useCallback(() => playWith(playChoicePop), [playWith])

  const playCorrect = useCallback(() => playWith(playCorrectChime), [playWith])

  const playFlip = useCallback(() => playWith(playSwish), [playWith])

  const playLanding = useCallback(() => playWith(playLandingTone), [playWith])

  const playTileLight = useCallback(() => playWith(playTileLightTones), [playWith])

  const playWrong = useCallback(() => playWith(playWrongTone), [playWith])

  /**
   * 鳴らす前に AudioContext を作っておく。動きの途中で初めて作ると、作る間はコマが止まるため
   */
  const prepare = useCallback(() => {
    if (isEnabled) getAudioContext()
  }, [isEnabled])

  const toggle = useCallback(() => {
    const next = !isEnabled
    try {
      window.localStorage.setItem(SOUND_EFFECT_STORAGE_KEY, next ? "on" : "off")
      fallbackIsEnabled = null
    } catch {
      fallbackIsEnabled = next
    }
    for (const listener of listeners) listener()
  }, [isEnabled])

  return { isEnabled, playChime, playChoice, playCorrect, playFlip, playLanding, playTileLight, playWrong, prepare, toggle }
}
