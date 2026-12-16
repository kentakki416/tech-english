import { defineClassNames } from "@/libs/class-names"

/**
 * コードを包む横に動く枠（HorizontalScrollArea の frameClassName）。地は ground の canvas とそろえる
 */
export const CODE_FRAME_CLASS = defineClassNames("rounded-control bg-canvas")

/**
 * 枠の中のコードの pre。枠の幅まで広げ、中身が広いときは中身の幅にして、右端まで動かしたときも右の余白を残す
 */
export const FRAMED_CODE_CLASS = defineClassNames("w-max min-w-full font-code text-[13px] leading-[1.7] text-fg")
