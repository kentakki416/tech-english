import { render, screen } from "@testing-library/react"

import type { LearningRecordAttemptResponse } from "@repo/api-schema"

import { RecentAttempts } from "@/components/features/learning-record/RecentAttempts"

const ATTEMPT: LearningRecordAttemptResponse = {
  id: 160,
  correct_count: 2,
  elapsed_seconds: 312,
  is_overtime: false,
  passage_id: 3944,
  question_count: 3,
  study_date: "2027-01-01",
  submitted_at: "2027-01-01T07:40:00.000Z",
  submitted_time: "16:40",
  title: "Constraint Checking in `UPDATE` Statements",
  used_assist: false,
}

describe("RecentAttempts", () => {
  describe("正常系", () => {
    it("題のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      render(<RecentAttempts attempts={[ATTEMPT]} />)

      const link = screen.getByRole("link", { name: /^Constraint Checking in UPDATE Statements/ })
      expect(screen.getByText("UPDATE").tagName).toBe("CODE")
      expect(link.textContent).not.toContain("`")
    })
  })
})
