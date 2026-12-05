import { defineClassNames } from "@/libs/class-names"

/**
 * 見た目の箱は変えず、透明な広がり（before）で押せる範囲を幅と高さとも 44px 以上にする。44px に届いている向きには広げない。
 * 広がりは箱の外に出るので、隣の押せるものとは、両方の広がりの分（見た目が 32px どうしなら 12px）以上離して置く
 */
export const TAP_TARGET_CLASS = defineClassNames("relative before:absolute before:inset-x-[min(0px,calc(50%-22px))] before:inset-y-[min(0px,calc(50%-22px))]")

/**
 * ホバーするまで見えない部品の押せる範囲。タッチの端末（`pointer: coarse`）では TAP_TARGET_CLASS と同じく 44px 以上、マウスの端末では 24px 以上にする
 * （品質ゲートの C5。ホバーで出る部品に限り、マウスの端末は WCAG 2.5.8 の 24px）。マウスの端末でも 44px にすると、隣と重ならないよう部品の間を
 * 空けることになり、ふだん見えない部品のために周りの間が理由の分からない形で広がるため
 */
export const HOVER_REVEALED_TAP_TARGET_CLASS = defineClassNames("relative before:absolute before:inset-x-[min(0px,calc(50%-12px))] before:inset-y-[min(0px,calc(50%-12px))] pointer-coarse:before:inset-x-[min(0px,calc(50%-22px))] pointer-coarse:before:inset-y-[min(0px,calc(50%-22px))]")
