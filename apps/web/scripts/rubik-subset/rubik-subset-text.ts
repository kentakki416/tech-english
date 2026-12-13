const ASCII_PRINTABLE_TEXT = Array.from({ length: 0x7e - 0x20 + 1 }, (_, offset) => String.fromCharCode(0x20 + offset)).join("")

/**
 * 数字や英字と並べて `font-display` の文に出る欧文の約物（中黒・乗算記号・ダッシュ・引用符・ビュレット・三点リーダー・山括弧・マイナス）。
 * 切り出さないと、約物だけが Rubik でなく代わりの書体で出る
 */
const PUNCTUATION_TEXT = "·×–—‘’“”•…‹›−"

/**
 * Rubik から切り出す字。ASCII の表示できる文字（U+0020〜U+007E）と欧文の約物
 */
export const RUBIK_SUBSET_TEXT = ASCII_PRINTABLE_TEXT + PUNCTUATION_TEXT

/**
 * 符号位置を、unicode-range に書く 4 桁以上の大文字の 16 進数にする
 */
const formatCodePoint = (codePoint: number): string => codePoint.toString(16).toUpperCase().padStart(4, "0")

/**
 * 文字の並びを、CSS の unicode-range の値にする。重なりを除いて昇順に並べ、続く符号位置は `U+0020-007E` のように 1 つの範囲にまとめる
 */
export const buildUnicodeRange = (text: string): string => {
  const codePoints = [...new Set(Array.from(text, char => char.codePointAt(0) ?? 0))].sort((left, right) => left - right)
  const ranges: Array<{ end: number, start: number }> = []
  for (const codePoint of codePoints) {
    const lastRange = ranges.at(-1)
    if (lastRange && lastRange.end + 1 === codePoint) lastRange.end = codePoint
    else ranges.push({ end: codePoint, start: codePoint })
  }
  return ranges
    .map(({ end, start }) => (start === end ? `U+${formatCodePoint(start)}` : `U+${formatCodePoint(start)}-${formatCodePoint(end)}`))
    .join(", ")
}
