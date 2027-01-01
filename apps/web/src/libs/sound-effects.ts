"use client"

import { useCallback, useSyncExternalStore } from "react"

import { buildChoicePopSamples } from "./choice-pop"

/**
 * 効果音のオン / オフを覚えておく localStorage のキー。どの画面の効果音にも使う。
 * キーの名前を単語帳だけに効果音があったころのまま（vocabulary）にしているのは、変えると単語帳でオフにしている人の設定が消えるため
 */
const SOUND_EFFECT_STORAGE_KEY = "tech-english:vocabulary-sound"

/**
 * 紙をめくる「サッ」の長さ。めくる動き（animate-card-flip）の前半で鳴り終わる短さにする
 */
const SWISH_SECONDS = 0.18

/**
 * 音量の山（控えめにする）と、そこまでの時間。速く上げると擦れる音が硬くなるので、ゆっくり上げる
 */
const SWISH_PEAK_GAIN = 0.15
const SWISH_ATTACK_SECONDS = 0.05

const SWISH_HIGHPASS_HZ = 400
const SWISH_BAND_START_HZ = 900
const SWISH_BAND_END_HZ = 1800

/**
 * 音色の倍音 1 つ。ratio は基音に対する高さ、gain は基音に対する大きさ、decayRatio は基音に対する消える速さの時定数の比
 */
type Overtone = { decayRatio: number, gain: number, ratio: number }

/**
 * 木の鍵盤をフェルトのマレットで打った音。マリンバの 4 倍の倍音を弱く短く足し、打った瞬間だけ木の当たりを出す
 */
const MALLET_OVERTONES: readonly Overtone[] = [
  { decayRatio: 1, gain: 1, ratio: 1 },
  { decayRatio: 0.5, gain: 0.1, ratio: 2 },
  { decayRatio: 0.2, gain: 0.16, ratio: 4 },
]

/**
 * 柔らかいベルの音。わずかにずらした基音を重ねてゆっくりうねらせ、上の倍音ほど早く消す
 */
const BELL_OVERTONES: readonly Overtone[] = [
  { decayRatio: 1, gain: 1, ratio: 1 },
  { decayRatio: 0.9, gain: 0.2, ratio: 1.004 },
  { decayRatio: 0.6, gain: 0.3, ratio: 2 },
  { decayRatio: 0.35, gain: 0.08, ratio: 3 },
]

/**
 * 丸い低い音。小さいスピーカーでは基音が聞こえにくいので、2 倍と 3 倍の倍音で高さを伝える
 */
const ROUND_OVERTONES: readonly Overtone[] = [
  { decayRatio: 1, gain: 1, ratio: 1 },
  { decayRatio: 0.7, gain: 0.35, ratio: 2 },
  { decayRatio: 0.5, gain: 0.1, ratio: 3 },
]

/**
 * 1 つの効果音の鳴らし方。attackSeconds で peakGain まで上げ、基音を decaySeconds の時定数で消す。
 * glide があれば、高さを fromRatio 倍から seconds かけて本来の高さへ動かす
 */
type Voice = {
  attackSeconds: number
  decaySeconds: number
  glide?: { fromRatio: number, seconds: number }
  overtones: readonly Overtone[]
  peakGain: number
}

type ScheduledNote = { delaySeconds: number, frequency: number }

/**
 * 全問正解。ド・ミ・ソ・レ（C4・E4・G4・D5）をベルの音で少しずつずらして下から重ね、ほかの効果音より長く響かせて消す
 */
const COMPLETION_CHIME_NOTES: readonly ScheduledNote[] = [
  { delaySeconds: 0, frequency: 261.63 },
  { delaySeconds: 0.06, frequency: 329.63 },
  { delaySeconds: 0.12, frequency: 392 },
  { delaySeconds: 0.18, frequency: 587.33 },
]
const COMPLETION_CHIME_VOICE: Voice = { attackSeconds: 0.008, decaySeconds: 0.4, overtones: BELL_OVERTONES, peakGain: 0.042 }

