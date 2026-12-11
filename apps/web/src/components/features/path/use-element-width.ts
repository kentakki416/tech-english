"use client"

import { type RefObject, useEffect, useState } from "react"

/**
 * ref の要素の中身の幅（px）を ResizeObserver で測って返し、幅が変わるたびに描き直す。測る前（サーバーで描いたときと最初の描画）は null
 */
export const useElementWidth = (ref: RefObject<HTMLElement | null>): number | null => {
  const [width, setWidth] = useState<number | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return width
}
