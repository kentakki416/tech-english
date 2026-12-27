import { CORRECT_CHOICE_LENGTH_MARGIN_PERCENT, isCorrectChoiceConspicuouslyLong } from "@repo/domain"

import type { BuiltPassageTransferFile } from "./build-transfer-file"
import type { PassageImportAction, PassageImportPlan, PassageImportReason, PassageImportStep, SourceImportStep } from "./plan-import"
import { buildSourceOrigin, type StoredTransferPassage, type TransferPassage } from "./transfer-file"

/**
 * 表の 1 列目（操作の名前）をそろえる幅
 */
const ACTION_COLUMN_WIDTH = 10

/**
 * 問題を置き換える・飛ばす理由ごとに、計画の行の末尾に出す説明
 */
const PASSAGE_REASON_TEXTS: Record<PassageImportReason, string> = {
  content_differs: "content differs",
  has_attempts: "has attempts, so not replaced; fix it in admin",
  not_published: "not published in the target",
  source_differs: "published under another source in the target",
  unpublished_in_target: "unpublished in the target, so not published again; publish it in admin",
}

/**
 * ソースの計画の 1 行の末尾（足すときは付けるタグ、違うときは違う項目と書かないこと）を作る
 */
const describeSourceStep = ({ action, differingFields, source }: SourceImportStep): string => {
  if (action === "insert") return source.tags.length > 0 ? ` tags +${source.tags.map((tag) => tag.name).join(" +")}` : ""
  if (action === "differs") return ` ${differingFields.join(", ")} — not updated; change it in admin`
  return ""
}

/**
 * 問題 1 件を「[difficulty N] <タイトル> — N questions, N glossary entries」の 1 行の文字列にする
 */
const describePassage = (passage: TransferPassage): string =>
  `[difficulty ${passage.difficulty}] ${passage.title} — ${passage.questions.length} questions, ${passage.glossary.length} glossary entries`

/**
 * 移す先の同じ問題の id を、計画の行に付ける「#N 」にする（移す先に無ければ空）
 */
const formatExistingId = (existingId: number | null): string => (existingId === null ? "" : `#${existingId} `)

/**
 * 正解の選択肢が長さで目立つ設問（`isCorrectChoiceConspicuouslyLong`）を持つ問題ごとに、「#N <タイトル> (<ソース>): Q2, Q3」の行を作る
 */
const describeConspicuousCorrectChoices = (passageSteps: { sourceName: string; step: PassageImportStep }[]): string[] =>
  passageSteps.flatMap(({ sourceName, step }) => {
    const questionNumbers = step.passage.questions
      .filter((question) => isCorrectChoiceConspicuouslyLong(question))
      .map((question) => `Q${question.orderIndex + 1}`)
    if (questionNumbers.length === 0) return []
    return [`  ${formatExistingId(step.existingId)}${step.passage.title} (${sourceName}): ${questionNumbers.join(", ")}`]
  })

/**
 * 書き出した問題の一覧（id・難易度・タイトル・設問と用語集の数・ソース）と、書き出さなかった問題を、表示する行にする
 */
export const formatExportReport = (
  storedPassages: StoredTransferPassage[],
  built: BuiltPassageTransferFile,
  context: { outPath: string; sourceDatabase: string },
): string[] => {
  const excludedIds = new Set(built.excluded.map((passage) => passage.id))
  const exported = storedPassages.filter((stored) => !excludedIds.has(stored.id))
  const lines = [
    `source database: ${context.sourceDatabase}`,
    `wrote ${exported.length} passages from ${built.file.sources.length} sources to ${context.outPath}`,
    ...exported.map((stored) => `  #${stored.id} ${describePassage(stored.passage)} (${stored.source.name})`),
  ]
  if (built.excluded.length > 0) {
    lines.push(
      "excluded (personal-use license; never put into a deployed environment):",
      ...built.excluded.map((passage) => `  #${passage.id} ${passage.title}`),
    )
  }
  return lines
}

/**
 * 取り込みの計画（接続先・ソース・タグ・問題ごとの操作と理由・正解の選択肢が長さで目立つ設問の警告・操作ごとの件数）を、表示する行にする。
 * 確かめるだけの実行（apply が false）なら、書き込むときに付ける引数も出す
 */
export const formatImportPlan = (
  plan: PassageImportPlan,
  context: { apply: boolean; exportedAt: Date; target: string },
): string[] => {
  const passageSteps = plan.sources.flatMap((source) => source.passages.map((step) => ({ sourceName: source.source.name, step })))
  const countByAction = new Map<PassageImportAction, number>()
  for (const { step } of passageSteps) countByAction.set(step.action, (countByAction.get(step.action) ?? 0) + 1)
  const choiceLengthWarningLines = describeConspicuousCorrectChoices(passageSteps)

  const lines = [
    `target database: ${context.target}`,
    `file: exported at ${context.exportedAt.toISOString()}, ${plan.sources.length} sources, ${passageSteps.length} passages`,
    "sources:",
    ...plan.sources.map((step) =>
      `  ${step.action.padEnd(ACTION_COLUMN_WIDTH)} ${step.source.name} (${buildSourceOrigin(step.source)})${describeSourceStep(step)}`),
    "tags:",
    ...(plan.newTags.length > 0
      ? plan.newTags.map((tag) => `  ${"insert".padEnd(ACTION_COLUMN_WIDTH)} ${tag.name} (${tag.color})`)
      : ["  (no new tags)"]),
    "passages:",
    ...passageSteps.map(({ sourceName, step }) => {
      const reasonText = step.reason === null ? "" : ` — ${PASSAGE_REASON_TEXTS[step.reason]}`
      return `  ${step.action.padEnd(ACTION_COLUMN_WIDTH)} ${formatExistingId(step.existingId)}${describePassage(step.passage)} (${sourceName})${reasonText}`
    }),
    `warnings: correct choice at least ${CORRECT_CHOICE_LENGTH_MARGIN_PERCENT}% longer than every wrong choice (not blocked; fix the choices before deploying):`,
    ...(choiceLengthWarningLines.length > 0 ? choiceLengthWarningLines : ["  (none)"]),
    `summary: ${(["insert", "replace", "unchanged", "skip"] as const).map((action) => `${action} ${countByAction.get(action) ?? 0}`).join(", ")}`,
  ]
  lines.push(
    context.apply
      ? `applied to ${context.target}`
      : `dry run: nothing was written. To write, run again with --apply --target=${context.target}`,
  )
  return lines
}