/**
 * レベルが上がった。全問正解の音と聞き分けられるよう、1 オクターブ上のド・ミ・ソ・ド（C5・E5・G5・C6）をベルの音で速く駆け上がるように重ねる
 */
const LEVEL_UP_NOTES: readonly ScheduledNote[] = [
  { delaySeconds: 0, frequency: 523.25 },
  { delaySeconds: 0.07, frequency: 659.25 },
  { delaySeconds: 0.14, frequency: 783.99 },
  { delaySeconds: 0.21, frequency: 1046.5 },
]
const LEVEL_UP_VOICE: Voice = { attackSeconds: 0.006, decaySeconds: 0.32, overtones: BELL_OVERTONES, peakGain: 0.045 }

/**
 * 正解。ソから 5 度上のレ（G4・D5）へ上がるマレットの 2 音を少しずらして重ねる。帯を読む邪魔をしないよう、すぐに小さくする
 */
const CORRECT_NOTES: readonly ScheduledNote[] = [
  { delaySeconds: 0, frequency: 392 },
  { delaySeconds: 0.09, frequency: 587.33 },
]
const CORRECT_VOICE: Voice = { attackSeconds: 0.006, decaySeconds: 0.12, overtones: MALLET_OVERTONES, peakGain: 0.07 }

/**
 * 不正解。責める音に聞こえないよう、ブザーではなく低いラ（A3）の丸い 1 音をゆっくり立ち上げ、少し下がりながら消す
 */
const WRONG_NOTES: readonly ScheduledNote[] = [{ delaySeconds: 0, frequency: 220 }]
const WRONG_VOICE: Voice = {
  attackSeconds: 0.025,
  decaySeconds: 0.12,
  glide: { fromRatio: 1.06, seconds: 0.18 },
  overtones: ROUND_OVERTONES,
  peakGain: 0.065,
}

/**
 * 学習パスのマスが灯る。ラから 4 度上のレ（A4・D5）へ上がるベルの 2 音を少しずらして重ねる
 */
const TILE_LIGHT_NOTES: readonly ScheduledNote[] = [
  { delaySeconds: 0, frequency: 440 },
  { delaySeconds: 0.08, frequency: 587.33 },
]
const TILE_LIGHT_VOICE: Voice = { attackSeconds: 0.012, decaySeconds: 0.18, overtones: BELL_OVERTONES, peakGain: 0.07 }

/**
 * 学習パスでマスに着地する。低いソ（G3）をマレットで短く打ち、打った瞬間だけ高さを上げて「トン」と踏む感じを出す
 */
const LANDING_NOTES: readonly ScheduledNote[] = [{ delaySeconds: 0, frequency: 196 }]
const LANDING_VOICE: Voice = {
  attackSeconds: 0.004,
  decaySeconds: 0.07,
  glide: { fromRatio: 1.3, seconds: 0.03 },
  overtones: MALLET_OVERTONES,
  peakGain: 0.11,
}

/**
 * オシレーターを止めるまでの長さ（基音の時定数の何倍か）。山から 50dB 以上下がり、止めても音が途切れて聞こえない長さにする
 */
const NOTE_LENGTH_IN_TIME_CONSTANTS = 6

/**
 * 出口で落とす高域。倍音の当たりとノイズの硬さを丸める
 */
const OUTPUT_LOWPASS_HZ = 4500

/**
 * 残響。小さな部屋の響き（REVERB_DECAY_SECONDS の時定数で減り、残響の素の長さ REVERB_SECONDS の間に 60dB 下がる）を、元の音より小さく（REVERB_GAIN の倍率で）足す
 */
const REVERB_SECONDS = 0.8
const REVERB_DECAY_SECONDS = 0.12
const REVERB_GAIN = 0.2

/**
 * ポキンの高さを鳴らすたびに上下に変える割合（同じ音が続いて機械的に聞こえないように）
 */
const CHOICE_POP_PITCH_JITTER = 0.03

const soundSettingListeners = new Set<() => void>()

