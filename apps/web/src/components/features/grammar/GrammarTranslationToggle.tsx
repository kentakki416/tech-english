"use client"

import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

import { useGrammarTranslation } from "./GrammarTranslationScope"

/**
 * 和訳を隠す・出すを切り替える墨色の小さなボタンを出す。文字は押した後の動き（「和訳を出す」「和訳を隠す」）にする
 */
export function GrammarTranslationToggle() {
  const { isHidden, toggle } = useGrammarTranslation()
  /**
   * 紙の上に置くので、暗い地の Button ではなく墨色の小さなボタンにする。
   * 文字が押した後の動き（隠す / 出す）に変わるので、aria-pressed は付けない（文字と押した状態の 2 つで伝えると読み上げが食い違う）
   */
  return (
    <button
      className={`inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full border border-paper-edge px-3 text-xs font-bold text-ink-muted transition-[color,background-color] duration-[160ms] hover:bg-paper-edge/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${TAP_TARGET_CLASS}`}
      type="button"
      onClick={toggle}
    >
      {isHidden ? "和訳を出す" : "和訳を隠す"}
    </button>
  )
}
