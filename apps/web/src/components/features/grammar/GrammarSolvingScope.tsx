"use client"

import { createContext, useContext, useEffect, useState } from "react"

type SolvingState = {
  /**
   * 確認問題の区画が知らせた、解いている最中か。まだ知らせていなければ null
   */
  isSolving: boolean | null
  setIsSolving: (isSolving: boolean | null) => void
}

const SolvingContext = createContext<SolvingState | null>(null)

/**
 * 節の画面で、確認問題を解いている最中かを、確認問題の区画から画面のほかの部品へ渡す
 */
export function GrammarSolvingScope({ children }: { children: React.ReactNode }) {
  const [isSolving, setIsSolving] = useState<boolean | null>(null)
  return <SolvingContext value={{ isSolving, setIsSolving }}>{children}</SolvingContext>
}

/**
 * 確認問題を解いている最中か（isSolving）を、囲んでいる GrammarSolvingScope に知らせる。部品が外れたら知らせを取り消す。
 * GrammarSolvingScope の外では何もしない
 */
export const useReportGrammarSolving = (isSolving: boolean): void => {
  const setIsSolving = useContext(SolvingContext)?.setIsSolving
  useEffect(() => {
    if (!setIsSolving) return
    setIsSolving(isSolving)
    return () => setIsSolving(null)
  }, [isSolving, setIsSolving])
}

/**
 * 囲んでいる GrammarSolvingScope に確認問題の区画が知らせた、解いている最中かを返す。まだ知らせていない・GrammarSolvingScope の外では null
 */
export const useGrammarSolving = (): boolean | null => useContext(SolvingContext)?.isSolving ?? null