/**
 * localStorage に書けなかったときの値（サイトのデータを保存しない設定・容量の超過など）。書けないときも、開いている間は切り替えた値で動かす
 */
let fallbackIsEnabled: boolean | null = null

/**
 * 画面をまたいで 1 つだけ使う AudioContext（画面を開くたびに作ると、閉じない context が増えるため）
 */
let sharedAudioContext: AudioContext | null = null

const outputNodes = new WeakMap<AudioContext, AudioNode>()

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
 * 効果音がオンかを返す。localStorage の値が "off" のときだけオフ。localStorage が使えない（サイトのデータを保存しない設定など）ときは、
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
 * 効果音を鳴らす AudioContext を返す。画面をまたいで 1 つだけ作って sharedAudioContext に置き、作るときに出口（残響）も作る。
 * AudioContext が無い・作れないブラウザと、ページでまだ一度も操作していないとき（URL を直接開いた直後など）は null を返す
 */
const getAudioContext = (): AudioContext | null => {
  if (sharedAudioContext) return sharedAudioContext
  if (typeof window.AudioContext !== "function") return null
  // 自動再生の制限があるので、最初に鳴らすとき（利用者の操作の中）に作る。まだ操作していないページで作っても自動再生の制限で鳴らず、
  // 作るのに 100ms ほどかかって、その間は画面の動きが止まるため
  if (navigator.userActivation?.hasBeenActive === false) return null
  try {
    sharedAudioContext = new AudioContext()
    // 残響の素を作るのに数 ms かかるので、最初に鳴らすとき（演出の途中）に作らない
    getOutputNode(sharedAudioContext)
  } catch {
    return null
  }
  return sharedAudioContext
}

/**
 * 残響の素（インパルス応答）を作る。左右で別のノイズを REVERB_DECAY_SECONDS の時定数で減らし、2 乗の和を 1 にそろえる
 */
const buildReverbImpulse = (context: AudioContext): AudioBuffer => {
  const length = Math.ceil(context.sampleRate * REVERB_SECONDS)
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const samples = impulse.getChannelData(channel)
    let energy = 0
    for (let index = 0; index < length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * Math.exp(-index / context.sampleRate / REVERB_DECAY_SECONDS)
      energy += samples[index] ** 2
    }
    // 残響の大きさを REVERB_GAIN だけで決めるため
    const scale = 1 / Math.sqrt(energy)
    for (let index = 0; index < length; index += 1) samples[index] *= scale
  }
  return impulse
}

/**
 * 効果音をつなぐ出口を返す。高域を落としてから destination へ出し、同じ音を控えめな残響にも送る。context ごとに 1 回だけ作って outputNodes に覚える
 */
const getOutputNode = (context: AudioContext): AudioNode => {
  const existingNode = outputNodes.get(context)
  if (existingNode) return existingNode

  const lowpass = context.createBiquadFilter()
  lowpass.type = "lowpass"
  lowpass.frequency.value = OUTPUT_LOWPASS_HZ

  const reverb = context.createConvolver()
  // ブラウザの正規化は、残響の素の長さと sampleRate で小さくする量が変わるので使わず、buildReverbImpulse でそろえる
  reverb.normalize = false
  reverb.buffer = buildReverbImpulse(context)

  const reverbGain = context.createGain()
  reverbGain.gain.value = REVERB_GAIN

  lowpass.connect(context.destination)
  lowpass.connect(reverb).connect(reverbGain).connect(context.destination)
  outputNodes.set(context, lowpass)
  return lowpass
}

/**
 * notes の音を voice の鳴らし方で、それぞれの遅れで重ねて鳴らす。1 つの音は voice の倍音ごとに正弦波を 1 つずつ使う
 */
