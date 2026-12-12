"use client"

import { type RefObject, useCallback, useEffect, useRef } from "react"

/**
 * 開いたときに containerRef の要素へフォーカスを移し、その前にフォーカスのあった要素（開いたボタン）を覚える。
 * 返す関数は onClose を呼んでから、覚えた要素へフォーカスを戻す
 */
export const useFocusReturn = (containerRef: RefObject<HTMLElement | null>, onClose: () => void): (() => void) => {
  const openerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const activeElement = document.activeElement
    /**
     * 開発の StrictMode では effect が 2 回走り、2 回目はもう中にフォーカスがあるので、中の要素は覚えない
     */
    if (activeElement instanceof HTMLElement && !containerRef.current?.contains(activeElement)) openerRef.current = activeElement
    containerRef.current?.focus()
  }, [containerRef])

  return useCallback(() => {
    onClose()
    openerRef.current?.focus()
  }, [onClose])
}
