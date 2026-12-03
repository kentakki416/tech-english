import type { ReactNode } from "react"

export function Panel({
  as: Element = "section",
  children,
  className = "",
}: {
  as?: "aside" | "div" | "section"
  children: ReactNode
  /**
   * 外側の余白（margin）・幅・並びのクラスだけを渡す。内側の余白・地・枠・角丸はパネルのクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
}) {
  return <Element className={`rounded-card border border-line bg-surface p-5 shadow-card ${className}`}>{children}</Element>
}
