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
  SubmittedAttempt,
} from "@repo/api-schema"

import type { PassageSegment } from "../../lib/segment-passage"
import type {
  AttemptAudioView,
  AttemptBlockView,
  AttemptGlossaryEntryView,
  AttemptPassageView,
  AttemptQuestionView,
  ExpiredAttemptView,
  InProgressAttemptListView,
  InProgressAttemptView,
  SubmittedAttemptView,
} from "../../service/attempt-service"
import type { LearningActivityRewardsView } from "../../service/learning-activity-service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"
import { convertAttributionToResponse } from "../passage/mapper"

const convertAttemptPassageToResponse = (passage: AttemptPassageView): AttemptPassage => ({
  id: passage.id,
  difficulty: passage.difficulty,
  is_published: passage.isPublished,
  title: passage.title,
  word_count: passage.wordCount,
})

/**
 * can_look_up は単語のときだけ、glossary_entry_id は用語集の語句のときだけ付ける（キーごと省く）
 */
const convertSegmentToResponse = (segment: PassageSegment): PassageSegmentResponse => ({
  ...(segment.canLookUp === undefined ? {} : { can_look_up: segment.canLookUp }),
  ...(segment.glossaryEntryId === undefined ? {} : { glossary_entry_id: segment.glossaryEntryId }),
  kind: segment.kind,
  text: segment.text,
})

const convertBlockToResponse = (block: AttemptBlockView): AttemptBlock => ({
  lang: block.lang,
  paragraph_number: block.paragraphNumber,
  segments: block.segments.map(convertSegmentToResponse),
  text: block.text,
  translation_ja: block.translationJa,
  type: block.type,
})

const convertGlossaryEntryToResponse = (entry: AttemptGlossaryEntryView): AttemptGlossaryEntry => ({
  id: entry.id,
  lemma: entry.lemma,
  meaning_ja: entry.meaningJa,
  note_ja: entry.noteJa,
  part_of_speech: entry.partOfSpeech,
  surface: entry.surface,
})

/**
 * 設問の、解答中にも出してよい列だけを詰め替える（正解・解説・根拠を持たない）
 */
const convertQuestionToResponse = (question: AttemptQuestionView): AttemptQuestion => ({
  id: question.id,
  choices: question.choices,
  choices_ja: question.choicesJa,
  order_index: question.orderIndex,
  prompt: question.prompt,
  prompt_ja: question.promptJa,
  type: question.type,
})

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
    evidence: question.evidence === null
      ? null
      : {
        block_index: question.evidence.blockIndex,
        quote: question.evidence.quote,
        segment_end: question.evidence.segmentEnd,
        segment_start: question.evidence.segmentStart,
      },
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
    source: lookup.source,
    surface: lookup.surface,
  })),
  words_per_minute: view.wordsPerMinute,
})

export const convertExpiredAttemptToResponse = (view: ExpiredAttemptView): ExpiredAttempt => ({
  id: view.id,
  passage: convertAttemptPassageToResponse(view.passage),
  started_at: view.startedAt.toISOString(),
  status: view.status,
})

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
