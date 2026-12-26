import { HORIZONTAL_SCROLL_CONTENT_CLASS } from "@/components/ui/horizontal-scroll-content-class-name"
import { defineClassNames } from "@/libs/class-names"

/**
 * コードを包む横に動く枠（HorizontalScrollArea の frameClassName）。地は ground の canvas とそろえる
 */
export const CODE_FRAME_CLASS = defineClassNames("rounded-control bg-canvas")

/**
 * 枠の中のコードの pre。幅は横に動く枠の中身の幅にし、文字はコードの書体と大きさにする
 */
export const FRAMED_CODE_CLASS = defineClassNames(`${HORIZONTAL_SCROLL_CONTENT_CLASS} font-code text-[13px] leading-[1.7] text-fg`)
