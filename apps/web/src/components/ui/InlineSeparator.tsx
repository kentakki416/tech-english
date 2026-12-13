import { defineClassNames } from "@/libs/class-names"

/**
 * 前後の間で折り返さない、幅の無い文字（WORD JOINER）
 */
const WORD_JOINER = "\u2060"

/**
 * 左右の余白は、まわりの文字の大きさ（xs・sm）に合わせる
 */
const SPACING_CLASS: Record<"sm" | "xs", string> = defineClassNames({
  sm: "mx-2",
  xs: "mx-1.5",
})

/**
 * 1 行の中で項目を区切る「·」を出す。「·」は前の語と同じ行に残して行の先頭に来ないようにし、後ろでは折り返せるようにする。size はまわりの文字の大きさ
 */
export function InlineSeparator({ size }: { size: "sm" | "xs" }) {
  return (
    <>
      {/**
        * 前の語との間で折り返さないよう、WORD_JOINER でつなぐ
        */}
      <span aria-hidden className={`${SPACING_CLASS[size]} text-fg-faint`}>{`${WORD_JOINER}·`}</span>
      <wbr />
    </>
  )
}
