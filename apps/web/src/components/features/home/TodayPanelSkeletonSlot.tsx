"use client"

import { type ReactNode, useState } from "react"

import { isPageTransitionMarked, PAGE_TRANSITION_TYPES } from "@/libs/page-transition"

/**
 * ホームの読み込み中の骨組みで、今日の記録の骨組み（children）を並べる。「ボードに戻る」で開いたときは、1024px 未満で出さない
 */
export function TodayPanelSkeletonSlot({ children }: { children: ReactNode }) {
  // 種類は切り替えの動きが終わると外れるので、骨組みを描き始めた時の種類で決めたままにする。
  // 直接開いた頁には種類が付いていないので、サーバーの描画とハイドレーションのどちらでも今日の記録を出し、食い違わない
  const [isBoardReturn] = useState(() => isPageTransitionMarked(PAGE_TRANSITION_TYPES.boardReturn))
  // 「ボードに戻る」では、ボードが現在地のマスへ送った位置で出る。1024px 未満でボードの上に来る今日の記録を外し、骨組みの並び（ユニットの見出しとマスが上）をそろえる
  return <div className={isBoardReturn ? "contents max-lg:hidden" : "contents"}>{children}</div>
}
