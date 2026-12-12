import type { StudyHistoryEntryResponse } from "@repo/api-schema"

import {
  buildStudyHistoryEntryHref,
  formatStudyHistoryEntryNote,
  formatStudyHistoryEntryResult,
  getStudyHistoryEntryKey,
  getStudyHistoryEntrySeconds,
  getStudyHistoryEntryTime,
  getStudyHistoryEntryTitle,
  getStudyHistoryKindLabel,
} from "@/features/learning-record/study-history"

const READING: StudyHistoryEntryResponse = {
  id: 301,
  correct_count: 3,
  elapsed_seconds: 312,
  is_overtime: false,
  kind: "reading",
  passage_id: 11,
  question_count: 4,
  study_date: "2026-12-12",
  submitted_at: "2026-12-12T12:10:00.000Z",
  submitted_time: "21:10",
  title: "Synchronizing with Effects",
  used_assist: true,
}

const GRAMMAR_SECTION: StudyHistoryEntryResponse = {
  answer_count: 4,
  correct_answer_count: 3,
  is_completed: true,
  kind: "grammar_section",
  section_key: "passive-voice.basics",
  study_seconds: 220,
  time: "20:45",
  title: "受動態の基本",
}

const GRAMMAR_TEST: StudyHistoryEntryResponse = {
  id: 9,
  correct_count: 7,
  exercise_count: 9,
  is_passed: true,
  kind: "grammar_test",
  section_key: "passive-voice.test",
  study_seconds: 540,
  time: "18:30",
  title: "章末テスト：受動態",
}

const VOCABULARY: StudyHistoryEntryResponse = { card_count: 6, kind: "vocabulary", remembered_count: 4, study_seconds: 84, time: "19:03" }

describe("学習履歴の行の表示", () => {
  describe("正常系", () => {
    it.each([
      [READING, "読解", "reading-301", "21:10", 312, "Synchronizing with Effects", "/attempts/301/result", "", "アシストあり"],
      [GRAMMAR_SECTION, "文法", "grammar_section-passive-voice.basics", "20:45", 220, "受動態の基本", "/grammar/passive-voice/basics", "正解 3 / 4", "完了"],
      [GRAMMAR_TEST, "文法", "grammar_test-9", "18:30", 540, "章末テスト：受動態", "/grammar/passive-voice/test", "正解 7 / 9", "合格"],
      [VOCABULARY, "単語", "vocabulary", "19:03", 84, "単語帳", "/vocabulary", "6 枚（覚えた 4）", ""],
    ])("%o の種類・key・時刻・秒数・題名・行き先・結果・補足", (entry, label, key, time, seconds, title, href, result, note) => {
      expect(getStudyHistoryKindLabel(entry)).toBe(label)
      expect(getStudyHistoryEntryKey(entry)).toBe(key)
      expect(getStudyHistoryEntryTime(entry)).toBe(time)
      expect(getStudyHistoryEntrySeconds(entry)).toBe(seconds)
      expect(getStudyHistoryEntryTitle(entry)).toBe(title)
      expect(buildStudyHistoryEntryHref(entry)).toBe(href)
      expect(formatStudyHistoryEntryResult(entry)).toBe(result)
      expect(formatStudyHistoryEntryNote(entry)).toBe(note)
    })

    it("答えずに完了だけした日の節は結果を出さず、完了していない節・不合格の章末テスト・アシストなしの読解は補足を出し分ける", () => {
      expect(formatStudyHistoryEntryResult({ ...GRAMMAR_SECTION, answer_count: 0, correct_answer_count: 0 })).toBe("")
      expect(formatStudyHistoryEntryNote({ ...GRAMMAR_SECTION, is_completed: false })).toBe("")
      expect(formatStudyHistoryEntryNote({ ...GRAMMAR_TEST, is_passed: false })).toBe("")
      expect(formatStudyHistoryEntryNote({ ...READING, used_assist: false })).toBe("アシストなし")
    })
  })

  describe("異常系", () => {
    it("今は見えない章の文法の行は、種類だけを題名にして行き先を持たない", () => {
      expect(getStudyHistoryEntryTitle({ ...GRAMMAR_SECTION, title: null })).toBe("公開を終えた節")
      expect(buildStudyHistoryEntryHref({ ...GRAMMAR_SECTION, title: null })).toBeNull()
      expect(getStudyHistoryEntryTitle({ ...GRAMMAR_TEST, title: null })).toBe("公開を終えた章の章末テスト")
      expect(buildStudyHistoryEntryHref({ ...GRAMMAR_TEST, title: null })).toBeNull()
    })
  })
})
