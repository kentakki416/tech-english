"use client"

import { AD_SLOT_CONTAINER_CLASS } from "@/components/features/ad/ad-slot-container-class-name"

import { useGrammarSolving } from "./GrammarSolvingScope"

/**
 * 文法の節の頁の末尾の広告の枠を包む。確認問題を解いている間は中身ごと何も描かない。
 * 確認問題の区画が知らせるまでは、頁を開いたときに解いている最中だったか（isSolvingAtOpen）で決める
 */
export function GrammarSectionAdFrame({ children, isSolvingAtOpen }: { children: React.ReactNode, isSolvingAtOpen: boolean }) {
  const isSolving = useGrammarSolving() ?? isSolvingAtOpen
  if (isSolving) return null

  /**
   * 「次の節へ」の押し間違いを招かないよう、前後の節へのリンクとの間を広く空ける
   */
  return <div className={`mt-12 ${AD_SLOT_CONTAINER_CLASS}`}>{children}</div>
}