const playNotes = (context: AudioContext, notes: readonly ScheduledNote[], voice: Voice) => {
  const output = getOutputNode(context)
  for (const note of notes) {
    const startAt = context.currentTime + note.delaySeconds
    const peakAt = startAt + voice.attackSeconds
    const stopAt = peakAt + voice.decaySeconds * NOTE_LENGTH_IN_TIME_CONSTANTS
    for (const overtone of voice.overtones) {
      const frequency = note.frequency * overtone.ratio
      const oscillator = context.createOscillator()
      if (voice.glide) {
        oscillator.frequency.setValueAtTime(frequency * voice.glide.fromRatio, startAt)
        oscillator.frequency.exponentialRampToValueAtTime(frequency, startAt + voice.glide.seconds)
      } else {
        oscillator.frequency.setValueAtTime(frequency, startAt)
      }

      const gain = context.createGain()
      gain.gain.setValueAtTime(0, startAt)
      gain.gain.linearRampToValueAtTime(voice.peakGain * overtone.gain, peakAt)
      gain.gain.setTargetAtTime(0, peakAt, voice.decaySeconds * overtone.decayRatio)

      oscillator.connect(gain).connect(output)
      oscillator.start(startAt)
      oscillator.stop(stopAt)
    }
  }
}

/**
 * 紙をめくる「サッ」を 1 回鳴らす。
 * ノイズの低い成分を落とし、中音の帯域を上へ動かして柔らかく抜ける音にする。鳴らすたびに高さを少し変える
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
  highpass.frequency.value = SWISH_HIGHPASS_HZ

  const bandpass = context.createBiquadFilter()
  bandpass.type = "bandpass"
  bandpass.Q.value = 0.9
  bandpass.frequency.setValueAtTime(SWISH_BAND_START_HZ, now)
  bandpass.frequency.exponentialRampToValueAtTime(SWISH_BAND_END_HZ, now + SWISH_SECONDS)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(SWISH_PEAK_GAIN, now + SWISH_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + SWISH_SECONDS)

  source.connect(highpass).connect(bandpass).connect(gain).connect(getOutputNode(context))
  source.start(now)
  source.stop(now + SWISH_SECONDS)
}

/**
 * 全問正解の 4 音を、ベルの音で下から重ねて鳴らす
 */
const playCompletionChime = (context: AudioContext) => playNotes(context, COMPLETION_CHIME_NOTES, COMPLETION_CHIME_VOICE)

/**
 * レベルが上がった 4 音を、ベルの音で駆け上がるように鳴らす
 */
const playLevelUpFanfare = (context: AudioContext) => playNotes(context, LEVEL_UP_NOTES, LEVEL_UP_VOICE)

/**
 * 正解の 2 音を、マレットの音で上がるように鳴らす
 */
const playCorrectChime = (context: AudioContext) => playNotes(context, CORRECT_NOTES, CORRECT_VOICE)

/**
 * 不正解の低い 1 音を、少し下げながら鳴らす
 */
const playWrongTone = (context: AudioContext) => playNotes(context, WRONG_NOTES, WRONG_VOICE)

/**
 * 学習パスのマスが灯る 2 音を、ベルの音で上がるように鳴らす
 */
const playTileLightTones = (context: AudioContext) => playNotes(context, TILE_LIGHT_NOTES, TILE_LIGHT_VOICE)

/**
 * 学習パスでマスに着地したときの低い 1 音を、マレットで短く鳴らす
 */
const playLandingTone = (context: AudioContext) => playNotes(context, LANDING_NOTES, LANDING_VOICE)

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
      // 効果音は飾りなので、鳴らせなくても何もしない
    }
  }, [isEnabled])

  /**
   * 全問正解の音を鳴らす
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
   * カードをめくる「サッ」を鳴らす
   */
  const playFlip = useCallback(() => playWith(playSwish), [playWith])

  /**
   * 学習パスでマスに着地した音を鳴らす
   */
  const playLanding = useCallback(() => playWith(playLandingTone), [playWith])

  /**
   * レベルが上がった 4 音を鳴らす
   */
  const playLevelUp = useCallback(() => playWith(playLevelUpFanfare), [playWith])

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

  return { isEnabled, playChime, playChoice, playCorrect, playFlip, playLanding, playLevelUp, playTileLight, playWrong, prepareAudioContext, toggleSoundEnabled }
}
