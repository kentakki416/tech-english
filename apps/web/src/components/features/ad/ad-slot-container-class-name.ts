import { defineClassNames } from "@/libs/class-names"

/**
 * 広告の枠（AdSlot）を包む要素に付ける。Pro・閉じた後・埋められなかったときは枠が何も描かないので、包む要素の余白や区切りの線も残さない
 */
export const AD_SLOT_CONTAINER_CLASS = defineClassNames("empty:hidden")
