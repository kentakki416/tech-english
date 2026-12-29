import { defineClassNames } from "@/libs/class-names"

import { SLAB_FACE_CLASS } from "./Panel"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS } from "./pressable-class-name"

/**
 * HUD の札（連続学習日数・XP など、持ち物の数を出す小さな札）の形。高さ 36px 以上・角丸 10px で、縦の余白と中の並びは置く側が決める。
 * 数が増えても折り返さず、札の幅を広げる
 */
const HUD_CHIP_SHAPE_CLASS = defineClassNames("inline-flex min-h-9 items-center justify-center rounded-[10px] px-1.5 whitespace-nowrap")

/**
 * 押せる HUD の札。ボタンと同じ 4 層の立体（暗い面・厚み 4px）で、押すと沈んで戻る。aria-expanded の間は押した形のまま沈めておく。
 * 強制カラーでは厚みと床の影が消えるので、輪郭を枠で残す
 */
export const HUD_PRESSABLE_CHIP_CLASS = defineClassNames(`${HUD_CHIP_SHAPE_CLASS} ${PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.dark} bg-raised [--depth:4px] [--wall:var(--color-line-strong)] hover:bg-overlay aria-expanded:translate-y-(--depth) aria-expanded:shadow-pressable-pressed forced-colors:border-2`)

/**
 * 押せない HUD の札。slab の Panel と同じ平らな面と、枠と同じ色の厚みと遠くへ落ちる影で地から浮かせる。
 * 押せる札と並べたときに面の高さがそろうよう、厚みの分（4px）だけ下に余白を取る
 */
export const HUD_SLAB_CHIP_CLASS = defineClassNames(`${HUD_CHIP_SHAPE_CLASS} mb-1 ${SLAB_FACE_CLASS}`)
