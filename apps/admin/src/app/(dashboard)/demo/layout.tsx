import React from "react"

import "@/components/demo/demo.css"

/**
 * デモの画面（/demo の下）を、デモだけの CSS（demo.css）を読み込んだうえでそのまま表示する
 */
export default async function DemoLayout({ children }: { children: React.ReactNode }) {
  return children
}
