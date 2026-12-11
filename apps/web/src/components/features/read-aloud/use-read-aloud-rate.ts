"use client"

import { useCallback, useSyncExternalStore } from "react"

export type ReadAloudRate = 0.75 | 1 | 1.25

export const READ_ALOUD_RATES: readonly ReadAloudRate[] = [0.75, 1, 1.25]

const RATE_STORAGE_KEY = "read-aloud-rate"

const DEFAULT_RATE: ReadAloudRate = 1

const rateListeners = new Set<() => void>()

/**
 * このタブで選んだ速度。localStorage が使えない（プライベートブラウズ・容量超過）ときも、開いている間は選んだ速度を保つ
 */
let selectedRate: ReadAloudRate | null = null

/**
 * 値が読み上げの速度の選択肢（READ_ALOUD_RATES）のどれかかを返す
 */
const isReadAloudRate = (value: unknown): value is ReadAloudRate => READ_ALOUD_RATES.includes(value as ReadAloudRate)

/**
 * 今の読み上げの速度を返す。このタブで選んだ速度、localStorage に保存した速度、1 倍の順に、先にあるものを使う
 */
const readRate = (): ReadAloudRate => {
  if (selectedRate !== null) return selectedRate
  try {
    const storedRate = Number(window.localStorage.getItem(RATE_STORAGE_KEY))
    if (isReadAloudRate(storedRate)) return storedRate
  } catch {
    /**
     * 読めなければ 1 倍
     */
  }
  return DEFAULT_RATE
}

/**
 * サーバーの描画と hydration の中で使う読み上げの速度として、1 倍を返す
 */
const readServerRate = (): ReadAloudRate => DEFAULT_RATE

/**
 * 速度が変わったときに呼ぶ listener を登録し、登録を外す関数を返す
 */
const subscribeRate = (listener: () => void) => {
  rateListeners.add(listener)
  return () => {
    rateListeners.delete(listener)
  }
}

/**
 * 読み上げの速度と、速度を変える関数を返す。変えた速度はこのタブの中で共有し、localStorage にも保存する
 */
export function useReadAloudRate(): [ReadAloudRate, (rate: ReadAloudRate) => void] {
  /**
   * サーバーと hydration 中は保存した速度を読まず 1 倍にする（サーバーの HTML とのずれを防ぐ）
   */
  const rate = useSyncExternalStore(subscribeRate, readRate, readServerRate)

  /**
   * 速度を nextRate に変えて localStorage に保存し、速度を読んでいる画面に知らせる
   */
  const changeRate = useCallback((nextRate: ReadAloudRate) => {
    selectedRate = nextRate
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(nextRate))
    } catch {
      /**
       * 保存できなくても、開いている間は selectedRate で効く（次に開いたときは 1 倍に戻る）
       */
    }
    rateListeners.forEach(listener => listener())
  }, [])

  return [rate, changeRate]
}
