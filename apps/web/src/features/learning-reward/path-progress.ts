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
 * 2 つ以上は、先に終えていた節のマスを続けて埋めたとき
 */
export const describeCompletedTiles = (tiles: readonly CompletedPathTile[]): PathNoteContent | null => {
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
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
