import {
  calculateTimeLimitSeconds,
  findSurfaceRange,
  type GlossaryEntry,
  hasQuote,
  numberHeadings,
  numberParagraphs,
  type PassageBlock,
  shuffleQuestionChoices,
} from "@repo/domain"

import type { GeneratedQuestion, GenerateQuestionsOutput } from "../../prompt"
import type { DraftContent, DraftGlossaryEntry, DraftQuestion } from "../../repository"

import { findChoicePositionReferences } from "./find-choice-position-references"
import { findUntranslatedEnglish, joinSourceWords } from "./find-untranslated-english"

/**
 * LLM の出力から作る下書きの中身。生成の記録（モデル・プロンプトの版）は含まない
 */
export type GeneratedDraft = Omit<DraftContent, "generationModel" | "generationPromptVersion">

/**
 * 本文に見つからず捨てた用語集の語句
 */
export type DroppedGlossaryItem = Pick<GlossaryEntry, "blockIndex" | "surface">

export type BuildDraftContentInput = {
  blocks: PassageBlock[]
  /**
   * `validateGeneratedOutput` に合格し、isSuitable = true の出力
   */
  output: GenerateQuestionsOutput
  /**
   * 選択肢を並べ替える種に使う
   */
  passageId: number
  wordCount: number
}

export type BuildDraftContentResult = {
  content: GeneratedDraft
  droppedGlossary: DroppedGlossaryItem[]
}

/**
 * ブロックの表記に続きの文をつなぐ。末尾が数字の表記（「段落 2」「見出し 1」）の後ろには空白を入れる（「段落 2 の本文」「コードの本文」）
 */
const joinLabel = (label: string, rest: string): string => (/\d$/.test(label) ? `${label} ${rest}` : `${label}${rest}`)

/**
 * blockIndex から、要確認の理由でのブロックの表記（「段落 2」「見出し 1」「コード」、範囲外は「ブロック n」）を返す関数を作る。
 * api の formatBlockLabel（公開の条件のメッセージ）と同じ規則
 */
const createBlockLabeler = (blocks: PassageBlock[]): ((blockIndex: number) => string) => {
  // 見出しにも番号を付け、和訳の無い見出しが複数あっても理由を区別できるようにする
  const headingNumbers = numberHeadings(blocks)
  const paragraphNumbers = numberParagraphs(blocks)
  return (blockIndex) => {
    const block: PassageBlock | undefined = blocks[blockIndex]
    if (!block) return `ブロック ${blockIndex + 1}`
    if (block.type === "heading") return `見出し ${headingNumbers[blockIndex]}`
    if (block.type === "code") return "コード"
    return `段落 ${paragraphNumbers[blockIndex]}`
  }
}

/**
 * code 以外のブロックから surface を探して位置を返す。ブロックが無い・code・見つからないときは null
 */
const findProseSurfaceRange = (
  blocks: PassageBlock[],
  blockIndex: number,
  surface: string,
): { endOffset: number; startOffset: number } | null => {
  const block: PassageBlock | undefined = blocks[blockIndex]
  if (!block || block.type === "code") return null
  return findSurfaceRange(block.text, surface)
}

/**
 * 用語集の項目の位置（ブロック・開始・終わり）を、同じ位置の重複を見分けるキーの文字列にする
 */
const buildPositionKey = (entry: Pick<DraftGlossaryEntry, "blockIndex" | "endOffset" | "startOffset">): string =>
  `${entry.blockIndex}:${entry.startOffset}:${entry.endOffset}`

/**
 * 用語集の補足（noteJa）が空白だけなら null にし、それ以外はそのまま返す
 */
const normalizeGlossaryNote = (noteJa: string | null): string | null => (noteJa === null || noteJa.trim() === "" ? null : noteJa)

/**
 * 和訳をブロックに入れる（code・範囲外・空白だけの和訳は無視）。前回の生成の和訳が残っていても入れ直す
 */
