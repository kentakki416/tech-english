"use client"

import { useCallback, useSyncExternalStore } from "react"

import type { ReaderFontSize } from "./PassageReader"

const FONT_SIZE_STORAGE_KEY = "reader-font-size"

const DEFAULT_FONT_SIZE: ReaderFontSize = "md"

const FONT_SIZES: readonly ReaderFontSize[] = ["sm", "md", "lg"]

const listeners = new Set<() => void>()

/**
 * このタブで選んだサイズ。localStorage が使えない（サイトのデータを保存しない設定・容量の超過）ときも、開いている間は選んだサイズを保つ
 */
let selectedFontSize: ReaderFontSize | null = null

/**
 * 値が本文の文字サイズ（sm・md・lg）のどれかかを判定する
 */
const isReaderFontSize = (value: unknown): value is ReaderFontSize => FONT_SIZES.includes(value as ReaderFontSize)

/**
 * 本文の文字サイズを、このタブで選んだサイズ → 端末（localStorage）に保存したサイズ → 「中」の順に、最初にあるものを返す
 */
const readFontSize = (): ReaderFontSize => {
  if (selectedFontSize !== null) return selectedFontSize
  try {
    const stored = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY)
    if (isReaderFontSize(stored)) return stored
  } catch {
    // 読めなければ「中」
  }
  return DEFAULT_FONT_SIZE
}

/**
 * サーバーでの描画と hydration 中に使う本文の文字サイズとして、「中」を返す
 */
const readServerFontSize = (): ReaderFontSize => DEFAULT_FONT_SIZE

/**
 * 文字サイズが変わったときに呼ぶ listener を登録し、登録を外す関数を返す
 */
const subscribeFontSize = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * 本文の文字サイズと、それを変える関数を返す。変えたサイズは端末（localStorage）に保存し、このタブでこのフックを使っている所すべてにすぐ反映する
 */
export function useReaderFontSize(): [ReaderFontSize, (fontSize: ReaderFontSize) => void] {
  // サーバーと hydration 中は端末に保存したサイズを読まず「中」にする（サーバーの HTML とのずれを防ぐ）
  const fontSize = useSyncExternalStore(subscribeFontSize, readFontSize, readServerFontSize)

  /**
   * 本文の文字サイズを変えて端末に保存し、登録された listener に知らせる
   */
  const changeFontSize = useCallback((next: ReaderFontSize) => {
    selectedFontSize = next
    try {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, next)
    } catch {
      // 保存できなくても、開いている間は selectedFontSize で効く（次に開いたときは「中」に戻る）
    }
    listeners.forEach(listener => listener())
  }, [])

  return [fontSize, changeFontSize]
}
