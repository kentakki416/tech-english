import { render, screen } from "@testing-library/react"

import type { StudyHistoryEntryResponse } from "@repo/api-schema"

import { StudyHistoryEntryRow } from "@/components/features/learning-record/StudyHistoryEntryRow"

const READING: StudyHistoryEntryResponse = {
  id: 160,
  correct_count: 2,
  elapsed_seconds: 312,
  is_overtime: false,
  kind: "reading",
  passage_id: 3944,
  question_count: 3,
  study_date: "2027-01-01",
  submitted_at: "2027-01-01T07:40:00.000Z",
  submitted_time: "16:40",
  title: "Constraint Checking in `UPDATE` Statements",
  used_assist: false,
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

describe("StudyHistoryEntryRow", () => {
  describe("正常系", () => {
    it("読解の行は、題のバッククォートで囲んだ英語をコードの見た目にし、バッククォートを出さない", () => {
      render(<StudyHistoryEntryRow entry={READING} />)

      const link = screen.getByRole("link")
      expect(screen.getByText("UPDATE").tagName).toBe("CODE")
      expect(link.textContent).toContain("Constraint Checking in UPDATE Statements")
      expect(link.textContent).not.toContain("`")
    })

    it("文法の行は、題を文字のまま出す", () => {
      render(<StudyHistoryEntryRow entry={GRAMMAR_SECTION} />)

      expect(screen.getByText("受動態の基本").tagName).toBe("SPAN")
      expect(screen.getByRole("link").querySelector("code")).toBeNull()
    })
  })
})
