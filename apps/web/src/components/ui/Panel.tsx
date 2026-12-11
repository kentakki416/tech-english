import type { ComponentPropsWithoutRef } from "react"

/**
 * ref は受けない。section の ref の型（HTMLElement）が、as で選べる div の ref の型（HTMLDivElement）と合わず、型が通らないため
 */
type PanelProps = Omit<ComponentPropsWithoutRef<"section">, "className"> & {
  as?: "aside" | "div" | "section"
  /**
   * 外側の余白（margin）・幅・並びのクラスだけを渡す。内側の余白・地・枠・角丸はパネルのクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
}

/**
 * 角丸・枠・影のあるパネルで children を囲む。要素は as（既定は section）で選ぶ
 */
export function Panel({ as: Element = "section", className = "", ...props }: PanelProps) {
  return <Element {...props} className={`rounded-card border border-line bg-surface p-5 shadow-card ${className}`} />
}
