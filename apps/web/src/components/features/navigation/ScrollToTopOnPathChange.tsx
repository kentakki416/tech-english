"use client"

import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect, useRef } from "react"

/**
 * パスが変わる遷移（リンク・redirect）で移った先の頁を、画面の上から開く。戻る・進むで移ったとき（ブラウザがスクロールの位置を戻す）と、
 * パスを変えずにクエリだけを替えたときは位置を変えない
 */
export function ScrollToTopOnPathChange() {
  const pathname = usePathname()
  const previousPathnameRef = useRef(pathname)
  const historyMovePathnameRef = useRef<string | null>(null)

  useEffect(() => {
    /**
     * 戻る・進むで着く先のパスを覚え、パスが変わったときにナビゲーションと見分ける
     */
    const rememberHistoryMovePathname = () => {
      historyMovePathnameRef.current = window.location.pathname
    }
    window.addEventListener("popstate", rememberHistoryMovePathname)
    return () => window.removeEventListener("popstate", rememberHistoryMovePathname)
  }, [])

  /**
   * Next.js の Link は、移った先の頁を上へ送らずに、前の頁のスクロールの位置のまま開くことがある（読み込み中の骨組みで位置が詰まった後に、
   * 頁が描かれると元の位置へ戻る）。ページの中の useEffect（ホームのボードを現在地へ送るなど）より先に送り、
   * その位置を上書きしないよう、useEffect でなく useLayoutEffect にする
   */
  useLayoutEffect(() => {
    if (pathname === previousPathnameRef.current) return
    previousPathnameRef.current = pathname
    const isHistoryMove = historyMovePathnameRef.current === pathname
    historyMovePathnameRef.current = null
    if (!isHistoryMove) window.scrollTo({ behavior: "instant", top: 0 })
  }, [pathname])

  return null
}
