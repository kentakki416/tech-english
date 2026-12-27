import type { ComponentPropsWithoutRef } from "react"

import { defineClassNames } from "@/libs/class-names"

type PanelVariant = "flat" | "slab"

/**
 * flat はふつうの説明のカード。slab はゲームの札で、面を平らにしたまま、枠と同じ色の厚みと遠くへ落ちる影で地から浮かせる。
 * 押せる物（面の光と明るい厚み）と形で見分けられるよう、slab に面の光は付けない
 */
const VARIANT_CLASS: Record<PanelVariant, string> = defineClassNames({
  flat: "shadow-card",
  slab: "shadow-slab",
})

/**
 * ref は受けない。section の ref の型（HTMLElement）が、as で選べる div の ref の型（HTMLDivElement）と合わず、型が通らないため
 */
type PanelProps = Omit<ComponentPropsWithoutRef<"section">, "className"> & {
  as?: "aside" | "div" | "section"
  /**
   * 外側の余白（margin）・幅・置き場所・並びのクラスだけを渡す。内側の余白・地・枠・角丸・影はパネルのクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
  variant?: PanelVariant
}

/**
 * 角丸・枠・影のあるパネルで children を囲む。要素は as（既定は section）、影の形は variant（既定は flat）で選ぶ
 */
export function Panel({ as: Element = "section", className = "", variant = "flat", ...props }: PanelProps) {
  return <Element {...props} className={`rounded-card border border-line bg-surface p-5 ${VARIANT_CLASS[variant]} ${className}`} />
}
