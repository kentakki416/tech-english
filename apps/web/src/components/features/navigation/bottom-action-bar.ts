import { defineClassNames } from "@/libs/class-names"

/**
 * 640px 未満で、主要ボタンの区画を下のタブ（上の線の 1px を含む）の上に張り付かせる。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと下のタブの上まで上がらない。
 * `--bottom-action-bar-h` は区画の外の要素を区画の裏に隠さないための値なので、区画の中では 0 に戻す（中のボタンに Tab で移ったときに余計にスクロールさせない）
 */
export const BOTTOM_ACTION_BAR_CLASS = defineClassNames("max-sm:sticky max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:bg-surface/95 max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px]")