const applyTranslations = (blocks: PassageBlock[], translations: GenerateQuestionsOutput["translations"]): PassageBlock[] => {
  const translationByBlockIndex = new Map<number, string>()
  for (const translation of translations) {
    const block: PassageBlock | undefined = blocks[translation.blockIndex]
    if (!block || block.type === "code" || translation.translationJa.trim() === "") continue
    if (!translationByBlockIndex.has(translation.blockIndex)) {
      translationByBlockIndex.set(translation.blockIndex, translation.translationJa)
    }
  }
  return blocks.map((block, index) => {
    const translatedBlock: PassageBlock = { ...block }
    delete translatedBlock.translationJa
    const translationJa = translationByBlockIndex.get(index)
    if (translationJa !== undefined) translatedBlock.translationJa = translationJa
    return translatedBlock
  })
}

/**
 * 用語集の位置を本文から求める。code・範囲外のブロックを指すものと本文に見つからないものは捨て、同じ位置の重複は 1 つにする
 */
const locateGlossary = (
  blocks: PassageBlock[],
  items: GenerateQuestionsOutput["glossary"],
): { droppedGlossary: DroppedGlossaryItem[]; glossary: DraftGlossaryEntry[] } => {
  const droppedGlossary: DroppedGlossaryItem[] = []
  const glossary: DraftGlossaryEntry[] = []
  const positionKeys = new Set<string>()
  for (const item of items) {
    const range = findProseSurfaceRange(blocks, item.blockIndex, item.surface)
    if (!range) {
      droppedGlossary.push({ blockIndex: item.blockIndex, surface: item.surface })
      continue
    }
    const entry: DraftGlossaryEntry = {
      blockIndex: item.blockIndex,
      endOffset: range.endOffset,
      lemma: item.lemma,
      meaningJa: item.meaningJa,
      noteJa: normalizeGlossaryNote(item.noteJa),
      partOfSpeech: item.partOfSpeech,
      startOffset: range.startOffset,
      surface: item.surface,
    }
    const key = buildPositionKey(entry)
    if (positionKeys.has(key)) continue
    positionKeys.add(key)
    glossary.push(entry)
  }
  return { droppedGlossary, glossary }
}

/**
 * 設問の和訳（設問文・選択肢・解説）に英語の地の文が残っていれば、欄ごとの要確認の理由（「Q2：設問文の和訳に英語が残っています（paragraph 3）」）を返す。
 * 語義の設問は、英語のままの選択肢も本文と同じく元の英文として比べる
 */
const listUntranslatedEnglishReasons = (
  question: GeneratedQuestion,
  questionLabel: string,
  passageTexts: string[],
): string[] => {
  // 語義の設問は選択肢を訳さず、解説が英語の選択肢を引いて説明するため
  const sourceWords = joinSourceWords(question.type === "vocabulary" ? [...passageTexts, ...question.choices] : passageTexts)
  const fields: { label: string; texts: string[] }[] = [
    { label: "設問文の和訳", texts: [question.promptJa] },
    { label: "選択肢の和訳", texts: question.choicesJa ?? [] },
    { label: "解説", texts: [question.explanationJa] },
  ]
  return fields.flatMap(({ label, texts }) => {
    const runs = [...new Set(texts.flatMap((text) => findUntranslatedEnglish(text, sourceWords)))]
    return runs.length === 0 ? [] : [`${questionLabel}：${label}に英語が残っています（${runs.join("、")}）`]
  })
}

/**
 * LLM の出力を、保存する下書きの中身（和訳を入れたブロック・位置の順の用語集・選択肢を並べ替えた設問・制限時間）にし、本文に見つからず捨てた用語集の語句を添えて返す。
 * 和訳の欠け・本文に無い根拠の引用・語義の設問の対象の追加と不在・和訳に残った英語・選択肢を位置で指す解説は、要確認の理由に入れる
 */
