import { defineClassNames } from "@/libs/class-names"

/**
 * HorizontalScrollArea の中身の幅。枠の幅まで広げ、中身が広いときは中身の幅にして、右端まで動かしたときも中身の右の余白（padding）を残す
 */
export const HORIZONTAL_SCROLL_CONTENT_CLASS = defineClassNames("w-max min-w-full")
