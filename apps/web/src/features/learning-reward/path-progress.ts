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
 * 学習を終えて埋まった学習パスのマス（tiles。api の completed_tiles の順）から、結果の画面の知らせの見出しと本文を作る。
 * どれかのマスでユニットを終えたらユニットの完了を、そうでなければ進めたマスの数と最後のマスを伝え（取り残しのマスだけなら、現在地が進まないことも）、マスが無ければ null を返す。
 * 章末テストに合格していない（isTestPassed が false）ときは「ユニットを完了しました」と言わず、合格の印は後から付けられることを書く
 */
export const describeCompletedTiles = (
  tiles: readonly CompletedPathTile[],
  { isTestPassed = true }: { isTestPassed?: boolean } = {},
): PathNoteContent | null => {
  /**
   * ユニットの完了を、ほかのマスより優先して伝える（ホームのジャンプと数が食い違わないように）
   */
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
  /**
   * 章末テストは合格の印がまだでも、採点でユニットを終える（先へ進めなくしない）
   */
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
  /**
   * マスが 2 つ以上になるのは、先に終えていた節のマスを続けて埋めたとき
   */
  const lastTile = tiles.at(-1)
  if (!lastTile) return null
  const finishedText = tiles.length === 1
    ? `${lastTile.unit_title}の「${lastTile.title}」を終えました。`
    : `${lastTile.unit_title}の「${lastTile.title}」まで終えました。`
  if (tiles.every(tile => tile.was_stranded)) {
    return { detail: `${finishedText}ボードの現在地はそのままです`, heading: `未完了のマスを ${tiles.length} つ終えました` }
  }
  return { detail: `${finishedText}ボードに戻ると、次のマスへ進みます`, heading: `マスを ${tiles.length} つ進めました` }
}
