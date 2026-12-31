import type { AdminPassageStatus, GetAdminPassageResponse } from "@repo/api-schema"

import type { BadgeColor } from "@/components/ui/badge/Badge"

// Client Component からも使うので `server-only` を付けない。
// 値の集合は `@repo/api-schema` の型で網羅を検査する（Zod のスキーマは bundle に入れないため import しない）

export type AdminPassageDifficulty = NonNullable<GetAdminPassageResponse["difficulty"]>

export type AdminQuestionType = GetAdminPassageResponse["questions"][number]["type"]

/**
 * 下書きなどで音声の行も無ければ詳細の audio が null なので、ここでは null を除く
 */
export type AdminPassageAudio = NonNullable<GetAdminPassageResponse["audio"]>

export type AdminPassageAudioStatus = AdminPassageAudio["status"]

export const PASSAGE_STATUS_LABELS: Record<AdminPassageStatus, string> = {
  collected: "収集済み",
  draft: "下書き",
  failed: "失敗",
  generating: "生成中",
  published: "公開",
  rejected: "却下",
}

export const PASSAGE_STATUS_BADGE_COLORS: Record<AdminPassageStatus, BadgeColor> = {
  collected: "light",
  draft: "primary",
  failed: "error",
  generating: "info",
  published: "success",
  rejected: "dark",
}

/**
 * 件数のカードに並べる問題の状態の順
 */
export const PASSAGE_STATUS_ORDER = [
  "draft",
  "published",
  "collected",
  "generating",
  "rejected",
  "failed",
] as const satisfies readonly AdminPassageStatus[]

/**
 * 読み上げの音声の状態のバッジ。色は問題の状態のラベル（収集済み light・生成中 info）とそろえる
 */
export const AUDIO_STATUS_LABELS: Record<AdminPassageAudioStatus, { color: BadgeColor, label: string }> = {
  failed: { color: "error", label: "失敗" },
  generating: { color: "info", label: "生成中" },
  pending: { color: "light", label: "準備中" },
  ready: { color: "success", label: "作成済み" },
}

export const PASSAGE_DIFFICULTY_LABELS: Record<AdminPassageDifficulty, string> = {
  1: "Easy",
  2: "Normal",
  3: "Hard",
}

export const PASSAGE_DIFFICULTY_ORDER = [1, 2, 3] as const satisfies readonly AdminPassageDifficulty[]

export const QUESTION_TYPE_LABELS: Record<AdminQuestionType, string> = {
  detail: "詳細",
  inference: "推論",
  main_idea: "要旨",
  purpose: "筆者の意図",
  vocabulary: "文脈での語義",
}

/**
 * 設問の種類の選択肢に並べる順
 */
export const QUESTION_TYPE_ORDER = [
  "main_idea",
  "detail",
  "vocabulary",
  "inference",
  "purpose",
] as const satisfies readonly AdminQuestionType[]

/**
 * 選択肢に並びの順で付ける記号。保存の API が選択肢を 4 つに限っているので 4 つ
 */
export const CHOICE_LETTERS = ["A", "B", "C", "D"] as const
