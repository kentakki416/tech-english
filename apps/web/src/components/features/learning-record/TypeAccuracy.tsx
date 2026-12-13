import type { GetUserStatsResponse } from "@repo/api-schema"

import { QUESTION_TYPE_LABELS } from "@/components/features/passage/labels"

import { AccuracyBarList } from "./AccuracyBarList"

/**
 * 設問の種類ごとの正答率を、種類の名前・割合の棒・% の行で並べる。一番苦手な種類があれば、その名前を添える
 */
export function TypeAccuracy({
  typeAccuracy,
  weakestQuestionType,
}: {
  typeAccuracy: GetUserStatsResponse["type_accuracy"]
  weakestQuestionType: GetUserStatsResponse["weakest_question_type"]
}) {
  return (
    <div>
      <h3 className="text-sm font-bold text-fg">設問の種類別の正答率</h3>
      <div className="mt-3">
        <AccuracyBarList
          gridClassName="grid-cols-[2.5rem_minmax(0,1fr)_2.5rem]"
          items={typeAccuracy.map(item => ({ accuracyPercent: item.accuracy_percent, key: item.type, label: QUESTION_TYPE_LABELS[item.type] }))}
        />
      </div>
      {weakestQuestionType !== null && (
        <p className="mt-3 text-xs text-fg-faint">{QUESTION_TYPE_LABELS[weakestQuestionType]}の設問が一番苦手です。</p>
      )}
    </div>
  )
}
