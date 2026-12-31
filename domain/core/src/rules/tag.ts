import { TAG_COLORS } from "../const/tag"
import type { TagColor } from "../types/tag"

/**
 * 文字列がタグの色（TAG_COLORS）のどれかかを判定し、TagColor に絞り込む
 */
export const isTagColor = (value: string): value is TagColor =>
  (TAG_COLORS as readonly string[]).includes(value)

/**
 * タグを作るときに自動で割り当てる色を決める。今のタグの色の一覧（usedColors）のうち、使われている数が最も少ない色を返す。
 * 同じ数の色が複数あれば TAG_COLORS の先頭に近い方
 */
export const selectTagColor = (usedColors: readonly TagColor[]): TagColor => {
  const usedCountByColor = new Map<TagColor, number>(TAG_COLORS.map((color) => [color, 0]))
  for (const color of usedColors) {
    usedCountByColor.set(color, (usedCountByColor.get(color) ?? 0) + 1)
  }
  return TAG_COLORS.reduce((selected, color) =>
    (usedCountByColor.get(color) ?? 0) < (usedCountByColor.get(selected) ?? 0) ? color : selected,
  )
}
