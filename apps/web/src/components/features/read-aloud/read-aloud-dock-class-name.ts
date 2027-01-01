import { defineClassNames } from "@/libs/class-names"

/**
 * 1024px 以上は、バーが本文の列の下の余白（`pb-5`。20px）の上に止まり、その余白に裏の本文の行が見えるので、余白と同じ高さを `canvas` の地で埋める。
 * 余白より高くすると、一番下まで送ったときに帯が本文の列の下へはみ出し、その分だけ送れてしまう。
 * 帯はバーの下から始まり、角を丸めたバーの下の角の外が埋まらないので、外側の箱の地も、段落番号の列（padding）を除いた中身の下端から
 * バーの角の丸み（`rounded-xl`）の高さだけ `canvas` で塗り、バーの裏から角の外を埋める。
 * 段落番号の列まで塗ると、列の番号とボタンが帯より丸みの高さだけ上で切れるので、地は `bg-clip-content` で padding を除いて塗る
 */
const GAP_FILL_CLASS = defineClassNames("lg:bg-clip-content lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))] lg:after:absolute lg:after:inset-x-0 lg:after:top-full lg:after:h-5 lg:after:bg-canvas")

/**
 * 1024px 未満の高さ 500px 以下は、上のバー・下の区画と合わせて張り付く所が高さの半分近くになり本文が読みにくいので、張り付かせず本文の後に置く
 */
const SHORT_WINDOW_STATIC_CLASS = defineClassNames("max-lg:short-window:static")

/**
 * 本文の列の下端に張り付く読み上げのバーの外側（`sticky`）に足すクラスを返す。1024px 以上はバーの下の余白と下の角の外を `canvas` の地で埋め、
 * 1024px 未満の高さ 500px 以下は、読み上げが止まっていて（isActive が false）Pro の案内も閉じている（isUpsellOpen が false）間だけ、張り付かせず本文の後に置く
 */
export const buildReadAloudDockClassName = ({ isActive, isUpsellOpen }: { isActive: boolean, isUpsellOpen: boolean }): string =>
  // 再生・一時停止の間は、本文のどこを読んでいても止められるよう張り付かせる。
  // Pro の案内は開くと自分にフォーカスを移すので、本文の後にあると押した段落から本文の末尾まで送られる。開いている間も張り付かせる
  isActive || isUpsellOpen ? GAP_FILL_CLASS : `${GAP_FILL_CLASS} ${SHORT_WINDOW_STATIC_CLASS}`
