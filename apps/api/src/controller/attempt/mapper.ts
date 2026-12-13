import type {
  AttemptBlock,
  AttemptGlossaryEntry,
  AttemptPassage,
  AttemptQuestion,
  ExpiredAttempt,
  GetAttemptAudioResponse,
  GetInProgressAttemptsResponse,
  InProgressAttempt,
  PassageSegmentResponse,
  ResultQuestion,
  SubmittedAttempt,
} from "@repo/api-schema"

import type { PassageSegment } from "../../lib/segment-passage"
import type {
  AttemptAudioView,
  AttemptBlockView,
  AttemptGlossaryEntryView,
  AttemptPassageView,
  AttemptQuestionView,
  EvidenceView,
  ExpiredAttemptView,
  InProgressAttemptListView,
  InProgressAttemptView,
  SubmittedAttemptView,
} from "../../service/attempt-service"
import type { LearningActivityRewardsView } from "../../service/learning-activity-service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"
import { convertAttributionToResponse } from "../passage/mapper"

/**
 * 挑戦の画面に出す問題の概要（題名・難易度・語数・公開中か）を API のレスポンスの形にする
 */
export const convertAttemptPassageToResponse = (passage: AttemptPassageView): AttemptPassage => ({
  id: passage.id,
  difficulty: passage.difficulty,
  is_published: passage.isPublished,
  title: passage.title,
  word_count: passage.wordCount,
})

/**
 * 本文の段落を切り分けた 1 片（単語・空白・記号・コード）を API のレスポンスの形にする。can_look_up は単語のときだけ、glossary_entry_id は用語集の語句のときだけ付ける（キーごと省く）
 */
const convertSegmentToResponse = (segment: PassageSegment): PassageSegmentResponse => ({
  ...(segment.canLookUp === undefined ? {} : { can_look_up: segment.canLookUp }),
  ...(segment.glossaryEntryId === undefined ? {} : { glossary_entry_id: segment.glossaryEntryId }),
  kind: segment.kind,
  text: segment.text,
})

/**
 * 本文の 1 段落（本文・和訳・切り分けた片）を API のレスポンスの形にする
 */
export const convertBlockToResponse = (block: AttemptBlockView): AttemptBlock => ({
  lang: block.lang,
  paragraph_number: block.paragraphNumber,
  segments: block.segments.map(convertSegmentToResponse),
  text: block.text,
  translation_ja: block.translationJa,
  type: block.type,
})

/**
 * 用語集の 1 語（本文での形・見出し語・意味・品詞・補足）を API のレスポンスの形にする
 */
export const convertGlossaryEntryToResponse = (entry: AttemptGlossaryEntryView): AttemptGlossaryEntry => ({
  id: entry.id,
  lemma: entry.lemma,
  meaning_ja: entry.meaningJa,
  note_ja: entry.noteJa,
  part_of_speech: entry.partOfSpeech,
  surface: entry.surface,
})

/**
 * 設問のうち、挑戦中にも出してよい項目（問い・選択肢とその和訳）だけを API のレスポンスの形にする。正解・解説・根拠は載せない
 */
export const convertQuestionToResponse = (question: AttemptQuestionView): AttemptQuestion => ({
  id: question.id,
  choices: question.choices,
  choices_ja: question.choicesJa,
  order_index: question.orderIndex,
  prompt: question.prompt,
  prompt_ja: question.promptJa,
  type: question.type,
})

/**
 * 挑戦中の挑戦（本文・用語集・正解を除いた設問・出典・期限）を API のレスポンスの形にする
 */
export const convertInProgressAttemptToResponse = (view: InProgressAttemptView): InProgressAttempt => ({
  id: view.id,
  attribution: convertAttributionToResponse(view.attribution),
  blocks: view.blocks.map(convertBlockToResponse),
  expires_at: view.expiresAt.toISOString(),
  glossary: view.glossary.map(convertGlossaryEntryToResponse),
  passage: convertAttemptPassageToResponse(view.passage),
  questions: view.questions.map(convertQuestionToResponse),
  server_now: view.serverNow.toISOString(),
  started_at: view.startedAt.toISOString(),
  status: view.status,
  time_limit_seconds: view.timeLimitSeconds,
})

