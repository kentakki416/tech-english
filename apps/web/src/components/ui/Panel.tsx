import type { ComponentPropsWithoutRef } from "react"

import { defineClassNames } from "@/libs/class-names"

type PanelPadding = "compact" | "normal"

type PanelVariant = "flat" | "slab"

const FACE_CLASS = defineClassNames("border border-line bg-surface")

const SURFACE_CLASS = `rounded-card ${FACE_CLASS}`

/**
 * normal は四方に 20px。compact は縦だけ 14px に詰め、横は normal と同じ 20px にする
 */
const PADDING_CLASS: Record<PanelPadding, string> = defineClassNames({
  compact: "px-5 py-3.5",
  normal: "p-5",
})

/**
 * flat はふつうの説明のカード、slab は地から浮いた押せないゲームの札。押せる物（面の光と明るい厚み）と形で見分けられるよう、slab に面の光は付けない
 */
const VARIANT_CLASS: Record<PanelVariant, string> = defineClassNames({
  flat: "shadow-card",
  slab: "shadow-slab",
})

/**
 * slab の Panel の面から角丸も除いた、枠・地・厚みと影。札の大きさに合わせて角丸を変える小さな札を、同じ面で描くときに使う
 */
export const SLAB_FACE_CLASS = `${FACE_CLASS} ${VARIANT_CLASS.slab}`

/**
 * slab の Panel から内側の余白を除いた札の面（角丸・枠・地・厚みと影）。Panel の余白に収まらない小さな札を、同じ面で描くときに使う
 */
export const SLAB_SURFACE_CLASS = `rounded-card ${SLAB_FACE_CLASS}`

/**
 * ref は受けない。section の ref の型（HTMLElement）が、as で選べる div の ref の型（HTMLDivElement）と合わず、型が通らないため
 */
type PanelProps = Omit<ComponentPropsWithoutRef<"section">, "className"> & {
  as?: "aside" | "div" | "section"
  /**
   * 外側の余白（margin）・幅・置き場所・並びのクラスだけを渡す。内側の余白・地・枠・角丸・影はパネルのクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
  padding?: PanelPadding
  variant?: PanelVariant
}

/**
 * 角丸・枠・影のあるパネルで children を囲む。要素は as（既定は section）、内側の余白は padding（既定は normal）、影の形は variant（既定は flat）で選ぶ
 */
export function Panel({ as: Element = "section", className = "", padding = "normal", variant = "flat", ...props }: PanelProps) {
  return <Element {...props} className={`${SURFACE_CLASS} ${PADDING_CLASS[padding]} ${VARIANT_CLASS[variant]} ${className}`} />
}
