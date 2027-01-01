import { render, screen } from "@testing-library/react"

import type { PassageListItemResponse } from "@repo/api-schema"

import { PassageListRow } from "@/components/features/passage/PassageListRow"

const PASSAGE: PassageListItemResponse = {
  id: 3944,
  difficulty: 2,
  my_status: { attempt_count: 0, best_correct_count: null, in_progress_attempt_id: null },
  question_count: 3,
  source: { kind: "docs", name: "DuckDB", tags: ["database"] },
  time_limit_seconds: 420,
  title: "Constraint Checking in `UPDATE` Statements",
  word_count: 398,
}

describe("PassageListRow", () => {
  describe("正常系", () => {
    it("題のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      render(<PassageListRow passage={PASSAGE} />)

      const link = screen.getByRole("link", { name: /^Constraint Checking in UPDATE Statements/ })
      expect(screen.getByText("UPDATE").tagName).toBe("CODE")
      expect(link.textContent).not.toContain("`")
    })
  })
})
