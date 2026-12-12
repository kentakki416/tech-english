import type {
  GrammarSectionStudy,
  GrammarStudyRecord,
  GrammarTestStudy,
  ReadingStudyRecord,
  StudyHistoryDay,
  StudyHistoryEntry,
  VocabularyStudyDay,
} from "../types/study-history"

import { isGrammarTestPassed } from "./grammar"

/**
 * 章末テストの採点 1 件を、学習履歴の章末テストの行にする。正解の数と設問の数は採点の時点の値
 */
const convertGrammarTestRecordToStudy = (record: GrammarStudyRecord): GrammarTestStudy => {
  /**
   * 章末テストの採点は正解の数と設問の数を必ず持つ。型の上では null になりうるので 0 に寄せる
   */
  const correctCount = record.correctCount ?? 0
  const exerciseCount = record.exerciseCount ?? 0
  return {
    id: record.id,
    correctCount,
    exerciseCount,
    isPassed: isGrammarTestPassed({ correctCount, exerciseCount }),
    kind: "grammar_test",
    lastActivityAt: record.createdAt,
    sectionKey: record.sectionKey,
    studyDate: record.studyDate,
    studySeconds: record.activeSeconds,
  }
}

/**
 * 文法の活動を学習履歴の行にまとめて返す。節の答えと完了は日と節ごとに 1 行（答えの数・正解の数・完了したか・時間の合計・最後の活動の時刻）、
 * 章末テストは採点ごとに 1 行（正解の数・合格したか）。並びは決めない
 */
const summarizeGrammarStudies = (records: readonly GrammarStudyRecord[]): (GrammarSectionStudy | GrammarTestStudy)[] => {
  const sectionStudyByDateAndKey = new Map<string, GrammarSectionStudy>()
  const testStudies: GrammarTestStudy[] = []
  for (const record of records) {
    if (record.kind === "test") {
      testStudies.push(convertGrammarTestRecordToStudy(record))
      continue
    }
    const groupKey = `${record.studyDate}/${record.sectionKey}`
    const study = sectionStudyByDateAndKey.get(groupKey) ?? {
      answerCount: 0,
      correctAnswerCount: 0,
      isCompleted: false,
      kind: "grammar_section",
      lastActivityAt: record.createdAt,
      sectionKey: record.sectionKey,
      studyDate: record.studyDate,
      studySeconds: 0,
    }
    sectionStudyByDateAndKey.set(groupKey, {
      ...study,
      answerCount: study.answerCount + (record.kind === "answer" ? 1 : 0),
      correctAnswerCount: study.correctAnswerCount + (record.kind === "answer" && record.isCorrect === true ? 1 : 0),
      isCompleted: study.isCompleted || record.kind === "complete",
      lastActivityAt: record.createdAt > study.lastActivityAt ? record.createdAt : study.lastActivityAt,
      studySeconds: study.studySeconds + record.activeSeconds,
    })
  }
  return [...sectionStudyByDateAndKey.values(), ...testStudies]
}

/**
 * 学習履歴の行の日付（学習した日）を返す
 */
const getStudyHistoryEntryDate = <Attempt extends ReadingStudyRecord>(entry: StudyHistoryEntry<Attempt>): string =>
  entry.kind === "reading" ? entry.attempt.studyDate : entry.studyDate

/**
 * 学習履歴の行の時刻（読解は提出、文法は最後の活動、単語帳はその日の最後の答え）を返す
 */
const getStudyHistoryEntryTime = <Attempt extends ReadingStudyRecord>(entry: StudyHistoryEntry<Attempt>): Date => {
  if (entry.kind === "reading") return entry.attempt.submittedAt
  if (entry.kind === "vocabulary") return entry.lastReviewedAt
  return entry.lastActivityAt
}

/**
 * 学習履歴の行の学習時間（秒）を返す
 */
const getStudyHistoryEntrySeconds = <Attempt extends ReadingStudyRecord>(entry: StudyHistoryEntry<Attempt>): number =>
  entry.kind === "reading" ? entry.attempt.elapsedSeconds : entry.studySeconds

/**
 * 読解の提出・文法の活動・日ごとの単語帳の答えを、学習した日ごとの学習履歴にする。日は新しい順、日の中の行は時刻の新しい順
 * （同じ時刻なら読解・文法・単語帳の順）に並べ、日の学習時間は行の時間の合計にする
 */
export const buildStudyHistoryDays = <Attempt extends ReadingStudyRecord>({
  attempts,
  grammarRecords,
  vocabularyDays,
}: {
  attempts: readonly Attempt[]
  grammarRecords: readonly GrammarStudyRecord[]
  vocabularyDays: readonly VocabularyStudyDay[]
}): StudyHistoryDay<Attempt>[] => {
  const entries: StudyHistoryEntry<Attempt>[] = [
    ...attempts.map((attempt) => ({ attempt, kind: "reading" as const })),
    ...summarizeGrammarStudies(grammarRecords),
    ...vocabularyDays.map((day) => ({ ...day, kind: "vocabulary" as const })),
  ]
  const entriesByDate = new Map<string, StudyHistoryEntry<Attempt>[]>()
  for (const entry of entries) {
    const date = getStudyHistoryEntryDate(entry)
    entriesByDate.set(date, [...(entriesByDate.get(date) ?? []), entry])
  }
  return [...entriesByDate.entries()]
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, dayEntries]) => ({
      date,
      /**
       * sort は安定なので、同じ時刻の行は entries に入れた順（読解・文法・単語帳）のまま
       */
      entries: [...dayEntries].sort((left, right) => getStudyHistoryEntryTime(right).getTime() - getStudyHistoryEntryTime(left).getTime()),
      studySeconds: dayEntries.reduce((sum, entry) => sum + getStudyHistoryEntrySeconds(entry), 0),
    }))
}