export const buildDraftContent = (input: BuildDraftContentInput): BuildDraftContentResult => {
  const { output } = input
  const labelBlock = createBlockLabeler(input.blocks)
  const attentionReasons: string[] = []

  const blocks = applyTranslations(input.blocks, output.translations)
  blocks.forEach((block, index) => {
    if (block.type !== "code" && block.translationJa === undefined) {
      attentionReasons.push(joinLabel(labelBlock(index), "の和訳がありません"))
    }
  })

  const { droppedGlossary, glossary } = locateGlossary(input.blocks, output.glossary)
  const passageTexts = input.blocks.map((block) => block.text)

  const questionsWithTarget = output.questions.map((question, index) => {
    const questionLabel = `Q${index + 1}`
    const evidenceBlock: PassageBlock | undefined = input.blocks[question.evidence.blockIndex]
    if (!evidenceBlock || !hasQuote(evidenceBlock.text, question.evidence.quote)) {
      attentionReasons.push(
        `${questionLabel}：根拠の引用が${joinLabel(labelBlock(question.evidence.blockIndex), "の本文に見つかりません")}`,
      )
    }

    let targetEntry: DraftGlossaryEntry | null = null
    const vocabularyTarget = question.vocabularyTarget
    if (question.type === "vocabulary" && vocabularyTarget) {
      targetEntry = glossary.find(
        (entry) => entry.blockIndex === vocabularyTarget.blockIndex && entry.surface === vocabularyTarget.surface,
      ) ?? null
      if (!targetEntry) {
        const range = findProseSurfaceRange(input.blocks, vocabularyTarget.blockIndex, vocabularyTarget.surface)
        if (range) {
          targetEntry = {
            blockIndex: vocabularyTarget.blockIndex,
            endOffset: range.endOffset,
            lemma: vocabularyTarget.surface,
            meaningJa: "",
            noteJa: null,
            partOfSpeech: null,
            startOffset: range.startOffset,
            surface: vocabularyTarget.surface,
          }
          glossary.push(targetEntry)
          attentionReasons.push(
            `${questionLabel}：対象の語句「${vocabularyTarget.surface}」を用語集に追加しました。意味を入力してください`,
          )
        } else {
          attentionReasons.push(
            `${questionLabel}：対象の語句「${vocabularyTarget.surface}」が${joinLabel(labelBlock(vocabularyTarget.blockIndex), "に見つかりません")}`,
          )
        }
      }
    }

    attentionReasons.push(...listUntranslatedEnglishReasons(question, questionLabel, passageTexts))
    const choicePositionReferences = findChoicePositionReferences(question.explanationJa)
    if (choicePositionReferences.length > 0) {
      attentionReasons.push(
        `${questionLabel}：解説が選択肢を位置で指しています（${choicePositionReferences.join("、")}）。選択肢は並べ替えるので、内容で書き直してください`,
      )
    }

    // 生成のモデルは正解を特定の位置に置きがちなので、保存の前に並べ替える
    const shuffledChoices = shuffleQuestionChoices({
      choices: question.choices,
      choicesJa: question.choicesJa,
      correctChoiceIndex: question.correctChoiceIndex,
      orderIndex: index,
      passageId: input.passageId,
    })
    const draftQuestion: Omit<DraftQuestion, "targetGlossaryIndex"> = {
      choices: shuffledChoices.choices,
      choicesJa: shuffledChoices.choicesJa,
      correctChoiceIndex: shuffledChoices.correctChoiceIndex,
      evidenceBlockIndex: question.evidence.blockIndex,
      evidenceQuote: question.evidence.quote,
      explanationJa: question.explanationJa,
      orderIndex: index,
      prompt: question.prompt,
      promptJa: question.promptJa,
      type: question.type,
      verificationChoiceIndex: null,
    }
    return { question: draftQuestion, targetEntry }
  })

  const sortedGlossary = [...glossary].sort(
    (left, right) => left.blockIndex - right.blockIndex || left.startOffset - right.startOffset || left.endOffset - right.endOffset,
  )
  const questions: DraftQuestion[] = questionsWithTarget.map(({ question, targetEntry }) => ({
    ...question,
    targetGlossaryIndex: targetEntry ? sortedGlossary.indexOf(targetEntry) : null,
  }))

  return {
    content: {
      attentionReasons,
      blocks,
      difficulty: output.difficulty,
      glossary: sortedGlossary,
      questions,
      timeLimitSeconds: calculateTimeLimitSeconds(input.wordCount, output.difficulty, questions.length),
    },
    droppedGlossary,
  }
}
