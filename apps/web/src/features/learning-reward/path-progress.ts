import type { CompletedPathTile } from "@repo/api-schema"

export type PathNoteContent = {
  detail: string
  heading: string
}

export type ResultLink = {
  href: string
  label: string
}

export const BOARD_HREF = "/"

/**
 * tiles はマスの順（api の completed_tiles の順）。どれかがユニットを終えたら、ユニットの完了を優先する（ホームのジャンプと数が食い違わないように）。
 * 2 つ以上は、先に終えていた節のマスを続けて埋めたとき。
 * 章末テストは合格の印がまだでも採点でユニットを終える（先へ進めなくしない）ので、そのときは「ユニットを完了しました」と言わず、印は後から付けられることを書く
 */
export const describeCompletedTiles = (
  tiles: readonly CompletedPathTile[],
  { isTestPassed = true }: { isTestPassed?: boolean } = {},
): PathNoteContent | null => {
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
  if (unitCompletedTile && !isTestPassed) {
    return {
      detail: "合格の印は、もう一度受けるといつでも付けられます。ボードに戻ると、進んだマスを確かめられます",
      heading: `${unitCompletedTile.unit_title}のマスをすべて終えました`,
    }
  }
  if (unitCompletedTile) {
    return {
      detail: `${unitCompletedTile.unit_title}のマスをすべて終えました。ボードに戻ると、お祝いが始まります`,
      heading: "ユニットを完了しました",
    }
  }
  const lastTile = tiles.at(-1)
  if (!lastTile) return null
  return {
    detail: tiles.length === 1
      ? `${lastTile.unit_title}の「${lastTile.title}」を終えました。ボードに戻ると、次のマスへ進みます`
      : `${lastTile.unit_title}の「${lastTile.title}」まで終えました。ボードに戻ると、次のマスへ進みます`,
    heading: `マスを ${tiles.length} つ進めました`,
  }
}
