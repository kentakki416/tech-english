import { defineClassNames } from "@/libs/class-names"

/**
 * 見た目の箱は変えず、透明な広がり（before）で押せる範囲を幅と高さとも 44px 以上にする。44px に届いている向きには広げない。
 * 広がりは箱の外に出るので、隣の押せるものとは、両方の広がりの分（見た目が 32px どうしなら 12px）以上離して置く
 */
export const TAP_TARGET_CLASS = defineClassNames("relative before:absolute before:inset-x-[min(0px,calc(50%-22px))] before:inset-y-[min(0px,calc(50%-22px))]")
