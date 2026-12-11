import { useAudioPlayer } from "expo-audio"
import { useCallback, useEffect, useSyncExternalStore } from "react"

import { requestAudioMode } from "@/libs/audio-mode"

import { readSoundEffectSetting, subscribeSoundEffectSetting, toggleSoundEffectSetting } from "./sound-effect-setting"

/**
 * 選択肢を選んだときの「ポキン」は web の choice-pop.ts から `pnpm --filter web sound:choice-pop` で書き出した WAV、
 * めくる音は web の Web Audio の「シュッ」と同じ作り方で書き出した 0.16 秒の WAV
 */
const CHOICE_SOUND = require("../../../assets/sounds/choice-pop.wav")
const FLIP_SOUND = require("../../../assets/sounds/page-flip.wav")

/**
 * 効果音（カードをめくる音・選択肢を選んだ音）を鳴らす関数と、効果音がオンか・オン / オフを切り替える関数を返す。
 * 返す関数は、オン / オフが変わるまで同じ参照
 */
export function useSoundEffects() {
  const flipPlayer = useAudioPlayer(FLIP_SOUND)
  const choicePlayer = useAudioPlayer(CHOICE_SOUND)
  const isEnabled = useSyncExternalStore(subscribeSoundEffectSetting, readSoundEffectSetting, () => true)

  /**
   * 画面を開いたときにも効果音の音声のモード（iOS の ambient）を先に頼んでおき、最初の 1 回で設定を待たないようにする。
   * ambient はカテゴリを変えるだけで音声のセッションを有効にしないので、ほかのアプリの音楽は止まらない
   */
  useEffect(() => {
    void requestAudioMode("effect")
  }, [])

  /**
   * 効果音がオンなら、効果音の音声のモードにしてから、めくる音を最初から鳴らす
   */
  const playFlip = useCallback(() => {
    if (!isEnabled) return
    void requestAudioMode("effect").then(() => {
      void flipPlayer.seekTo(0)
      flipPlayer.play()
    })
  }, [flipPlayer, isEnabled])

  /**
   * 効果音がオンなら、効果音の音声のモードにしてから、選択肢を選んだ音を最初から鳴らす
   */
  const playChoice = useCallback(() => {
    if (!isEnabled) return
    void requestAudioMode("effect").then(() => {
      void choicePlayer.seekTo(0)
      choicePlayer.play()
    })
  }, [choicePlayer, isEnabled])

  return { isEnabled, playChoice, playFlip, toggle: toggleSoundEffectSetting }
}
