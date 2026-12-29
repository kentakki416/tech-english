"use client"

import { useEffect, useEffectEvent } from "react"

type AttemptShortcutOptions = {
  /**
   * 提出の確認・ショートカット一覧が開いている。開いている間は Esc（閉じる）だけ受け付ける
   */
  isDialogOpen: boolean
  /**
   * 一時停止中・期限切れ・提出中は false。ダイアログ以外の操作をすべて止める
   */
  isEnabled: boolean
  /**
   * 提出中は Esc でもダイアログを閉じない
   */
  isSubmitting: boolean
  onChoose: (choiceIndex: number) => void
  onCloseDialog: () => void
  onMoveQuestion: (delta: number) => void
  onOpenShortcuts: () => void
  /**
   * 提出する（まだの設問があるときは確認のダイアログを開く）
   */
  onRequestSubmit: () => void
  onToggleAllTranslations: () => void
  /**
   * 読み上げの再生・一時停止（準備中・失敗・取得中は呼ばれた側が何もしない）
   */
  onToggleReadAloud: () => void
}

const CHOICE_KEYS = ["1", "2", "3", "4"]

/**
 * 入力欄にフォーカスがあるときは、打った文字をショートカットとして扱わない
 */
const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))

/**
 * 解答画面のキーボードショートカットを window の keydown に登録し、押したキーに応じて options のコールバックを呼ぶ。
 * `1`〜`4` 回答、`J` / `K` 設問の移動、`T` 全文訳、`R` 読み上げ、`?` ショートカット一覧、`Ctrl` / `⌘` + `Enter` 提出、`Esc` ダイアログを閉じる
 */
export function useAttemptShortcuts(options: AttemptShortcutOptions): void {
  /**
   * 押したキーに当たるショートカットのコールバックを呼ぶ。変換中の入力と入力欄で打った文字は無視し、ダイアログが開いている間は Esc で閉じるだけにする。
   * 毎秒描き直されても keydown の登録をやり直さないよう、最新の options を読む Effect Event にする
   */
  const dispatchShortcutKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || isEditableTarget(event.target)) return

    if (options.isDialogOpen) {
      if (event.key === "Escape" && !options.isSubmitting) options.onCloseDialog()
      return
    }
    if (!options.isEnabled) return

    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      options.onRequestSubmit()
      return
    }
    /**
     * ブラウザのショートカット（⌘ + 1 のタブ切り替えなど）は奪わない
     */
    if (event.metaKey || event.ctrlKey || event.altKey) return

    const key = event.key.toLowerCase()
    if (CHOICE_KEYS.includes(key)) options.onChoose(Number(key) - 1)
    else if (key === "j") options.onMoveQuestion(1)
    else if (key === "k") options.onMoveQuestion(-1)
    else if (key === "t") options.onToggleAllTranslations()
    else if (key === "r") options.onToggleReadAloud()
    else if (key === "?") options.onOpenShortcuts()
  })

  useEffect(() => {
    /**
     * window の keydown を dispatchShortcutKey に渡す
     */
    const forwardKeydown = (event: KeyboardEvent) => dispatchShortcutKey(event)
    window.addEventListener("keydown", forwardKeydown)
    return () => window.removeEventListener("keydown", forwardKeydown)
  }, [])
}