/**
 * 設問の本文の根拠（引用と、本文のブロック・セグメントの範囲）を API のレスポンスの形にする。根拠が見つからなかった（null）ときは null
 */
export const convertEvidenceToResponse = (evidence: EvidenceView | null): ResultQuestion["evidence"] =>
  evidence === null
    ? null
    : {
      block_index: evidence.blockIndex,
      quote: evidence.quote,
      segment_end: evidence.segmentEnd,
      segment_start: evidence.segmentStart,
    }

/**
 * 提出済みの挑戦（採点の結果・設問ごとの正解と解説・調べた単語・かかった時間）を、その提出で得た報酬と合わせて API のレスポンスの形にする
 */
export const convertSubmittedAttemptToResponse = (
  view: SubmittedAttemptView,
  rewards: LearningActivityRewardsView,
): SubmittedAttempt => ({
  id: view.id,
  attribution: convertAttributionToResponse(view.attribution),
  blocks: view.blocks.map(convertBlockToResponse),
  correct_count: view.correctCount,
  elapsed_seconds: view.elapsedSeconds,
  glossary: view.glossary.map(convertGlossaryEntryToResponse),
  is_overtime: view.isOvertime,
  listened_block_count: view.listenedBlockCount,
  passage: convertAttemptPassageToResponse(view.passage),
  question_count: view.questionCount,
  questions: view.questions.map((question) => ({
    ...convertQuestionToResponse(question),
    correct_choice_index: question.correctChoiceIndex,
    evidence: convertEvidenceToResponse(question.evidence),
    explanation_ja: question.explanationJa,
    is_answer_key_changed: question.isAnswerKeyChanged,
    is_correct: question.isCorrect,
    selected_choice_index: question.selectedChoiceIndex,
  })),
  rewards: convertLearningActivityRewardsToResponse(rewards),
  started_at: view.startedAt.toISOString(),
  status: view.status,
  study_date: view.studyDate,
  submitted_at: view.submittedAt.toISOString(),
  time_limit_seconds: view.timeLimitSeconds,
  translated_block_count: view.translatedBlockCount,
  translated_question_count: view.translatedQuestionCount,
  word_lookup_count: view.wordLookupCount,
  word_lookups: view.wordLookups.map((lookup) => ({
    lemma: lookup.lemma,
    meaning_ja: lookup.meaningJa,
    short_meaning_ja: lookup.shortMeaningJa,
    source: lookup.source,
    surface: lookup.surface,
  })),
  words_per_minute: view.wordsPerMinute,
})

/**
 * 期限切れの挑戦（問題の概要と始めた日時だけ）を API のレスポンスの形にする
 */
export const convertExpiredAttemptToResponse = (view: ExpiredAttemptView): ExpiredAttempt => ({
  id: view.id,
  passage: convertAttemptPassageToResponse(view.passage),
  started_at: view.startedAt.toISOString(),
  status: view.status,
})

/**
 * 期限内の挑戦中の一覧（問題の題名・設問の数・期限）を、サーバーの今の時刻と合わせて API のレスポンスの形にする
 */
export const convertInProgressAttemptListToResponse = (view: InProgressAttemptListView): GetInProgressAttemptsResponse => ({
  attempts: view.attempts.map((attempt) => ({
    id: attempt.id,
    expires_at: attempt.expiresAt.toISOString(),
    passage: { id: attempt.passage.id, title: attempt.passage.title },
    question_count: attempt.questionCount,
    started_at: attempt.startedAt.toISOString(),
  })),
  server_now: view.serverNow.toISOString(),
})

/**
 * 挑戦の読み上げの音声を API のレスポンスの形にする。ready なら段落ごとの mp3（URL・長さ・単語の時刻）を載せ、それ以外は状態だけにする
 */
export const convertAttemptAudioToResponse = (view: AttemptAudioView): GetAttemptAudioResponse =>
  view.status === "ready"
    ? {
      blocks: view.blocks.map((block) => ({
        block_index: block.blockIndex,
        /**
         * 単語の時刻のタプルはそのまま返す
         */
        parts: block.parts.map((part) => ({ duration_ms: part.durationMs, url: part.url, words: part.words })),
      })),
      status: view.status,
    }
    : { status: view.status }
