import React from "react"

import { useSidebar } from "@/features/sidebar/sidebar.context"

/**
 * スマホ幅でサイドバーを開いている間だけ、画面を覆う半透明の背景を出す。押すとサイドバーを閉じる
 */
export default function Backdrop() {
  const { isMobileOpen, toggleMobileSidebar } = useSidebar()

  if (!isMobileOpen) return null

  return (
    <div
      className="fixed inset-0 z-40 bg-gray-900/50 lg:hidden"
      onClick={toggleMobileSidebar}
    />
  )
}
