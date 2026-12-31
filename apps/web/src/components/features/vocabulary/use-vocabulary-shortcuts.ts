"use client"

import { useEffect, useEffectEvent } from "react"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

/**
 * キーを押した先が、入力欄・ボタン・リンクのように Space / Enter で操作する要素かを返す
 */
const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))

/**
 * 単語カードのキーボードの操作を window の keydown に登録する。`Space` / `Enter` で onFlip、`→` で onAnswer("remembered")、`←` で onAnswer("forgot") を呼ぶ。
 * IME の変換中・修飾キーつき・押しっぱなしの繰り返しは無視する
 */
export function useVocabularyShortcuts({ onAnswer, onFlip }: { onAnswer: (grade: ReviewVocabularyCardRequest["grade"]) => void, onFlip: () => void }): void {
  /**
   * 押されたキーに合わせて、めくる（onFlip）か答える（onAnswer）を呼ぶ。最新の onFlip・onAnswer を読む Effect Event
   */
  const handleKeydown = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === " " || event.key === "Enter") {
      // 入力欄・ボタン・リンクにフォーカスがあるときは、Space / Enter をその要素の操作に任せる
      if (isInteractiveTarget(event.target)) return
      event.preventDefault()
      onFlip()
    } else if (event.key === "ArrowRight") {
      onAnswer("remembered")
    } else if (event.key === "ArrowLeft") {
      onAnswer("forgot")
    }
  })

  // handleKeydown は Effect Event なので、見ていた秒数で毎秒描き直されても keydown の登録をやり直さない
  useEffect(() => {
    window.addEventListener("keydown", handleKeydown)
    return () => window.removeEventListener("keydown", handleKeydown)
  }, [])
}
