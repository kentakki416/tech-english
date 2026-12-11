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

const soundSettingListeners = new Set<() => void>()

/**
 * localStorage に書けなかったときの値（プライベートブラウズなど）。書けないときも、開いている間は切り替えた値で動かす
 */
let fallbackIsEnabled: boolean | null = null

/**
 * 画面をまたいで 1 つだけ使う AudioContext（1 回分を開き直すたびに作ると、閉じない context が増えるため）
 */
let sharedAudioContext: AudioContext | null = null

/**
 * 効果音のオン / オフの変化（この画面での切り替えと、別のタブでの localStorage の書き換え）を購読し、購読を解く関数を返す
 */
const subscribeSoundSetting = (listener: () => void) => {
  soundSettingListeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    soundSettingListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/**
 * 効果音がオンかを返す。localStorage の値が "off" のときだけオフ。localStorage が使えない（プライベートブラウズなど）ときは、
 * 切り替えた値か、まだ切り替えていなければオン
 */
const readIsSoundEnabled = (): boolean => {
  if (fallbackIsEnabled !== null) return fallbackIsEnabled
  try {
    return window.localStorage.getItem(SOUND_EFFECT_STORAGE_KEY) !== "off"
  } catch {
    return true
  }
}

/**
 * 効果音を鳴らす AudioContext を返す。画面をまたいで 1 つだけ作って sharedAudioContext に置き、
 * AudioContext が無い・作れないブラウザと、ページでまだ一度も操作していないとき（URL を直接開いた直後など）は null を返す
 */
const getAudioContext = (): AudioContext | null => {
  if (sharedAudioContext) return sharedAudioContext
  if (typeof window.AudioContext !== "function") return null
  /**
   * 自動再生の制限があるので、最初に鳴らすとき（利用者の操作の中）に作る。まだ操作していないページで作っても自動再生の制限で鳴らず、
   * 作るのに 100ms ほどかかって、その間は画面の動きが止まるため
   */
  if (navigator.userActivation?.hasBeenActive === false) return null
  try {
    sharedAudioContext = new AudioContext()
  } catch {
    return null
  }
  return sharedAudioContext
}

/**
 * 紙をめくる「シュッ」を 1 回鳴らす。
 * ノイズの低い成分を落とし、中高音の帯域を上へ動かして軽く抜ける音にする。鳴らすたびに高さを ±5% 変える
 */
const playSwish = (context: AudioContext) => {
  const now = context.currentTime
  const noiseSampleCount = Math.ceil(context.sampleRate * SWISH_SECONDS)
  const noiseBuffer = context.createBuffer(1, noiseSampleCount, context.sampleRate)
  const noiseSamples = noiseBuffer.getChannelData(0)
  for (let index = 0; index < noiseSampleCount; index += 1) noiseSamples[index] = Math.random() * 2 - 1

  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  source.playbackRate.value = 0.95 + Math.random() * 0.1

  const highpass = context.createBiquadFilter()
  highpass.type = "highpass"
  highpass.frequency.value = 1400

  const bandpass = context.createBiquadFilter()
  bandpass.type = "bandpass"
  bandpass.Q.value = 1.1
  bandpass.frequency.setValueAtTime(2800, now)
  bandpass.frequency.exponentialRampToValueAtTime(5600, now + SWISH_SECONDS)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(SWISH_PEAK_GAIN, now + SWISH_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + SWISH_SECONDS)

  source.connect(highpass).connect(bandpass).connect(gain).connect(context.destination)
  source.start(now)
  source.stop(now + SWISH_SECONDS)
}

/**
 * 全問正解の 1 音を鳴らす。三角波を CHIME_START_HZ から CHIME_PEAK_HZ へ上げ、CHIME_SECONDS で消す
 */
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

/**
 * 1 つの音を、startAt から seconds の間、type の波形・frequency の高さで鳴らす。TONE_ATTACK_SECONDS で peakGain まで上げ、終わりまでに指数で消す
 */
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

/**
 * 正解の 2 音（ソとレの正弦波）を、CORRECT_NOTE_GAP_SECONDS ずらして重ねて鳴らす
 */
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

/**
 * 不正解の 1 音（低めの三角波）を短く鳴らす
 */
const playWrongTone = (context: AudioContext) => {
  playTone(context, { frequency: WRONG_TONE_HZ, peakGain: WRONG_PEAK_GAIN, seconds: WRONG_TONE_SECONDS, startAt: context.currentTime, type: "triangle" })
}

/**
 * 学習パスのマスが灯る 2 音（B5 と E6 の正弦波）を、TILE_LIGHT_NOTES の遅れで重ねて鳴らす
 */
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

/**
 * 学習パスでマスに着地したときの、低い三角波の 1 音を短く鳴らす
 */
const playLandingTone = (context: AudioContext) => {
  playTone(context, { frequency: LANDING_TONE_HZ, peakGain: LANDING_PEAK_GAIN, seconds: LANDING_TONE_SECONDS, startAt: context.currentTime, type: "triangle" })
}

/**
 * 選択肢を選んだときの「ポキン」を、鳴らすたびに高さを ±CHOICE_POP_PITCH_JITTER の幅で変えて鳴らす
 */
const playChoicePop = (context: AudioContext) => {
  const pitchRatio = 1 - CHOICE_POP_PITCH_JITTER + Math.random() * CHOICE_POP_PITCH_JITTER * 2
  const samples = buildChoicePopSamples(context.sampleRate, pitchRatio)
  const popBuffer = context.createBuffer(1, samples.length, context.sampleRate)
  popBuffer.copyToChannel(samples, 0)
  const source = context.createBufferSource()
  source.buffer = popBuffer
  source.connect(context.destination)
  source.start()
}

/**
 * 効果音のオン / オフと、場面ごとの効果音を鳴らす関数・オン / オフを切り替える関数を返す。オン / オフは localStorage に 1 つ覚え、
 * 開いている画面と別のタブにすぐ効く。鳴らせない（AudioContext が無い・失敗した）ときは何もしない。返す関数は、オン / オフが変わるまで同じ参照
 */
export function useSoundEffects() {
  const isEnabled = useSyncExternalStore(subscribeSoundSetting, readIsSoundEnabled, () => true)

  /**
   * 効果音がオンのとき、AudioContext を（止まっていれば再開して）playSound に渡して鳴らす。オフ・AudioContext が無い・鳴らすのに失敗したときは何もしない
   */
  const playWith = useCallback((playSound: (context: AudioContext) => void) => {
    if (!isEnabled) return
    const context = getAudioContext()
    if (!context) return
    try {
      if (context.state === "suspended") context.resume().catch(() => undefined)
      playSound(context)
    } catch {
      /**
       * 効果音は飾りなので、鳴らせなくても何もしない
       */
    }
  }, [isEnabled])

  /**
   * 全問正解の 1 音を鳴らす
   */
  const playChime = useCallback(() => playWith(playCompletionChime), [playWith])

  /**
   * 選択肢を選んだときの「ポキン」を鳴らす
   */
  const playChoice = useCallback(() => playWith(playChoicePop), [playWith])

  /**
   * 正解の 2 音を鳴らす
   */
  const playCorrect = useCallback(() => playWith(playCorrectChime), [playWith])

  /**
   * カードをめくる「シュッ」を鳴らす
   */
  const playFlip = useCallback(() => playWith(playSwish), [playWith])

  /**
   * 学習パスでマスに着地した音を鳴らす
   */
  const playLanding = useCallback(() => playWith(playLandingTone), [playWith])

  /**
   * 学習パスのマスが灯る 2 音を鳴らす
   */
  const playTileLight = useCallback(() => playWith(playTileLightTones), [playWith])

  /**
   * 不正解の 1 音を鳴らす
   */
  const playWrong = useCallback(() => playWith(playWrongTone), [playWith])

  /**
   * 効果音がオンなら、鳴らす前に AudioContext を作っておく
   */
  const prepareAudioContext = useCallback(() => {
    /**
     * 動きの途中で初めて作ると、作る間はコマが止まるため
     */
    if (isEnabled) getAudioContext()
  }, [isEnabled])

  /**
   * 効果音のオン / オフを切り替えて localStorage に覚え、購読している画面に知らせる。localStorage に書けなければ、開いている間だけ fallbackIsEnabled に覚える
   */
  const toggleSoundEnabled = useCallback(() => {
    const nextIsEnabled = !isEnabled
    try {
      window.localStorage.setItem(SOUND_EFFECT_STORAGE_KEY, nextIsEnabled ? "on" : "off")
      fallbackIsEnabled = null
    } catch {
      fallbackIsEnabled = nextIsEnabled
    }
    for (const listener of soundSettingListeners) listener()
  }, [isEnabled])

  return { isEnabled, playChime, playChoice, playCorrect, playFlip, playLanding, playTileLight, playWrong, prepareAudioContext, toggleSoundEnabled }
}
